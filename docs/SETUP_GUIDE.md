# EngageBusiness — Setup Guide

> Complete local development setup from zero to running application.

---

## Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | 18+ | [nodejs.org](https://nodejs.org) |
| npm | 9+ | Included with Node |
| Python | 3.11+ | [python.org](https://python.org) |
| Git | Any | |

---

## Step 1 — Clone or open the project

```bash
# If cloning fresh
git clone <your-repo-url>
cd EngageBusiness
```

---

## Step 2 — Create a Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up (free)
2. Click **New Project**
3. Choose a name (e.g. `engagebusiness-dev`) and a strong database password
4. Select a region close to you
5. Wait for the project to finish provisioning (~1 minute)

### Collect your credentials

Go to **Project Settings → API** and copy:

| Setting | Variable name | Location |
|---|---|---|
| Project URL | `VITE_SUPABASE_URL` / `SUPABASE_URL` | Settings → API → Project URL |
| `anon` / `public` key | `VITE_SUPABASE_ANON_KEY` / `SUPABASE_ANON_KEY` | Settings → API → Project API keys |
| `service_role` key | `SUPABASE_SERVICE_KEY` | Settings → API → Project API keys |
| JWT Secret | `SUPABASE_JWT_SECRET` | Settings → API → JWT Settings |

> ⚠️ **Never commit real credentials to Git.**
> The `service_role` key bypasses RLS — keep it backend-only.

---

## Step 3 — Run Database Migrations

In the Supabase dashboard, go to **SQL Editor → New Query**.

Run each migration file in order:

**1. Schema** — copy and paste contents of `database/migrations/001_initial_schema.sql`, then click **Run**.

**2. RLS Policies** — copy and paste contents of `database/migrations/002_rls_policies.sql`, then click **Run**.

**3. Permissions** — copy and paste contents of `database/migrations/004_grant_permissions.sql`, then click **Run**.

**4. Demo seed (optional)** — only for development. Edit the UUID in `database/migrations/003_demo_seed.sql` to match your test user's ID (found in Authentication → Users after signing up), then run.

### Verify tables were created

In the Supabase dashboard, go to **Table Editor** — you should see all 12 tables.

To verify RLS is enabled, run this in the SQL editor:

```sql
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
```

All rows should show `rowsecurity = true`.

---

## Step 4 — Configure Email (Supabase Auth settings)

Go to **Authentication → Email Templates** in the Supabase dashboard.

For local development, disable email confirmation so you can test faster:

1. Go to **Authentication → Providers → Email**
2. Turn off **"Confirm email"** (for dev only — turn back on for production)

For production: configure a custom SMTP server under **Authentication → SMTP Settings**.

---

## Step 5 — Configure Site URL

Go to **Authentication → URL Configuration**:

| Setting | Development value | Production value |
|---|---|---|
| Site URL | `http://localhost:5173` | `https://your-domain.com` |
| Redirect URLs | `http://localhost:5173/**` | `https://your-domain.com/**` |

The redirect URL is used after email confirmation and password reset.

---

## Step 6 — Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Create your local env file
cp .env.example .env
```

Edit `frontend/.env` and fill in your Supabase credentials:

```env
VITE_API_URL=http://localhost:8000
VITE_DEMO_MODE=true

VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

Start the dev server:

```bash
npm run dev
# → http://localhost:5173
```

---

## Step 7 — Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS / Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Create your local env file
cp .env.example .env
```

Edit `backend/.env` and fill in your credentials:

```env
APP_NAME=EngageBusiness API
DEBUG=true
ENVIRONMENT=development
CORS_ORIGINS=http://localhost:5173,http://localhost:3000

SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_role_key
SUPABASE_JWT_SECRET=your_jwt_secret

DEMO_MODE=true
```

Start the backend:

```bash
uvicorn app.main:app --reload --port 8000
# → http://localhost:8000
# → http://localhost:8000/docs  (Swagger UI)
```

---

## Step 8 — Verify Everything Works

### Backend health check
```
GET http://localhost:8000/health
```
Expected: `{ "status": "ok", ... }`

### Auth status check
```
GET http://localhost:8000/api/v1/auth/status
```
Expected: `{ "configured": true, "message": "Supabase authentication is configured." }`

### Frontend
1. Open `http://localhost:5173`
2. Navigate to `/signup`
3. Create a test account
4. Check the Supabase dashboard → Authentication → Users — your user should appear
5. If email confirmation is disabled, you'll be redirected to `/dashboard`
6. If enabled, check your email and click the confirmation link

---

## Step 9 — Demo Mode

Demo mode is controlled by `VITE_DEMO_MODE` in `frontend/.env`.

| Value | Behaviour |
|---|---|
| `true` | Dashboard shows sample data (charts, comments, analytics) |
| `false` | Dashboard shows empty states — connect real accounts to populate |

The DEMO MODE banner appears at the top of the dashboard when enabled.
Demo data is never mixed with real data.

---

## Environment Variables Reference

See [docs/ENVIRONMENT_VARIABLES.md](ENVIRONMENT_VARIABLES.md) for the complete list.

---

## Common Issues

### "Supabase not configured" warning on login page
Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to `frontend/.env` and restart `npm run dev`.

### "Authentication not configured" on backend /me endpoint
Add `SUPABASE_JWT_SECRET` to `backend/.env`.

### Email confirmation link redirects to wrong URL
Set the **Site URL** and **Redirect URLs** in Supabase Authentication → URL Configuration.

### RLS errors ("permission denied for table")
Verify you ran `002_rls_policies.sql`. Check the user's `id` matches `owner_id` in the row being accessed.

### CORS errors in browser
Ensure `CORS_ORIGINS` in `backend/.env` includes `http://localhost:5173`.

### "new row violates row-level security policy"
Your INSERT statement is missing or has an incorrect `owner_id`. It must equal `auth.uid()`.

---

## Next Steps

After completing this setup, the application supports:
- ✅ User registration with email + password
- ✅ Email confirmation (configurable)
- ✅ Secure sign in / sign out
- ✅ Password reset via email
- ✅ JWT-protected backend endpoints
- ✅ Multi-tenant database with RLS

**Phase 3** adds business onboarding — the wizard that runs after first signup.
