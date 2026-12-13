"""
EngageBusiness — Meta OAuth API Routes (Instagram + Facebook)

Endpoints:
  GET  /api/v1/oauth/meta/initiate   — returns authorization URL + state
  GET  /api/v1/oauth/meta/callback   — handles redirect from Meta, stores account
  GET  /api/v1/oauth/meta/status     — reports whether Meta credentials are configured

OAuth flow:
  1. Frontend calls GET /initiate → receives { authorization_url, state }
  2. Frontend stores state in sessionStorage, redirects user to authorization_url
  3. Meta redirects to REDIRECT_URI with ?code=...&state=...
  4. Backend validates state, exchanges code for token, stores encrypted account
  5. Frontend is redirected to /dashboard/social-accounts with ?connected=meta
"""

import logging
from fastapi import APIRouter, HTTPException, Query
from fastapi.responses import RedirectResponse

from app.core.security import AuthUser
from app.core.config import get_settings
from app.services.oauth.state import generate_state, consume_state
from app.services.oauth import meta as meta_oauth
from app.services.social_account import SocialAccountService
from app.services.business import BusinessService
from app.schemas.social_account import OAuthInitResponse, SocialAccountCreate

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/oauth/meta", tags=["OAuth — Meta"])

# After callback, redirect the browser here
_FRONTEND_SUCCESS = "/dashboard/social-accounts?connected=meta"
_FRONTEND_ERROR   = "/dashboard/social-accounts?error=meta_oauth_failed"


@router.get("/status", summary="Check if Meta credentials are configured")
async def meta_status():
    return {
        "configured": meta_oauth.is_meta_configured(),
        "message": (
            "Meta credentials are configured."
            if meta_oauth.is_meta_configured()
            else "Set META_APP_ID and META_APP_SECRET in backend/.env"
        ),
    }


@router.get("/initiate", response_model=OAuthInitResponse, summary="Start Meta OAuth flow")
async def meta_initiate(current_user: AuthUser):
    """
    Returns the Meta authorization URL and a CSRF state token.
    Frontend must store the state in sessionStorage before redirecting the user.
    """
    if not meta_oauth.is_meta_configured():
        raise HTTPException(
            status_code=503,
            detail="Meta OAuth is not configured. Set META_APP_ID and META_APP_SECRET in backend/.env.",
        )

    # Require business to exist before connecting a social account
    business = BusinessService.get_by_owner(current_user.id)
    if not business:
        raise HTTPException(status_code=400, detail="Complete business onboarding before connecting social accounts.")

    state = generate_state(
        user_id=current_user.id,
        business_id=business["id"],
        platform="meta",
    )
    auth_url = meta_oauth.build_authorization_url(state)
    return OAuthInitResponse(authorization_url=auth_url, state=state)


@router.get("/callback", summary="Handle Meta OAuth callback")
async def meta_callback(
    code:  str = Query(None),
    state: str = Query(None),
    error: str = Query(None),
    error_description: str = Query(None),
):
    """
    Meta redirects here after the user grants (or denies) permissions.
    Validates state, exchanges code for tokens, stores the account, then
    redirects the browser back to the frontend dashboard.
    """
    settings = get_settings()
    frontend_base = settings.cors_origins.split(",")[0].strip()

    # User denied access
    if error:
        logger.warning("Meta OAuth denied (%s)", error[:80])
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason={error}")

    if not code or not state:
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=missing_params")

    # Validate CSRF state
    state_entry = consume_state(state)
    if not state_entry:
        logger.warning("Meta OAuth: invalid or expired state token")
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=invalid_state")

    try:
        # Exchange code for short-lived token
        token_data = meta_oauth.exchange_code_for_token(code)
        short_token = token_data.get("access_token")
        if not short_token:
            raise ValueError("No access_token in Meta token response")

        # Exchange for long-lived token (~60 days)
        long_token_data = meta_oauth.exchange_for_long_lived_token(short_token)
        long_token  = long_token_data.get("access_token", short_token)
        expires_in  = long_token_data.get("expires_in")
        expires_at  = meta_oauth.calculate_token_expiry(expires_in)

        # Get user's managed pages
        pages = meta_oauth.get_user_pages(long_token)
        if not pages:
            logger.warning("Meta OAuth: user has no managed pages")
            return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=no_pages")

        # Use the first page (we'll add page selection UI in a later phase)
        page = pages[0]
        page_id    = page.get("id")
        page_name  = page.get("name")
        page_token = page.get("access_token", long_token)

        # Get user info for account name
        user_info = meta_oauth.get_meta_user_info(long_token)

        # /me/accounts already requests instagram_business_account for each
        # Page. Prefer that result so we don't discard an account Meta returned
        # and then depend on a second, potentially differently-authorized read.
        ig_account = page.get("instagram_business_account") or meta_oauth.get_instagram_account(
            page_id, long_token, page_token
        )

        if ig_account:
            # Store Instagram account
            account_data = SocialAccountCreate(
                platform=            "instagram",
                platform_account_id= ig_account["id"],
                account_name=        ig_account.get("name") or page_name,
                account_username=    ig_account.get("username"),
                account_avatar_url=  ig_account.get("profile_picture_url"),
                access_token=        page_token,
                token_expires_at=    expires_at,
                page_id=             page_id,
                page_name=           page_name,
                scope=               ",".join(meta_oauth._FACEBOOK_SCOPES),
            )
            SocialAccountService.upsert(state_entry.user_id, state_entry.business_id, account_data)
        else:
            logger.warning(
                "Meta OAuth: no Instagram professional account was returned for Page %s",
                page_id,
            )

        # Always store the Facebook Page account
        fb_account_data = SocialAccountCreate(
            platform=            "facebook",
            platform_account_id= page_id,
            account_name=        page_name,
            account_username=    None,
            account_avatar_url=  None,
            access_token=        page_token,
            token_expires_at=    expires_at,
            page_id=             page_id,
            page_name=           page_name,
            scope=               ",".join(meta_oauth._FACEBOOK_SCOPES),
        )
        SocialAccountService.upsert(state_entry.user_id, state_entry.business_id, fb_account_data)

        logger.info(
            "Meta OAuth success: user=%s page=%s ig=%s",
            state_entry.user_id, page_id, ig_account.get("id") if ig_account else "none"
        )
        instagram_status = "&instagram=not_found" if not ig_account else ""
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_SUCCESS}{instagram_status}")

    except Exception as e:
        logger.error("Meta OAuth callback failed (%s)", type(e).__name__)
        return RedirectResponse(url=f"{frontend_base}{_FRONTEND_ERROR}&reason=server_error")
