-- ============================================================
-- EngageBusiness — Row Level Security (RLS) Policies
-- Migration: 002_rls_policies.sql
--
-- Run AFTER 001_initial_schema.sql.
--
-- Security model:
--   - Every authenticated user can only access rows they own.
--   - Ownership is checked via auth.uid() on owner_id columns.
--   - No cross-tenant data leakage is possible at the DB layer.
--   - Backend also verifies ownership independently (defence in depth).
--   - Service role key (admin client) bypasses RLS — keep it server-side only.
-- ============================================================


-- ============================================================
-- ENABLE RLS ON ALL USER-OWNED TABLES
-- ============================================================
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_accounts    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_posts       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comment_analysis   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_reply_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.published_replies  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_insights  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_logs          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs         ENABLE ROW LEVEL SECURITY;


-- ============================================================
-- profiles
-- Users can only read and update their own profile.
-- Insert is handled by the trigger (SECURITY DEFINER).
-- ============================================================
CREATE POLICY "profiles: owner can select"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "profiles: owner can update"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- No direct INSERT policy needed — trigger handles it
-- No DELETE policy — users cannot delete their profile directly


-- ============================================================
-- businesses
-- ============================================================
CREATE POLICY "businesses: owner can select"
  ON public.businesses FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "businesses: owner can insert"
  ON public.businesses FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "businesses: owner can update"
  ON public.businesses FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "businesses: owner can delete"
  ON public.businesses FOR DELETE
  USING (auth.uid() = owner_id);


-- ============================================================
-- social_accounts
-- ============================================================
CREATE POLICY "social_accounts: owner can select"
  ON public.social_accounts FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "social_accounts: owner can insert"
  ON public.social_accounts FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "social_accounts: owner can update"
  ON public.social_accounts FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "social_accounts: owner can delete"
  ON public.social_accounts FOR DELETE
  USING (auth.uid() = owner_id);


-- ============================================================
-- social_posts
-- ============================================================
CREATE POLICY "social_posts: owner can select"
  ON public.social_posts FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "social_posts: owner can insert"
  ON public.social_posts FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "social_posts: owner can update"
  ON public.social_posts FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "social_posts: owner can delete"
  ON public.social_posts FOR DELETE
  USING (auth.uid() = owner_id);


-- ============================================================
-- comments
-- ============================================================
CREATE POLICY "comments: owner can select"
  ON public.comments FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "comments: owner can insert"
  ON public.comments FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "comments: owner can update"
  ON public.comments FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Comments retrieved from platforms are not deleted by users
-- (soft delete via is_hidden flag instead)


-- ============================================================
-- comment_analysis
-- ============================================================
CREATE POLICY "comment_analysis: owner can select"
  ON public.comment_analysis FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "comment_analysis: owner can insert"
  ON public.comment_analysis FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "comment_analysis: owner can update"
  ON public.comment_analysis FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);


-- ============================================================
-- ai_reply_suggestions
-- ============================================================
CREATE POLICY "ai_replies: owner can select"
  ON public.ai_reply_suggestions FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "ai_replies: owner can insert"
  ON public.ai_reply_suggestions FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "ai_replies: owner can update"
  ON public.ai_reply_suggestions FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);


-- ============================================================
-- published_replies — append-only for owners, no delete
-- ============================================================
CREATE POLICY "published_replies: owner can select"
  ON public.published_replies FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "published_replies: owner can insert"
  ON public.published_replies FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

-- No UPDATE or DELETE on published replies — immutable record


-- ============================================================
-- business_insights
-- ============================================================
CREATE POLICY "insights: owner can select"
  ON public.business_insights FOR SELECT
  USING (auth.uid() = owner_id);

CREATE POLICY "insights: owner can insert"
  ON public.business_insights FOR INSERT
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "insights: owner can update"
  ON public.business_insights FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);


-- ============================================================
-- notifications
-- ============================================================
CREATE POLICY "notifications: owner can select"
  ON public.notifications FOR SELECT
  USING (auth.uid() = owner_id);

-- Notifications are inserted by server (service role) — no user INSERT policy
-- Users can only mark as read (UPDATE is_read)
CREATE POLICY "notifications: owner can update"
  ON public.notifications FOR UPDATE
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "notifications: owner can delete"
  ON public.notifications FOR DELETE
  USING (auth.uid() = owner_id);


-- ============================================================
-- sync_logs — read-only for owners (written by server)
-- ============================================================
CREATE POLICY "sync_logs: owner can select"
  ON public.sync_logs FOR SELECT
  USING (auth.uid() = owner_id);

-- sync_logs are written by backend service role only
-- No user INSERT/UPDATE/DELETE policies


-- ============================================================
-- audit_logs — read-only for owners (written by server)
-- ============================================================
CREATE POLICY "audit_logs: owner can select"
  ON public.audit_logs FOR SELECT
  USING (auth.uid() = user_id);

-- audit_logs are written by backend service role only
-- Never allow users to modify or delete audit logs


-- ============================================================
-- VERIFY: List all RLS-enabled tables (run this to confirm)
-- ============================================================
-- SELECT tablename, rowsecurity
-- FROM pg_tables
-- WHERE schemaname = 'public'
-- ORDER BY tablename;
