"""Pytest configuration and fixtures for billing test suite.

This module provides:
- Command-line options for test configuration
- Global fixtures for test setup
- Mock server integration
- Test environment configuration
"""

from __future__ import annotations

# Fix gevent/pytest-xdist conflict before any imports
import os
import sys
from typing import Any


def _disable_gevent_in_parallel_mode() -> None:
    """Disable gevent monkey patching when running tests in parallel."""
    # Check if pytest-xdist is being used
    if any(arg.startswith("-n") for arg in sys.argv) or "xdist" in sys.modules:
        os.environ["GEVENT_SUPPORT"] = "false"

        # Mock gevent modules to prevent import
        class MockGevent:
            def __getattr__(self, name: str) -> Any:
                return lambda *args, **kwargs: None

        if "gevent" not in sys.modules:
            sys.modules["gevent"] = MockGevent()  # type: ignore[assignment]
            sys.modules["gevent.monkey"] = MockGevent()  # type: ignore[assignment]


_disable_gevent_in_parallel_mode()

import logging
from dataclasses import dataclass
from pathlib import Path
from typing import TYPE_CHECKING

import pytest

if TYPE_CHECKING:
    from collections.abc import Generator

    from _pytest.config import Config
    from _pytest.config.argparsing import Parser
    from _pytest.fixtures import SubRequest

# Add project root and src directory to Python path
PROJECT_ROOT = Path(__file__).parent.parent
SRC_DIR = PROJECT_ROOT / "src"
for _path in (str(PROJECT_ROOT), str(SRC_DIR)):
    if _path not in sys.path:
        sys.path.insert(0, _path)


# Configure logging - make it safe for parallel execution
def setup_logging():
    """Setup logging configuration safe for parallel execution."""
    # Only configure if not already configured
    if not logging.getLogger().handlers:
        # Use NullHandler in parallel mode to avoid file conflicts
        if any(arg.startswith("-n") for arg in sys.argv) or "xdist" in sys.modules:
            handler = logging.NullHandler()
        else:
            handler = logging.StreamHandler(sys.stdout)
            handler.setFormatter(
                logging.Formatter(
                    "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
                )
            )

        logging.getLogger().addHandler(handler)
        logging.getLogger().setLevel(logging.INFO)

    return logging.getLogger(__name__)


logger = setup_logging()


def _patch_hypothesis_path_check() -> None:
    """Patch Hypothesis path checker to tolerate non-path inputs.

    On Python 3.12 in CI, Hypothesis may pass a function object into
    `is_local_module_file()`, which raises:
    TypeError: argument of type 'function' is not iterable
    """
    if sys.version_info < (3, 12):
        return

    try:
        from hypothesis.internal import constants_ast
        from hypothesis.internal.conjecture import providers
    except Exception:
        # Hypothesis may not be installed for every environment.
        return

    original_checker = getattr(providers, "is_local_module_file", None)
    if not callable(original_checker):
        return

    # Prevent re-patching if conftest is reloaded.
    if getattr(original_checker, "__name__", "") == "_safe_is_local_module_file":
        return

    def _safe_is_local_module_file(path: object) -> bool:
        if not isinstance(path, (str, os.PathLike)):
            return False
        try:
            return bool(original_checker(path))
        except TypeError:
            return False

    constants_ast.is_local_module_file = _safe_is_local_module_file  # type: ignore[assignment]
    providers.is_local_module_file = _safe_is_local_module_file  # type: ignore[assignment]


@dataclass
class TestConfig:
    """Test configuration container."""

    env: str
    member: str
    month: str
    use_mock: bool

    @property
    def is_production(self) -> bool:
        """Check if testing against production environment."""
        return self.env in {"prod", "production"}

    @property
    def should_skip_destructive(self) -> bool:
        """Check if destructive tests should be skipped."""
        return self.is_production and not self.use_mock


# Plugin configuration
pytest_plugins = [
    "tests.fixtures.test_data",
]


def pytest_addoption(parser: Parser) -> None:
    """Add custom command-line options.

    Args:
        parser: Pytest argument parser
    """
    # Environment options
    parser.addoption(
        "--env",
        action="store",
        default="alpha",
        choices=["alpha", "beta", "staging", "prod"],
        help="Target environment (default: alpha)",
    )

    parser.addoption(
        "--member",
        action="store",
        default="kr",
        choices=["kr", "jp", "us", "eu", "etc"],
        help="Member country code (default: kr)",
    )

    parser.addoption(
        "--month",
        action="store",
        default="2021-05",
        help="Test target month in YYYY-MM format (default: 2021-05)",
    )

    # Mock options
    parser.addoption(
        "--use-mock",
        action="store_true",
        default=False,
        help="Use mock server instead of real APIs",
    )

    parser.addoption(
        "--mock-port",
        action="store",
        default="5000",
        help="Mock server port (default: 5000)",
    )

    # Test behavior options
    parser.addoption(
        "--skip-slow", action="store_true", default=False, help="Skip slow tests"
    )

    parser.addoption(
        "--run-destructive",
        action="store_true",
        default=False,
        help="Run destructive tests (use with caution)",
    )


def pytest_configure(config: Config) -> None:
    """Configure pytest with custom settings.

    Args:
        config: Pytest configuration object
    """
    _patch_hypothesis_path_check()

    # Register custom markers
    config.addinivalue_line(
        "markers", "slow: marks tests as slow (deselect with '-m \"not slow\"')"
    )
    config.addinivalue_line(
        "markers", "destructive: marks tests that modify/delete data"
    )
    config.addinivalue_line("markers", "integration: marks tests as integration tests")
    config.addinivalue_line("markers", "unit: marks tests as unit tests")
    config.addinivalue_line(
        "markers", "mock_required: marks tests that require mock server"
    )
    config.addinivalue_line("markers", "performance: marks performance tests")

    # Set up environment
    if config.getoption("--use-mock"):
        os.environ["USE_MOCK_SERVER"] = "true"
        os.environ["MOCK_SERVER_PORT"] = config.getoption("--mock-port")
        logger.info(
            f"Mock server mode enabled on port {os.environ['MOCK_SERVER_PORT']}"
        )

    # Log test configuration
    logger.info(
        f"Test configuration: "
        f"env={config.getoption('--env')}, "
        f"member={config.getoption('--member')}, "
        f"month={config.getoption('--month')}, "
        f"use_mock={config.getoption('--use-mock')}"
    )


def pytest_unconfigure(config: Config) -> None:
    """Clean up after pytest execution.

    Args:
        config: Pytest configuration object
    """
    # Clean up environment variables
    os.environ.pop("USE_MOCK_SERVER", None)
    os.environ.pop("MOCK_SERVER_PORT", None)

    logger.info("Test execution completed, environment cleaned up")


def _is_parallel_mode() -> bool:
    """Check if tests are running in parallel mode.

    Returns:
        True if running with pytest-xdist parallel execution
    """
    return any(arg.startswith("-n") for arg in sys.argv) or "xdist" in sys.modules


def _should_skip_hypothesis_test(item: pytest.Item) -> tuple[bool, str]:
    """Check if a hypothesis test should be skipped on Python 3.12+.

    Args:
        item: Test item to check

    Returns:
        Tuple of (should_skip, reason)
    """
    if sys.version_info < (3, 12):
        return False, ""

    if "test_billing_properties.py" in str(item.fspath):
        reason = (
            "Hypothesis has known compatibility issues with Python 3.12+ "
            "(TypeError in path checking). Use Python 3.11 or wait for Hypothesis fix."
        )
        return True, reason

    return False, ""


def _apply_skip_markers(
    item: pytest.Item,
    skip_slow: bool,
    skip_destructive: bool,
    skip_mock_required: bool,
) -> None:
    """Apply skip markers based on configuration.

    Args:
        item: Test item to mark
        skip_slow: Whether to skip slow tests
        skip_destructive: Whether to skip destructive tests
        skip_mock_required: Whether to skip tests requiring mock server
    """
    # Skip slow tests if requested
    if skip_slow and "slow" in item.keywords:
        item.add_marker(pytest.mark.skip(reason="Skipping slow tests"))

    # Skip destructive tests unless explicitly allowed
    if skip_destructive and "destructive" in item.keywords:
        item.add_marker(
            pytest.mark.skip(
                reason="Skipping destructive tests (use --run-destructive to enable)"
            )
        )

    # Skip tests requiring mock when not using mock
    if skip_mock_required and "mock_required" in item.keywords:
        item.add_marker(
            pytest.mark.skip(
                reason="Test requires mock server (use --use-mock to enable)"
            )
        )


def pytest_collection_modifyitems(config: Config, items: list[pytest.Item]) -> None:
    """Modify test collection based on configuration.

    Args:
        config: Pytest configuration object
        items: List of collected test items
    """
    skip_slow = config.getoption("--skip-slow")
    skip_destructive = not config.getoption("--run-destructive")
    use_mock = config.getoption("--use-mock")
    skip_mock_required = not use_mock

    for item in items:
        # Check for hypothesis test skipping on Python 3.12+
        should_skip, reason = _should_skip_hypothesis_test(item)
        if should_skip:
            item.add_marker(pytest.mark.skip(reason=reason))
            continue

        # Apply conditional skip markers
        _apply_skip_markers(item, skip_slow, skip_destructive, skip_mock_required)


# Global fixtures
@pytest.fixture(scope="session")
def test_config(request: SubRequest) -> TestConfig:
    """Provide test configuration as a single object.

    Args:
        request: Pytest request object

    Returns:
        TestConfig instance with all configuration values
    """
    return TestConfig(
        env=request.config.getoption("--env"),
        member=request.config.getoption("--member"),
        month=request.config.getoption("--month"),
        use_mock=request.config.getoption("--use-mock"),
    )


@pytest.fixture(scope="session")
def env(test_config: TestConfig) -> str:
    """Provide environment name.

    Args:
        test_config: Test configuration

    Returns:
        Environment name
    """
    return test_config.env


@pytest.fixture(scope="session")
def member(test_config: TestConfig) -> str:
    """Provide member country code.

    Args:
        test_config: Test configuration

    Returns:
        Member country code
    """
    return test_config.member


@pytest.fixture(scope="session")
def month(test_config: TestConfig) -> str:
    """Provide test target month.

    Args:
        test_config: Test configuration

    Returns:
        Target month in YYYY-MM format
    """
    return test_config.month


@pytest.fixture(scope="session")
def worker_id(request: SubRequest) -> str:
    """Provide unique worker ID for parallel test execution.

    In parallel execution with pytest-xdist, each worker gets a unique ID (gw0, gw1, etc.).
    In sequential execution, returns 'master'.

    This ensures test isolation when running with -n flag.

    Args:
        request: Pytest request object

    Returns:
        Worker ID string (e.g., 'gw0', 'gw1', 'master')
    """
    if hasattr(request.config, "workerinput"):
        # Running with pytest-xdist
        return request.config.workerinput["workerid"]
    # Running without xdist (sequential)
    return "master"


@pytest.fixture(scope="session")
def use_mock(test_config: TestConfig) -> bool:
    """Provide mock usage flag.

    Args:
        test_config: Test configuration

    Returns:
        True if using mock server
    """
    return test_config.use_mock


# Mock server fixture
@pytest.fixture(scope="session")
def mock_server(use_mock: bool) -> Generator[str | None, None, None]:
    """Start and stop mock server for tests.

    Args:
        use_mock: Whether to use mock server

    Yields:
        Mock server URL if enabled, None otherwise
    """
    if not use_mock:
        yield None
    else:
        # Import mock server management
        try:
            from tests.fixtures.mock_server import MockServerManager, find_free_port

            # Use dynamic port to avoid conflicts in parallel execution
            port = int(os.environ.get("MOCK_SERVER_PORT", "0"))
            if port == 0:
                port = find_free_port()

            manager = MockServerManager(port=port)

            # Start server
            manager.start()
            logger.info(f"Mock server started on {manager.url}")

            yield manager.url

            # Stop server
            manager.stop()
            logger.info("Mock server stopped")

        except ImportError:
            logger.warning("Mock server fixtures not available")
            yield None


# Mock server URL fixture
@pytest.fixture(scope="session")
def mock_server_url(mock_server) -> str | None:
    """Provide mock server URL if available."""
    return mock_server


# Test data fixtures
@pytest.fixture(scope="session")
def sample_uuid() -> str:
    """Provide a sample UUID for testing."""
    return "123e4567-e89b-12d3-a456-426614174000"


@pytest.fixture(scope="session")
def sample_campaign_id() -> str:
    """Provide a sample campaign ID for testing."""
    return "CAMP-2021-TEST-001"


@pytest.fixture(scope="session")
def sample_payment_group_id() -> str:
    """Provide a sample payment group ID for testing."""
    return "PG-2021-05-001"


# Utility fixtures
@pytest.fixture
def temp_config_file(tmp_path: Path) -> Path:
    """Create a temporary configuration file.

    Args:
        tmp_path: Pytest temporary path fixture

    Returns:
        Path to temporary configuration file
    """
    config_file = tmp_path / "test_config.json"
    config_file.write_text(
        """{
        "uuid": "test-uuid",
        "billing_group_id": "test-bg-001",
        "project_id": ["proj-001"],
        "campaign_id": ["camp-001"]
    }"""
    )
    return config_file


@pytest.fixture(autouse=True)
def reset_environment():
    """Reset environment variables before each test.

    This fixture automatically runs before each test to ensure
    a clean environment state.
    """
    # Store original environment
    original_env = os.environ.copy()

    yield

    # Restore original environment
    os.environ.clear()
    os.environ.update(original_env)


# Performance monitoring fixture
@pytest.fixture
def performance_monitor():
    """Monitor test performance.

    Yields:
        Performance monitor instance
    """
    import time

    class PerformanceMonitor:
        def __init__(self) -> None:
            self.start_time: float | None = None
            self.measurements: dict[str, float] = {}
            self.current_name: str = ""

        def start(self, name: str) -> None:
            self.start_time = time.time()
            self.current_name = name

        def stop(self) -> None:
            if self.start_time:
                elapsed = time.time() - self.start_time
                self.measurements[self.current_name] = elapsed
                logger.info(f"Performance: {self.current_name} took {elapsed:.3f}s")

        def get_measurement(self, name: str) -> float | None:
            return self.measurements.get(name)

    monitor = PerformanceMonitor()
    yield monitor

    # Log all measurements at the end
    if monitor.measurements:
        logger.info(f"Performance summary: {monitor.measurements}")


# Mock API client for performance tests
@pytest.fixture
def mock_api_client():
    """Create a mock API client for performance tests.

    Returns:
        Mock API client with standard responses
    """
    from unittest.mock import Mock

    client = Mock()
    # Mock responses for performance testing
    client.post.return_value = {"status": "SUCCESS", "id": "TEST-001"}
    client.get.return_value = {"status": "SUCCESS", "data": []}
    client.put.return_value = {"status": "SUCCESS"}
    client.delete.return_value = {"status": "SUCCESS"}

    return client


# Shared test utilities
@pytest.fixture
def assert_api_response():
    """Provide API response assertion helper.

    Returns:
        Assertion function
    """

    def _assert_response(response: dict, expected_status: str = "SUCCESS") -> None:
        assert "header" in response, "Response missing header"
        assert response["header"].get(
            "isSuccessful", False
        ), f"API request failed: {response['header'].get('resultMessage', 'Unknown error')}"

        if "status" in response:
            assert (
                response["status"] == expected_status
            ), f"Expected status {expected_status}, got {response['status']}"

    return _assert_response
