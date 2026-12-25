"""Mock server configuration for testing."""

import os

# Mock server settings
USE_MOCK_SERVER = os.environ.get("USE_MOCK_SERVER", "false").lower() == "true"
MOCK_SERVER_HOST = os.environ.get("MOCK_SERVER_HOST", "localhost")
MOCK_SERVER_PORT = int(os.environ.get("MOCK_SERVER_PORT", "5000"))

# Mock server URLs
if USE_MOCK_SERVER:
    # HTTP is acceptable for localhost development and CI testing; production uses HTTPS from url.py
    MOCK_BASE_URL = f"http://{MOCK_SERVER_HOST}:{MOCK_SERVER_PORT}"  # NOSONAR

    # Override production URLs with mock URLs
    BASE_BILLING_URL = MOCK_BASE_URL
    BASE_METERING_URL = MOCK_BASE_URL
    BASE_CAP_URL = MOCK_BASE_URL
else:
    # Use default production URLs from url.py
    pass
