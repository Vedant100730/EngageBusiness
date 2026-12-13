"""Pytest configuration for EngageBusiness backend tests."""
import pytest

# Configure pytest-asyncio to handle async tests automatically
def pytest_configure(config):
    config.addinivalue_line(
        "markers", "asyncio: mark test as async"
    )
