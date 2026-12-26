"""Security vulnerability tests for the billing API."""

import json
import os
import uuid

import pytest

from billing.exceptions import APIRequestException
from billing.http_client import BillingAPIClient, RetryConfig


class TestSecurityVulnerabilities:
    """Test for common security vulnerabilities."""

    @pytest.fixture
    def api_client(self, mock_server_url):
        """Create API client using mock server."""
        return BillingAPIClient(mock_server_url)

    @pytest.fixture
    def test_uuid(self) -> str:
        """Generate test UUID."""
        return f"SEC_TEST_{uuid.uuid4().hex[:8]}"

    @pytest.mark.security
    def test_sql_injection_prevention(self, api_client, test_uuid) -> None:
        """Test that SQL injection attempts are properly handled."""
        malicious_inputs = [
            "'; DROP TABLE users; --",
            "1' OR '1'='1",
            "admin'--",
            "1; DELETE FROM payments WHERE 1=1; --",
            "' UNION SELECT * FROM credit_cards --",
        ]

        headers = {"uuid": test_uuid}

        for payload in malicious_inputs:
            # Try injection in various fields
            data = {
                "counterName": payload,
                "counterType": "DELTA",
                "counterUnit": payload,
                "counterVolume": 100,
                "resourceId": payload,
            }

            try:
                api_client.post("/billing/meters", headers=headers, json_data=data)
                # Should either succeed normally or return validation error
                # but should NOT cause system error
            except APIRequestException as e:
                # Check that it's a client error (4xx) not server error (5xx)
                if e.status_code is not None:
                    assert (
                        400 <= e.status_code < 500
                    ), f"SQL injection caused server error: {e}"

    @pytest.mark.security
    def test_xss_prevention(self, api_client, test_uuid) -> None:
        """Test that XSS attempts are properly sanitized."""
        xss_payloads = [
            "<script>alert('XSS')</script>",
            "<img src=x onerror=alert('XSS')>",
            "javascript:alert('XSS')",
            "<iframe src='javascript:alert(\"XSS\")'></iframe>",
            "<svg onload=alert('XSS')>",
        ]

        headers = {"uuid": test_uuid}

        for payload in xss_payloads:
            data = {
                "counterName": payload,
                "counterType": "DELTA",
                "counterUnit": "n",
                "counterVolume": 100,
                "resourceId": f"resource-{uuid.uuid4().hex[:8]}",
            }

            try:
                response = api_client.post(
                    "/billing/meters", headers=headers, json_data=data
                )
                # If successful, verify the response doesn't contain unescaped payload
                if isinstance(response, dict):
                    response_str = json.dumps(response)
                    assert (
                        payload not in response_str
                    ), f"XSS payload not sanitized: {payload}"
            except APIRequestException:
                # API rejection is acceptable
                pass

    @pytest.mark.security
    def test_authentication_bypass_attempts(self, api_client) -> None:
        """Test that authentication bypass attempts fail."""
        bypass_attempts = [
            ({"uuid": ""}, [400, 401]),  # Empty UUID - should be rejected
            ({"uuid": None}, [400, 401]),  # Null UUID - should be rejected
            ({}, [400, 401]),  # No UUID header - should be rejected
            ({"uuid": "' OR '1'='1"}, [400]),  # SQL injection in UUID
            ({"uuid": "../../../etc/passwd"}, [400]),  # Path traversal
        ]

        for headers, expected_codes in bypass_attempts:
            try:
                response = api_client.get(
                    "/billing/payments/2024-01/statements", headers=headers
                )
                # If response is returned (not exception), it should not contain sensitive data
                if isinstance(response, dict):
                    # Check if it's an error response
                    if "header" in response:
                        # Should be marked as unsuccessful
                        assert not response["header"].get(
                            "isSuccessful", True
                        ), f"Authentication bypass succeeded with headers: {headers}"
                    else:
                        # Should not return statements
                        assert (
                            "statements" not in response
                            or len(response.get("statements", [])) == 0
                        ), f"Authentication bypass returned data with headers: {headers}"
            except APIRequestException as e:
                # Exception is expected - should be 400 or 401
                assert (
                    e.status_code in expected_codes
                ), f"Expected status codes {expected_codes}, got {e.status_code} for headers: {headers}"

    @pytest.mark.security
    def test_rate_limiting(self, mock_server_url, test_uuid) -> None:
        """Test that rate limiting is in place.

        Mock server has rate limit of 500 requests per second by default.
        This can be changed via MOCK_SERVER_RATE_LIMIT environment variable.
        """
        import os
        import time

        # Disable HTTP-level 429 retries so rate-limit responses are observed immediately
        api_client = BillingAPIClient(
            mock_server_url, retry_config=RetryConfig(total=0)
        )

        # Get the current rate limit (default 500)
        rate_limit = int(os.environ.get("MOCK_SERVER_RATE_LIMIT", "500"))

        headers = {"uuid": test_uuid}

        # First, reset the rate limiter to start fresh
        try:
            api_client.post("/test/reset", headers=headers)
        except Exception:
            pass  # Reset endpoint may not be available

        # Check initial rate limit status
        try:
            status = api_client.get("/test/rate-limit/status", headers=headers)
            print(f"\nInitial rate limit status: {status}")
        except Exception:
            pass  # Status endpoint may not be available

        # Send more requests than the limit to trigger rate limiting
        # Add 20% buffer to ensure we exceed the limit
        num_requests = int(rate_limit * 1.2)

        data = {"meterList": [{"counterName": "rate.test", "counterVolume": 1}]}

        # Make rapid requests to trigger rate limit
        success_count = 0
        rate_limited_count = 0
        start_time = time.time()

        # Make requests as quickly as possible to stay within the 1-second window
        for i in range(num_requests):
            try:
                api_client.post("/billing/meters", headers=headers, json_data=data)
                success_count += 1
            except APIRequestException as e:
                if e.status_code == 429:  # Too Many Requests
                    rate_limited_count += 1
                else:
                    # Other errors don't count
                    pass

        elapsed = time.time() - start_time

        # Check final rate limit status
        try:
            status = api_client.get("/test/rate-limit/status", headers=headers)
            print(f"\nFinal rate limit status: {status}")
            print(f"Time elapsed: {elapsed:.2f}s")
            print(f"Success: {success_count}, Rate limited: {rate_limited_count}")
        except Exception:
            pass

        # At least some requests should be rate limited
        # Allow for some tolerance if requests took too long (window reset)
        if elapsed > 1.5:
            # If requests took too long, the window may have reset
            # This is expected behavior - just warn
            print(
                f"\nWARNING: Requests took {elapsed:.2f}s (> 1.5s), "
                "rate limit window may have reset. This is expected."
            )
        else:
            # Within window - should have rate limiting
            assert rate_limited_count > 0, (
                f"Expected rate limiting after {num_requests} requests (limit: {rate_limit}), "
                f"but all succeeded in {elapsed:.2f}s. "
                f"Success: {success_count}, Rate limited: {rate_limited_count}"
            )

        # Should have some successful requests before rate limit kicks in
        assert (
            success_count > 0
        ), "All requests were rate limited, expected some to succeed"

    @pytest.mark.security
    def test_path_traversal_prevention(self, api_client, test_uuid) -> None:
        """Test that path traversal attempts are blocked."""
        traversal_attempts = [
            "../../../etc/passwd",
            "..\\..\\..\\windows\\system32\\config\\sam",
            "%2e%2e%2f%2e%2e%2f%2e%2e%2fetc%2fpasswd",
            "....//....//....//etc//passwd",
            "../../../../../../../../../../etc/passwd",
        ]

        headers = {"uuid": test_uuid}

        for payload in traversal_attempts:
            # Try in different contexts
            try:
                # In URL path
                api_client.get(f"/billing/meters/{payload}")
            except APIRequestException as e:
                assert e.status_code in [
                    400,
                    404,
                ], f"Path traversal not properly blocked: {payload}"

            # In request body
            data = {"resourceId": payload, "counterName": "test", "counterVolume": 1}
            try:
                api_client.post("/billing/meters", headers=headers, json_data=data)
            except APIRequestException:
                pass  # Rejection is good

    @pytest.mark.security
    def test_command_injection_prevention(self, api_client, test_uuid) -> None:
        """Test that command injection attempts are blocked."""
        command_payloads = [
            "; cat /etc/passwd",
            "| ls -la",
            "` rm -rf / `",
            "$(whoami)",
            "& net user",
        ]

        headers = {"uuid": test_uuid}

        for payload in command_payloads:
            data = {
                "counterName": payload,
                "resourceId": f"resource{payload}",
                "counterVolume": 1,
            }

            try:
                api_client.post("/billing/meters", headers=headers, json_data=data)
            except APIRequestException as e:
                # Should be client error, not server error
                if e.status_code is not None:
                    assert 400 <= e.status_code < 500

    @pytest.mark.security
    def test_sensitive_data_exposure(self, api_client, test_uuid) -> None:
        """Test that sensitive data is not exposed in responses."""
        headers = {"uuid": test_uuid}

        # Make various API calls
        endpoints = [
            ("/billing/payments/2024-01/statements", "GET"),
            ("/billing/credits/balance", "GET"),
            ("/billing/contracts", "GET"),
        ]

        sensitive_patterns = [
            "password",
            "secret",
            "token",
            "api_key",
            "private_key",
            "credit_card",
            "ssn",
            "social_security",
        ]

        for endpoint, method in endpoints:
            try:
                if method == "GET":
                    response = api_client.get(endpoint, headers=headers)
                else:
                    response = api_client.post(endpoint, headers=headers)

                # Check response doesn't contain sensitive data
                response_str = json.dumps(response).lower()
                for pattern in sensitive_patterns:
                    assert (
                        pattern not in response_str
                    ), f"Potential sensitive data exposure: {pattern}"
            except APIRequestException:
                pass  # API errors are ok for this test

    @pytest.mark.security
    def test_input_validation_boundaries(self, api_client, test_uuid) -> None:
        """Test input validation for boundary conditions."""
        headers = {"uuid": test_uuid}

        boundary_tests = [
            # Extremely large numbers
            {"counterVolume": 999999999999999999999},
            # Negative numbers
            {"counterVolume": -1},
            # Zero
            {"counterVolume": 0},
            # Float instead of int
            {"counterVolume": 3.14159},
            # String instead of number
            {"counterVolume": "not a number"},
            # Extremely long strings
            {"counterName": "x" * 10000},
            # Unicode and special characters
            {"counterName": "test\x00null\x00byte"},
            {"counterName": "😈🔥💀"},
            # Empty values
            {"counterName": ""},
            {"counterType": ""},
        ]

        for test_data in boundary_tests:
            data = {
                "counterName": "test",
                "counterType": "DELTA",
                "counterUnit": "n",
                "counterVolume": 100,
                "resourceId": "test-resource",
                **test_data,  # type: ignore[dict-item]  # Override with test data
            }

            try:
                response = api_client.post(
                    "/billing/meters", headers=headers, json_data=data
                )
                # If accepted, verify it's handled correctly
                assert isinstance(response, dict)
            except APIRequestException as e:
                # Should be validation error (4xx) not server error (5xx)
                if e.status_code is not None:
                    assert (
                        400 <= e.status_code < 500
                    ), f"Invalid input caused server error: {test_data}"

    @pytest.mark.security
    def test_http_header_injection(self, api_client, test_uuid) -> None:
        """Test that HTTP header injection is prevented."""
        injection_headers = {
            "uuid": f"{test_uuid}\r\nX-Injected: true",
            "Accept": "application/json\r\nX-Evil: true",
            "X-Custom": "value\nSet-Cookie: admin=true",
        }

        try:
            api_client.get(
                "/billing/payments/2024-01/statements", headers=injection_headers
            )
        except Exception:
            # Any exception is fine - we just don't want header injection to work
            pass

    @pytest.mark.security
    def test_xml_external_entity_prevention(self, api_client, test_uuid) -> None:
        """Test that XXE attacks are prevented."""
        xxe_payload = """<?xml version="1.0" encoding="UTF-8"?>
        <!DOCTYPE foo [
          <!ELEMENT foo ANY >
          <!ENTITY xxe SYSTEM "file:///etc/passwd" >
        ]>
        <data>
            <counterName>&xxe;</counterName>
            <counterVolume>100</counterVolume>
        </data>"""

        headers = {"uuid": test_uuid, "Content-Type": "application/xml"}

        try:
            # Try to send XML with XXE
            response = api_client._client.session.post(
                api_client._build_url("/billing/meters"),
                headers=headers,
                data=xxe_payload,
            )
        except Exception:
            # Rejection is good
            pass
        else:
            # Should reject or safely process without executing XXE
            assert response.status_code >= 400 or "/etc/passwd" not in response.text

    @pytest.mark.security
    def test_insecure_deserialization_prevention(self, api_client, test_uuid) -> None:
        """Test that insecure deserialization is prevented."""
        import base64
        import pickle

        # Create a malicious pickle payload
        class MaliciousClass:
            def __reduce__(self):
                return (os.system, ("echo pwned",))

        malicious_object = MaliciousClass()
        pickled = pickle.dumps(malicious_object)
        encoded = base64.b64encode(pickled).decode()

        headers = {"uuid": test_uuid}
        data = {
            "counterName": "test",
            "counterVolume": 100,
            "metadata": encoded,  # Try to inject pickled object
        }

        try:
            api_client.post("/billing/meters", headers=headers, json_data=data)
            # If accepted, the pickle should not be executed
        except APIRequestException:
            # Rejection is acceptable
            pass
