"""
EngageBusiness — Auth API Routes

Endpoints:
  GET  /api/v1/auth/me          — returns current user info from token
  POST /api/v1/auth/verify      — verifies a JWT is still valid
  GET  /api/v1/auth/status      — public: reports whether auth is configured

Note: Supabase handles all actual auth operations (signUp, signIn, signOut,
password reset) on the client side via the JS SDK. These backend endpoints
are for server-side token verification and profile retrieval.
"""
import logging
from typing import Optional
from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, status, Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr

from app.core.security import get_current_user, CurrentUser
from app.core.database import get_supabase_admin, is_supabase_configured
from app.core.config import get_settings
from app.core.rate_limit import limiter

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])
auth_bearer = HTTPBearer(auto_error=False)


# ── Response models ───────────────────────────────────────────────────────────

class UserResponse(BaseModel):
    id:         str
    email:      Optional[str]
    full_name:  Optional[str] = None
    created_at: Optional[str] = None


class AuthStatusResponse(BaseModel):
    configured:  bool
    message:     str


class VerifyResponse(BaseModel):
    valid:    bool
    user_id:  str
    email:    Optional[str]


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get(
    "/status",
    response_model=AuthStatusResponse,
    summary="Check if authentication is configured",
)
@limiter.limit("30/minute")
async def auth_status(request: Request):
    """
    Public endpoint — returns whether Supabase credentials are configured.
    Frontend uses this to show a setup warning before credentials are added.
    """
    configured = is_supabase_configured()
    return AuthStatusResponse(
        configured=configured,
        message=(
            "Supabase authentication is configured."
            if configured
            else "Supabase credentials not configured. "
                 "Set SUPABASE_URL and SUPABASE_ANON_KEY in backend/.env"
        ),
    )


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get current authenticated user",
)
@limiter.limit("60/minute")
async def get_me(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(auth_bearer),
):
    """
    Returns the authenticated user's profile.
    Requires a valid Supabase JWT Bearer token.
    """
    current_user = await get_current_user(credentials)
    admin = get_supabase_admin()

    if admin:
        # Fetch the full profile from the database
        try:
            result = (
                admin.table("profiles")
                .select("id, email, full_name, created_at")
                .eq("id", current_user.id)
                .maybe_single()
                .execute()
            )
            if result.data:
                return UserResponse(**result.data)
        except Exception as e:
            logger.warning("Could not fetch profile for user %s (%s)", current_user.id, type(e).__name__)
            # Fall through to return token-derived data

    # Fallback: return data from the JWT itself
    return UserResponse(
        id=current_user.id,
        email=current_user.email,
        full_name=None,
        created_at=None,
    )


@router.post(
    "/verify",
    response_model=VerifyResponse,
    summary="Verify a JWT token",
)
@limiter.limit("30/minute")
async def verify_token(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(auth_bearer),
):
    """
    Verifies that the provided Bearer token is valid and not expired.
    Returns the user identity from the token.
    Used by other services to validate tokens without full DB lookups.
    """
    current_user = await get_current_user(credentials)
    return VerifyResponse(
        valid=True,
        user_id=current_user.id,
        email=current_user.email,
    )
