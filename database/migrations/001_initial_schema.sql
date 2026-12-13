-- ============================================================
-- EngageBusiness — Initial Database Schema
-- Migration: 001_initial_schema.sql
--
-- Run this in the Supabase SQL Editor (Project → SQL Editor → New Query).
-- Execute the entire file at once.
--
-- Tables created:
--   1. profiles           (linked to auth.users)
--   2. businesses         (one per user initially)
--   3. social_accounts    (connected IG/FB/YT accounts)
--   4. social_posts       (posts/videos from connected accounts)
--   5. comments           (retrieved customer comments)
--   6. comment_analysis   (AI sentiment + intent per comment)
--   7. ai_reply_suggestions (AI-generated reply drafts)
--   8. published_replies  (replies actually sent to platforms)
--   9. business_insights  (AI-generated recommendations)
--  10. notifications      (in-app notifications)
--  11. sync_logs          (record of data sync operations)
--  12. audit_logs         (security audit trail)
-- ============================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
-- Enable pg_cron if available (for scheduled jobs — optional)
-- CREATE EXTENSION IF NOT EXISTS "pg_cron";


-- ============================================================
-- ENUMS
-- ============================================================

CREATE TYPE platform_type AS ENUM ('instagram', 'facebook', 'youtube');

CREATE TYPE sentiment_type AS ENUM ('positive', 'neutral', 'negative', 'mixed', 'unknown');

CREATE TYPE intent_type AS ENUM (
  'appreciation', 'complaint', 'product_inquiry', 'service_inquiry',
  'suggestion', 'purchase_interest', 'general_feedback', 'other', 'unknown'
);

CREATE TYPE priority_type AS ENUM ('low', 'medium', 'high');

CREATE TYPE reply_status_type AS ENUM ('pending', 'approved', 'published', 'skipped', 'failed');

CREATE TYPE account_status_type AS ENUM ('active', 'expired', 'revoked', 'disconnected');

CREATE TYPE sync_status_type AS ENUM ('running', 'completed', 'failed', 'partial');

CREATE TYPE notification_type AS ENUM (
  'new_comments', 'negative_feedback', 'pending_replies',
  'account_expiry', 'account_disconnected', 'reply_failed',
  'new_insight', 'system'
);


-- ============================================================
-- TABLE 1: profiles
-- Extends auth.users — created automatically on signup via trigger.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id              UUID         PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           TEXT         NOT NULL,
  full_name       TEXT,
  avatar_url      TEXT,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.profiles IS 'User profile data, linked 1:1 to auth.users';


-- ============================================================
-- TABLE 2: businesses
-- One business per user (initially). Provides AI context.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.businesses (
  id                 UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id           UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name               TEXT         NOT NULL,
  category           TEXT,
  description        TEXT,
  website_url        TEXT,
  business_email     TEXT,
  business_phone     TEXT,
  location           TEXT,
  products_services  TEXT,
  target_audience    TEXT,
  communication_tone TEXT         NOT NULL DEFAULT 'Professional',
  is_active          BOOLEAN      NOT NULL DEFAULT TRUE,
  onboarding_complete BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT businesses_name_not_empty CHECK (char_length(TRIM(name)) > 0)
);

CREATE INDEX IF NOT EXISTS idx_businesses_owner_id ON public.businesses(owner_id);

COMMENT ON TABLE public.businesses IS 'Business profiles — one per user, provides AI context for reply generation';


-- ============================================================
-- TABLE 3: social_accounts
-- OAuth-connected social media accounts.
-- Tokens are encrypted at the application layer before storage.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.social_accounts (
  id                   UUID               PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id          UUID               NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id             UUID               NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform             platform_type      NOT NULL,
  platform_account_id  TEXT               NOT NULL,  -- e.g. Instagram user ID
  account_name         TEXT,
  account_username     TEXT,
  account_avatar_url   TEXT,
  -- Tokens stored encrypted (Fernet symmetric encryption at app layer)
  access_token_enc     TEXT,              -- encrypted access token
  refresh_token_enc    TEXT,              -- encrypted refresh token (where supported)
  token_expires_at     TIMESTAMPTZ,
  page_id              TEXT,              -- Facebook Page ID (FB/IG)
  page_name            TEXT,
  scope                TEXT,              -- granted OAuth scopes
  status               account_status_type NOT NULL DEFAULT 'active',
  last_synced_at       TIMESTAMPTZ,
  created_at           TIMESTAMPTZ        NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ        NOT NULL DEFAULT NOW(),

  -- One platform account per business
  CONSTRAINT uq_social_accounts_platform UNIQUE (business_id, platform, platform_account_id)
);

CREATE INDEX IF NOT EXISTS idx_social_accounts_business_id ON public.social_accounts(business_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_owner_id    ON public.social_accounts(owner_id);
CREATE INDEX IF NOT EXISTS idx_social_accounts_platform    ON public.social_accounts(platform);

COMMENT ON TABLE public.social_accounts IS 'Connected social media accounts — tokens stored encrypted at app layer';
COMMENT ON COLUMN public.social_accounts.access_token_enc  IS 'Fernet-encrypted access token — never store plaintext tokens';
COMMENT ON COLUMN public.social_accounts.refresh_token_enc IS 'Fernet-encrypted refresh token';


-- ============================================================
-- TABLE 4: social_posts
-- Posts/videos from connected accounts (for comment context).
-- ============================================================
CREATE TABLE IF NOT EXISTS public.social_posts (
  id                  UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  social_account_id   UUID          NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  business_id         UUID          NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id            UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform            platform_type NOT NULL,
  platform_post_id    TEXT          NOT NULL,
  title               TEXT,
  caption             TEXT,
  media_url           TEXT,
  post_url            TEXT,
  post_type           TEXT,          -- 'image', 'video', 'reel', 'story', etc.
  comment_count       INTEGER       NOT NULL DEFAULT 0,
  like_count          INTEGER       NOT NULL DEFAULT 0,
  published_at        TIMESTAMPTZ,
  last_synced_at      TIMESTAMPTZ,
  created_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  CONSTRAINT uq_social_posts_platform UNIQUE (social_account_id, platform_post_id)
);

CREATE INDEX IF NOT EXISTS idx_social_posts_business_id       ON public.social_posts(business_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_social_account_id ON public.social_posts(social_account_id);
CREATE INDEX IF NOT EXISTS idx_social_posts_published_at      ON public.social_posts(published_at DESC);

COMMENT ON TABLE public.social_posts IS 'Social media posts and videos from connected accounts';


-- ============================================================
-- TABLE 5: comments
-- Customer comments retrieved from connected platforms.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.comments (
  id                   UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  social_account_id    UUID          NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  social_post_id       UUID          REFERENCES public.social_posts(id) ON DELETE SET NULL,
  business_id          UUID          NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id             UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform             platform_type NOT NULL,
  platform_comment_id  TEXT          NOT NULL,  -- platform's own comment ID
  parent_comment_id    TEXT,                    -- for replies to comments
  author_name          TEXT,
  author_id            TEXT,                    -- platform user ID
  author_avatar_url    TEXT,
  text                 TEXT          NOT NULL,
  is_reply             BOOLEAN       NOT NULL DEFAULT FALSE,
  reply_status         reply_status_type NOT NULL DEFAULT 'pending',
  is_read              BOOLEAN       NOT NULL DEFAULT FALSE,
  is_hidden            BOOLEAN       NOT NULL DEFAULT FALSE,  -- soft delete / hide
  platform_created_at  TIMESTAMPTZ,
  created_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

  -- Prevent duplicate comments on re-sync
  CONSTRAINT uq_comments_platform UNIQUE (social_account_id, platform_comment_id)
);

CREATE INDEX IF NOT EXISTS idx_comments_business_id      ON public.comments(business_id);
CREATE INDEX IF NOT EXISTS idx_comments_owner_id         ON public.comments(owner_id);
CREATE INDEX IF NOT EXISTS idx_comments_platform         ON public.comments(platform);
CREATE INDEX IF NOT EXISTS idx_comments_reply_status     ON public.comments(reply_status);
CREATE INDEX IF NOT EXISTS idx_comments_is_read          ON public.comments(is_read);
CREATE INDEX IF NOT EXISTS idx_comments_created_at       ON public.comments(created_at DESC);

COMMENT ON TABLE public.comments IS 'Customer comments retrieved from social media platforms — deduplicated by platform_comment_id';


-- ============================================================
-- TABLE 6: comment_analysis
-- AI-generated analysis for each comment (1:1 with comments).
-- ============================================================
CREATE TABLE IF NOT EXISTS public.comment_analysis (
  id              UUID           PRIMARY KEY DEFAULT uuid_generate_v4(),
  comment_id      UUID           NOT NULL UNIQUE REFERENCES public.comments(id) ON DELETE CASCADE,
  business_id     UUID           NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id        UUID           NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sentiment       sentiment_type NOT NULL DEFAULT 'unknown',
  sentiment_score NUMERIC(4,3),   -- 0.000 to 1.000 confidence
  intent          intent_type    NOT NULL DEFAULT 'unknown',
  priority        priority_type  NOT NULL DEFAULT 'low',
  topics          TEXT[],         -- e.g. ['delivery', 'price']
  summary         TEXT,           -- short AI-generated summary
  language        TEXT,           -- detected language code e.g. 'en'
  ai_model        TEXT,           -- model used for analysis
  analyzed_at     TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  created_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comment_analysis_comment_id  ON public.comment_analysis(comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_analysis_business_id ON public.comment_analysis(business_id);
CREATE INDEX IF NOT EXISTS idx_comment_analysis_sentiment   ON public.comment_analysis(sentiment);
CREATE INDEX IF NOT EXISTS idx_comment_analysis_priority    ON public.comment_analysis(priority);

COMMENT ON TABLE public.comment_analysis IS 'AI analysis results per comment — sentiment, intent, priority, topics';


-- ============================================================
-- TABLE 7: ai_reply_suggestions
-- AI-generated reply drafts for comments.
-- Multiple drafts may exist per comment (regeneration).
-- ============================================================
CREATE TABLE IF NOT EXISTS public.ai_reply_suggestions (
  id              UUID   PRIMARY KEY DEFAULT uuid_generate_v4(),
  comment_id      UUID   NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  business_id     UUID   NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id        UUID   NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reply_text      TEXT   NOT NULL,
  reply_style     TEXT   NOT NULL DEFAULT 'Professional',
  is_approved     BOOLEAN NOT NULL DEFAULT FALSE,
  is_active       BOOLEAN NOT NULL DEFAULT TRUE,  -- latest suggestion
  edited_text     TEXT,     -- user-edited version (if different from reply_text)
  ai_model        TEXT,
  prompt_tokens   INTEGER,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_replies_comment_id  ON public.ai_reply_suggestions(comment_id);
CREATE INDEX IF NOT EXISTS idx_ai_replies_business_id ON public.ai_reply_suggestions(business_id);
CREATE INDEX IF NOT EXISTS idx_ai_replies_is_approved ON public.ai_reply_suggestions(is_approved);

COMMENT ON TABLE public.ai_reply_suggestions IS 'AI-generated reply drafts — requires explicit human approval before publishing';


-- ============================================================
-- TABLE 8: published_replies
-- Replies that were approved and successfully published.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.published_replies (
  id                       UUID   PRIMARY KEY DEFAULT uuid_generate_v4(),
  comment_id               UUID   NOT NULL REFERENCES public.comments(id) ON DELETE CASCADE,
  ai_suggestion_id         UUID   REFERENCES public.ai_reply_suggestions(id) ON DELETE SET NULL,
  business_id              UUID   NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id                 UUID   NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform                 platform_type NOT NULL,
  platform_reply_id        TEXT,   -- ID returned by platform after publishing
  reply_text               TEXT   NOT NULL,
  was_edited               BOOLEAN NOT NULL DEFAULT FALSE,
  approved_by              UUID   REFERENCES auth.users(id),
  approved_at              TIMESTAMPTZ,
  published_at             TIMESTAMPTZ,
  publish_error            TEXT,   -- error message if publishing failed
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_published_replies_comment_id   ON public.published_replies(comment_id);
CREATE INDEX IF NOT EXISTS idx_published_replies_business_id  ON public.published_replies(business_id);
CREATE INDEX IF NOT EXISTS idx_published_replies_published_at ON public.published_replies(published_at DESC);

COMMENT ON TABLE public.published_replies IS 'Audit log of all replies published to social platforms — immutable record';


-- ============================================================
-- TABLE 9: business_insights
-- AI-generated business recommendations from comment patterns.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.business_insights (
  id               UUID          PRIMARY KEY DEFAULT uuid_generate_v4(),
  business_id      UUID          NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id         UUID          NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title            TEXT          NOT NULL,
  description      TEXT          NOT NULL,
  recommendation   TEXT          NOT NULL,
  impact_level     priority_type NOT NULL DEFAULT 'medium',
  supporting_data  JSONB,         -- aggregated stats that support this insight
  related_comment_ids UUID[],     -- comment IDs that contributed to this insight
  is_read          BOOLEAN       NOT NULL DEFAULT FALSE,
  is_dismissed     BOOLEAN       NOT NULL DEFAULT FALSE,
  generated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_insights_business_id  ON public.business_insights(business_id);
CREATE INDEX IF NOT EXISTS idx_insights_impact_level ON public.business_insights(impact_level);
CREATE INDEX IF NOT EXISTS idx_insights_is_read      ON public.business_insights(is_read);

COMMENT ON TABLE public.business_insights IS 'AI-generated business recommendations based on customer comment patterns';


-- ============================================================
-- TABLE 10: notifications
-- In-app notifications for the business owner.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.notifications (
  id              UUID               PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id        UUID               NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  business_id     UUID               REFERENCES public.businesses(id) ON DELETE CASCADE,
  type            notification_type  NOT NULL,
  title           TEXT               NOT NULL,
  message         TEXT               NOT NULL,
  related_id      UUID,               -- generic FK to related entity
  related_type    TEXT,               -- 'comment' | 'social_account' | 'insight' etc.
  is_read         BOOLEAN            NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ        NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_owner_id  ON public.notifications(owner_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read   ON public.notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notifications(created_at DESC);

COMMENT ON TABLE public.notifications IS 'In-app notifications — new comments, alerts, insights';


-- ============================================================
-- TABLE 11: sync_logs
-- Record of every comment-sync operation.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.sync_logs (
  id                 UUID             PRIMARY KEY DEFAULT uuid_generate_v4(),
  social_account_id  UUID             NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  business_id        UUID             NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  owner_id           UUID             NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  platform           platform_type    NOT NULL,
  status             sync_status_type NOT NULL DEFAULT 'running',
  comments_fetched   INTEGER          NOT NULL DEFAULT 0,
  comments_new       INTEGER          NOT NULL DEFAULT 0,
  comments_duplicate INTEGER          NOT NULL DEFAULT 0,
  error_message      TEXT,
  started_at         TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
  completed_at       TIMESTAMPTZ,
  created_at         TIMESTAMPTZ      NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sync_logs_social_account_id ON public.sync_logs(social_account_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_business_id       ON public.sync_logs(business_id);
CREATE INDEX IF NOT EXISTS idx_sync_logs_started_at        ON public.sync_logs(started_at DESC);

COMMENT ON TABLE public.sync_logs IS 'Log of all comment sync operations per social account';


-- ============================================================
-- TABLE 12: audit_logs
-- Security audit trail for sensitive actions.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id           UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id      UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  business_id  UUID        REFERENCES public.businesses(id) ON DELETE SET NULL,
  action       TEXT        NOT NULL,  -- e.g. 'connect_account', 'publish_reply', 'delete_account'
  resource     TEXT,                  -- e.g. 'social_account', 'comment'
  resource_id  UUID,
  ip_address   INET,
  user_agent   TEXT,
  metadata     JSONB,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id    ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_business_id ON public.audit_logs(business_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action     ON public.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs(created_at DESC);

COMMENT ON TABLE public.audit_logs IS 'Immutable security audit trail — never delete rows from this table';


-- ============================================================
-- UPDATED_AT TRIGGER FUNCTION
-- Automatically updates updated_at on every row modification.
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply to all tables with updated_at
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'profiles', 'businesses', 'social_accounts', 'social_posts',
    'comments', 'comment_analysis', 'ai_reply_suggestions',
    'business_insights'
  ]
  LOOP
    EXECUTE format(
      'CREATE TRIGGER trg_%s_updated_at
       BEFORE UPDATE ON public.%s
       FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at()',
      t, t
    );
  END LOOP;
END;
$$;


-- ============================================================
-- PROFILE AUTO-CREATE TRIGGER
-- Creates a profile row automatically when a new user signs up.
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data ->> 'full_name'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger fires after every new auth.users insert
CREATE OR REPLACE TRIGGER trg_on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
