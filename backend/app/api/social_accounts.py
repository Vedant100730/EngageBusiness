"""
EngageBusiness — Social Accounts Management API Routes

Endpoints:
  GET    /api/v1/social-accounts              — list all connected accounts for the user's business
  GET    /api/v1/social-accounts/{id}         — get a single account
  DELETE /api/v1/social-accounts/{id}         — disconnect an account
  GET    /api/v1/social-accounts/status       — returns connection status summary
  POST   /api/v1/social-accounts/{id}/reconnect — trigger reconnection (redirects to OAuth initiate)

Security:
  - All endpoints require a valid JWT (AuthUser dependency).
  - Business is resolved from the authenticated user — never trusted from request body.
  - Tokens are NEVER included in any response from these endpoints.
"""

import logging
from fastapi import APIRouter, HTTPException
from typing import Optional

from app.core.security import AuthUser
from app.services.social_account import SocialAccountService
from app.services.business import BusinessService
from app.schemas.social_account import SocialAccountResponse
from app.services.oauth import meta as meta_oauth
from app.services.oauth import google as google_oauth

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/social-accounts", tags=["Social Accounts"])


def _get_business_or_404(owner_id: str) -> dict:
    """Resolve the user's business or raise 404."""
    business = BusinessService.get_by_owner(owner_id)
    if not business:
        raise HTTPException(
            status_code=404,
            detail="No business profile found. Complete onboarding first.",
        )
    return business


def _server_error(e: Exception):
    logger.error("Social account API operation failed (%s)", type(e).__name__)
    raise HTTPException(status_code=500, detail="A server error occurred.")


# ── List all connected accounts ───────────────────────────────────────────────
@router.get(
    "",
    response_model=list[SocialAccountResponse],
    summary="List all connected social accounts",
)
async def list_social_accounts(current_user: AuthUser):
    business = _get_business_or_404(current_user.id)
    try:
        accounts = SocialAccountService.list_by_owner(current_user.id, business["id"])
    except Exception as e:
        _server_error(e)
    return accounts


# ── Connection status summary ────────────────────────────────────────────────
@router.get(
    "/overview/status",
    summary="Get connection status summary for all platforms",
)
async def connection_status(current_user: AuthUser):
    """
    Returns whether each platform is connected and whether OAuth
    credentials are configured for each provider.
    Used by the frontend to display connection state without
    making separate calls per platform.
    """
    business = _get_business_or_404(current_user.id)
    try:
        accounts = SocialAccountService.list_by_owner(current_user.id, business["id"])
    except Exception as e:
        _server_error(e)

    # Build a platform → account mapping
    connected = {a["platform"]: a for a in accounts if a["status"] == "active"}
    expired   = {a["platform"]: a for a in accounts if a["status"] == "expired"}

    return {
        "instagram": {
            "connected":          "instagram" in connected,
            "expired":            "instagram" in expired,
            "credentials_set":    meta_oauth.is_meta_configured(),
            "account":            connected.get("instagram"),
        },
        "facebook": {
            "connected":          "facebook" in connected,
            "expired":            "facebook" in expired,
            "credentials_set":    meta_oauth.is_meta_configured(),
            "account":            connected.get("facebook"),
        },
        "youtube": {
            "connected":          "youtube" in connected,
            "expired":            "youtube" in expired,
            "credentials_set":    google_oauth.is_google_configured(),
            "account":            connected.get("youtube"),
        },
    }


# ── Get single account ────────────────────────────────────────────────────────
@router.get(
    "/{account_id}",
    response_model=SocialAccountResponse,
    summary="Get a single connected account",
)
async def get_social_account(account_id: str, current_user: AuthUser):
    try:
        account = SocialAccountService.get_by_id(account_id, current_user.id)
    except Exception as e:
        _server_error(e)
    if not account:
        raise HTTPException(status_code=404, detail="Social account not found.")
    return account


# ── Disconnect account ────────────────────────────────────────────────────────
@router.delete(
    "/{account_id}",
    status_code=204,
    summary="Disconnect a social account",
)
async def disconnect_social_account(account_id: str, current_user: AuthUser):
    """
    Soft-disconnects the account: clears stored tokens and sets status=disconnected.
    Does not revoke the token at the platform level (user can do that in platform settings).
    """
    # Verify the account belongs to this user before disconnecting
    try:
        account = SocialAccountService.get_by_id(account_id, current_user.id)
    except Exception as e:
        _server_error(e)

    if not account:
        raise HTTPException(status_code=404, detail="Social account not found.")

    try:
        SocialAccountService.disconnect(account_id, current_user.id)
    except Exception as e:
        _server_error(e)
