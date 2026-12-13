# EngageBusiness — Database Schema

> PostgreSQL on Supabase · Multi-tenant · Row Level Security enforced

---

## Migration Files

| File | Description | Run order |
|---|---|---|
| `database/migrations/001_initial_schema.sql` | All tables, enums, indexes, triggers | 1st |
| `database/migrations/002_rls_policies.sql` | Row Level Security policies | 2nd |
| `database/migrations/003_demo_seed.sql` | Optional dev/test sample data | 3rd (optional) |

Run all migrations in the **Supabase SQL Editor** (Project → SQL Editor → New Query).

---

## Security Model

- Every table has `owner_id UUID REFERENCES auth.users(id)` 
- All tables have `ENABLE ROW LEVEL SECURITY`
- Every SELECT/INSERT/UPDATE/DELETE policy checks `auth.uid() = owner_id`
- No user can ever read or modify another user's data at the database layer
- The backend independently verifies ownership in every route handler (defence in depth)
- The Supabase **service role key** (admin client) bypasses RLS — it is **never** sent to the browser

---

## Entity Relationship Overview

```
auth.users (Supabase managed)
    │
    ├─── profiles          (1:1 — auto-created by trigger on signup)
    │
    └─── businesses        (1:many — initially 1 per user)
              │
              ├─── social_accounts    (1:many per business)
              │         │
              │         └─── social_posts       (1:many per account)
              │                   │
              │                   └─── comments  (1:many per post)
              │                             │
              │                             ├─── comment_analysis     (1:1)
              │                             ├─── ai_reply_suggestions (1:many)
              │                             └─── published_replies    (1:many)
              │
              ├─── business_insights  (1:many per business)
              ├─── notifications      (1:many per business)
              └─── sync_logs          (1:many per account)
```

---

## Table Reference

### `profiles`
Extends `auth.users`. Created automatically by the `handle_new_user` trigger when a user signs up.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | References `auth.users(id)` |
| `email` | TEXT | Copied from auth.users |
| `full_name` | TEXT | From signup metadata |
| `avatar_url` | TEXT | Optional profile photo |
| `created_at` | TIMESTAMPTZ | |
| `updated_at` | TIMESTAMPTZ | Auto-updated by trigger |

---

### `businesses`
One per user initially. Provides business context used by the AI for reply generation.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `owner_id` | UUID FK | → auth.users |
| `name` | TEXT NOT NULL | Business name |
| `category` | TEXT | e.g. "E-commerce" |
| `description` | TEXT | Used as AI context |
| `website_url` | TEXT | Optional |
| `business_email` | TEXT | Optional |
| `business_phone` | TEXT | Optional |
| `location` | TEXT | Optional |
| `products_services` | TEXT | AI context |
| `target_audience` | TEXT | AI context |
| `communication_tone` | TEXT | Default: "Professional" |
| `is_active` | BOOLEAN | Soft disable |
| `onboarding_complete` | BOOLEAN | Drives onboarding redirect |
| `created_at` / `updated_at` | TIMESTAMPTZ | |

---

### `social_accounts`
OAuth-connected Instagram, Facebook, or YouTube accounts.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `business_id` | UUID FK | → businesses |
| `owner_id` | UUID FK | → auth.users (RLS) |
| `platform` | ENUM | `instagram` \| `facebook` \| `youtube` |
| `platform_account_id` | TEXT | Platform's own user/page ID |
| `account_name` / `username` / `avatar_url` | TEXT | Display info |
| `access_token_enc` | TEXT | **Fernet-encrypted** — never store plaintext |
| `refresh_token_enc` | TEXT | **Fernet-encrypted** |
| `token_expires_at` | TIMESTAMPTZ | For expiry alerts |
| `page_id` / `page_name` | TEXT | Facebook/Instagram linked page |
| `scope` | TEXT | Granted OAuth scopes |
| `status` | ENUM | `active` \| `expired` \| `revoked` \| `disconnected` |
| `last_synced_at` | TIMESTAMPTZ | |

**Security note:** Tokens are encrypted using `cryptography.fernet` before INSERT and decrypted in memory when needed. The encryption key is stored in `ENCRYPTION_KEY` env var — never in the database.

---

### `comments`
Customer comments retrieved from connected social platforms.

| Column | Type | Notes |
|---|---|---|
| `id` | UUID PK | |
| `social_account_id` | UUID FK | → social_accounts |
| `social_post_id` | UUID FK | → social_posts (nullable) |
| `business_id` / `owner_id` | UUID FK | RLS keys |
| `platform` | ENUM | Source platform |
| `platform_comment_id` | TEXT UNIQUE | Deduplication key |
| `author_name` / `author_id` / `author_avatar_url` | TEXT | Customer identity |
| `text` | TEXT NOT NULL | Comment content |
| `is_reply` | BOOLEAN | Is this a reply to another comment |
| `reply_status` | ENUM | `pending` \| `approved` \| `published` \| `skipped` \| `failed` |
| `is_read` | BOOLEAN | Unread tracking |
| `is_hidden` | BOOLEAN | Soft delete |
| `platform_created_at` | TIMESTAMPTZ | Original timestamp from platform |

**Deduplication:** `UNIQUE(social_account_id, platform_comment_id)` prevents duplicates on re-sync.

---

### `comment_analysis`
AI analysis result for each comment (1:1 relationship).

| Column | Type | Notes |
|---|---|---|
| `comment_id` | UUID UNIQUE FK | → comments |
| `sentiment` | ENUM | `positive` \| `neutral` \| `negative` \| `mixed` \| `unknown` |
| `sentiment_score` | NUMERIC(4,3) | 0.000–1.000 confidence |
| `intent` | ENUM | `appreciation` \| `complaint` \| `product_inquiry` \| etc. |
| `priority` | ENUM | `low` \| `medium` \| `high` |
| `topics` | TEXT[] | e.g. `['delivery', 'price']` |
| `summary` | TEXT | Short AI-generated summary |
| `language` | TEXT | Detected language code |
| `ai_model` | TEXT | Model used for analysis |

---

### `ai_reply_suggestions`
AI-generated reply drafts. Multiple drafts may exist per comment (regeneration).

| Column | Type | Notes |
|---|---|---|
| `comment_id` | UUID FK | → comments |
| `reply_text` | TEXT | AI-generated draft |
| `reply_style` | TEXT | e.g. "Professional" |
| `is_approved` | BOOLEAN | **Human approval required before publish** |
| `is_active` | BOOLEAN | Latest suggestion flag |
| `edited_text` | TEXT | User's edited version |

---

### `published_replies`
Immutable record of every reply actually published to a platform.

| Column | Type | Notes |
|---|---|---|
| `comment_id` | UUID FK | → comments |
| `ai_suggestion_id` | UUID FK | → ai_reply_suggestions (nullable) |
| `platform_reply_id` | TEXT | ID returned by platform |
| `reply_text` | TEXT | Final text that was published |
| `was_edited` | BOOLEAN | Whether user edited the AI draft |
| `approved_by` | UUID FK | → auth.users |
| `approved_at` / `published_at` | TIMESTAMPTZ | Timestamps |
| `publish_error` | TEXT | Error if publishing failed |

**No UPDATE or DELETE RLS policy** — this is an append-only audit record.

---

### `business_insights`
AI-generated business recommendations based on comment patterns.

| Column | Type | Notes |
|---|---|---|
| `title` | TEXT | Insight headline |
| `description` | TEXT | Detailed finding |
| `recommendation` | TEXT | Suggested action |
| `impact_level` | ENUM | `low` \| `medium` \| `high` |
| `supporting_data` | JSONB | Aggregated stats |
| `related_comment_ids` | UUID[] | Source comments |
| `is_read` / `is_dismissed` | BOOLEAN | UI state |

---

### `notifications`
In-app notifications for the business owner.

| Column | Type | Notes |
|---|---|---|
| `type` | ENUM | `new_comments` \| `negative_feedback` \| `account_expiry` \| etc. |
| `title` / `message` | TEXT | Notification content |
| `related_id` / `related_type` | UUID/TEXT | Link to source entity |
| `is_read` | BOOLEAN | |

Notifications are **written by the backend service role only** — no user INSERT policy.

---

### `sync_logs`
Record of every comment-sync operation for auditing and debugging.

| Column | Type | Notes |
|---|---|---|
| `status` | ENUM | `running` \| `completed` \| `failed` \| `partial` |
| `comments_fetched` | INTEGER | Total from platform |
| `comments_new` | INTEGER | Net new after deduplication |
| `comments_duplicate` | INTEGER | Skipped duplicates |
| `error_message` | TEXT | Error detail if failed |

---

### `audit_logs`
Immutable security audit trail. Never delete rows.

| Column | Type | Notes |
|---|---|---|
| `action` | TEXT | e.g. `connect_account`, `publish_reply` |
| `resource` | TEXT | e.g. `social_account` |
| `resource_id` | UUID | |
| `ip_address` | INET | |
| `metadata` | JSONB | Additional context |

---

## Enums

| Enum | Values |
|---|---|
| `platform_type` | `instagram`, `facebook`, `youtube` |
| `sentiment_type` | `positive`, `neutral`, `negative`, `mixed`, `unknown` |
| `intent_type` | `appreciation`, `complaint`, `product_inquiry`, `service_inquiry`, `suggestion`, `purchase_interest`, `general_feedback`, `other`, `unknown` |
| `priority_type` | `low`, `medium`, `high` |
| `reply_status_type` | `pending`, `approved`, `published`, `skipped`, `failed` |
| `account_status_type` | `active`, `expired`, `revoked`, `disconnected` |
| `sync_status_type` | `running`, `completed`, `failed`, `partial` |
| `notification_type` | `new_comments`, `negative_feedback`, `pending_replies`, `account_expiry`, `account_disconnected`, `reply_failed`, `new_insight`, `system` |

---

## Triggers

| Trigger | Table | Event | Action |
|---|---|---|---|
| `trg_on_auth_user_created` | `auth.users` | AFTER INSERT | Creates `profiles` row automatically |
| `trg_*_updated_at` | All tables with `updated_at` | BEFORE UPDATE | Sets `updated_at = NOW()` |
