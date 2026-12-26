"""Billing Test Suite Library.

This package provides utilities for automated billing system testing,
including metering, payments, credits, contracts, and adjustments.
"""

# Version info
__version__ = "0.2.0"
__author__ = "Billing Test Team"

# Import main classes for easier access
from .adjustment import AdjustmentManager
from .batch import BatchManager
from .calculation import CalculationManager
from .constants import (
    AdjustmentTarget,
    AdjustmentType,
    BatchJobCode,
    CounterType,
    CreditType,
    MemberCountry,
    PaymentStatus,
)
from .contract import ContractManager
from .credit import CreditManager
from .exceptions import (
    APIRequestException,
    AuthenticationException,
    BillingTestException,
    ConfigurationException,
    DuplicateResourceException,
    ResourceNotFoundException,
    TimeoutException,
    ValidationException,
)
from .http_client import BillingAPIClient
from .initialize_config import ConfigurationManager, InitializeConfig
from .metering import MeteringManager
from .payments import PaymentManager

# Define public API
__all__ = [
    "APIRequestException",
    "AdjustmentManager",
    "AdjustmentTarget",
    "AdjustmentType",
    "AuthenticationException",
    "BatchJobCode",
    "BatchManager",
    "BillingAPIClient",
    "BillingTestException",
    "CalculationManager",
    "ConfigurationException",
    "ConfigurationManager",
    "ContractManager",
    "CounterType",
    "CreditManager",
    "CreditType",
    "DuplicateResourceException",
    "InitializeConfig",
    "MemberCountry",
    "MeteringManager",
    "PaymentManager",
    "PaymentStatus",
    "ResourceNotFoundException",
    "TimeoutException",
    "ValidationException",
]
