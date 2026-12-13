"""
EngageBusiness — Meta OAuth Service (Instagram + Facebook)

Implements the Meta Login / Facebook Login OAuth 2.0 flow.

Important Meta API facts:
  - Instagram Business accounts are accessed THROUGH the Facebook Graph API.
  - You must connect a Facebook Page that is linked to the Instagram Business account.
  - Permissions needed:
      instagram_basic, instagram_manage_comments   — Instagram comments
      pages_read_engagement, pages_read_user_content — Read Facebook Page comments
      pages_manage_engagement                     — Manage/reply to Page comments
      pages_show_list                              — List pages the user manages
  - Short-lived tokens (1–2 hours) must be exchanged for long-lived tokens (~60 days).
  - Long-lived tokens should be refreshed before expiry.
  - App must be in Development Mode for testing (only app roles can connect).
  - Production access requires Meta App Review.

References:
  https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow
  https://developers.facebook.com/docs/instagram-api/getting-started
"""

import logging
from datetime import datetime, timezone, timedelta
from typing import Optional
from urllib.parse import urlencode, urljoin

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# ── Scopes ────────────────────────────────────────────────────────────────────
# Request minimum necessary permissions
_FACEBOOK_SCOPES = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_read_user_content",
    "pages_manage_engagement",
    "instagram_basic",
    "instagram_manage_comments",
]

_GRAPH_BASE = "https://graph.facebook.com/v27.0"


def is_meta_configured() -> bool:
    s = get_settings()
    return bool(s.meta_app_id and s.meta_app_secret)


def build_authorization_url(state: str) -> str:
    """
    Build the Facebook Login authorization URL.
    The user is redirected here to grant permissions.
    """
    settings = get_settings()
    params = {
        "client_id":     settings.meta_app_id,
        "redirect_uri":  settings.meta_redirect_uri,
        "scope":         ",".join(_FACEBOOK_SCOPES),
        "response_type": "code",
        "state":         state,
    }
    return f"https://www.facebook.com/v27.0/dialog/oauth?{urlencode(params)}"


def exchange_code_for_token(code: str) -> dict:
    """
    Exchange the authorization code for a short-lived access token.
    Returns the token response dict from Meta.
    Raises httpx.HTTPError on failure.
    """
    settings = get_settings()
    resp = httpx.get(
        f"{_GRAPH_BASE}/oauth/access_token",
        params={
            "client_id":     settings.meta_app_id,
            "client_secret": settings.meta_app_secret,
            "redirect_uri":  settings.meta_redirect_uri,
            "code":          code,
        },
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def exchange_for_long_lived_token(short_lived_token: str) -> dict:
    """
    Exchange a short-lived user token for a long-lived token (~60 days).
    Returns { access_token, token_type, expires_in }.
    """
    settings = get_settings()
    resp = httpx.get(
        f"{_GRAPH_BASE}/oauth/access_token",
        params={
            "grant_type":        "fb_exchange_token",
            "client_id":         settings.meta_app_id,
            "client_secret":     settings.meta_app_secret,
            "fb_exchange_token": short_lived_token,
        },
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()


def get_user_pages(user_token: str) -> list[dict]:
    """
    Fetch the list of Facebook Pages the user manages.
    Returns list of { id, name, access_token, instagram_business_account }.
    """
    resp = httpx.get(
        f"{_GRAPH_BASE}/me/accounts",
        params={
            "fields":       (
                "id,name,access_token,"
                "instagram_business_account{id,name,username,profile_picture_url}"
            ),
            "access_token": user_token,
        },
        timeout=15,
    )
    resp.raise_for_status()
    data = resp.json()
    return data.get("data", [])


def get_instagram_account(page_id: str, user_token: str, page_token: str) -> Optional[dict]:
    """
    Get the Instagram Professional Account linked to a Facebook Page.
    Query instagram_business_account with the User token (required by Meta),
    then query Page-settings account fields with the Page token.
    Returns { id, name, username, profile_picture_url } or None. Meta exposes
    linked accounts through the Page's business-conversion, Page-settings, or
    page-backed Instagram fields.
    """
    user_resp = httpx.get(
        f"{_GRAPH_BASE}/{page_id}",
        params={
            "fields":       "instagram_business_account{id,name,username,profile_picture_url}",
            "access_token": user_token,
        },
        timeout=15,
    )
    user_resp.raise_for_status()
    user_data = user_resp.json()
    instagram_account = user_data.get("instagram_business_account")
    if instagram_account:
        return instagram_account

    page_resp = httpx.get(
        f"{_GRAPH_BASE}/{page_id}",
        params={
            "fields":       (
                "connected_instagram_account{id,name,username,profile_picture_url},"
                "connected_page_backed_instagram_account{id,name,username,profile_picture_url}"
            ),
            "access_token": page_token,
        },
        timeout=15,
    )
    page_resp.raise_for_status()
    page_data = page_resp.json()
    return (
        page_data.get("connected_instagram_account")
        or page_data.get("connected_page_backed_instagram_account")
    )


def get_page_long_lived_token(page_id: str, user_long_lived_token: str) -> Optional[str]:
    """
    Get a Page access token using the long-lived user token.
    Page tokens for most pages never expire when generated from a long-lived user token.
    """
    pages = get_user_pages(user_long_lived_token)
    for page in pages:
        if page.get("id") == page_id:
            return page.get("access_token")
    return None


def calculate_token_expiry(expires_in_seconds: Optional[int]) -> Optional[datetime]:
    """Calculate absolute expiry datetime from expires_in seconds."""
    if not expires_in_seconds:
        return None
    return datetime.now(timezone.utc) + timedelta(seconds=expires_in_seconds)


def get_meta_user_info(user_token: str) -> dict:
    """Get basic info about the authenticated Meta user."""
    resp = httpx.get(
        f"{_GRAPH_BASE}/me",
        params={
            "fields":       "id,name,email",
            "access_token": user_token,
        },
        timeout=15,
    )
    resp.raise_for_status()
    return resp.json()
