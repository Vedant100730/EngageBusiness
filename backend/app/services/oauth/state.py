"""
EngageBusiness — OAuth State Management

Generates and validates short-lived CSRF state tokens for OAuth flows.
State is stored in-memory with a TTL. For multi-instance deployments,
swap the dict for Redis or Supabase storage.

Flow:
  1. Backend generates state + stores it with user_id and business_id
  2. State is sent to frontend → included in OAuth authorization URL
  3. Provider redirects back with state parameter
  4. Backend validates state matches stored value before exchanging code
"""

import secrets
import time
import logging
from typing import Optional
from dataclasses import dataclass, field

logger = logging.getLogger(__name__)

# State TTL: 10 minutes — enough time for a user to complete OAuth
_STATE_TTL_SECONDS = 600

# In-memory store: state_token → StateEntry
_state_store: dict[str, "_StateEntry"] = {}


@dataclass
class _StateEntry:
    user_id:     str
    business_id: str
    platform:    str
    created_at:  float = field(default_factory=time.monotonic)


def generate_state(user_id: str, business_id: str, platform: str) -> str:
    """
    Generate a cryptographically secure state token and store it.
    Returns the state string to include in the OAuth authorization URL.
    """
    _purge_expired()
    state = secrets.token_urlsafe(32)
    _state_store[state] = _StateEntry(
        user_id=user_id,
        business_id=business_id,
        platform=platform,
    )
    return state


def consume_state(state: str) -> Optional[_StateEntry]:
    """
    Validate and consume a state token.
    Returns the stored StateEntry on success, None if invalid or expired.
    State is removed after consumption — cannot be reused.
    """
    _purge_expired()
    entry = _state_store.pop(state, None)
    if entry is None:
        logger.warning("OAuth state validation failed — unknown or expired state")
        return None
    age = time.monotonic() - entry.created_at
    if age > _STATE_TTL_SECONDS:
        logger.warning("OAuth state expired (age=%.1fs)", age)
        return None
    return entry


def _purge_expired() -> None:
    """Remove expired entries to prevent unbounded memory growth."""
    now = time.monotonic()
    expired = [k for k, v in _state_store.items()
               if now - v.created_at > _STATE_TTL_SECONDS]
    for k in expired:
        _state_store.pop(k, None)
