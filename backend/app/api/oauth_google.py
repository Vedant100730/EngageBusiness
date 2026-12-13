"""
EngageBusiness — Google OAuth API Routes (YouTube)

Endpoints:
  GET  /api/v1/oauth/google/initiate   — returns authorization URL + state
  GET  /api/v1/oauth/google/callback   — handles redirect from Google, stores account
  GET  /api/v1/oauth/google/status     — reports whether Google credentials are configured

OAuth flow:
  1. Frontend calls GET /initiate → receives { authorization_url, state }
  2. Frontend stores state, redirects user to authorization_url
  3. Google redirects to REDIRECT_URI with ?code=...&state=...
  4. Backend validates state, exchanges code for tokens, fetches channel info, stores account
  5. Frontend is redirected to /dashboard/social-accounts?connected=youtube
"""

import logging
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse

from app.core.security import AuthUser
from app.core.config import get_settings
from app.services.oauth.state import generate_state, consume_state
from app.services.oauth import google as google_oauth
from app.services.social_account import SocialAccountService
from app.services.business import BusinessService
from app.schemas.social_account import OAuthInitResponse, SocialAccountCreate

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/oauth/google", tags=["OAuth — Google"])

_FRONTEND_SUCCESS = "/dashboard/social-accounts?connected=youtube"
_FRONTEND_ERROR   = "/dashboard/social-accounts?error=google_oauth_failed"


@router.get("/status", summary="Check if Google credentials are configured")
async def google_status():
    return {
        "configured": google_oauth.is_google_configured(),
        "message": (
            "Google credentials are configured."
            if google_oauth.is_google_configured()
            else "Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env"
        ),
    }


@router.get("/initiate", response_model=OAuthInitResponse, summary="Start Google OAuth flow")
async def google_initiate(current_user: AuthUser):
    """Returns the Google authorization URL and a CSRF state token."""
    if not google_oauth.is_google_configured():
        raise HTTPException(
            status_code=503,
            detail="Google OAuth is not configured. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in backend/.env.",
        )

    business = BusinessService.get_by_owner(current_user.id)
    if not business:
        raise HTTPException(status_code=400, detail="Complete business onboarding before connecting social accounts.")

    state = generate_state(
        user_id=current_user.id,
        business_id=business["id"],
        platform="youtube",
    )
    auth_url = google_oauth.build_authorization_url(state)
    return OAuthInitResponse(authorization_url=auth_url, state=state)


@router.get("/callback", summary="Handle Google OAuth callback")
async def google_callback(
    code:  str = Query(None),
    state: str = Query(None),
    error: str = Query(None),
):
    """
    Google redirects here after the user grants permissions.
    Validates state, exchanges code for tokens, stores the YouTube channel.
    """
    settings = get_settings()
    frontend_base = settings.cors_origins.split(",")[0].strip()

    if error:
        logger.warning("Google OAuth denied (%s)", error[:80])
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason={error}")

    if not code or not state:
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=missing_params")

    state_entry = consume_state(state)
    if not state_entry:
        logger.warning("Google OAuth: invalid or expired state token")
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=invalid_state")

    try:
        # Exchange code for access + refresh tokens
        token_data    = google_oauth.exchange_code_for_tokens(code)
        access_token  = token_data.get("access_token")
        refresh_token = token_data.get("refresh_token")  # Only present on first auth
        expires_in    = token_data.get("expires_in")
        expires_at    = google_oauth.calculate_token_expiry(expires_in)

        if not access_token:
            raise ValueError("No access_token in Google token response")

        # Get YouTube channel info
        channel = google_oauth.get_channel_info(access_token)
        if not channel:
            logger.warning("Google OAuth: user has no YouTube channel")
            return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=no_channel")

        # Get Google account info for display name
        user_info = google_oauth.get_user_info(access_token)

        account_data = SocialAccountCreate(
            platform=            "youtube",
            platform_account_id= channel["id"],
            account_name=        channel.get("title") or user_info.get("name"),
            account_username=    None,
            account_avatar_url=  channel.get("thumbnail_url") or user_info.get("picture"),
            access_token=        access_token,
            refresh_token=       refresh_token,
            token_expires_at=    expires_at,
            page_id=             None,
            page_name=           None,
            scope=               token_data.get("scope"),
        )

        SocialAccountService.upsert(state_entry.user_id, state_entry.business_id, account_data)

        logger.info(
            "Google OAuth success: user=%s channel=%s",
            state_entry.user_id, channel["id"]
        )
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_SUCCESS}")

    except Exception as e:
        logger.error("Google OAuth callback failed (%s)", type(e).__name__)
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=server_error")
