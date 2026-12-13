# EngageBusiness — API Documentation

> Verified against actual source code — December 2026
> Base URL (dev): `http://localhost:8000`
> All protected endpoints require: `Authorization: Bearer <supabase_jwt>`

---

## Authentication Notes

All protected endpoints verify ES256 JWTs issued by Supabase. The backend:
1. Reads the JWT `alg` and `kid` from the header without trusting them
2. For ES256: fetches the public key from `SUPABASE_URL/auth/v1/.well-known/jwks.json`
3. For HS256 (legacy): uses `SUPABASE_JWT_SECRET` to verify the HMAC
4. Rejects all other algorithms

---

## System Endpoints

### GET /health
**Auth:** None  
**Purpose:** Health check for deployment platforms  
**Response:**
```json
{
  "status": "ok",
  "service": "EngageBusiness API",
  "version": "0.1.0",
  "environment": "development",
  "demo_mode": true,
  "timestamp": "2026-12-04T12:00:00+00:00",
  "integrations": {
    "supabase": true,
    "encryption": true,
    "meta_oauth": false,
    "google_oauth": false
  }
}
```

### GET /api/v1
**Auth:** None  
**Purpose:** API root with endpoint listing  

---

## Authentication Endpoints

### GET /api/v1/auth/status
**Auth:** None  
**Purpose:** Check if Supabase credentials are configured  
**Response:**
```json
{ "configured": true, "message": "Supabase authentication is configured." }
```

### GET /api/v1/auth/me
**Auth:** Bearer JWT (required)  
**Purpose:** Returns the authenticated user's profile  
**Response:**
```json
{
  "id": "uuid-string",
  "email": "user@example.com",
  "full_name": "Jane Smith",
  "created_at": "2026-12-01T10:00:00Z"
}
```
**Errors:** `401` if token missing/invalid, `503` if Supabase JWT secret not configured

### POST /api/v1/auth/verify
**Auth:** Bearer JWT (required)  
**Purpose:** Verify a JWT is still valid  
**Response:**
```json
{ "valid": true, "user_id": "uuid", "email": "user@example.com" }
```

---

## Business Endpoints

### GET /api/v1/businesses/me
**Auth:** Bearer JWT  
**Purpose:** Get the authenticated user's business profile  
**Response:** Business object (see schema below)  
**Errors:** `404` if no business exists (triggers onboarding redirect)

### POST /api/v1/businesses
**Auth:** Bearer JWT  
**Purpose:** Create a new business profile (called during onboarding step 1)  
**Body:**
```json
{
  "name": "Acme Store",
  "category": "E-commerce",
  "description": "A premium lifestyle store selling...",
  "website_url": "https://acme.com",
  "business_email": "hello@acme.com",
  "business_phone": "+1 555 000 0000",
  "location": "New York, NY",
  "products_services": "...",
  "target_audience": "...",
  "communication_tone": "Professional"
}
```
**Required fields:** `name`, `category`, `description`  
**Response:** 201 Business object  
**Errors:** `409` if business already exists

### PUT /api/v1/businesses/{id}
**Auth:** Bearer JWT  
**Purpose:** Update business profile (Business Profile dashboard page)  
**Body:** Any subset of BusinessCreate fields  
**Errors:** `404` if not found or not owned by user

### POST /api/v1/businesses/{id}/complete-onboarding
**Auth:** Bearer JWT  
**Purpose:** Mark onboarding as complete (called in onboarding step 3)  
**Response:** Updated business object with `onboarding_complete: true`

### DELETE /api/v1/businesses/{id}
**Auth:** Bearer JWT  
**Purpose:** Soft-deactivate a business  
**Response:** 204 No Content

**Business Object Schema:**
```json
{
  "id": "uuid",
  "owner_id": "uuid",
  "name": "string",
  "category": "string | null",
  "description": "string | null",
  "website_url": "string | null",
  "business_email": "string | null",
  "business_phone": "string | null",
  "location": "string | null",
  "products_services": "string | null",
  "target_audience": "string | null",
  "communication_tone": "Professional",
  "is_active": true,
  "onboarding_complete": false,
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

---

## Social Account Endpoints

### GET /api/v1/social-accounts
**Auth:** Bearer JWT  
**Purpose:** List all connected social accounts for the user's business  
**Response:** Array of SocialAccountResponse objects (tokens never included)

### GET /api/v1/social-accounts/overview/status
**Auth:** Bearer JWT  
**Purpose:** Returns connection status for all three platforms  
**Note:** It is registered before the dynamic route for clarity. The two-segment path is not shadowed by `/{account_id}`.
**Response:**
```json
{
  "instagram": { "connected": false, "expired": false, "credentials_set": true, "account": null },
  "facebook":  { "connected": false, "expired": false, "credentials_set": true, "account": null },
  "youtube":   { "connected": false, "expired": false, "credentials_set": false, "account": null }
}
```

### GET /api/v1/social-accounts/{id}
**Auth:** Bearer JWT  
**Purpose:** Get a single social account by ID (ownership verified)

### DELETE /api/v1/social-accounts/{id}
**Auth:** Bearer JWT  
**Purpose:** Soft-disconnect an account (clears tokens, sets status=disconnected)  
**Response:** 204 No Content

**SocialAccountResponse Schema:**
```json
{
  "id": "uuid",
  "business_id": "uuid",
  "owner_id": "uuid",
  "platform": "instagram | facebook | youtube",
  "platform_account_id": "string",
  "account_name": "string | null",
  "account_username": "string | null",
  "account_avatar_url": "string | null",
  "page_id": "string | null",
  "page_name": "string | null",
  "scope": "string | null",
  "status": "active | expired | revoked | disconnected",
  "token_expires_at": "timestamp | null",
  "last_synced_at": "timestamp | null",
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```
**Note:** `access_token_enc` and `refresh_token_enc` are NEVER returned in this response.

---

## OAuth Endpoints

### GET /api/v1/oauth/meta/status
**Auth:** None  
**Purpose:** Check if META_APP_ID and META_APP_SECRET are configured  

### GET /api/v1/oauth/meta/initiate
**Auth:** Bearer JWT  
**Purpose:** Start Meta (Instagram + Facebook) OAuth flow  
**Response:**
```json
{ "authorization_url": "https://www.facebook.com/...", "state": "csrf-token-string" }
```
**Errors:** `503` if Meta credentials not configured, `400` if no business profile

### GET /api/v1/oauth/meta/callback
**Auth:** None (OAuth callback from Meta)  
**Query params:** `code`, `state` (or `error`)  
**Purpose:** Exchanges code for token, stores encrypted account, redirects browser  
**On success:** Redirects to `{FRONTEND_URL}/dashboard/social-accounts?connected=meta`  
**On error:** Redirects to `{FRONTEND_URL}/dashboard/social-accounts?error=meta_oauth_failed&reason=...`  
**Configuration:** `META_REDIRECT_URI` must match the registered callback, locally `http://localhost:8000/api/v1/oauth/meta/callback`.

### GET /api/v1/oauth/google/status
**Auth:** None  
**Purpose:** Check if Google credentials configured  

### GET /api/v1/oauth/google/initiate
**Auth:** Bearer JWT  
**Purpose:** Start Google OAuth flow for YouTube  

### GET /api/v1/oauth/google/callback
**Auth:** None (OAuth callback from Google)  
**Purpose:** Exchanges code, stores YouTube channel, redirects  
**Configuration:** `GOOGLE_REDIRECT_URI` must match the registered callback, locally `http://localhost:8000/api/v1/oauth/google/callback`.

---

## Comment Endpoints (Phase 5)

### GET /api/v1/comments
**Auth:** Bearer JWT  
**Purpose:** List comments for the authenticated user's active business.  
**Query parameters:** `page` (1-based, default 1), `limit` (1–100, default 25), `platform`, `status`, `is_read`, `search`.  
**Response:** `{ "items": [...], "page": 1, "limit": 25, "total": 0 }`  
Results exclude hidden comments and include related post title, platform post ID, and URL when available. Each result includes an `analysis` object when an AI analysis exists.

### GET /api/v1/comments/{comment_id}
**Auth:** Bearer JWT  
**Purpose:** Return one comment belonging to the authenticated user's business. Other owners' comments return 404.

### PUT /api/v1/comments/{comment_id}
**Auth:** Bearer JWT  
**Purpose:** Update comment read state or a user-managed reply workflow status.  
**Body:** `{ "is_read": true }` and/or `{ "reply_status": "pending|approved|skipped" }`. Published/failed states are written by the Phase 10 publishing workflow.

### POST /api/v1/comments/sync
**Auth:** Bearer JWT  
**Purpose:** Sync active social accounts for the authenticated user's business. Tokens and owner IDs are never accepted from the request. Each account gets a `sync_logs` record; the response reports per-account completion or failure.

## AI Comment Analysis (Phase 9)

All endpoints require a Bearer JWT and operate only on the authenticated user's active business.

### GET /api/v1/ai/status
Returns whether the configured AI provider is ready. Does not return secrets.

### POST /api/v1/ai/analyse/{comment_id}
Analyses one visible comment, validates the structured result, and upserts it into `comment_analysis`.

### POST /api/v1/ai/analyse/batch
Analyses up to 10 unanalysed comments. Optional body: `{ "limit": 10 }`. Returns per-comment success/failure and whether more comments remain.

### GET /api/v1/ai/analysis/{comment_id}
Returns the saved analysis for a comment owned by the current user.

**Configuration:** `AI_PROVIDER=gemini`, `AI_FALLBACK_PROVIDER=groq`, `AI_MODEL=gemini-3.8-flash`, `GROQ_MODEL=openai/gpt-oss-20b`, and the corresponding API keys in `backend/.env`. The backend tries Groq when Gemini errors. Restart the backend after changing keys or settings. If neither provider is configured, the endpoint returns HTTP 503; when both providers fail, the endpoint returns HTTP 502 with provider-specific reasons. A Gemini HTTP 503 means temporary upstream overload; HTTP 429 indicates a rate or project quota limit.

## AI Reply Assistant (Phase 10)

All endpoints require a Bearer JWT and are scoped to the authenticated user's active business.

### GET /api/v1/ai/reply/queue?limit=50&offset=0
Returns a paginated queue of comments not yet published or skipped, with any saved analysis and active draft.

### POST /api/v1/ai/reply/{comment_id}
Generates and saves a reply draft. Body: `{ "style": "Professional" }`. Supported styles: Professional, Friendly, Casual, Empathetic, Appreciative, Short and Direct.

### PUT /api/v1/ai/reply/suggestions/{suggestion_id}
Saves an edited draft before approval. Body: `{ "edited_text": "..." }`.

### POST /api/v1/ai/reply/suggestions/{suggestion_id}/regenerate
Creates a replacement draft using the saved style.

### POST /api/v1/ai/reply/suggestions/{suggestion_id}/approve
Approves the active draft. Editing is locked after approval; regenerate to create a new unapproved draft.

### POST /api/v1/ai/reply/suggestions/{suggestion_id}/publish
Publishes only an approved draft and records the result in `published_replies`. YouTube requires the `youtube.force-ssl` scope. A confirmation step in the UI precedes this request.

Apply `database/migrations/005_reply_publish_guard.sql` before using publishing; the partial unique index prevents duplicate simultaneous sends for the same suggestion.

## Business Insights (Phase 11)

All endpoints require a Bearer JWT and are scoped to the authenticated user's business.

- `GET /api/v1/insights?limit=50&offset=0` — list active insights.
- `POST /api/v1/insights/generate` — generate up to three insights from aggregated analysis data; requires 20 analysed comments.
- `PUT /api/v1/insights/{id}/read` and `PUT /api/v1/insights/{id}/dismiss` — manage insight state.

## Analytics (Phase 11)

- `GET /api/v1/analytics/dashboard?from=YYYY-MM-DD&to=YYYY-MM-DD` — summary, sentiment trend, platform breakdown, reply rate, and topics in one response.
- `GET /api/v1/analytics/summary`, `/sentiment-trend`, `/platform-breakdown`, `/reply-rate`, `/top-topics` — individual analytics views. Date parameters are optional; the default is the last 30 days. Maximum range is 366 days.

## Notifications (Phase 11)

- `GET /api/v1/notifications?limit=30&offset=0` — paginated notifications and unread count.
- `GET /api/v1/notifications/unread-count` — unread count for the business.
- `PUT /api/v1/notifications/{id}/read` and `PUT /api/v1/notifications/read-all` — mark notifications read.

Notifications are created for newly synced comments, high-priority negative feedback, expiring social tokens, generated insights, and failed reply publishing.
