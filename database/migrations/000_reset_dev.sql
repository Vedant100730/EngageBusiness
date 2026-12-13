-- ============================================================
-- EngageBusiness — Development Reset Script
-- Migration: 000_reset_dev.sql
--
-- ⚠️  DEVELOPMENT ONLY — DO NOT RUN IN PRODUCTION ⚠️
--
-- Drops everything created by 001 and 002 so you can re-run
-- them cleanly from scratch.
--
-- Run this BEFORE 001_initial_schema.sql if you get errors
-- like "type already exists" or "table already exists".
-- ============================================================

-- Drop triggers first (must drop before functions)
DROP TRIGGER IF EXISTS trg_on_auth_user_created     ON auth.users;
DROP TRIGGER IF EXISTS trg_profiles_updated_at       ON public.profiles;
DROP TRIGGER IF EXISTS trg_businesses_updated_at     ON public.businesses;
DROP TRIGGER IF EXISTS trg_social_accounts_updated_at ON public.social_accounts;
DROP TRIGGER IF EXISTS trg_social_posts_updated_at   ON public.social_posts;
DROP TRIGGER IF EXISTS trg_comments_updated_at       ON public.comments;
DROP TRIGGER IF EXISTS trg_comment_analysis_updated_at ON public.comment_analysis;
DROP TRIGGER IF EXISTS trg_ai_reply_suggestions_updated_at ON public.ai_reply_suggestions;
DROP TRIGGER IF EXISTS trg_published_replies_updated_at ON public.published_replies;
DROP TRIGGER IF EXISTS trg_business_insights_updated_at ON public.business_insights;

-- Drop trigger functions
DROP FUNCTION IF EXISTS public.handle_updated_at() CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user()   CASCADE;

-- Drop tables (order matters — children before parents)
DROP TABLE IF EXISTS public.audit_logs            CASCADE;
DROP TABLE IF EXISTS public.sync_logs             CASCADE;
DROP TABLE IF EXISTS public.notifications         CASCADE;
DROP TABLE IF EXISTS public.business_insights     CASCADE;
DROP TABLE IF EXISTS public.published_replies     CASCADE;
DROP TABLE IF EXISTS public.ai_reply_suggestions  CASCADE;
DROP TABLE IF EXISTS public.comment_analysis      CASCADE;
DROP TABLE IF EXISTS public.comments              CASCADE;
DROP TABLE IF EXISTS public.social_posts          CASCADE;
DROP TABLE IF EXISTS public.social_accounts       CASCADE;
DROP TABLE IF EXISTS public.businesses            CASCADE;
DROP TABLE IF EXISTS public.profiles              CASCADE;

-- Drop enums
DROP TYPE IF EXISTS public.platform_type        CASCADE;
DROP TYPE IF EXISTS public.sentiment_type       CASCADE;
DROP TYPE IF EXISTS public.intent_type          CASCADE;
DROP TYPE IF EXISTS public.priority_type        CASCADE;
DROP TYPE IF EXISTS public.reply_status_type    CASCADE;
DROP TYPE IF EXISTS public.account_status_type  CASCADE;
DROP TYPE IF EXISTS public.sync_status_type     CASCADE;
DROP TYPE IF EXISTS public.notification_type    CASCADE;

-- Done
DO $$ BEGIN
  RAISE NOTICE 'Reset complete. You can now run 001_initial_schema.sql followed by 002_rls_policies.sql.';
END $$;
