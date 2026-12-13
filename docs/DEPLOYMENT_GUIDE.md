# EngageBusiness deployment guide

This guide prepares the application for a Vercel frontend and Render backend deployment. It does not deploy the app or change the live Supabase project.

## 0. Repository source

The application source is available in the public GitHub repository [`Vedant100730/EngageBusiness`](https://github.com/Vedant100730/EngageBusiness), on the `main` branch. Real `backend/.env` and `frontend/.env` files are excluded by `.gitignore`; only example templates belong in Git. Render and Vercel still need to be connected to this repository before deploying their services.

## 1. Prepare production URLs

Choose the production frontend and API domains first. The example configuration uses `https://engagebusiness.app` and `https://api.engagebusiness.app`; replace these with the domains you control. Register the exact OAuth callback URLs with Meta and Google:

- Meta: `https://api.engagebusiness.app/api/v1/oauth/meta/callback`
- Google: `https://api.engagebusiness.app/api/v1/oauth/google/callback`

## 2. Apply database migrations

Review and apply the numbered migrations in order in the Supabase SQL editor. In particular, Phase 10 publishing relies on migrations `005_reply_publish_guard.sql` and `006_remove_published_replies_updated_at_trigger.sql`. Back up the project before applying schema changes.

## 3. Deploy the backend to Render

1. Create a Render Blueprint from the repository and select `backend/render.yaml` (or create a Python web service with `backend` as its root directory).
2. Set `CORS_ORIGINS` to a comma-separated list of the exact HTTPS frontend origins.
3. Provision shared Redis-compatible storage in the same Render region and set its internal connection URL as `RATE_LIMIT_STORAGE_URI`. Render's internal URL may use `redis://`; external TLS URLs may use `rediss://`. Production startup rejects a missing or non-Redis limiter URL; local development can use the built-in in-memory limiter.
4. Set each `sync: false` value in Render's secret environment settings. Use a newly generated production `ENCRYPTION_KEY`; never reuse or rotate the development key without first re-encrypting stored tokens.
5. Set the production OAuth callback URLs and ensure `ALLOWED_HOSTS` includes the deployed API host.
6. Deploy and confirm `/health` reports Supabase and encryption configured. The endpoint reports configuration state only, never secret values.

## 4. Deploy the frontend to Vercel

1. Import the repository and set the project root to `frontend`.
2. Use `npm run build` as the build command and `dist` as the output directory.
3. Set `VITE_API_URL` to the backend origin (for example, `https://api.engagebusiness.app`) and set the public Supabase URL and anon key. Never add the service-role key or provider secrets to a `VITE_` variable.
4. The included `frontend/vercel.json` rewrites client-side routes to `index.html`.

## 5. Configure Supabase and provider consoles

- Set the Supabase Auth site URL to the deployed frontend origin and add the login/reset redirect URLs.
- Add both OAuth callback URLs above to their provider allowlists.
- Complete Meta app review and Google OAuth verification/consent-screen requirements for the scopes used by the app.
- Keep provider credentials, `SUPABASE_SERVICE_KEY`, and `ENCRYPTION_KEY` only in the backend secret store.

## 6. Production smoke checks

- Confirm frontend sign-in, onboarding, and authenticated API calls.
- Connect each supported provider and sync comments.
- Analyse a comment, generate a draft, edit it, approve it, and publish it. Verify the audit record and live platform response.
- Confirm one tenant cannot access another tenant's rows.
- Confirm a non-HTTPS origin is rejected by CORS, an unknown host is rejected, and HTTPS responses include HSTS.
- Review provider quotas, error monitoring, backups, and the recovery path for encryption-key loss before onboarding real businesses.

## Current deployment limitations

- OAuth state is stored in memory, so callbacks can fail when a multi-instance deployment routes the callback to a different instance. Use a shared, expiring state store before scaling horizontally.
- Automated tenant-isolation and live provider integration tests are still required before production launch.
- Auth endpoints use shared Redis-backed rate limits in production. Local development uses process memory; production requires `RATE_LIMIT_STORAGE_URI`.
- Request content type is enforced as JSON for API POST/PUT/PATCH requests. A complete live security review remains Phase 12 work.
