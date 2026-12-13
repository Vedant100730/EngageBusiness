# EngageBusiness — System Architecture

> Verified against actual source code — December 2026

---

## System Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                     User's Browser                               │
│  React 18 SPA (Vite)                                             │
│  ┌────────────────┐  ┌──────────────────┐  ┌──────────────────┐ │
│  │  Landing Page  │  │  Auth Pages      │  │  Dashboard SPA   │ │
│  │  (public)      │  │  /login /signup  │  │  /dashboard/*    │ │
│  └────────────────┘  └──────────────────┘  └──────────────────┘ │
│                              │                       │           │
│  ┌───────────────────────────┼───────────────────────┘           │
│  │          Supabase JS SDK  │   Axios (+ Bearer JWT)            │
│  └──────────────┬────────────┴──────────────────────────────────┘
│                 │                           │
└─────────────────┼───────────────────────────┼────────────────────┘
                  │                           │
                  ▼                           ▼
    ┌─────────────────────────┐  ┌──────────────────────────────┐
    │  Supabase Auth          │  │  FastAPI Backend (Python)     │
    │  - signUp / signIn      │  │  - REST API                  │
    │  - ES256 JWT issuance   │  │  - JWT verification (ES256)  │
    │  - Email confirmation   │  │  - Business logic            │
    │  - Password reset       │  │  - OAuth flows               │
    └────────────┬────────────┘  │  - Token encryption          │
                 │               │  - Supabase admin client     │
                 ▼               └──────────────┬───────────────┘
    ┌─────────────────────────────────────────────────────────────┐
    │                  Supabase PostgreSQL                        │
    │  12 tables | RLS on all tables | UUID PKs                   │
    │  auth.users (managed by Supabase)                           │
    │  profiles, businesses, social_accounts, comments, ...       │
    └─────────────────────────────────────────────────────────────┘
```

---

## Authentication Flow

```
1. User submits login form
   │
   ▼
2. Frontend: supabase.auth.signInWithPassword(email, password)
   │
   ▼
3. Supabase Auth: validates credentials, issues ES256 JWT
   - Header: { "alg": "ES256", "kid": "<key-id>", "typ": "JWT" }
   - Payload: { "sub": "<uuid>", "email": "...", "role": "authenticated", "exp": ... }
   │
   ▼
4. Frontend: stores session in localStorage (Supabase SDK manages this)
   AuthContext.user is set via onAuthStateChange subscription
   │
   ▼
5. Frontend API calls: Axios interceptor attaches:
   Authorization: Bearer <jwt>
   │
   ▼
6. Backend FastAPI:
   a. HTTPBearer extracts the token
   b. _read_header() reads alg + kid WITHOUT trusting
   c. If alg = ES256:
      - Fetch JWK from cache (or from https://...supabase.co/auth/v1/.well-known/jwks.json)
      - Build EC public key from JWK
      - PyJWT.decode() verifies signature + expiry
   d. If alg = HS256 (legacy):
      - Base64-decode SUPABASE_JWT_SECRET
      - jose_jwt.decode() verifies HMAC
   e. Reject any other algorithm
   f. Validate sub claim exists
   g. Return CurrentUser(id=sub, email=..., role=...)
   │
   ▼
7. Protected endpoint runs with verified CurrentUser
```

---

## Business Onboarding Flow

```
New user signs up
  │
  ▼
Email confirmed → Supabase sets session
  │
  ▼
AuthProvider: isAuthenticated = true
  │
  ▼
BusinessProvider: fetchBusiness() → GET /api/v1/businesses/me → 404
  needsOnboarding = true
  │
  ▼
ProtectedRoute: needsOnboarding → redirect to /onboarding
  │
  ▼
Onboarding Wizard:
  Step 0: Welcome
  Step 1: Business Info → POST /api/v1/businesses → creates row
  Step 2: AI Context   → PUT  /api/v1/businesses/:id → updates row
  Step 3: Done         → POST /api/v1/businesses/:id/complete-onboarding
  │
  ▼
navigate('/dashboard')
  BusinessContext: onboardingComplete = true
  ProtectedRoute: allows through
```

---

## OAuth Connection Flow (Meta / Google)

```
User clicks "Connect Instagram/Facebook" or "Connect YouTube"
  │
  ▼
SocialAccountsContext.connectMeta() / connectGoogle()
  │
  ▼
GET /api/v1/oauth/meta/initiate (Bearer JWT required)
  Backend: generate CSRF state token (10-min TTL, in-memory)
  Returns: { authorization_url, state }
  │
  ▼
Frontend: sessionStorage.setItem('oauth_state', state)
          window.location.href = authorization_url
  │
  ▼
Meta/Google authorization page (user grants permissions)
  │
  ▼
Provider redirects to:
  Meta:   http://localhost:8000/api/v1/oauth/meta/callback?code=...&state=...
  Google: http://localhost:8000/api/v1/oauth/google/callback?code=...&state=...
⚠️ NOTE: .env currently has wrong URI (api/auth/... instead of api/v1/oauth/...)
  │
  ▼
Backend callback handler:
  1. Validate CSRF state → consume_state() (removes from store)
  2. Exchange code for access token
  3. Meta: exchange for long-lived token (~60 days)
  4. Fetch account info (pages, channel info)
  5. encrypt_token(access_token) via Fernet
  6. SocialAccountService.upsert() → stores to social_accounts table
  │
  ▼
Redirect to: http://localhost:5173/dashboard/social-accounts?connected=meta
  │
  ▼
SocialAccountsContext: detects ?connected= param
  Clears URL param
  Calls refresh() → GET /api/v1/social-accounts
  Accounts list updates
```

---

## Database Access Pattern

```
Frontend
  │  (anon key — respects RLS)
  ▼
Supabase JS SDK ──→ Supabase PostgREST ──→ PostgreSQL
  Auth operations only (signUp, signIn, etc.)

Frontend ──→ Axios ──→ FastAPI Backend
  │                      │
  │                      │  (service role key — bypasses RLS)
  │                      ▼
  │             Supabase Python Admin Client ──→ PostgreSQL
  │             Backend enforces owner_id independently
  │
  └─ JWT contains user sub (UUID) → used as owner_id filter in every query
```

---

## Multi-Tenant Security Layers

| Layer | Mechanism | Location |
|---|---|---|
| 1. Authentication | Supabase JWT, ES256 verified | `backend/app/core/security.py` |
| 2. Database RLS | `auth.uid() = owner_id` on all tables | `002_rls_policies.sql` |
| 3. Backend ownership check | `.eq("owner_id", owner_id)` in every query | Each service file |
| 4. Response sanitization | Tokens stripped from all API responses | `social_account.py` |
| 5. Encryption at rest | Fernet AES for OAuth tokens | `encryption.py` |

No single layer is trusted alone. Compromise of one layer is insufficient for cross-tenant access.

---

## API Structure

```
/health                              Public, no auth
/docs                                Swagger UI, no auth
/api/v1                              API root, no auth

/api/v1/auth/
  status                             Public
  me                                 Bearer JWT
  verify                             Bearer JWT

/api/v1/businesses/
  me                                 Bearer JWT
  {id}                               Bearer JWT
  {id}/complete-onboarding           Bearer JWT

/api/v1/social-accounts/
  (GET list)                         Bearer JWT
  overview/status    ⚠️ MUST be before /{id}   Bearer JWT
  {id}                               Bearer JWT
  {id} (DELETE)                      Bearer JWT

/api/v1/oauth/
  meta/status                        Public
  meta/initiate                      Bearer JWT
  meta/callback                      Public (OAuth callback)
  google/status                      Public
  google/initiate                    Bearer JWT
  google/callback                    Public (OAuth callback)
```

---

## Frontend Context Architecture

```javascript
// App.jsx provider hierarchy
AuthProvider          // Supabase session, ES256 JWT
  BusinessProvider    // business profile, onboarding gate
    SocialAccountsProvider  // connected accounts, OAuth
      Routes          // all pages
```

Each context consumes the one above it. `SocialAccountsProvider` checks `isAuthenticated` from Auth and `onboardingComplete` from Business before fetching.

---

## Mermaid: Request Lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Axios Interceptor
    participant F as FastAPI
    participant S as Supabase DB

    B->>A: API call (e.g. GET /api/v1/businesses/me)
    A->>A: supabase.auth.getSession()
    A->>F: GET /api/v1/businesses/me\nAuthorization: Bearer <jwt>
    F->>F: HTTPBearer extracts token
    F->>F: _read_header() → alg=ES256, kid=...
    F->>F: _get_jwk_for_kid() (cache or JWKS fetch)
    F->>F: PyJWT.decode() verifies signature
    F->>F: CurrentUser(id=sub, ...)
    F->>S: SELECT * FROM businesses WHERE owner_id = {sub}
    S->>S: RLS: auth.uid() = owner_id ✓
    S-->>F: business row
    F-->>B: { id, name, category, ... }
```
