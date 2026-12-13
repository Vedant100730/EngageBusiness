# EngageBusiness — Environment Variables

> Complete reference for all environment variables across frontend and backend.
> Never commit real values to Git — use `.env` files excluded by `.gitignore`.

---

## Frontend (`frontend/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | Yes | `http://localhost:8000` | FastAPI backend base URL |
| `VITE_DEMO_MODE` | No | `false` | Show sample data in dashboard (`true`/`false`) |
| `VITE_SUPABASE_URL` | Phase 2+ | — | Supabase project URL (from Project Settings → API) |
| `VITE_SUPABASE_ANON_KEY` | Phase 2+ | — | Supabase anon/public key (safe in browser) |
| `VITE_META_APP_ID` | Phase 4+ | — | Meta App ID (public — safe in browser for OAuth init) |
| `VITE_GOOGLE_CLIENT_ID` | Phase 4+ | — | Google OAuth client ID (public — safe in browser) |

---

## Backend (`backend/.env`)

### App Settings

| Variable | Required | Default | Description |
|---|---|---|---|
| `APP_NAME` | No | `EngageBusiness API` | Display name |
| `APP_VERSION` | No | `0.1.0` | Version string |
| `DEBUG` | No | `false` | Enable debug logging |
| `ENVIRONMENT` | No | `development` | `development` / `staging` / `production` |
| `DEMO_MODE` | No | `true` | Enable demo mode responses |

### CORS

| Variable | Required | Default | Description |
|---|---|---|---|
| `CORS_ORIGINS` | Yes | `http://localhost:5173` | Comma-separated allowed origins |

### Supabase (Phase 2+)

| Variable | Required | Secret | Description |
|---|---|---|---|
| `SUPABASE_URL` | Phase 2+ | No | Supabase project URL |
| `SUPABASE_ANON_KEY` | Phase 2+ | No | Anon key (respects RLS) |
| `SUPABASE_SERVICE_KEY` | Phase 2+ | **YES** | Service role key — bypasses RLS, **never expose** |
| `SUPABASE_JWT_SECRET` | Phase 2+ | **YES** | JWT secret for token verification |

### Meta (Instagram + Facebook) — Phase 4+

| Variable | Required | Secret | Description |
|---|---|---|---|
| `META_APP_ID` | Phase 4+ | No | Meta App ID |
| `META_APP_SECRET` | Phase 4+ | **YES** | Meta App Secret — backend only |
| `META_REDIRECT_URI` | Phase 4+ | No | OAuth callback URL |

### Google / YouTube — Phase 4+

| Variable | Required | Secret | Description |
|---|---|---|---|
| `GOOGLE_CLIENT_ID` | Phase 4+ | No | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Phase 4+ | **YES** | Google OAuth client secret — backend only |
| `GOOGLE_REDIRECT_URI` | Phase 4+ | No | OAuth callback URL |

### AI Provider — Phase 6+

| Variable | Required | Secret | Description |
|---|---|---|---|
| `AI_PROVIDER` | Phase 6+ | No | `gemini` / `groq` / `openai` |
| `GEMINI_API_KEY` | Phase 6+ | **YES** | Google Gemini API key |
| `GROQ_API_KEY` | Phase 6+ | **YES** | Groq API key (alternative) |
| `OPENAI_API_KEY` | Phase 6+ | **YES** | OpenAI API key (alternative) |
| `AI_MODEL` | No | `gemini-1.5-flash` | Model identifier |
| `AI_MAX_TOKENS` | No | `512` | Max tokens per AI response |
| `AI_TEMPERATURE` | No | `0.7` | Sampling temperature (0.0–1.0) |

### Security

| Variable | Required | Secret | Description |
|---|---|---|---|
| `ENCRYPTION_KEY` | Phase 4+ | **YES** | Fernet key for token encryption. Generate with: `python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"` |

---

## Security Rules

1. Never commit `.env` files — they are in `.gitignore`
2. Use `.env.example` to document required variables without real values
3. In production, use the hosting platform's secret management (Vercel env vars, Render secrets)
4. The `SUPABASE_SERVICE_KEY` must **only** exist on the backend — never in `frontend/.env`
5. The `ENCRYPTION_KEY` must be the same across all backend instances
6. Rotate all secrets immediately if they are accidentally exposed
