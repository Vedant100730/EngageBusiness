# EngageBusiness — Project Master Reference

> **One Platform. Every Conversation. Smarter Business.**
> Last verified: December 2026 | Current phase: 11 (Business Insights, Analytics & Notifications) — IMPLEMENTED, LIVE VERIFICATION PENDING

---

## 1. Project Overview

EngageBusiness is an AI-powered Social Media Management SaaS platform. It enables businesses to connect their Instagram, Facebook, and YouTube accounts, centralise customer comments into a single inbox, analyse sentiment using AI, generate contextual reply suggestions, and receive actionable business recommendations derived from comment patterns.

### Target Users
- Small business owners
- E-commerce businesses
- Digital marketing agencies
- Local businesses
- Startups managing active social communities

### Business Model
Multi-tenant SaaS. Every registered user manages one business. Each tenant has complete data isolation enforced at the database layer via Supabase Row Level Security.

---

## 2. Technology Stack (Actual — Verified Against Code)

### Frontend
| Component | Technology | Version |
|---|---|---|
| Framework | React | 18.3.1 |
| Build tool | Vite | 5.4.8 |
| Language | JavaScript (JSX) | ES2022+ |
| Styling | Tailwind CSS | 3.4.13 |
| Routing | React Router v6 | 6.26.2 |
| HTTP client | Axios | 1.7.7 |
| Icons | Lucide React | 0.447.0 |
| Charts | Recharts | 2.13.0 |
| Auth client | @supabase/supabase-js | 2.120.0 |
| Utility | clsx | 2.1.1 |

### Backend
| Component | Technology | Version |
|---|---|---|
| Framework | FastAPI | 0.115.4 |
| Server | Uvicorn | 0.32.0 |
| Language | Python | 3.11.9 |
| Validation | Pydantic v2 | 2.9.2 |
| Settings | pydantic-settings | 2.6.1 |
| Database client | supabase-py | 2.9.1 |
| JWT (ES256) | PyJWT[crypto] | 2.9.0 |
| JWT (HS256) | python-jose[cryptography] | 3.3.0 |
| Encryption | cryptography (Fernet) | 43.0.3 |
| HTTP client | httpx | 0.27.2 |
| Testing | pytest + pytest-asyncio | 8.4.2 / 0.24.0 |

### Database & Auth
| Component | Technology |
|---|---|
| Database | PostgreSQL (via Supabase) |
| Auth provider | Supabase Auth |
| JWT algorithm | ES256 (P-256 elliptic curve) — Supabase 2024+ default |
| Row Level Security | Enabled on all 12 tables |
| Hosting | Supabase cloud (project: rllcbyrjbmtvxejnqubj) |

---

## 3. Architecture

```
┌─────────────────────────────────────────┐
│            Browser (React SPA)          │
│  Vite + React 18 + Tailwind CSS         │
│  Auth: @supabase/supabase-js            │
│  API: Axios with JWT interceptor        │
└──────────────┬──────────────────────────┘
               │ HTTP/JSON + Bearer JWT
               ▼
┌─────────────────────────────────────────┐
│         FastAPI Backend (Python)        │
│  JWT: ES256 via JWKS / HS256 fallback   │
│  DB:  Supabase admin client (service)   │
│  Enc: Fernet symmetric encryption       │
└──────────────┬──────────────────────────┘
               │ Supabase PostgREST API
               ▼
┌─────────────────────────────────────────┐
│          Supabase (PostgreSQL)          │
│  12 tables + RLS on all tables          │
│  Auth: auth.users managed by Supabase   │
│  Triggers: auto-create profiles         │
└─────────────────────────────────────────┘
```

### Context Hierarchy (Frontend)
```
BrowserRouter
  └── AuthProvider          (Supabase session, ES256 JWT)
        └── BusinessProvider  (business profile, onboarding gate)
              └── SocialAccountsProvider  (connected accounts, OAuth)
                    └── Routes
```

### Route Guards
- `ProtectedRoute`: requires auth + onboarding complete → else redirect to `/onboarding`
- `OnboardingRoute`: requires auth + onboarding incomplete → else redirect to `/dashboard`
- `PublicOnlyRoute`: authenticated users redirected to `/onboarding` or `/dashboard`

---

## 4. Frontend Application Pages

### Public (unauthenticated)
| Path | Component | Status |
|---|---|---|
| `/` | `LandingPage.jsx` | ✅ Complete |
| `/privacy` | `PrivacyPage.jsx` | ✅ Placeholder |
| `/terms` | `TermsPage.jsx` | ✅ Placeholder |

### Auth
| Path | Component | Status |
|---|---|---|
| `/login` | `auth/Login.jsx` | ✅ Complete |
| `/signup` | `auth/Signup.jsx` | ✅ Complete |
| `/forgot-password` | `auth/ForgotPassword.jsx` | ✅ Complete |
| `/reset-password` | `auth/ResetPassword.jsx` | ✅ Complete |

### Onboarding
| Path | Component | Status |
|---|---|---|
| `/onboarding` | `onboarding/Onboarding.jsx` | ✅ Complete (4-step wizard) |

### Dashboard (all require auth + completed onboarding)
| Path | Component | Real Data | Notes |
|---|---|---|---|
| `/dashboard` | `Overview.jsx` | Demo only | Charts/stats are sample data |
| `/dashboard/social-accounts` | `SocialAccounts.jsx` | ✅ Real | Live connection/status |
| `/dashboard/inbox` | `Inbox.jsx` | Demo only | UI shell, no real comments |
| `/dashboard/comments` | `Comments.jsx` | Demo only | UI shell |
| `/dashboard/ai-reply` | `AIReplyAssistant.jsx` | No | UI shell only |
| `/dashboard/insights` | `BusinessInsights.jsx` | No | Empty state only |
| `/dashboard/analytics` | `Analytics.jsx` | Demo only | Sample charts |
| `/dashboard/profile` | `BusinessProfile.jsx` | ✅ Real | Live edit via backend |
| `/dashboard/settings` | `Settings.jsx` | Partial | UI complete, backend partial |
| `/dashboard/notifications` | `Notifications.jsx` | No | Empty state only |
| `/dashboard/help` | `Help.jsx` | No | Static FAQ |

---

## 5. Backend API — Implemented Endpoints

### System
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/health` | None | ✅ |
| GET | `/api/v1` | None | ✅ |

### Authentication
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/api/v1/auth/status` | None | ✅ |
| GET | `/api/v1/auth/me` | Bearer JWT | ✅ |
| POST | `/api/v1/auth/verify` | Bearer JWT | ✅ |

### Businesses
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/api/v1/businesses/me` | Bearer JWT | ✅ |
| POST | `/api/v1/businesses` | Bearer JWT | ✅ |
| PUT | `/api/v1/businesses/{id}` | Bearer JWT | ✅ |
| POST | `/api/v1/businesses/{id}/complete-onboarding` | Bearer JWT | ✅ |
| DELETE | `/api/v1/businesses/{id}` | Bearer JWT | ✅ |

### Social Accounts
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/api/v1/social-accounts` | Bearer JWT | ✅ |
| GET | `/api/v1/social-accounts/overview/status` | Bearer JWT | ✅ ⚠️ Route order bug |
| GET | `/api/v1/social-accounts/{id}` | Bearer JWT | ✅ |
| DELETE | `/api/v1/social-accounts/{id}` | Bearer JWT | ✅ |

### OAuth — Meta (Instagram + Facebook)
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/api/v1/oauth/meta/status` | None | ✅ |
| GET | `/api/v1/oauth/meta/initiate` | Bearer JWT | ✅ |
| GET | `/api/v1/oauth/meta/callback` | None (callback) | ✅ ⚠️ Redirect URI mismatch |

### OAuth — Google (YouTube)
| Method | Path | Auth | Status |
|---|---|---|---|
| GET | `/api/v1/oauth/google/status` | None | ✅ |
| GET | `/api/v1/oauth/google/initiate` | Bearer JWT | ✅ |
| GET | `/api/v1/oauth/google/callback` | None (callback) | ✅ ⚠️ Redirect URI mismatch |

---

## 6. Database

**Supabase Project ID:** `rllcbyrjbmtvxejnqubj`
**URL:** `https://rllcbyrjbmtvxejnqubj.supabase.co`

### Tables (all 12 created by migration 001)
1. `profiles` — user display info (auto-created by trigger)
2. `businesses` — business profile + AI context
3. `social_accounts` — connected OAuth accounts (tokens encrypted)
4. `social_posts` — posts/videos from connected accounts
5. `comments` — customer comments retrieved from platforms
6. `comment_analysis` — AI sentiment/intent/priority per comment
7. `ai_reply_suggestions` — AI-generated reply drafts
8. `published_replies` — immutable record of published replies
9. `business_insights` — AI-generated business recommendations
10. `notifications` — in-app notifications
11. `sync_logs` — comment sync operation records
12. `audit_logs` — security audit trail

### Migration Files
| File | Purpose | Status |
|---|---|---|
| `000_reset_dev.sql` | Drop all tables (dev reset only) | ✅ Created |
| `001_initial_schema.sql` | All tables, enums, triggers | ✅ Must be run |
| `002_rls_policies.sql` | RLS policies for all tables | ✅ Must be run |
| `003_demo_seed.sql` | Optional dev sample data | Optional |
| `004_grant_permissions.sql` | GRANT to service_role + authenticated | ✅ Must be run |

---

## 7. Security Architecture

- **Authentication:** Supabase Auth, ES256 JWTs verified via JWKS endpoint
- **JWT verification:** PyJWT + cryptography; JWKS cached 1hr with stale-cache fallback
- **Multi-tenancy:** RLS on all tables; `auth.uid() = owner_id` enforced at DB layer
- **Backend authorization:** `owner_id` checked in every service method (defence in depth)
- **Token storage:** OAuth tokens encrypted with Fernet (AES-128-CBC + HMAC) before INSERT
- **Token exposure:** Tokens never returned in any API response
- **Secrets:** All secrets in `.env` files, excluded from Git via `.gitignore`
- **CORS:** Explicit allowlist in `CORS_ORIGINS` env var

---

## 8. Known Bugs (Verified)

### BUG-001 — Meta redirect URI mismatch (HIGH)
- **File:** `backend/.env` line 20
- **Problem:** `META_REDIRECT_URI=http://localhost:8000/api/auth/meta/callback`
- **Actual route:** `/api/v1/oauth/meta/callback`
- **Impact:** Meta OAuth callback will 404 when Meta redirects back
- **Fix:** Change to `META_REDIRECT_URI=http://localhost:8000/api/v1/oauth/meta/callback`

### BUG-002 — Google redirect URI mismatch (HIGH)
- **File:** `backend/.env` line 23
- **Problem:** `GOOGLE_REDIRECT_URI=http://localhost:8000/api/auth/google/callback`
- **Actual route:** `/api/v1/oauth/google/callback`
- **Impact:** Google OAuth callback will 404
- **Fix:** Change to `GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/oauth/google/callback`

### BUG-003 — FastAPI route ordering: `/overview/status` after `/{account_id}` (MEDIUM)
- **File:** `backend/app/api/social_accounts.py`
- **Problem:** `GET /overview/status` is defined AFTER `GET /{account_id}`, so FastAPI matches `overview` as a path parameter
- **Impact:** `GET /api/v1/social-accounts/overview/status` returns a 404 for account ID "overview"
- **Fix:** Move the `/overview/status` route definition BEFORE `/{account_id}`

### BUG-004 — Meta App Secret exposed in `.env` (SECURITY — INFORMATIONAL)
- **File:** `backend/.env`
- **Problem:** `META_APP_SECRET` is set with a real value. While `.env` is gitignored, this is a live credential.
- **Impact:** No immediate code issue, but the secret is in a plain file. If this repo is ever accidentally committed, the secret is exposed.
- **Note:** Standard dev practice — ensure `.gitignore` is respected.

---

## 9. Current Development Status

| Phase | Title | Status |
|---|---|---|
| 1 | Project Foundation & UI | ✅ COMPLETE |
| 2 | Supabase Auth & Database | ✅ COMPLETE |
| 3 | Business Onboarding | ✅ COMPLETE |
| 4 | Social Account Integration | ✅ COMPLETE (2 bugs need fixing) |
| 5 | Comment Retrieval | NOT STARTED |
| 6 | Facebook/Instagram Comments | NOT STARTED |
| 7 | YouTube Comments | NOT STARTED |
| 8 | Unified Inbox | NOT STARTED |
| 9 | AI Analysis | NOT STARTED |
| 10 | AI Reply Assistant | NOT STARTED |
| 11 | Business Insights + Analytics | NOT STARTED |
| 12 | Testing + Deployment | NOT STARTED |

---

## 10. How to Run Locally

```bash
# Frontend
cd frontend && npm install && npm run dev
# → http://localhost:5173

# Backend
cd backend
venv\Scripts\activate          # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000
# → http://localhost:8000/docs
```
