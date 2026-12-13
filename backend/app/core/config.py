"""
EngageBusiness — Application Configuration
Reads all settings from environment variables.
Never hard-code secrets here.
"""
from functools import lru_cache
from typing import List
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── App ──────────────────────────────────────────────────────────────────
    app_name:    str  = "EngageBusiness API"
    app_version: str  = "0.1.0"
    debug:       bool = False
    environment: str  = "development"   # development | staging | production
    rate_limit_storage_uri: str = Field(default="", validation_alias="RATE_LIMIT_STORAGE_URI")

    # ── CORS ─────────────────────────────────────────────────────────────────
    # Comma-separated list of allowed origins
    cors_origins: str = "http://localhost:5173,http://localhost:3000"
    allowed_hosts_raw: str = Field(
        default="api.engagebusiness.app,*.engagebusiness.app",
        validation_alias="ALLOWED_HOSTS",
    )

    @property
    def allowed_origins(self) -> List[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]

    @property
    def allowed_hosts(self) -> List[str]:
        return [host.strip() for host in self.allowed_hosts_raw.split(",") if host.strip()]

    @model_validator(mode="after")
    def validate_production_origins(self):
        if self.environment.lower() == "production":
            origins = self.allowed_origins
            if not origins or "*" in origins:
                raise ValueError("Production CORS_ORIGINS must list explicit origins; wildcards are not allowed.")
            if any(not origin.startswith("https://") for origin in origins):
                raise ValueError("Production CORS_ORIGINS must use HTTPS for every origin.")
            if not self.allowed_hosts:
                raise ValueError("Production ALLOWED_HOSTS must list the backend host names.")
            if not self.rate_limit_storage_uri.startswith(("redis://", "rediss://")):
                raise ValueError("Production RATE_LIMIT_STORAGE_URI must point to shared Redis storage.")
        return self

    # ── Supabase ─────────────────────────────────────────────────────────────
    supabase_url:          str = ""
    supabase_anon_key:     str = ""
    supabase_service_key:  str = ""   # NEVER expose in frontend

    # ── JWT (Supabase JWT secret for token verification) ─────────────────────
    supabase_jwt_secret: str = ""

    # ── Meta (Instagram + Facebook) ──────────────────────────────────────────
    meta_app_id:         str = ""
    meta_app_secret:     str = ""   # Keep server-side only
    meta_redirect_uri:   str = "http://localhost:8000/api/v1/oauth/meta/callback"

    # ── Google / YouTube ─────────────────────────────────────────────────────
    google_client_id:     str = ""
    google_client_secret: str = ""  # Keep server-side only
    google_redirect_uri:  str = "http://localhost:8000/api/v1/oauth/google/callback"

    # ── AI Provider ──────────────────────────────────────────────────────────
    ai_provider:        str = "gemini"   # gemini | groq | openai
    ai_fallback_provider: str = "groq"  # used when the primary provider fails
    gemini_api_key:     str = ""
    groq_api_key:       str = ""
    groq_model:         str = "openai/gpt-oss-20b"
    openai_api_key:     str = ""
    ai_model:           str = "gemini-3.8-flash"
    ai_max_tokens:      int = 512
    ai_temperature:     float = 0.7

    # ── Token encryption ─────────────────────────────────────────────────────
    # 32-byte URL-safe base64 key: python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
    encryption_key: str = ""

    # ── Demo mode ────────────────────────────────────────────────────────────
    demo_mode: bool = True


@lru_cache
def get_settings() -> Settings:
    """Return cached settings instance."""
    return Settings()
