# EngageBusiness — Testing Guide

> Verified test results — December 2026

---

## Automated Tests

### Backend — Security / JWT

**File:** `backend/tests/test_security.py`  
**Run command:**
```bash
cd backend
venv\Scripts\activate      # Windows
# or: source venv/bin/activate  (Linux/Mac)
python -m pytest tests/test_security.py -v --asyncio-mode=auto
```

**Last run result: 18/18 PASSED**

| Test | Description | Result |
|---|---|---|
| `test_es256_valid_token` | Valid ES256 token decodes with correct claims | ✅ PASSED |
| `test_es256_invalid_signature` | Token signed with wrong key → 401 | ✅ PASSED |
| `test_es256_expired_token` | Expired token → 401 with "expired" in detail | ✅ PASSED |
| `test_es256_unknown_kid` | Unknown key ID, fetch returns empty → 401 | ✅ PASSED |
| `test_es256_missing_kid` | ES256 token without kid header → 401 | ✅ PASSED |
| `test_es256_missing_sub` | Valid signature but no `sub` claim → 401 | ✅ PASSED |
| `test_unsupported_algorithm` | RS256 header → 401 "unsupported" | ✅ PASSED |
| `test_malformed_token` | Garbage string → 401 | ✅ PASSED |
| `test_jwks_endpoint_failure_uses_stale_cache` | JWKS down but cache present → succeeds | ✅ PASSED |
| `test_jwks_no_cache_and_endpoint_failure` | JWKS down AND no cache → 401 | ✅ PASSED |
| `test_hs256_valid_token` | Legacy HS256 token with correct secret → decodes | ✅ PASSED |
| `test_hs256_invalid_signature` | HS256 wrong secret → 401 | ✅ PASSED |
| `test_hs256_no_secret_configured` | HS256 with no secret in .env → 401 | ✅ PASSED |
| `test_get_current_user_no_credentials` | No header → 401 "Authentication required" | ✅ PASSED |
| `test_get_current_user_valid` | Valid token → CurrentUser returned | ✅ PASSED |
| `test_get_optional_user_no_credentials` | No header → returns None (no raise) | ✅ PASSED |
| `test_get_optional_user_invalid_token` | Bad token → returns None (no raise) | ✅ PASSED |
| `test_get_optional_user_valid` | Valid token → CurrentUser returned | ✅ PASSED |

---

## Manual Tests Performed

### Encryption Service
Tested via Python script in development:

| Test | Result |
|---|---|
| `is_encryption_configured()` with key set | ✅ Returns True |
| `encrypt_token` → `decrypt_token` roundtrip | ✅ Identical plaintext |
| Encrypted value starts with `gAAAA` (Fernet marker) | ✅ Confirmed |
| `decrypt_token` with tampered ciphertext | ✅ Raises ValueError |

### Backend Endpoint Auth
Tested via PowerShell `Invoke-RestMethod`:

| Endpoint | Test | Result |
|---|---|---|
| `GET /health` | Returns `status: ok` | ✅ |
| `GET /api/v1/auth/status` | Returns `configured: true` | ✅ |
| `GET /api/v1/auth/me` without token | Returns 401 | ✅ |
| `POST /api/v1/auth/verify` without token | Returns 401 | ✅ |
| `GET /api/v1/businesses/me` without token | Returns 401 | ✅ |
| `POST /api/v1/businesses` without token | Returns 401 | ✅ |
| `GET /api/v1/social-accounts` without token | Returns 401 | ✅ |
| `GET /api/v1/oauth/meta/initiate` without token | Returns 401 | ✅ |
| `GET /api/v1/oauth/google/initiate` without token | Returns 401 | ✅ |
| `GET /api/v1/oauth/meta/status` | Returns `configured: true` (Meta keys set) | ✅ |
| `GET /api/v1/oauth/google/status` | Returns `configured: false` | ✅ |

### Supabase Table Permissions
Tested via Python `SocialAccountService._admin().table(...).select().execute()`:

| Table | Result |
|---|---|
| `businesses` | ✅ Accessible |
| `profiles` | ✅ Accessible |
| `social_accounts` | ✅ Accessible |

### Frontend Build
```bash
cd frontend && npm run build
```
**Result:** ✅ 2324 modules transformed, 0 errors (advisory chunk size warning only)

### Python Syntax Check
All Python files in `backend/app/` passed `py_compile` with exit code 0.

---

## Phase 5 Verification (December 2026)

- `backend/venv/Scripts/python.exe -m pytest tests/test_comment_sync.py -q`: **6 passed** (provider normalization, repeat-sync state preservation, business ownership guard, and route registration).
- `python -m compileall -q app tests`: passed.
- `frontend/npm run build`: passed; Vite reports a large minified bundle warning.
- Full backend suite was attempted, but stalled at the existing `test_get_current_user_no_credentials` case before completion. No live Supabase/provider integration tests were possible in this run.

## Tests NOT Run / NOT Existing

| Area | Missing Test | Priority |
|---|---|---|
| Business API | CRUD with real authenticated user | HIGH |
| Social accounts API | List/disconnect with real user + DB | HIGH |
| Multi-tenant isolation | User A cannot access User B data | CRITICAL |
| OAuth callback | Full Meta callback with real code | HIGH (needs Meta App) |
| OAuth callback | Full Google callback with real code | HIGH (needs Google credentials) |
| Redirect URI bug | Actual OAuth flow test | HIGH |
| Route ordering bug | GET /overview/status returns correctly | HIGH |
| Frontend component tests | None exist | MEDIUM |
| Integration tests | Frontend → Backend → DB | MEDIUM |
| RLS policy verification | Direct DB policy tests | HIGH |

---

## How to Run All Backend Tests

```bash
cd backend
venv\Scripts\activate
python -m pytest tests/ -v --asyncio-mode=auto
```

Currently only `test_security.py` exists. Output: **18 passed**.

---

## Known Missing Tests

The following test categories are listed in the original spec but not yet implemented:

- Authentication flow integration tests
- Business ownership verification tests
- Tenant isolation tests (most critical)
- Comment deduplication tests
- AI output validation tests
- Reply approval gate tests
- OAuth state validation tests
- Token expiry handling tests
- Reply publishing failure tests

These should be added in Phase 12 (Testing + Security Hardening).
