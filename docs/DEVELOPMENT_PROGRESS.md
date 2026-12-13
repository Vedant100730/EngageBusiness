# EngageBusiness — Development Progress

> Last updated: December 2026 | Audited against actual source code

---

## Phase Status Summary

| Phase | Title | Status | Tests |
|---|---|---|---|
| **1** | Project Foundation & UI | ✅ COMPLETE | Build passes |
| **2** | Supabase Auth & Database | ✅ COMPLETE | 18/18 security tests pass |
| **3** | Business Onboarding | ✅ COMPLETE | Manual tested |
| **4** | Social Account Integration | ✅ USER-VERIFIED LOCALLY | Facebook, Instagram, and YouTube shown connected in the local app |
| **5** | Comment Retrieval | ✅ USER-VERIFIED LOCALLY | Real comments synced and visible in Comments |
| **6** | Facebook/Instagram Comments | ✅ USER-VERIFIED LOCALLY | Real Facebook and Instagram comments visible |
| **7** | YouTube Comments | ✅ USER-VERIFIED LOCALLY | YouTube comments visible alongside Meta comments |
| **8** | Unified Inbox | ✅ USER-VERIFIED LOCALLY | Comments visible in Unified Inbox and Comments views |
| **9** | AI Comment Analysis | ✅ USER-VERIFIED LOCALLY | Comments analyzed through Gemini primary / Groq fallback |
| **10** | AI Reply Assistant | IMPLEMENTED — NEEDS LIVE VERIFICATION | Drafting, editing, approval gate, and platform publishers implemented; real posting needs user approval and platform permissions |
| **11** | Business Insights + Analytics + Notifications | IMPLEMENTED — NEEDS LIVE VERIFICATION | Static implementation review; automated tests/build not run |
| **12** | Testing + Security + Deployment | 🟡 IN PROGRESS | 48/48 backend tests pass; frontend lint and build pass |

---

## Phase 1 — Project Foundation & Professional UI ✅

**Status:** COMPLETED AND VERIFIED  
**Build result:** ✅ 2324 modules, 0 errors

### Completed Tasks
- [x] Project root: `.gitignore`, `README.md`
- [x] Frontend: Vite + React 18 + Tailwind CSS initialized
- [x] Design system: Tailwind config with full color palette + component classes
- [x] Common components: Button, Input, Badge, Card, Modal, Skeleton, EmptyState, Alert, Logo, LoadingSpinner, DemoBanner, ProtectedRoute
- [x] Layout components: Navbar, Sidebar (collapsible), TopBar, DashboardLayout, PublicLayout, AuthLayout, Footer
- [x] Landing page: Hero, Features, HowItWorks, Integrations, Pricing, About, CtaBanner
- [x] Auth pages UI: Login, Signup (with password strength meter), ForgotPassword, ResetPassword
- [x] Dashboard shell: 11 pages (Overview, SocialAccounts, Inbox, Comments, AIReplyAssistant, BusinessInsights, Analytics, BusinessProfile, Settings, Notifications, Help)
- [x] React Router v6: 3 layout groups, route guards
- [x] FastAPI: main.py, config.py, health check, CORS

### Files Created (key)
- `frontend/src/App.jsx`, `main.jsx`
- `frontend/src/styles/index.css`
- `frontend/src/utils/constants.js`
- `frontend/src/components/common/` (13 components)
- `frontend/src/components/layout/` (7 components)
- `frontend/src/components/landing/` (7 sections)
- `frontend/src/pages/` (all public + auth + dashboard pages)
- `backend/app/main.py`, `backend/app/core/config.py`

### Bugs Found and Fixed
- `active:bg-danger-800` Tailwind token doesn't exist → changed to `danger-700`
- `vite.config.js` alias `/src` → `path.resolve(__dirname, 'src')` for Windows

---

## Phase 2 — Supabase Auth & Database ✅

**Status:** COMPLETED AND VERIFIED  
**Tests:** 18/18 security tests PASS

### Completed Tasks
- [x] Supabase browser client (`frontend/src/lib/supabase.js`)
- [x] Supabase backend clients (`backend/app/core/database.py`)
- [x] Database schema — 12 tables (`001_initial_schema.sql`)
- [x] RLS policies — all 12 tables (`002_rls_policies.sql`)
- [x] Permissions grant (`004_grant_permissions.sql`)
- [x] AuthContext — real Supabase Auth (signUp, signIn, signOut, resetPassword, updatePassword, updateProfile)
- [x] JWT middleware — ES256 via JWKS, HS256 legacy fallback (`security.py`)
- [x] JWKS cache with 1-hour TTL and stale-cache fallback
- [x] Backend auth routes: `/api/v1/auth/{status,me,verify}`
- [x] Axios client with auto JWT injection (`services/api.js`)
- [x] Auth pages connected to real Supabase
- [x] 18-test security suite (`tests/test_security.py`)

### Files Created
- `frontend/src/lib/supabase.js`
- `frontend/src/context/AuthContext.jsx` (replaced mock)
- `frontend/src/services/api.js`
- `backend/app/core/database.py`
- `backend/app/core/security.py`
- `backend/app/api/auth.py`
- `database/migrations/001_initial_schema.sql`
- `database/migrations/002_rls_policies.sql`
- `database/migrations/004_grant_permissions.sql`
- `backend/tests/test_security.py`

### Bugs Fixed During Phase
- Initial `SUPABASE_URL` set to dashboard browser URL → fixed to `https://[project].supabase.co`
- Backend `.env` had wrong URL → fixed
- Supabase new projects use ES256, not HS256 → rewrote JWT verification to use JWKS

### Known Limitations
- `SUPABASE_JWT_SECRET` still kept in `.env` for HS256 fallback, but Supabase no longer uses it for new tokens

---

## Phase 3 — Business Onboarding ✅

**Status:** COMPLETED AND VERIFIED

### Completed Tasks
- [x] `schemas/business.py` — BusinessCreate, BusinessUpdate, BusinessResponse
- [x] `services/business.py` — get_by_owner, get_by_id, create, update, complete_onboarding, deactivate
- [x] `api/businesses.py` — 5 routes (GET /me, POST, PUT/:id, POST/:id/complete-onboarding, DELETE/:id)
- [x] `BusinessContext.jsx` — fetch, create, update, finishOnboarding, needsOnboarding, onboardingComplete
- [x] Onboarding wizard — 4-step flow (Welcome, Business Info, AI Context, Done)
- [x] Route guards — ProtectedRoute, OnboardingRoute, PublicOnlyRoute
- [x] BusinessProfile page — live edit connected to real backend
- [x] Sidebar shows real business name

### Bugs Fixed During Phase
- `needsOnboarding` only checked `!business` — should check `!onboardingComplete` (business can exist with `onboarding_complete=false`)
- Onboarding wizard lost `bizId` on page refresh → fixed with `useEffect` syncing from context
- Backend returned generic 500 when Supabase unconfigured → now returns 503 with helpful message
- `permission denied for table businesses` (error 42501) → fixed by running `004_grant_permissions.sql`

---

## Phase 4 — Social Account Integration

**Status:** USER-VERIFIED LOCALLY — user connected Facebook, Instagram, and YouTube accounts in the local app; production permissions and platform review remain external requirements.

### Completed Tasks
- [x] `services/encryption.py` — Fernet encrypt/decrypt, ENCRYPTION_KEY in .env
- [x] `schemas/social_account.py`
- [x] `services/social_account.py` — upsert (encrypt on write), list, get, tokens (internal), disconnect, mark_expired
- [x] `services/oauth/state.py` — CSRF state generation/validation, 10-min TTL
- [x] `services/oauth/meta.py` — Meta Graph API OAuth helpers
- [x] `services/oauth/google.py` — Google OAuth helpers
- [x] `api/oauth_meta.py` — /status, /initiate (auth required), /callback
- [x] `api/oauth_google.py` — /status, /initiate (auth required), /callback
- [x] `api/social_accounts.py` — GET list, GET /overview/status, GET /:id, DELETE /:id
- [x] `services/api.js` — socialAccountsApi (8 methods)
- [x] `SocialAccountsContext.jsx` — connectMeta, connectGoogle, disconnect, refresh, demo mode
- [x] `SocialAccounts.jsx` dashboard page — real connection UI

### Prerequisites corrected during Phase 5
- **BUG-001 fixed:** backend redirect URI now points to `/api/v1/oauth/meta/callback` (local `.env`, config default, and example).
- **BUG-002 fixed:** backend redirect URI now points to `/api/v1/oauth/google/callback` (local `.env`, config default, and example).
- **BUG-003:** status route was moved before the dynamic route for clarity. It was not actually shadowed: `/overview/status` has two path segments while `/{account_id}` has one.

### Tests
- Encryption: roundtrip ✅, tamper rejection ✅
- All endpoints return 401 without token ✅
- Build passes ✅
- User verified local OAuth connections for Facebook, Instagram, and YouTube. Production app review/verification remains separate.

---

## Phase 5 — Comment Retrieval

**Status:** USER-VERIFIED LOCALLY — user synced real comments from connected accounts and confirmed they appear in the app.

### Objectives
- Retrieve and normalize recent Facebook Page, Instagram media, and YouTube video comments using official APIs
- Store posts and comments with conflict-safe deduplication while preserving user-managed read/reply state
- Record each account sync in `sync_logs`; expose failure/partial outcomes
- Add owner/business-scoped comment listing, filtering, pagination, detail, read/status update, and manual sync endpoints
- Connect Inbox and Comments views to the live API outside demo mode

### Dependencies
- Phases 1–4 complete ✅
- Meta App must grant `pages_read_engagement`, `pages_read_user_content`, and Instagram comment permissions; App Review may be required outside app roles
- Google OAuth configured with YouTube credentials and the YouTube Data API enabled
- Frontend `VITE_DEMO_MODE=false` to exercise live API flows

### Files to Create
- `backend/app/services/social/facebook.py`
- `backend/app/services/social/instagram.py`
- `backend/app/services/social/youtube.py`
- `backend/app/services/comment_sync.py`
- `backend/app/schemas/comment.py`
- `backend/app/api/comments.py`
- `frontend/src/context/CommentsContext.jsx`
- `frontend/src/pages/dashboard/Inbox.jsx` and `Comments.jsx`

### Implemented API endpoints
- `GET /api/v1/comments` (owner-scoped, platform/status/read/search filters, pagination)
- `GET /api/v1/comments/{comment_id}`
- `PUT /api/v1/comments/{comment_id}` (read and reply status)
- `POST /api/v1/comments/sync` (sync all active accounts belonging to the authenticated user's business)

### Verification and limitations
- Focused provider normalization, deduplication, ownership guard, and route-registration tests: 6 passed.
- Frontend production build: passed; Vite reports the existing large-bundle warning.
- No database migration was required; the existing `comments`, `social_posts`, and `sync_logs` tables support this phase.
- User confirmed real Facebook, Instagram, and YouTube comments are visible in Comments and Unified Inbox. Public production access still depends on provider permissions/review.
- AI sentiment and intent are now implemented and user-verified under Phase 9.

### Key Technical Notes
- Deduplication: `UNIQUE(social_account_id, platform_comment_id)` — use upsert
- Token access: `SocialAccountService.get_tokens(account_id, owner_id)` returns decrypted tokens
- YouTube quota: `commentThreads.list` costs 1 quota unit per 100 results (daily limit: 10,000)
- Meta pagination: cursor-based via `after` cursor in response

---

## Phases 6–12 — Detailed Specifications

---

## Phase 6 — Facebook & Instagram Comment Retrieval

**Status:** USER-VERIFIED LOCALLY — user confirmed real Facebook and Instagram comments are visible and analyzed.

### Objectives
Retrieve real comments from connected Facebook Pages and Instagram Business accounts via the Meta Graph API, store them in the `comments` table, and display them in the inbox.

### Prerequisites
- Phase 5 complete (comment sync pipeline)
- BUG-001 fixed (META_REDIRECT_URI)
- Meta App with `pages_read_engagement`, `instagram_basic`, `instagram_manage_comments` permissions
- For public users: Meta App Review and Advanced Access approval

### What to Build

**Backend**
- `services/social/facebook.py`
  - `get_page_posts(page_id, page_token, since=None)` — fetch posts via Graph API `/{page_id}/feed`
  - `get_post_comments(post_id, page_token)` — fetch comments via `/{post_id}/comments?fields=id,message,from,created_time`
  - Cursor-based pagination (use `after` cursor from `paging.cursors`)
  - Return normalised comment dicts matching `comments` table schema
- `services/social/instagram.py`
  - `get_media_list(ig_account_id, page_token)` — fetch media via `/{ig_account_id}/media`
  - `get_media_comments(media_id, page_token)` — fetch comments via `/{media_id}/comments?fields=id,text,username,timestamp`
  - Handle rate limits (200 calls per hour per token)
- Update `services/comment_sync.py` to call Facebook + Instagram services
- Add `POST /api/v1/comments/sync/meta` route

**Frontend**
- Update `CommentsContext.jsx` to show platform filter for Instagram/Facebook
- `pages/dashboard/Inbox.jsx` — show real comments with platform badge

### Key API Endpoints
```
GET /{page_id}/feed
  ?fields=id,message,created_time,comments{id,message,from,created_time}
  &access_token={page_token}
  &limit=25
  &after={cursor}       ← pagination

GET /{media_id}/comments
  ?fields=id,text,username,timestamp,replies{id,text,username,timestamp}
  &access_token={page_token}
  &limit=50
```

### Token Handling
- Facebook Page tokens retrieved from `social_accounts` table via `SocialAccountService.get_tokens()`
- Long-lived Page tokens do not expire (generated from long-lived user token)
- Implement `services/oauth/meta.py::refresh_page_token()` for token renewal

### Acceptance Criteria
- Real Facebook Page comments appear in `/dashboard/inbox`
- Real Instagram comments appear in `/dashboard/inbox`
- No duplicates on re-sync
- Failed syncs logged to `sync_logs` with error_message
- Empty state if no Meta accounts connected

### External Credential Requirements
- `META_APP_ID` — set ✅
- `META_APP_SECRET` — set ✅
- Meta App must have `pages_read_engagement` permission granted
- For development: add test Facebook account as app tester in Meta Developer Console

### Complexity: HIGH

---

## Phase 7 — YouTube Comment Retrieval

**Status:** USER-VERIFIED LOCALLY — YouTube account connected and comments visible in the app.

### Objectives
Retrieve video comments from connected YouTube channels using the YouTube Data API v3.

### Prerequisites
- Phase 5 complete
- BUG-002 fixed (GOOGLE_REDIRECT_URI)
- Google Cloud project with YouTube Data API v3 enabled
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` configured

### What to Build

**Backend**
- `services/social/youtube.py`
  - `get_channel_videos(channel_id, access_token, max_results=50)` — via `search.list?type=video&channelId={id}`
  - `get_video_comments(video_id, access_token, max_results=100)` — via `commentThreads.list?videoId={id}&part=snippet,replies`
  - Handle token refresh: YouTube access tokens expire in ~1 hour
    - Use `refresh_access_token(refresh_token)` from `services/oauth/google.py`
    - Call `SocialAccountService.update_token()` after successful refresh
  - Handle quota exhaustion: return partial results, log warning
- Update `services/comment_sync.py` for YouTube
- Add `POST /api/v1/comments/sync/youtube` route

**Frontend**
- YouTube comments appear in Inbox with YouTube badge

### YouTube API Quota
```
Default daily quota: 10,000 units
commentThreads.list: 1 unit per request (100 comments per page)
search.list (find videos): 100 units per request
```
**Strategy:** Sync only the 50 most recent videos, up to 100 comments each.  
**Warning:** Log quota warnings to `sync_logs`.

### Token Refresh Flow
```python
# In comment_sync.py before each YouTube API call:
try:
    comments = youtube.get_video_comments(video_id, access_token)
except GoogleTokenExpiredError:
    new_tokens = google_oauth.refresh_access_token(refresh_token)
    SocialAccountService.update_token(account_id, owner_id, new_tokens["access_token"])
    comments = youtube.get_video_comments(video_id, new_tokens["access_token"])
```

### Acceptance Criteria
- Real YouTube comments appear in `/dashboard/inbox`
- Token refresh works automatically when access token expires
- Quota exhaustion is handled gracefully (partial results, no crash)
- Sync logged to `sync_logs`

### External Credential Requirements
- `GOOGLE_CLIENT_ID` — empty, needs configuration
- `GOOGLE_CLIENT_SECRET` — empty, needs configuration
- YouTube Data API v3 must be enabled in Google Cloud Console
- OAuth consent screen must be configured
- For sensitive scopes (`youtube.force-ssl`): Google verification required for public access

### Complexity: MEDIUM

---

## Phase 8 — Unified Inbox & Comment Management

**Status:** USER-VERIFIED LOCALLY — user confirmed comments are visible in both Unified Inbox and Comments.

### Objectives
Build a fully functional unified inbox with real data from all connected platforms, with filtering, search, sorting, and pagination.

### Prerequisites
- Phases 5, 6, 7 complete (comments in DB)

### What to Build

**Backend**
- Enhance `GET /api/v1/comments` with:
  - Pagination: `?page=1&limit=25`
  - Filters: `?platform=instagram&status=pending&sentiment=negative`
  - Search: `?search=delivery`
  - Sorting: `?sort=created_at&order=desc`
- `PUT /api/v1/comments/{id}/read` — mark as read
- `PUT /api/v1/comments/{id}/status` — update reply_status
- `GET /api/v1/comments/stats` — counts by status/sentiment/platform (for Overview cards)

**Frontend**
- Rebuild `pages/dashboard/Inbox.jsx` — real data with filters, search, pagination
- Rebuild `pages/dashboard/Comments.jsx` — table view with real data
- Rebuild `pages/dashboard/Overview.jsx` — real stats from `/api/v1/comments/stats`
- Update `CommentsContext.jsx` with pagination state
- Auto-sync trigger button (calls `POST /api/v1/comments/sync`)

### Database Changes
No schema changes needed. The `comments` table already has all required columns:
- `reply_status` (pending/approved/published/skipped/failed)
- `is_read`
- `sentiment` (from `comment_analysis` JOIN)

### Acceptance Criteria
- Inbox shows real comments from all connected platforms
- Filters work: platform, status, sentiment
- Search works: text content, author name
- Pagination works
- Overview cards show real counts
- Mark as read persists
- Empty state when no accounts connected

### Complexity: MEDIUM

---

## Phase 9 — AI Comment Analysis

**Status:** USER-VERIFIED LOCALLY — the user confirmed all synced comments were analyzed; the UI reported Gemini quota errors while Groq analyzed the remaining comments. Strict Groq JSON Schema output was added for structured analysis. No schema migration is needed because `comment_analysis` already exists.

### Objectives
Analyse each stored comment using an LLM to determine sentiment, intent, priority, key topics, and a brief summary. Store results in `comment_analysis` table.

### Prerequisites
- Phase 8 complete (comments in DB)
- `GEMINI_API_KEY` configured in `backend/.env`

### What to Build

**Backend**
- `services/ai/provider.py` — modular AI provider interface
  ```python
  class AIProvider(ABC):
      async def analyse_comment(self, comment_text: str, business_context: dict) -> CommentAnalysis:
          ...
      async def generate_reply(self, comment: dict, business: dict, style: str) -> str:
          ...
  ```
- `services/ai/gemini.py` — Gemini REST primary (model set by `AI_MODEL`, default `gemini-3.8-flash`)
- `services/ai/groq.py` — Groq chat-completions fallback (model set by `GROQ_MODEL`, default `openai/gpt-oss-20b`)
- `AI_FALLBACK_PROVIDER=groq` — used automatically if the primary analysis provider errors
  - Uses structured JSON output and validates every response before saving
  - Prompt includes business name, description, products, tone
- `services/ai/analyser.py` — orchestrates analysis pipeline
  - Batch operation for up to 10 unanalysed comments (one provider request per comment)
  - Validate AI output before saving (required fields present, valid enum values)
  - Save to `comment_analysis` table
- `schemas/comment_analysis.py` — CommentAnalysisResponse
- `api/ai.py` — routes:
  - `POST /api/v1/ai/analyse/{comment_id}` — analyse single comment
  - `POST /api/v1/ai/analyse/batch` — analyse multiple comments
  - `GET /api/v1/ai/analysis/{comment_id}` — get analysis result

**Frontend**
- Show sentiment badge on each comment in Inbox (from JOIN with comment_analysis)
- Show intent and priority labels
- Trigger analysis buttons for individual comments or batches of up to 10 unanalysed comments
- Display analysis results and configuration guidance in both Comments and Unified Inbox

### AI Prompt Structure
```
You are analysing a customer comment for a business.

Business: {business.name}
Category: {business.category}
Description: {business.description}

Customer comment: "{comment.text}"

Respond in JSON with this exact structure:
{
  "sentiment": "positive|neutral|negative|mixed",
  "sentiment_score": 0.0-1.0,
  "intent": "appreciation|complaint|product_inquiry|service_inquiry|suggestion|purchase_interest|general_feedback|other",
  "priority": "low|medium|high",
  "topics": ["topic1", "topic2"],
  "summary": "one sentence summary",
  "language": "en"
}
```

### Validation Rules
- Invalid enum values or malformed output are rejected by schema validation; no partial analysis is saved.
- Never store AI output that lacks a valid `sentiment` field

### Cost Management
- Cost and rate limits depend on the selected Gemini model and current Google AI Studio quota.
- Each comment is sent as an individual structured-output request; batch processing is capped at 10 comments with limited concurrency.

### Acceptance Criteria
- Every comment has a corresponding `comment_analysis` row after analysis
- Sentiment shows in Inbox as coloured badge
- Priority HIGH comments are visually highlighted
- Reanalysis updates the existing analysis row for that comment.
- Batch operations are capped at 10 comments and limited to three concurrent provider requests.

### External Requirements
- `GEMINI_API_KEY` and `GROQ_API_KEY` — configured in local `backend/.env`.
- `AI_PROVIDER=gemini`, `AI_FALLBACK_PROVIDER=groq`, `AI_MODEL=gemini-3.8-flash`, and `GROQ_MODEL=openai/gpt-oss-20b` select provider order and models.

### Complexity: HIGH

---

## Phase 10 — AI Reply Assistant & Human Approval

**Implementation status:** Backend draft generation and provider fallback, owner-scoped draft/edit/approval/publish endpoints, platform publishers, paginated queue UI, one-click sequential generation for all missing drafts, and a human confirmation before posting are implemented. Live posting has been verified against Facebook; database audit migration and end-to-end checks for the other platforms remain outstanding.

### Implemented endpoints
- `GET /api/v1/ai/reply/queue?limit=50&offset=0&sentiment=positive` — owner-scoped queue with analysis and active drafts; optional positive/neutral/negative filtering is applied before pagination across the full queue
- `POST /api/v1/ai/reply/{comment_id}` — generate a new draft
- `PUT /api/v1/ai/reply/suggestions/{suggestion_id}` — save an edit before approval
- `POST /api/v1/ai/reply/suggestions/{suggestion_id}/regenerate` — create a replacement draft
- `POST /api/v1/ai/reply/suggestions/{suggestion_id}/approve` — record explicit approval
- `POST /api/v1/ai/reply/suggestions/{suggestion_id}/publish` — publish only an approved active draft

The AI Reply Assistant can generate missing drafts for the entire queue in one action. Generation is sequential and reports progress; existing drafts are preserved. Approval and publishing remain individual actions per comment. Sentiment filters and their counts cover the full queue and retain pagination over matching results.

The existing `ai_reply_suggestions` and `published_replies` tables are reused. Apply `database/migrations/005_reply_publish_guard.sql` in Supabase before using Phase 10 publishing; it prevents duplicate concurrent sends for one suggestion. Live posting depends on the connected account's platform permissions. YouTube replies require the `youtube.force-ssl` OAuth scope.

### Objectives
Generate AI-powered reply suggestions for comments, allow users to edit and approve them, and publish approved replies back to the original platform.

### Prerequisites
- Phase 9 complete (comment analysis)
- Platform-specific publish permissions (see below)

### What to Build

**Backend**
- `services/ai/reply_generator.py`
  - Uses business profile (description, products, tone, target audience)
  - Uses comment analysis (sentiment, intent) for context
  - Generates reply in requested style (Professional/Friendly/Casual/Empathetic/Appreciative/Short and Direct)
  - Returns natural language reply, not promotional, not robotic
- `services/social/publisher.py`
  - `publish_facebook_reply(comment_id, reply_text, page_token)` — via `POST /{comment_id}/comments`
  - `publish_instagram_reply(comment_id, reply_text, page_token)` — via `POST /{comment_id}/replies`
  - `publish_youtube_reply(comment_id, reply_text, access_token)` — via `comments.insert`
  - On success: create row in `published_replies`
  - On failure: update `comment.reply_status = failed`, log error
- `api/ai.py` additions:
  - `POST /api/v1/ai/reply/{comment_id}` — generate a reply suggestion
  - `PUT /api/v1/ai/reply/suggestions/{suggestion_id}` — save edits before approval
  - `POST /api/v1/ai/reply/suggestions/{suggestion_id}/approve` — human approval gate
  - `POST /api/v1/ai/reply/suggestions/{suggestion_id}/publish` — publish an approved active reply
  - `POST /api/v1/ai/reply/suggestions/{suggestion_id}/regenerate` — generate a new suggestion

**Frontend**
- Rebuild `pages/dashboard/AIReplyAssistant.jsx` — full working UI:
  - Comment display with sentiment
  - Reply style selector (6 styles)
  - Generated reply text (editable)
  - Regenerate button
  - Approve button (sets is_approved = true, enables Publish)
  - Publish button (calls publish endpoint)
  - Published confirmation

### Critical Rule: Human Approval Gate
```python
# In publish endpoint:
suggestion = db.table("ai_reply_suggestions").select("*").eq("id", suggestion_id).single()
if not suggestion["is_approved"]:
    raise HTTPException(403, "Reply must be approved before publishing.")
```
**This check must never be removed or bypassed.**

### Publishing Permissions Required
| Platform | Permission | Status |
|---|---|---|
| Facebook | `pages_manage_engagement` | Included in current Meta scopes |
| Instagram | `instagram_manage_comments` | Included in current Meta scopes |
| YouTube | `youtube.force-ssl` | Requires Google OAuth verification for public use |

### Acceptance Criteria
- AI generates a relevant, grammatically correct reply for any comment
- Reply reflects the business's communication tone
- User can edit the generated reply
- Clicking Publish with unapproved reply raises error
- Approved + published reply appears in `published_replies` table
- `comments.reply_status` updated to "published"
- Published reply visible in original platform (when real credentials used)

### Complexity: HIGH

---

## Phase 11 — Business Insights, Analytics & Notifications

**Implementation status:** Owner-scoped insight generation/list/read/dismiss APIs, aggregate analytics APIs and dashboard, event-based notifications, expiring-token notifications, and live frontend screens are implemented. The Analytics charts distinguish total comment volume from analysed sentiment, fill missing dates, and show sentiment mix plus horizontal platform/topic comparisons. No new database schema is required; the existing `business_insights` and `notifications` tables are used. Needs live verification with the connected Supabase project and AI provider. Automated tests/build were not run in this implementation pass.

### Objectives
Generate AI-powered business recommendations from comment patterns. Build real analytics dashboard. Implement in-app notification system.

### Prerequisites
- Phase 9 complete (comment analysis)
- Sufficient comment volume for pattern detection (at least 20+ analysed comments)

### Business Insights

**Backend**
- `services/ai/insights_generator.py`
  - Aggregate comment_analysis data: group by sentiment, intent, topics
  - Identify patterns: >3 complaints about same topic = insight
  - Generate insight with title, description, recommendation, impact_level
  - Link to supporting comment IDs
  - Prompt example:
    ```
    Based on 47 customer comments:
    - 12 complaints mention "delivery"
    - 8 questions ask about "pricing"
    - 15 positive comments mention "quality"
    Generate 3 business insights in JSON format: [{ title, description, recommendation, impact_level, supporting_topics }]
    ```
- `schemas/insight.py` — BusinessInsightResponse
- `api/insights.py`:
  - `GET /api/v1/insights` — list insights
  - `POST /api/v1/insights/generate` — trigger generation
  - `PUT /api/v1/insights/{id}/dismiss`
  - `PUT /api/v1/insights/{id}/read`

**Frontend**
- Rebuild `pages/dashboard/BusinessInsights.jsx` with real insight cards

### Analytics

**Backend**
- `api/analytics.py`:
  - `GET /api/v1/analytics/summary?from=2026-11-01&to=2026-12-01` — totals
  - `GET /api/v1/analytics/sentiment-trend` — sentiment over time
  - `GET /api/v1/analytics/platform-breakdown` — per platform
  - `GET /api/v1/analytics/reply-rate` — % comments with published replies
  - `GET /api/v1/analytics/top-topics` — most common comment topics
  All queries: SQL aggregations on `comments` + `comment_analysis` JOINs

**Frontend**
- Rebuild `pages/dashboard/Analytics.jsx` with real API data
- Date range picker (7d / 30d / 90d / custom)

### Notifications

**Backend**
- `services/notification.py` — `create_notification(owner_id, type, title, message, related_id)`
- Triggers:
  - New comments synced → notification type `new_comments`
  - HIGH priority negative comment → type `negative_feedback`
  - Token expiry within 7 days → type `account_expiry`
  - Reply publish failed → type `reply_failed`
- `api/notifications.py`:
  - `GET /api/v1/notifications` — paginated list
  - `PUT /api/v1/notifications/{id}/read`
  - `PUT /api/v1/notifications/read-all`
  - `GET /api/v1/notifications/unread-count`

**Frontend**
- TopBar notification bell shows unread count (from `/unread-count`)
- Rebuild `pages/dashboard/Notifications.jsx` with real notifications
- Poll for new notifications every 60 seconds (or use Supabase Realtime)

### Complexity: HIGH

---

## Phase 12 — Testing, Security Hardening & Deployment

### Objectives
Comprehensive test suite, security audit, and production deployment preparation.

### Testing

**New test files to create:**
- `tests/test_business.py`
  - Owner can create business
  - Owner can update own business
  - Owner cannot update another user's business (tenant isolation)
  - 409 returned if business already exists
- `tests/test_social_accounts.py`
  - Owner can list own accounts
  - Owner cannot access another user's accounts
  - Disconnect clears tokens
  - Tokens never appear in API responses
- `tests/test_comments.py`
  - Deduplication: same comment_id doesn't create duplicate rows
  - Owner cannot see another user's comments
  - Filters and pagination work correctly
- `tests/test_ai.py`
  - AI output validated before saving
  - Invalid AI responses are rejected
  - Approval gate blocks unapproved publish
- `tests/test_tenant_isolation.py`
  - Create User A and User B
  - User A's comments not visible to User B
  - User A's business not accessible by User B
  - Attempting cross-tenant access returns 404 not 403 (don't reveal existence)

**Security Hardening**
- Add rate limiting to auth endpoints (use `slowapi` package)
- Add `Strict-Transport-Security` header in production
- Validate `Content-Type` header on all POST/PUT endpoints
- Review and tighten CORS in production (`CORS_ORIGINS` must not use wildcards)
- Rotate `ENCRYPTION_KEY` migration guide (re-encrypt all tokens)
- Audit all error messages — ensure no internal details leaked to clients

**Deployment Preparation**
- `frontend/vercel.json` — Vercel deployment config with SPA rewrite rules
- `backend/render.yaml` or `backend/Procfile` — Render deployment config
- `backend/.env.production.example` — production env vars with real redirect URIs
- Update `META_REDIRECT_URI` and `GOOGLE_REDIRECT_URI` to production URLs
- Configure Supabase Auth URL to production frontend URL
- Add `ENVIRONMENT=production` check in backend for TrustedHostMiddleware

**Documentation**
- `docs/DEPLOYMENT_GUIDE.md` — step-by-step Vercel + Render deployment
- `docs/META_INTEGRATION_GUIDE.md` — Meta App Review requirements
- `docs/YOUTUBE_INTEGRATION_GUIDE.md` — Google OAuth consent screen setup

### Acceptance Criteria
- All existing 18 tests still pass
- Tenant isolation tests pass (most critical)
- No plaintext tokens in DB
- All endpoints return appropriate errors (not 500) on bad input
- Frontend deployable to Vercel
- Backend deployable to Render
- Production environment variables documented

### Complexity: MEDIUM

---

## Open Issues

| ID | Severity | Description | File | Fixed |
|---|---|---|---|---|
| BUG-001 | HIGH | META_REDIRECT_URI wrong path | `backend/.env`, config, example | ✅ |
| BUG-002 | HIGH | GOOGLE_REDIRECT_URI wrong path | `backend/.env`, config, example | ✅ |
| BUG-003 | MEDIUM | Static status route ordering | `backend/app/api/social_accounts.py` | ✅ (ordering cleaned up; route was not shadowed) |
| DEBT-001 | LOW | OAuth state store is in-memory — won't work with multiple backend instances | `services/oauth/state.py` | ❌ (Phase 12) |
| DEBT-002 | LOW | No token refresh implemented for Meta long-lived tokens | `services/oauth/meta.py` | ❌ (Phase 6) |
| DEBT-003 | LOW | No token refresh implemented for Google/YouTube | `services/oauth/google.py` | ❌ (Phase 7) |
| DEBT-004 | MEDIUM | Tenant isolation not automated-tested | `tests/` | ❌ (Phase 12) |

---

## Phase 12 — Testing, Security & Deployment (In Progress)

### Implemented in this pass
- Corrected the comment-route OpenAPI test to inspect the FastAPI instance wrapped by CORS middleware.
- Added mocked service tests for business ownership filters, social-account owner/business scoping, token clearing on disconnect, and token-free response serialization.
- Added production settings validation that rejects wildcard, non-HTTPS, and empty CORS origin lists; production trusted hosts are configurable through `ALLOWED_HOSTS`.
- Added the production `Strict-Transport-Security` response header.
- Added Vercel SPA rewrite, Render service template, production environment-variable example, and deployment guide.
- Added an ESLint 9 flat config and removed unused imports/variables and hook dependency warnings found by the first lint run.
- Added shared SlowAPI rate limiting with Redis storage required in production, plus validated Cloudflare visitor-IP handling that ignores `X-Forwarded-For`.
- Enforced JSON media types for API mutations and added tests for content-type rejection and auth rate limits.
- Replaced raw exception text in API error responses/logging with generic client messages and sanitized server logs.
- Added production configuration coverage for Redis-backed limiter settings and IP key selection.
- Initialized the local Git repository and pushed the reviewed source to the public `Vedant100730/EngageBusiness` GitHub repository (`main`, initial application commit). Confirmed real backend/frontend `.env` files were ignored; only example templates were included.
- Pinned the Render backend to Python 3.11 after the default Python 3.14 build could not install the pinned `pydantic-core`; Render backend deployment now succeeds.
- Deployed the frontend to Vercel and the backend to Render. Updated the production CORS allowlist for the deployed frontend origin.
- Improved public landing page CTA contrast, removed platform credential/setup warnings from marketing cards, and removed paid plan offers until billing is implemented.

### Verification status
- Backend full suite: 48 passed (`python -m pytest tests -q`, run outside the sandbox so Windows could create its asyncio socket pair).
- Python compile check: passed.
- Frontend ESLint: passed.
- Frontend Vite production build: passed; Vite reports the existing 1 MB bundle-size advisory.

### Remaining before Phase 12 can be marked complete
- Add route-level tests for reply approval/publishing, malformed request bodies, and broader tenant isolation; current owner-scope tests are mocked service tests, not Supabase RLS integration tests.
- Complete live Supabase/RLS and provider deployment checks, including a cross-tenant access attempt against the deployed environment.
- Finish live production smoke checks for signup/login, API connectivity, and CORS using the deployed Vercel origin.
- Confirm production provider redirect allowlists and complete Meta/Google OAuth verification when their app credentials and platform approvals are ready.
- Replace the in-memory OAuth state store before running multiple backend instances.
