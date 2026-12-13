"""
EngageBusiness — Google OAuth Service (YouTube)

Implements Google OAuth 2.0 for YouTube Data API v3 access.

Important facts:
  - Scopes needed:
      https://www.googleapis.com/auth/youtube.readonly        — read comments
      https://www.googleapis.com/auth/youtube.force-ssl       — post replies
  - youtube.force-ssl is a sensitive scope requiring Google verification for production.
  - For development/testing use a Google account added as a test user in the OAuth consent screen.
  - Google issues short-lived access tokens (~1 hour) + a refresh token (long-lived).
  - Refresh token is only returned on the FIRST authorization; store it securely.
  - Use offline access_type to receive a refresh token.

References:
  https://developers.google.com/identity/protocols/oauth2/web-server
  https://developers.google.com/youtube/v3/docs/comments
"""

import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from urllib.parse import urlencode

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_GOOGLE_AUTH_URL  = "https://accounts.google.com/o/oauth2/v2/auth"
_GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
_YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3"

_YOUTUBE_SCOPES = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/youtube.force-ssl",
    "openid",
    "email",
    "profile",
]


def is_google_configured() -> bool:
    s = get_settings()
    return bool(s.google_client_id and s.google_client_secret)


def build_authorization_url(state: str) -> str:
    """
    Build the Google OAuth2 authorization URL.
    access_type=offline ensures we receive a refresh token.
    prompt=consent forces the consent screen even on re-auth so we always get a refresh token.
    """
    settings = get_settings()
    params = {
        "client_id":     settings.google_client_id,
        "redirect_uri":  settings.google_redirect_uri,
        "response_type": "code",
        "scope":         " ".join(_YOUTUBE_SCOPES),
        "access_type":   "offline",
        "prompt":        "consent",
        "state":         state,
        "include_granted_scopes": "true",
    }
    return f"{_GOOGLE_AUTH_URL}?{urlencode(params)}"


def exchange_code_for_tokens(code: str) -> dict:
    """
    Exchange the authorization code for access + refresh tokens.
    Returns { access_token, refresh_token, expires_in, token_type, scope }.
    Raises httpx.HTTPError on failure.
    """
    settings = get_settings()
    resp = httpx.post(
        _GOOGLE_TOKEN_URL,
        data={
            "code":          code,
            "client_id":     settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "redirect_uri":  settings.google_redirect_uri,
            "grant_type":    "authorization_code",
        },
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def refresh_access_token(refresh_token: str) -> dict:
    """
    Use the stored refresh token to get a new access token.
    Returns { access_token, expires_in, token_type }.
    """
    settings = get_settings()
    resp = httpx.post(
        _GOOGLE_TOKEN_URL,
        data={
            "refresh_token": refresh_token,
            "client_id":     settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "grant_type":    "refresh_token",
        },
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def get_channel_info(access_token: str) -> Optional[dict]:
    """
    Get the authenticated user's YouTube channel info.
    Returns { id, title, description, thumbnail_url } or None.
    """
    resp = httpx.get(
        f"{_YOUTUBE_API_BASE}/channels",
        params={
            "part":        "snippet,statistics",
            "mine":        "true",
            "access_token": access_token,
        },
        timeout=15,
    )
    resp.raise_for_status()
    items = resp.json().get("items", [])
    if not items:
        return None
    ch = items[0]
    snippet = ch.get("snippet", {})
    thumbs  = snippet.get("thumbnails", {})
    return {
        "id":            ch.get("id"),
        "title":         snippet.get("title"),
        "description":   snippet.get("description"),
        "thumbnail_url": (thumbs.get("default") or {}).get("url"),
    }


def get_user_info(access_token: str) -> dict:
    """Get basic Google account info (name, email)."""
    resp = httpx.get(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def calculate_token_expiry(expires_in: Optional[int]) -> Optional[datetime]:
    if not expires_in:
        return None
    return datetime.now(timezone.utc) + timedelta(seconds=expires_in)


def revoke_token(token: str) -> None:
    """Revoke a Google access or refresh token (called on disconnect)."""
    try:
        httpx.post(
            "https://oauth2.googleapis.com/revoke",
            params={"token": token},
            timeout=10,
        )
    except Exception as e:
        logger.warning("Token revocation failed (%s)", type(e).__name__)
