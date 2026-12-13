"""
EngageBusiness — Supabase Backend Client

Provides two clients:
  - `get_supabase_client()`  — uses the anon key (respects RLS)
  - `get_supabase_admin()`   — uses the service role key (bypasses RLS)
                               ONLY for admin operations, never exposed to users.
"""
import logging
from functools import lru_cache
from typing import Optional

from supabase import create_client, Client
from app.core.config import get_settings

logger = logging.getLogger(__name__)


@lru_cache(maxsize=1)
def get_supabase_client() -> Optional[Client]:
    """
    Return a Supabase client using the anon key.
    Respects Row Level Security — appropriate for user-scoped operations.
    """
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_anon_key:
        logger.warning(
            "Supabase credentials not configured. "
            "Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env"
        )
        return None

    return create_client(settings.supabase_url, settings.supabase_anon_key)


@lru_cache(maxsize=1)
def get_supabase_admin() -> Optional[Client]:
    """
    Return a Supabase client using the service role key.
    Bypasses RLS — use ONLY for trusted server-side operations.
    NEVER expose this client or its key to the frontend.
    """
    settings = get_settings()
    if not settings.supabase_url or not settings.supabase_service_key:
        logger.warning(
            "Supabase service key not configured. "
            "Set SUPABASE_URL and SUPABASE_SERVICE_KEY in backend/.env"
        )
        return None

    return create_client(settings.supabase_url, settings.supabase_service_key)


def is_supabase_configured() -> bool:
    """Check if Supabase credentials are present."""
    settings = get_settings()
    return bool(settings.supabase_url and settings.supabase_anon_key)
