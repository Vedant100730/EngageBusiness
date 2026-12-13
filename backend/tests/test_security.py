"""
Tests for app.core.security — JWT verification.

Covers:
  - Valid ES256 token (mocked JWKS)
  - Invalid ES256 signature
  - Expired ES256 token
  - Wrong issuer (passes — we don't enforce issuer, Supabase owns it)
  - Unsupported algorithm
  - Unknown kid (not in JWKS)
  - Missing subject claim
  - JWKS endpoint failure (stale cache fallback)
  - Valid HS256 legacy token
  - Invalid HS256 signature
  - get_current_user raises 401 with no credentials
  - get_optional_user returns None with no credentials
  - get_optional_user returns None on invalid token
"""

import base64
import json
import time
import pytest
from datetime import datetime, timezone, timedelta
from unittest.mock import patch, MagicMock
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.backends import default_backend

import jwt as pyjwt
from jose import jwt as jose_jwt

# ── Key generation ────────────────────────────────────────────────────────────
PRIVATE_KEY  = ec.generate_private_key(ec.SECP256R1(), default_backend())
PUBLIC_KEY   = PRIVATE_KEY.public_key()
TEST_KID     = "test-kid-abc123"

WRONG_PRIVATE_KEY = ec.generate_private_key(ec.SECP256R1(), default_backend())

HS256_SECRET = b"test-hs256-secret-at-least-32-bytes-long!!"

# ── JWK helpers ───────────────────────────────────────────────────────────────
def _make_jwk(public_key, kid: str) -> dict:
    """Create a minimal JWK dict from an EC public key."""
    jwk_str = pyjwt.algorithms.ECAlgorithm.to_jwk(public_key)
    jwk = json.loads(jwk_str)
    jwk["kid"] = kid
    jwk["alg"] = "ES256"
    jwk["use"] = "sig"
    return jwk

TEST_JWK  = _make_jwk(PUBLIC_KEY, TEST_KID)
TEST_JWKS = {TEST_KID: TEST_JWK}

# ── Token factories ───────────────────────────────────────────────────────────
def _es256_token(
    sub:     str   = "user-uuid-123",
    email:   str   = "test@example.com",
    exp_delta: int = 3600,
    kid:     str   = TEST_KID,
    private_key    = None,
) -> str:
    pk = private_key or PRIVATE_KEY
    now = datetime.now(timezone.utc)
    payload = {
        "sub":   sub,
        "email": email,
        "role":  "authenticated",
        "iat":   int(now.timestamp()),
        "exp":   int((now + timedelta(seconds=exp_delta)).timestamp()),
        "iss":   "https://rllcbyrjbmtvxejnqubj.supabase.co/auth/v1",
    }
    return pyjwt.encode(payload, pk, algorithm="ES256", headers={"kid": kid})


def _hs256_token(
    sub:       str = "user-hs256",
    email:     str = "legacy@example.com",
    exp_delta: int = 3600,
    secret:    bytes = HS256_SECRET,
) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub":   sub,
        "email": email,
        "role":  "authenticated",
        "iat":   int(now.timestamp()),
        "exp":   int((now + timedelta(seconds=exp_delta)).timestamp()),
    }
    return jose_jwt.encode(payload, secret, algorithm="HS256")


# ── Patch helpers ─────────────────────────────────────────────────────────────
def _patch_jwks(keys: dict = None):
    """Patch the JWKS cache to use test keys."""
    from app.core import security
    keys = keys if keys is not None else TEST_JWKS
    security._jwks_cache.keys       = keys
    security._jwks_cache.fetched_at = time.monotonic()


def _patch_settings(jwt_secret: str = ""):
    """Patch settings for HS256 path."""
    mock = MagicMock()
    mock.supabase_url        = "https://rllcbyrjbmtvxejnqubj.supabase.co"
    mock.supabase_jwt_secret = jwt_secret
    return patch("app.core.security.get_settings", return_value=mock)


# ═════════════════════════════════════════════════════════════════════════════
# ES256 tests
# ═════════════════════════════════════════════════════════════════════════════

def test_es256_valid_token():
    """Valid ES256 token signed with our test key should decode successfully."""
    _patch_jwks()
    from app.core.security import _decode_supabase_jwt
    token = _es256_token(sub="abc-123", email="ok@test.com")
    result = _decode_supabase_jwt(token)
    assert result.sub   == "abc-123"
    assert result.email == "ok@test.com"
    assert result.role  == "authenticated"


def test_es256_invalid_signature():
    """Token signed with a different private key must be rejected."""
    _patch_jwks()
    from app.core.security import _decode_supabase_jwt
    token = _es256_token(private_key=WRONG_PRIVATE_KEY)
    with pytest.raises(HTTPException) as exc_info:
        _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401


def test_es256_expired_token():
    """Expired ES256 token must be rejected."""
    _patch_jwks()
    from app.core.security import _decode_supabase_jwt
    token = _es256_token(exp_delta=-60)   # expired 60 seconds ago
    with pytest.raises(HTTPException) as exc_info:
        _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401
    assert "expired" in exc_info.value.detail.lower()


def test_es256_unknown_kid():
    """Token with a kid not present in JWKS must be rejected."""
    _patch_jwks()
    from app.core import security
    from app.core.security import _decode_supabase_jwt

    # Patch fetch to return empty keys so force_refresh also fails
    with patch.object(security, "_fetch_jwks", return_value={}):
        token = _es256_token(kid="unknown-kid-xyz")
        with pytest.raises(HTTPException) as exc_info:
            _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401
    assert "unknown signing key" in exc_info.value.detail.lower()


def test_es256_missing_kid():
    """ES256 token without a kid header must be rejected."""
    from app.core.security import _decode_supabase_jwt
    # Manually forge a token without kid header
    now = datetime.now(timezone.utc)
    payload = {"sub": "u1", "exp": int((now + timedelta(hours=1)).timestamp())}
    token = pyjwt.encode(payload, PRIVATE_KEY, algorithm="ES256")
    # token has no kid in header
    with pytest.raises(HTTPException) as exc_info:
        _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401


def test_es256_missing_sub():
    """ES256 token with no sub claim must be rejected even if signature is valid."""
    _patch_jwks()
    from app.core.security import _decode_supabase_jwt
    now = datetime.now(timezone.utc)
    payload = {
        "email": "nosub@test.com",
        "exp":   int((now + timedelta(hours=1)).timestamp()),
        "iat":   int(now.timestamp()),
    }
    token = pyjwt.encode(payload, PRIVATE_KEY, algorithm="ES256", headers={"kid": TEST_KID})
    with pytest.raises(HTTPException) as exc_info:
        _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401
    assert "subject" in exc_info.value.detail.lower()


def test_unsupported_algorithm():
    """Token using RS256 or any other non-allowed algorithm must be rejected."""
    from app.core.security import _decode_supabase_jwt
    # Forge a header claiming RS256
    header = base64.urlsafe_b64encode(b'{"alg":"RS256","typ":"JWT"}').rstrip(b"=").decode()
    fake_token = f"{header}.cGF5bG9hZA.c2lnbmF0dXJl"
    with pytest.raises(HTTPException) as exc_info:
        _decode_supabase_jwt(fake_token)
    assert exc_info.value.status_code == 401
    assert "unsupported" in exc_info.value.detail.lower()


def test_malformed_token():
    """A completely malformed string must be rejected cleanly."""
    from app.core.security import _decode_supabase_jwt
    with pytest.raises(HTTPException) as exc_info:
        _decode_supabase_jwt("not.a.valid.jwt.at.all")
    assert exc_info.value.status_code == 401


def test_jwks_endpoint_failure_uses_stale_cache():
    """If JWKS endpoint is down but we have a stale cache, we still verify."""
    from app.core import security
    from app.core.security import _decode_supabase_jwt

    # Pre-populate cache with valid keys but mark it as stale
    security._jwks_cache.keys       = TEST_JWKS
    security._jwks_cache.fetched_at = 0.0   # force a refresh attempt

    # Make the fetch fail
    with patch.object(security, "_fetch_jwks", side_effect=Exception("network error")):
        token = _es256_token()
        result = _decode_supabase_jwt(token)   # should succeed using stale cache
    assert result.sub == "user-uuid-123"


def test_jwks_no_cache_and_endpoint_failure():
    """If JWKS endpoint is down AND cache is empty, return 401."""
    from app.core import security
    from app.core.security import _decode_supabase_jwt

    security._jwks_cache.keys       = {}
    security._jwks_cache.fetched_at = 0.0

    with patch.object(security, "_fetch_jwks", side_effect=Exception("network error")):
        token = _es256_token()
        with pytest.raises(HTTPException) as exc_info:
            _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401


# ═════════════════════════════════════════════════════════════════════════════
# HS256 legacy tests
# ═════════════════════════════════════════════════════════════════════════════

def test_hs256_valid_token():
    """Valid HS256 legacy token with correct secret should decode."""
    secret_b64 = base64.b64encode(HS256_SECRET).decode()
    with _patch_settings(jwt_secret=secret_b64):
        from app.core.security import _decode_supabase_jwt
        token = _hs256_token(sub="legacy-user", secret=HS256_SECRET)
        result = _decode_supabase_jwt(token)
    assert result.sub   == "legacy-user"
    assert result.email == "legacy@example.com"


def test_hs256_invalid_signature():
    """HS256 token signed with wrong secret must be rejected."""
    secret_b64 = base64.b64encode(HS256_SECRET).decode()
    with _patch_settings(jwt_secret=secret_b64):
        from app.core.security import _decode_supabase_jwt
        token = _hs256_token(secret=b"completely-wrong-secret-that-is-32bytes!")
        with pytest.raises(HTTPException) as exc_info:
            _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401


def test_hs256_no_secret_configured():
    """HS256 token when SUPABASE_JWT_SECRET is unset must return 401."""
    with _patch_settings(jwt_secret=""):
        from app.core.security import _decode_supabase_jwt
        token = _hs256_token(secret=HS256_SECRET)
        with pytest.raises(HTTPException) as exc_info:
            _decode_supabase_jwt(token)
    assert exc_info.value.status_code == 401


# ═════════════════════════════════════════════════════════════════════════════
# FastAPI dependency tests
# ═════════════════════════════════════════════════════════════════════════════

@pytest.mark.asyncio
async def test_get_current_user_no_credentials():
    """get_current_user raises 401 when no Authorization header is provided."""
    from app.core.security import get_current_user
    with pytest.raises(HTTPException) as exc_info:
        await get_current_user(None)
    assert exc_info.value.status_code == 401
    assert exc_info.value.detail == "Authentication required."


@pytest.mark.asyncio
async def test_get_current_user_valid():
    """get_current_user returns CurrentUser for a valid ES256 token."""
    _patch_jwks()
    from app.core.security import get_current_user
    token = _es256_token(sub="user-dep-test", email="dep@test.com")
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    user = await get_current_user(creds)
    assert user.id    == "user-dep-test"
    assert user.email == "dep@test.com"


@pytest.mark.asyncio
async def test_get_optional_user_no_credentials():
    """get_optional_user returns None when no credentials provided."""
    from app.core.security import get_optional_user
    result = await get_optional_user(None)
    assert result is None


@pytest.mark.asyncio
async def test_get_optional_user_invalid_token():
    """get_optional_user returns None on invalid token (does not raise)."""
    from app.core.security import get_optional_user
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials="garbage.token.here")
    result = await get_optional_user(creds)
    assert result is None


@pytest.mark.asyncio
async def test_get_optional_user_valid():
    """get_optional_user returns CurrentUser for a valid token."""
    _patch_jwks()
    from app.core.security import get_optional_user
    token = _es256_token(sub="opt-user")
    creds = HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    user = await get_optional_user(creds)
    assert user is not None
    assert user.id == "opt-user"
