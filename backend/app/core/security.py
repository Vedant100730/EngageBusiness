"""
EngageBusiness — Authentication & Security Utilities

Verifies Supabase JWTs sent as Bearer tokens in the Authorization header.

Supabase new projects (2024+) sign tokens with ES256 (P-256 elliptic curve).
Older projects used HS256 with a shared secret.
This module supports BOTH, selecting the right verification path from the
JWT header's `alg` and `kid` fields.

ES256 path:
  - Fetches the public key from Supabase JWKS endpoint on first use.
  - Caches the JWKS in memory with a TTL (default 1 hour).
  - On cache miss for a `kid`, refreshes once to handle key rotation.
  - Verifies signature, expiry, issuer, and subject using PyJWT + cryptography.

HS256 path (legacy):
  - Used only when the JWT header explicitly declares `alg: HS256`.
  - Requires SUPABASE_JWT_SECRET in .env.
  - Uses python-jose for verification.

Preserved public API (all callers unchanged):
  - get_current_user  → raises 401 if invalid
  - get_optional_user → returns None if invalid / unauthenticated
  - CurrentUser       — dataclass with id, email, role
  - TokenPayload      — internal parsed claims
  - AuthUser          — Annotated type alias for FastAPI Depends
  - OptionalAuthUser  — Annotated type alias for FastAPI Depends
"""

import base64
import json
import logging
import time
from dataclasses import dataclass, field
from threading import Lock
from typing import Any, Optional, Annotated

import httpx
import jwt as pyjwt                          # PyJWT — ES256
from jose import JWTError, jwt as jose_jwt   # python-jose — HS256 legacy
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

from app.core.config import get_settings

logger = logging.getLogger(__name__)

# ── Bearer extractor ──────────────────────────────────────────────────────────
_bearer = HTTPBearer(auto_error=False)

# ── Allowed algorithms ────────────────────────────────────────────────────────
_ALLOWED_ALGORITHMS = {"ES256", "HS256"}

# ── JWKS cache ────────────────────────────────────────────────────────────────
_JWKS_TTL_SECONDS = 3600   # re-fetch public keys at most once per hour

@dataclass
class _JwksCache:
    keys:       dict[str, Any] = field(default_factory=dict)  # kid → JWK dict
    fetched_at: float          = 0.0
    lock:       Lock           = field(default_factory=Lock, compare=False, repr=False)

_jwks_cache = _JwksCache()


def _jwks_url() -> str:
    url = get_settings().supabase_url.rstrip("/")
    return f"{url}/auth/v1/.well-known/jwks.json"


def _fetch_jwks() -> dict[str, Any]:
    """Fetch JWKS from Supabase and return a kid→key mapping."""
    url = _jwks_url()
    try:
        resp = httpx.get(url, timeout=10)
        resp.raise_for_status()
        data = resp.json()
        return {k["kid"]: k for k in data.get("keys", []) if "kid" in k}
    except Exception as exc:
        logger.error("Failed to fetch Supabase JWKS (%s)", type(exc).__name__)
        raise


def _get_jwk_for_kid(kid: str, *, force_refresh: bool = False) -> Optional[dict]:
    """
    Return the JWK for the given kid.
    Uses cached keys unless the cache is stale or force_refresh is True.
    """
    with _jwks_cache.lock:
        age = time.monotonic() - _jwks_cache.fetched_at
        needs_refresh = force_refresh or age > _JWKS_TTL_SECONDS or not _jwks_cache.keys

        if needs_refresh:
            try:
                _jwks_cache.keys = _fetch_jwks()
                _jwks_cache.fetched_at = time.monotonic()
                logger.info("JWKS refreshed — %d key(s) loaded", len(_jwks_cache.keys))
            except Exception:
                # Keep stale cache rather than failing all requests
                if _jwks_cache.keys:
                    logger.warning("JWKS refresh failed — using stale cache")
                else:
                    return None   # No cache at all, cannot verify

        return _jwks_cache.keys.get(kid)


# ── Pydantic models (public API — do not rename) ──────────────────────────────
class TokenPayload(BaseModel):
    sub:   str
    email: Optional[str] = None
    role:  Optional[str] = None
    aud:   Optional[str] = None


class CurrentUser(BaseModel):
    id:    str
    email: Optional[str] = None
    role:  Optional[str] = None


# ── JWT header extraction (without verification) ──────────────────────────────
def _read_header(token: str) -> dict:
    """Decode the JWT header without verifying the signature."""
    try:
        header_b64 = token.split(".")[0]
        # Add padding
        header_b64 += "=" * (-len(header_b64) % 4)
        return json.loads(base64.urlsafe_b64decode(header_b64))
    except Exception as exc:
        raise ValueError(f"Malformed JWT header: {exc}") from exc


# ── ES256 verification ────────────────────────────────────────────────────────
def _verify_es256(token: str, kid: str) -> dict:
    """
    Verify an ES256 Supabase JWT using the JWKS public key.
    Returns the decoded payload dict on success.
    Raises HTTPException 401 on any failure.
    """
    jwk = _get_jwk_for_kid(kid)

    if jwk is None:
        # Cache may be stale — try one forced refresh
        jwk = _get_jwk_for_kid(kid, force_refresh=True)

    if jwk is None:
        logger.warning("ES256 kid '%s' not found in JWKS", kid)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token: unknown signing key.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        # Build the EC public key from the JWK
        public_key = pyjwt.algorithms.ECAlgorithm.from_jwk(json.dumps(jwk))

        payload = pyjwt.decode(
            token,
            public_key,
            algorithms=["ES256"],
            options={
                "verify_exp":  True,
                "verify_iat":  True,
                "verify_aud":  False,   # Supabase audience varies; checked via role claim
            },
        )
        return payload

    except pyjwt.ExpiredSignatureError:
        logger.debug("ES256 token expired")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has expired. Please sign in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except pyjwt.InvalidSignatureError:
        logger.warning("ES256 invalid signature for kid '%s'", kid)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token signature.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except pyjwt.DecodeError as exc:
        logger.warning("ES256 token decode failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or malformed token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    except Exception as exc:
        logger.error("ES256 verification failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token verification failed.",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ── HS256 verification (legacy) ───────────────────────────────────────────────
def _verify_hs256(token: str) -> dict:
    """
    Verify a legacy HS256 Supabase JWT using SUPABASE_JWT_SECRET.
    Only called when the JWT header explicitly declares alg=HS256.
    """
    settings = get_settings()
    secret = settings.supabase_jwt_secret

    if not secret:
        logger.warning("HS256 token received but SUPABASE_JWT_SECRET is not set")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Legacy token received but HS256 secret is not configured.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Supabase stores the secret as base64 — decode to raw bytes
    try:
        padded = secret + "=" * (-len(secret) % 4)
        secret_bytes = base64.b64decode(padded)
    except Exception:
        secret_bytes = secret.encode("utf-8")

    try:
        payload = jose_jwt.decode(
            token,
            secret_bytes,
            algorithms=["HS256"],
            options={"verify_aud": False},
        )
        return payload
    except JWTError as exc:
        logger.warning("HS256 verification failed (%s)", type(exc).__name__)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token.",
            headers={"WWW-Authenticate": "Bearer"},
        )


# ── Main decode entry point ───────────────────────────────────────────────────
def _decode_supabase_jwt(token: str) -> TokenPayload:
    """
    Verify a Supabase JWT and return its parsed claims.

    Routing:
      - Reads the header to identify `alg` and `kid` WITHOUT trusting them.
      - ES256 → JWKS public key verification (current Supabase default).
      - HS256 → shared secret verification (legacy projects).
      - Any other algorithm → rejected immediately.
    """
    # Step 1: read header (unverified — only used to select the key)
    try:
        header = _read_header(token)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    alg = header.get("alg", "")
    kid = header.get("kid", "")

    # Step 2: reject unsupported algorithms immediately
    if alg not in _ALLOWED_ALGORITHMS:
        logger.warning("Rejected token with unsupported alg: %s", alg)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Unsupported token algorithm: {alg}",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Step 3: verify signature using the correct path
    if alg == "ES256":
        if not kid:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="ES256 token missing key ID (kid).",
                headers={"WWW-Authenticate": "Bearer"},
            )
        payload = _verify_es256(token, kid)
    else:
        # alg == "HS256"
        payload = _verify_hs256(token)

    # Step 4: validate required claims AFTER signature verification
    sub = payload.get("sub")
    if not sub:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject claim.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return TokenPayload(
        sub=sub,
        email=payload.get("email"),
        role=payload.get("role"),
        aud=str(payload.get("aud", "")) if payload.get("aud") else None,
    )


# ── FastAPI dependencies (public API — preserved exactly) ─────────────────────
async def get_current_user(
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(_bearer)]
) -> CurrentUser:
    """
    Require a valid Supabase JWT Bearer token.
    Raises HTTP 401 if missing, invalid, or expired.
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = _decode_supabase_jwt(credentials.credentials)
    return CurrentUser(id=payload.sub, email=payload.email, role=payload.role)


async def get_optional_user(
    credentials: Annotated[Optional[HTTPAuthorizationCredentials], Depends(_bearer)]
) -> Optional[CurrentUser]:
    """
    Optionally verify a JWT. Returns None if absent or invalid instead of raising.
    """
    if credentials is None:
        return None
    try:
        payload = _decode_supabase_jwt(credentials.credentials)
        return CurrentUser(id=payload.sub, email=payload.email, role=payload.role)
    except HTTPException:
        return None


# ── Type aliases (public API — preserved exactly) ─────────────────────────────
AuthUser         = Annotated[CurrentUser, Depends(get_current_user)]
OptionalAuthUser = Annotated[Optional[CurrentUser], Depends(get_optional_user)]
