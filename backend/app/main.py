"""
EngageBusiness — FastAPI Application Entry Point
Phase 11: Business insights, analytics, and notifications routes mounted.
"""
import logging
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.trustedhost import TrustedHostMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.core.config import get_settings
from app.core.http_security import is_json_content_type, requires_json_content_type
from app.core.rate_limit import limiter
from app.core.database import is_supabase_configured
from app.services.encryption import is_encryption_configured
from app.services.oauth.meta import is_meta_configured
from app.services.oauth.google import is_google_configured

# ── Router imports ────────────────────────────────────────────────────────────
from app.api import auth            as auth_router
from app.api import businesses      as businesses_router
from app.api import social_accounts as social_accounts_router
from app.api import oauth_meta      as oauth_meta_router
from app.api import oauth_google    as oauth_google_router
from app.api import comments        as comments_router
from app.api import ai              as ai_router
from app.api import insights        as insights_router
from app.api import analytics       as analytics_router
from app.api import notifications   as notifications_router

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger("engagebusiness")

settings = get_settings()


# ── Lifespan ──────────────────────────────────────────────────────────────────
@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.app_name} v{settings.app_version}")
    logger.info(f"Environment  : {settings.environment}")
    logger.info(f"Debug mode   : {settings.debug}")
    logger.info(f"Demo mode    : {settings.demo_mode}")
    logger.info(f"CORS origins : {settings.allowed_origins}")
    logger.info(f"Supabase     : {'configured' if is_supabase_configured()      else 'NOT configured'}")
    logger.info(f"Encryption   : {'configured' if is_encryption_configured()    else 'NOT configured — set ENCRYPTION_KEY'}")
    logger.info(f"Meta OAuth   : {'configured' if is_meta_configured()          else 'not configured (Phase 4 optional)'}")
    logger.info(f"Google OAuth : {'configured' if is_google_configured()        else 'not configured (Phase 4 optional)'}")
    yield
    logger.info("Shutting down EngageBusiness API")


# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "EngageBusiness API — AI-powered social media management backend. "
        "Manages social account connections, comment retrieval, AI analysis, "
        "reply generation, and business insights."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
    lifespan=lifespan,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)


# ── Middleware ────────────────────────────────────────────────────────────────
@app.middleware("http")
async def validate_api_content_type(request, call_next):
    if requires_json_content_type(request.method, request.url.path) and not is_json_content_type(
        request.headers.get("content-type")
    ):
        return JSONResponse(
            status_code=415,
            content={"detail": "Content-Type must be application/json."},
        )
    return await call_next(request)


if settings.environment == "production":
    app.add_middleware(
        TrustedHostMiddleware,
        allowed_hosts=settings.allowed_hosts,
    )

    @app.middleware("http")
    async def add_production_security_headers(request, call_next):
        response = await call_next(request)
        response.headers.setdefault(
            "Strict-Transport-Security",
            "max-age=31536000; includeSubDomains",
        )
        return response


# ── System endpoints ──────────────────────────────────────────────────────────
@app.get("/health", tags=["System"], summary="Health check")
async def health_check():
    return {
        "status":      "ok",
        "service":     settings.app_name,
        "version":     settings.app_version,
        "environment": settings.environment,
        "demo_mode":   settings.demo_mode,
        "timestamp":   datetime.now(timezone.utc).isoformat(),
        "integrations": {
            "supabase":   is_supabase_configured(),
            "encryption": is_encryption_configured(),
            "meta_oauth": is_meta_configured(),
            "google_oauth": is_google_configured(),
        },
    }


@app.get("/api/v1", tags=["System"], summary="API root")
async def api_root():
    return {
        "api":     "EngageBusiness",
        "version": "v1",
        "phase":   "11 — Business Insights, Analytics & Notifications",
        "endpoints": {
            "health":          "/health",
            "docs":            "/docs",
            # Auth
            "auth_status":     "/api/v1/auth/status",
            "auth_me":         "/api/v1/auth/me",
            "auth_verify":     "/api/v1/auth/verify",
            # Business
            "businesses_me":   "/api/v1/businesses/me",
            "businesses":      "/api/v1/businesses",
            # Social accounts
            "social_accounts": "/api/v1/social-accounts",
            "social_status":   "/api/v1/social-accounts/overview/status",
            # OAuth
            "oauth_meta":      "/api/v1/oauth/meta/initiate",
            "oauth_google":    "/api/v1/oauth/google/initiate",
            "comments":        "/api/v1/comments",
            "ai_status":       "/api/v1/ai/status",
            "ai_analyse":      "/api/v1/ai/analyse/{comment_id}",
            "ai_batch":        "/api/v1/ai/analyse/batch",
            "ai_result":       "/api/v1/ai/analysis/{comment_id}",
            "insights":        "/api/v1/insights",
            "analytics":       "/api/v1/analytics/dashboard",
            "notifications":   "/api/v1/notifications",
        },
    }


# ── Mount routers ─────────────────────────────────────────────────────────────
app.include_router(auth_router.router)
app.include_router(businesses_router.router)
app.include_router(social_accounts_router.router)
app.include_router(oauth_meta_router.router)
app.include_router(oauth_google_router.router)
app.include_router(comments_router.router)
app.include_router(ai_router.router)
app.include_router(insights_router.router)
app.include_router(analytics_router.router)
app.include_router(notifications_router.router)


# ── Global exception handler ──────────────────────────────────────────────────
@app.exception_handler(Exception)
async def global_exception_handler(request, exc):
    logger.error(
        "Unhandled exception on %s %s (%s)",
        request.method,
        request.url.path,
        type(exc).__name__,
    )
    return JSONResponse(
        status_code=500,
        content={
            "error":   "internal_server_error",
            "message": "An unexpected error occurred. Please try again.",
        },
    )


# Wrap the completed app outside Starlette's ServerErrorMiddleware so CORS
# headers are included even when the global handler returns an unhandled 500.
fastapi_app = app
app = CORSMiddleware(
    fastapi_app,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)
# SlowAPI reads app.state from the ASGI scope; preserve FastAPI state on the
# outer CORS wrapper so limits continue to work for the wrapped application.
app.state = fastapi_app.state
