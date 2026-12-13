-- ============================================================
-- EngageBusiness — Grant Permissions to Supabase Roles
-- Migration: 004_grant_permissions.sql
--
-- Run this in the Supabase SQL Editor if you get:
--   "permission denied for table ..."
--   code: 42501
--
-- This grants the service_role and authenticated role
-- the correct permissions on all application tables.
-- ============================================================

-- ── Grant to service_role (used by backend admin client) ─────────────────────
GRANT ALL ON ALL TABLES    IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT ALL ON ALL ROUTINES  IN SCHEMA public TO service_role;

-- ── Grant to authenticated (used by anon client with RLS) ─────────────────────
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES    IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT                  ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- ── Grant to anon (read-only public access where needed) ─────────────────────
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

-- ── Ensure future tables also get these grants automatically ─────────────────
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES    TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO authenticated;

DO $$ BEGIN
  RAISE NOTICE 'Permissions granted successfully.';
END $$;
