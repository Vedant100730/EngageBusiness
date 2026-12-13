-- ============================================================
-- EngageBusiness — Demo Seed Data
-- Migration: 003_demo_seed.sql
--
-- OPTIONAL: Run this only in development/staging environments
-- to populate the database with sample data for testing.
--
-- DO NOT run in production.
--
-- Prerequisites:
--   - Run 001 and 002 first
--   - Sign up a test account first, then replace the placeholder
--     UUID below with the real auth.users.id of your test account.
-- ============================================================

-- ⚠️  Replace this UUID with your actual test user's auth.uid()
-- You can find it in: Supabase Dashboard → Authentication → Users
DO $$
DECLARE
  test_user_id  UUID := '00000000-0000-0000-0000-000000000000'; -- REPLACE ME
  test_biz_id   UUID;
BEGIN

  -- Only proceed if the user exists
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = test_user_id) THEN
    RAISE NOTICE 'Test user % not found. Update the UUID and re-run.', test_user_id;
    RETURN;
  END IF;

  -- Insert demo business
  INSERT INTO public.businesses (
    id, owner_id, name, category, description,
    products_services, target_audience, communication_tone,
    onboarding_complete, is_active
  ) VALUES (
    uuid_generate_v4(), test_user_id,
    'Acme Demo Store', 'E-commerce',
    'A demo e-commerce store selling premium lifestyle products.',
    'Clothing, accessories, home decor',
    'Young professionals aged 25-40',
    'Friendly',
    TRUE, TRUE
  )
  ON CONFLICT DO NOTHING
  RETURNING id INTO test_biz_id;

  RAISE NOTICE 'Demo seed completed for user %. Business ID: %', test_user_id, test_biz_id;
END;
$$;
