import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_production_settings_accept_explicit_https_origins():
    settings = Settings(
        _env_file=None,
        environment="production",
        cors_origins="https://app.example,https://www.app.example",
        **{"ALLOWED_HOSTS": "api.example,*.api.example"},
        **{"RATE_LIMIT_STORAGE_URI": "rediss://limiter.example:6380/0"},
    )
    assert settings.allowed_origins == ["https://app.example", "https://www.app.example"]
    assert settings.allowed_hosts == ["api.example", "*.api.example"]


@pytest.mark.parametrize("origins", ["*", "", "http://app.example"])
def test_production_settings_reject_unsafe_origins(origins):
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            cors_origins=origins,
            **{"ALLOWED_HOSTS": "api.example"},
            **{"RATE_LIMIT_STORAGE_URI": "rediss://limiter.example:6380/0"},
        )


@pytest.mark.parametrize("storage_uri", ["", "memory://", "http://redis.example"])
def test_production_settings_require_shared_redis_rate_limit_storage(storage_uri):
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            cors_origins="https://app.example",
            **{"ALLOWED_HOSTS": "api.example"},
            **{"RATE_LIMIT_STORAGE_URI": storage_uri},
        )
