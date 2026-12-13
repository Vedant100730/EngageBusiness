# EngageBusiness — Codex Handoff Document

> **READ THIS ENTIRE FILE BEFORE TOUCHING ANY CODE.**
> This document is a complete technical handover for OpenAI Codex to continue development of EngageBusiness without rebuilding completed work or breaking existing functionality.

---

## 1. Project Identity

**Name:** EngageBusiness  
**Tagline:** One Platform. Every Conversation. Smarter Business.  
**Type:** AI-powered Social Media Management SaaS  
**Purpose:** Businesses connect their Instagram, Facebook, and YouTube accounts to centralise customer comments, analyse sentiment with AI, generate reply suggestions, and get actionable business recommendations.  
**Multi-tenant:** Yes. Every user manages one business. Complete data isolation via Supabase RLS.

---

## 2. Current State (December 2026)

**Current phase:** Phase 11 — Business Insights, Analytics & Notifications. Phases 1–9 have been locally verified; Phase 10 is implemented and Facebook accepted a real reply, with its audit-trigger fix awaiting database application. Phase 11 is implemented and needs live verification.  
**Currently working:**
- Full public marketing website (landing page, features, pricing, integrations sections)
- Complete authentication (signup, login, password reset, email confirmation via Supabase)
- 4-step business onboarding wizard (creates business in Supabase DB)
- Dashboard with social accounts, comments, AI reply assistant, business insights, analytics, and notifications
- Social account connection architecture (OAuth flows built, needs credentials to test)
- Business Profile page (live edit via real backend API)

**OAuth setup:** local redirect URIs now match the FastAPI callbacks. Register the same URLs in Meta/Google consoles and complete platform permission setup before live testing.

**Not yet built:**
- Live comment retrieval is implemented but requires provider permissions/credentials for end-to-end verification
- AI analysis of comments
- AI reply generation
- Phase 11 features implemented; live analytics, insight generation, and notification events need local end-to-end verification

---

## 3. Verified Completed Phases

### Phase 1 — Project Foundation & UI ✅
- React 18 + Vite + Tailwind CSS frontend
- FastAPI backend with CORS, health check
- Complete design system (Tailwind tokens, component classes)
- 13 reusable React components (Button, Input, Badge, Card, Modal, etc.)
- Public landing page with all 7 sections
- Auth page UI (Login, Signup, ForgotPassword, ResetPassword)
- Dashboard shell: 11 pages, sidebar, topbar, responsive layout
- React Router v6 with 3 layout groups (Public, Auth, Dashboard)

### Phase 2 — Supabase Auth & Database ✅
- Supabase project connected (project: rllcbyrjbmtvxejnqubj)
- 12-table database schema (001_initial_schema.sql)
- RLS policies on all 12 tables (002_rls_policies.sql)
- Service role permissions (004_grant_permissions.sql)
- Real Supabase Auth in AuthContext.jsx (ES256 JWT, session persistence)
- Backend JWT middleware: ES256 via JWKS + HS256 fallback (security.py)
- Backend auth API: /me, /verify, /status
- Axios client with auto JWT injection (api.js)
- **18 security tests — all passing**

### Phase 3 — Business Onboarding ✅
- BusinessProvider context (fetch, create, update, finishOnboarding)
- 4-step onboarding wizard UI
- Route guards: ProtectedRoute, OnboardingRoute, PublicOnlyRoute
- Business Profile dashboard page (live edit, real backend calls)
- Backend: schemas/business.py, services/business.py, api/businesses.py

### Phase 4 — Social Account Integration (OAuth setup requires external verification)
- Fernet token encryption service (services/encryption.py)
- Social account schemas + service (upsert with encryption, list/get/disconnect)
- CSRF state manager for OAuth (services/oauth/state.py)
- Meta OAuth service (services/oauth/meta.py)
- Google OAuth service (services/oauth/google.py)
- Meta OAuth API routes (api/oauth_meta.py)
- Google OAuth API routes (api/oauth_google.py)
- Social accounts management API (api/social_accounts.py)
- SocialAccountsContext (connectMeta, connectGoogle, disconnect, demo mode)
- SocialAccounts dashboard page (live status, connect/disconnect UI)

---

## 4. Directory Structure

```
c:\EngageBusiness\
├── .gitignore
├── README.md
├── PROJECT_MASTER.md          ← Full project reference
├── ARCHITECTURE.md            ← System architecture + diagrams
├── API_DOCUMENTATION.md       ← All endpoints documented
├── TESTING_GUIDE.md           ← Test results + missing tests
├── CODEX_HANDOFF.md           ← This file
├── CODEX_INSTRUCTIONS.md      ← Rules for the AI assistant
│
├── database/
│   └── migrations/
│       ├── 000_reset_dev.sql      ← Drop all (dev reset)
│       ├── 001_initial_schema.sql ← Tables + triggers (run first)
│       ├── 002_rls_policies.sql   ← RLS (run second)
│       ├── 003_demo_seed.sql      ← Optional dev data
│       └── 004_grant_permissions.sql ← GRANT to roles (run third)
│
├── docs/
│   ├── DATABASE_SCHEMA.md
│   ├── DEVELOPMENT_PROGRESS.md
│   ├── ENVIRONMENT_VARIABLES.md
│   └── SETUP_GUIDE.md
│
├── frontend/
│   ├── .env                    ← VITE_ vars (gitignored)
│   ├── .env.example
│   ├── package.json            ← React 18, Vite, Tailwind, etc.
│   ├── vite.config.js          ← @ alias to /src
│   ├── tailwind.config.js      ← Custom design tokens
│   ├── index.html
│   └── src/
│       ├── App.jsx             ← Router + provider hierarchy
│       ├── main.jsx            ← Entry point
│       ├── styles/index.css    ← Tailwind + component classes
│       ├── lib/
│       │   └── supabase.js     ← Supabase browser client (anon key)
│       ├── services/
│       │   └── api.js          ← Axios client + authApi + businessApi + socialAccountsApi
│       ├── context/
│       │   ├── AuthContext.jsx         ← Supabase Auth, ES256 JWT
│       │   ├── BusinessContext.jsx     ← Business profile
│       │   └── SocialAccountsContext.jsx ← Social accounts + OAuth
│       ├── components/
│       │   ├── common/         ← Button, Input, Badge, Card, Modal, etc.
│       │   ├── landing/        ← Landing page sections
│       │   └── layout/         ← Navbar, Sidebar, TopBar, DashboardLayout
│       ├── pages/
│       │   ├── LandingPage.jsx
│       │   ├── auth/           ← Login, Signup, ForgotPassword, ResetPassword
│       │   ├── onboarding/     ← Onboarding wizard + 4 steps
│       │   └── dashboard/      ← All 11 dashboard pages
│       └── utils/
│           └── constants.js    ← BUSINESS_CATEGORIES, COMMUNICATION_TONES, etc.
│
└── backend/
    ├── .env                    ← All secrets (gitignored)
    ├── .env.example
    ├── requirements.txt
    ├── tests/
    │   ├── conftest.py
    │   └── test_security.py    ← 18 JWT tests, all passing
    └── app/
        ├── main.py             ← FastAPI app + all routers mounted
        ├── __init__.py
        ├── core/
        │   ├── config.py       ← pydantic-settings, all env vars
        │   ├── database.py     ← get_supabase_client / get_supabase_admin
        │   └── security.py     ← ES256+HS256 JWT verification, AuthUser dependency
        ├── api/
        │   ├── auth.py         ← /api/v1/auth/*
        │   ├── businesses.py   ← /api/v1/businesses/*
        │   ├── social_accounts.py ← /api/v1/social-accounts/*
        │   ├── oauth_meta.py   ← /api/v1/oauth/meta/*
        │   └── oauth_google.py ← /api/v1/oauth/google/*
        ├── schemas/
        │   ├── business.py     ← BusinessCreate, BusinessUpdate, BusinessResponse
        │   └── social_account.py ← SocialAccountCreate, SocialAccountResponse, OAuthInitResponse
        └── services/
            ├── business.py     ← BusinessService (get_by_owner, create, update, etc.)
            ├── encryption.py   ← encrypt_token, decrypt_token (Fernet)
            ├── social_account.py ← SocialAccountService (upsert, list, tokens)
            └── oauth/
                ├── state.py    ← CSRF state token management
                ├── meta.py     ← Meta Graph API OAuth helpers
                └── google.py   ← Google OAuth helpers
```

---

## 5. Technology Stack with Exact Versions

### Frontend
```json
"react": "^18.3.1"
"react-dom": "^18.3.1"
"react-router-dom": "^6.26.2"
"vite": "^5.4.8"
"tailwindcss": "^3.4.13"
"@supabase/supabase-js": "^2.120.0"
"axios": "^1.7.7"
"lucide-react": "^0.447.0"
"recharts": "^2.13.0"
"clsx": "^2.1.1"
```

### Backend (Python 3.11.9)
```
fastapi==0.115.4
uvicorn[standard]==0.32.0
pydantic==2.9.2
pydantic-settings==2.6.1
supabase==2.9.1
PyJWT[crypto]==2.9.0
python-jose[cryptography]==3.3.0
cryptography==43.0.3
httpx==0.27.2
pytest==8.4.2
pytest-asyncio==0.24.0
```

---

## 6. Database Configuration

**Supabase Project ID:** `rllcbyrjbmtvxejnqubj`  
**URL:** `https://rllcbyrjbmtvxejnqubj.supabase.co`  
**JWT Algorithm:** ES256 (P-256 elliptic curve, 2024+ Supabase default)  
**JWKS URL:** `https://rllcbyrjbmtvxejnqubj.supabase.co/auth/v1/.well-known/jwks.json`

### Tables (all created by 001_initial_schema.sql)
1. `profiles` — user display info (UUID PK = auth.users.id)
2. `businesses` — business profile + AI context (owner_id FK)
3. `social_accounts` — OAuth accounts, tokens encrypted (owner_id, business_id FKs)
4. `social_posts` — posts/videos from platforms
5. `comments` — customer comments, deduplicated by platform_comment_id
6. `comment_analysis` — AI sentiment/intent/priority (1:1 with comments)
7. `ai_reply_suggestions` — AI reply drafts (1:many per comment)
8. `published_replies` — immutable published reply audit log
9. `business_insights` — AI-generated recommendations
10. `notifications` — in-app notifications
11. `sync_logs` — comment sync operation records
12. `audit_logs` — security audit trail

### Critical: Run migrations in this order
1. `001_initial_schema.sql`
2. `002_rls_policies.sql`
3. `004_grant_permissions.sql`

If you get `permission denied for table`, it means 004 wasn't run.  
If you get `type already exists`, run `000_reset_dev.sql` first (dev only).

---

## 7. Environment Variables

### frontend/.env (REQUIRED values)
```env
VITE_API_URL=http://localhost:8000
VITE_DEMO_MODE=true
VITE_SUPABASE_URL=https://rllcbyrjbmtvxejnqubj.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### backend/.env (REQUIRED values — all configured except Google OAuth)
```env
SUPABASE_URL=https://rllcbyrjbmtvxejnqubj.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_JWT_SECRET=xEILi8VWgQFcV4v4+8XoAZXr2X8Qa+...
ENCRYPTION_KEY=duwYgmyC8wjIi4M6g3Uxnv5kawiJSWxOWN1ui-sitqs=
META_APP_ID=3689554604552783
META_APP_SECRET=[SET — do not expose]
META_REDIRECT_URI=http://localhost:8000/api/auth/meta/callback  ⚠️ WRONG — must fix
GOOGLE_CLIENT_ID=[empty — not configured]
GOOGLE_CLIENT_SECRET=[empty]
GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback  ⚠️ WRONG — must fix
```

---

## 8. OAuth Setup Notes

### Meta redirect URI (current local configuration)
```
# Must match the FastAPI callback route:
META_REDIRECT_URI=http://localhost:8000/api/v1/oauth/meta/callback
```
The same URI must be registered in the Meta Developer App.

### Google redirect URI (current local configuration)
```
# Must match the FastAPI callback route:
GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/oauth/google/callback
```
The same URI must be registered in Google Cloud Console.

### Route ordering
The status route is registered before the dynamic route for clarity. Its two path segments mean `/{account_id}` does not shadow it.

---

## 9. Startup Commands

```bash
# Frontend (run in one terminal)
cd frontend
npm install          # first time only
npm run dev
# → http://localhost:5173

# Backend (run in another terminal)
cd backend
venv\Scripts\activate          # Windows PowerShell
# source venv/bin/activate      # Linux/Mac
pip install -r requirements.txt  # first time only
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

### Verify startup
Backend startup log should show:
```
Supabase     : configured
Encryption   : configured
Meta OAuth   : configured   ← only if META_APP_ID/SECRET set
Google OAuth : not configured  ← until Google creds added
```

---

## 10. Test Commands

```bash
# Backend tests (18 tests, all pass)
cd backend
venv\Scripts\activate
python -m pytest tests/test_security.py -v --asyncio-mode=auto

# Frontend build test
cd frontend
npm run build
```

---

## 11. Current Phase — Phase 5 (implementation present; external verification remains)

### Phase 5: Comment Retrieval

**Status:** Implemented; real Supabase/provider verification remains.

**Implemented:**
- Official Graph API and YouTube Data API retrieval modules, cursor pagination, and normalization
- Shared sync pipeline with post/comment upserts and `sync_logs` updates
- Owner/business-scoped comment list, detail, update, and sync endpoints
- Comments context and live Inbox/Comments pages outside demo mode
- Fixed redirect URI values and added the Page content permission needed to retrieve Page comments
- Focused test coverage for provider normalization and repeat-sync state preservation

**External verification required:**
- Register the callback URLs in Meta and Google developer consoles
- Grant Meta Page and Instagram permissions; Meta app review may be required
- Configure Google OAuth and YouTube Data API access
- Set `VITE_DEMO_MODE=false` to exercise live dashboard flows

#### Backend
- `services/social/facebook.py` — fetch Page posts and comments with Graph API v27 cursors
- `services/social/instagram.py` — fetch comments from Instagram Graph API
  - Use `/{media_id}/comments?fields=id,text,username,timestamp`
- `services/social/youtube.py` — fetch comments from YouTube Data API v3
  - Use `commentThreads.list?part=snippet&videoId={id}&textFormat=plainText`
  - Handle quota (quota cost: 1 unit per 100 results)
- `services/comment_sync.py` — orchestrate sync, deduplication, upsert
  - Deduplication key: `(social_account_id, platform_comment_id)`
  - Use `social_account.get_tokens()` for decrypted token
  - Log each sync to `sync_logs` table
- `schemas/comment.py` — CommentResponse schema
- `api/comments.py` — routes:
  - `GET /api/v1/comments` (paginated, filters by platform/status/sentiment)
  - `GET /api/v1/comments/{id}`
  - `POST /api/v1/comments/sync` (trigger manual sync)
  - `PUT /api/v1/comments/{id}` (mark read, change status)

#### Frontend
- `services/api.js` — add `commentsApi`
- `context/CommentsContext.jsx` — sync, list, filter, pagination
- Rebuild `pages/dashboard/Inbox.jsx` with real data
- Rebuild `pages/dashboard/Comments.jsx` with real data
- Add sync button in TopBar or SocialAccounts page

**Deduplication logic:**
```python
# Use PostgreSQL UPSERT on the unique constraint
# UNIQUE(social_account_id, platform_comment_id)
table.upsert(payload, on_conflict="social_account_id,platform_comment_id")
```

**Token retrieval for API calls:**
```python
tokens = SocialAccountService.get_tokens(account_id, owner_id)
access_token = tokens["access_token"]  # decrypted plaintext
```

**Acceptance criteria:**
- Comments from at least one real platform appear in `/dashboard/inbox`
- No duplicate comments on re-sync
- Each sync creates a `sync_logs` entry
- Comments scoped to owner's business only (RLS enforced)
- Empty state shown when no accounts connected

---

## 12. Future Phases — Detailed Specifications

### Phase 6 — Facebook & Instagram Comment Retrieval

**Goal:** Retrieve real comments from connected Meta accounts.

**New files:**
- `backend/app/services/social/facebook.py` — `get_page_posts()`, `get_post_comments()` with cursor pagination
- `backend/app/services/social/instagram.py` — `get_media_list()`, `get_media_comments()`
- Update `services/comment_sync.py` to call both
- Add `POST /api/v1/comments/sync/meta`

**Key API calls:**
```
GET /{page_id}/feed?fields=id,message,comments{id,message,from,created_time}&limit=25&after={cursor}
GET /{media_id}/comments?fields=id,text,username,timestamp&limit=50
```

**Credentials needed:** META_APP_ID + META_APP_SECRET (set), Meta App with `pages_read_engagement` + `instagram_manage_comments` permissions (requires Meta App in Dev Mode for testing, App Review for production)

**Complexity: HIGH**

---

### Phase 7 — YouTube Comment Retrieval

**Goal:** Retrieve video comments from YouTube channels, handle token refresh.

**New files:**
- `backend/app/services/social/youtube.py` — `get_channel_videos()`, `get_video_comments()`
- Update `services/comment_sync.py` for YouTube
- Add `POST /api/v1/comments/sync/youtube`

**Key API calls:**
```
GET /youtube/v3/search?type=video&channelId={id}&part=snippet&maxResults=50
GET /youtube/v3/commentThreads?videoId={id}&part=snippet,replies&maxResults=100
```

**Token refresh:** YouTube access tokens expire in ~1 hour. Use `google_oauth.refresh_access_token(refresh_token)` then `SocialAccountService.update_token()`.

**Quota:** 10,000 units/day. `commentThreads.list` = 1 unit per 100 results. `search.list` = 100 units per request.

**Credentials needed:** GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET (not configured). YouTube Data API v3 must be enabled in Google Cloud Console.

**Complexity: MEDIUM**

---

### Phase 8 — Unified Inbox & Comment Management

**Goal:** Fully functional inbox with real comments, filters, search, pagination.

**New backend routes** (enhance `api/comments.py`):
- `GET /api/v1/comments?page=1&limit=25&platform=instagram&status=pending&search=delivery`
- `PUT /api/v1/comments/{id}/read`
- `PUT /api/v1/comments/{id}/status`
- `GET /api/v1/comments/stats` — counts for Overview dashboard cards

**Frontend rebuilds:**
- `pages/dashboard/Inbox.jsx` — real data, filters, pagination
- `pages/dashboard/Comments.jsx` — table with real data
- `pages/dashboard/Overview.jsx` — real stats from `/comments/stats`

**Complexity: MEDIUM**

---

### Phase 9 — AI Comment Analysis

**Goal:** Analyse each comment with Gemini AI for sentiment, intent, priority, topics.

**New files:**
- `backend/app/services/ai/provider.py` — abstract AIProvider interface
- `backend/app/services/ai/gemini.py` — Gemini 1.5 Flash implementation
- `backend/app/services/ai/analyser.py` — batch analysis orchestrator
- `backend/app/schemas/comment_analysis.py`
- Enhance `api/comments.py` with `/analyse/{id}` and `/analyse/batch`

**Credentials needed:** `GEMINI_API_KEY` — not configured. Get from https://makersuite.google.com/app/apikey

**Validation rule:** AI output must have valid `sentiment` enum value or be rejected and not saved.

**Prompt structure:** Include business name, description, products, comment text. Request structured JSON output.

**Rate limits:** Gemini Flash free tier = 15 req/min, 1M tokens/day.

**Complexity: HIGH**

---

### Phase 10 — AI Reply Assistant & Human Approval

**Goal:** Generate reply suggestions, enforce human approval, publish to platforms.

**New files:**
- `backend/app/services/ai/reply_generator.py` — context-aware reply generation
- `backend/app/services/social/publisher.py` — publish replies to Facebook, Instagram, YouTube

**New routes:**
- `POST /api/v1/ai/reply/{comment_id}` — generate suggestion
- `PUT /api/v1/ai/reply/{id}/approve` — human approval
- `POST /api/v1/ai/reply/{id}/publish` — publish (requires `is_approved=true`)
- `POST /api/v1/ai/reply/{id}/regenerate`

**CRITICAL rule — never remove this check:**
```python
if not suggestion["is_approved"]:
    raise HTTPException(403, "Reply must be approved before publishing.")
```

**Publishing permissions:**
- Facebook/Instagram: `pages_manage_posts` already in Meta scopes
- YouTube replies: `youtube.force-ssl` (sensitive scope, needs Google verification for public)

**Frontend rebuild:** `pages/dashboard/AIReplyAssistant.jsx` — full working UI

**Complexity: HIGH**

---

### Phase 11 — Business Insights, Analytics & Notifications

**Goal:** AI-generated business recommendations, real analytics charts, in-app notifications.

**Insights:**
- `services/ai/insights_generator.py` — aggregate comment_analysis, detect patterns, generate insights with Gemini
- `api/insights.py` — GET/POST/PUT routes

**Analytics:**
- `api/analytics.py` — summary, sentiment-trend, platform-breakdown, reply-rate, top-topics
- All queries: SQL aggregations on `comments` + `comment_analysis`

**Notifications:**
- `services/notification.py` — `create_notification()` called by sync/analysis/publishing services
- `api/notifications.py` — GET paginated, PUT read, PUT read-all, GET unread-count
- Frontend: TopBar bell shows unread count, polling every 60 seconds

**Frontend rebuilds:** BusinessInsights.jsx, Analytics.jsx, Notifications.jsx

**Complexity: HIGH**

---

### Phase 12 — Testing, Security Hardening & Deployment

**Goal:** Comprehensive tests, security hardening, production deployment.

**New test files:**
- `tests/test_business.py` — CRUD + ownership
- `tests/test_social_accounts.py` — tenant isolation + no tokens in responses
- `tests/test_comments.py` — deduplication + ownership
- `tests/test_ai.py` — validation + approval gate
- `tests/test_tenant_isolation.py` — User A cannot see User B data (most critical)

**Security additions:**
- Rate limiting on auth endpoints (`slowapi`)
- Strict CORS origins in production
- Input validation on all endpoints
- `ENCRYPTION_KEY` rotation guide

**Deployment:**
- `frontend/vercel.json` — SPA rewrite rules
- `backend/render.yaml` — Render config
- Production `META_REDIRECT_URI` and `GOOGLE_REDIRECT_URI` using real domain
- `docs/DEPLOYMENT_GUIDE.md`

**Complexity: MEDIUM**

---

## 13. Important Technical Decisions to Preserve

1. **ES256 JWT verification via JWKS** — do not revert to HS256-only. The JWKS cache with stale fallback is intentional.
2. **Fernet encryption for OAuth tokens** — tokens must be encrypted before INSERT, decrypted only server-side. Never return `access_token_enc` or `refresh_token_enc` in API responses.
3. **Service role key on backend only** — `SUPABASE_SERVICE_KEY` is never sent to the browser.
4. **Demo mode** — `VITE_DEMO_MODE=true` shows sample data. Demo data is never mixed with real data. Keep this separation.
5. **Multi-tenant isolation** — every DB query must include `.eq("owner_id", current_user.id)`. Never trust a business_id from the request body without verifying it belongs to the authenticated user.
6. **Human approval before publish** — AI replies must never be published automatically. `is_approved` flag must be explicitly set by a human action.
7. **Soft deletes** — social accounts use `status=disconnected`, not hard DELETE. Businesses use `is_active=False`.
8. **Tailwind design system** — use the established color tokens (primary/secondary/accent/surface/success/warning/danger). Do not introduce new CSS frameworks.
9. **React context hierarchy** — AuthProvider → BusinessProvider → SocialAccountsProvider. This order matters. Do not move providers.
10. **@/ alias** — frontend uses `@/` as an alias for `src/`. Vite config uses `path.resolve(__dirname, 'src')`.

---

## 13. What Codex Must NOT Do

- Do not rebuild or rewrite completed phases
- Do not change the database schema without documenting the migration
- Do not change the JWT verification algorithm or disable signature verification
- Do not store OAuth tokens in plaintext
- Do not expose the service role key to the frontend
- Do not auto-publish AI replies without explicit user approval
- Do not introduce new npm packages without updating package.json
- Do not introduce new Python packages without updating requirements.txt
- Do not commit real credentials to any file
- Do not change the Tailwind design system arbitrarily
- Do not remove the demo mode functionality
- Do not remove RLS policies
