# EngageBusiness — Instructions for AI Coding Assistants

> These instructions apply to every AI coding assistant (Codex, Claude, GPT, etc.)
> working on the EngageBusiness project.
> Read and follow these rules before writing any code.

---

## Before You Start Any Task

1. **Read CODEX_HANDOFF.md** — the complete technical state of the project
2. **Read PROJECT_MASTER.md** — project identity, architecture, and known bugs
3. **Read DEVELOPMENT_PROGRESS.md** — what is done, what is in progress, what is not started
4. **Inspect the actual source code** before modifying any file. Never assume what a file contains.
5. **Confirm the task scope** — understand exactly what needs to be built before writing code.

---

## Development Rules

### Code
- Never rebuild the application from scratch. Verify each phase before marking it complete.
- Never rewrite working functionality unless there is a confirmed bug or explicit instruction.
- Inspect every file you plan to modify — read it first, understand it, then change only what is necessary.
- Preserve the existing architecture: React + Vite + Tailwind (frontend), FastAPI + Supabase (backend).
- Do not introduce new frameworks, UI libraries, or ORMs without explicit approval.
- Use the `@/` import alias in frontend files (maps to `src/`).
- Use the existing Tailwind design tokens — do not add arbitrary hex colors.
- Follow the existing component patterns in `src/components/common/`.

### Security
- Never disable Supabase RLS policies.
- Never expose the `SUPABASE_SERVICE_KEY` to the frontend or any API response.
- Never store OAuth tokens in plaintext — always use `encrypt_token()` from `services/encryption.py`.
- Never return `access_token_enc` or `refresh_token_enc` from any API endpoint.
- Never auto-publish AI-generated replies — `is_approved` must be set by explicit human action.
- Every database query that accesses user data must scope to `owner_id = current_user.id`.
- Never trust `business_id` or `owner_id` from request bodies — always derive from the authenticated JWT.
- Never commit real API keys, secrets, passwords, or tokens to any file.
- Never disable JWT signature verification or weaken the ES256 verification.

### Database
- Never modify the database schema without creating a new numbered migration file in `database/migrations/`.
- Never run destructive SQL (DROP TABLE, DELETE without WHERE) without explicit instruction.
- Run migrations in order: 001 → 002 → 004.
- If you add columns, create a new `005_...sql` migration file.

### Git
- Never force push or reset hard without explicit instruction.
- Never commit `.env` files.

---

## Development Workflow

1. **Understand the task** — read the relevant source files before planning changes.
2. **Plan the changes** — list the files you will create or modify.
3. **Implement completely** — finish the entire feature for the phase before stopping.
4. **Fix all errors** — do not leave broken code. Run the build, run the tests, fix failures.
5. **Verify** — confirm endpoints respond correctly, build passes, tests pass.
6. **Update DEVELOPMENT_PROGRESS.md** — record what was done, test results, known issues.
7. **Stop and report** — do not start the next phase automatically.

### After Each Phase
- Run `python -m pytest tests/ -v --asyncio-mode=auto` and report results
- Run `npm run build` and confirm 0 errors
- Update `DEVELOPMENT_PROGRESS.md` with the new phase entry
- List any remaining bugs or incomplete work
- **Wait for explicit "APPROVED — START NEXT PHASE" before continuing**

---

## OAuth Redirect URI Configuration

Keep these local values aligned with the registered FastAPI callback routes:

### Meta redirect URI
```
META_REDIRECT_URI=http://localhost:8000/api/v1/oauth/meta/callback
```

### Google redirect URI
```
GOOGLE_REDIRECT_URI=http://localhost:8000/api/v1/oauth/google/callback
```

### Route ordering
Keep static routes before dynamic routes for readability. `GET /overview/status` is not shadowed by `GET /{account_id}` because their path segment counts differ.

---

## Technical Decisions That Must Be Preserved

| Decision | Reason |
|---|---|
| ES256 JWT verification via JWKS (not HS256) | Supabase 2024+ projects issue ES256 tokens. HS256 is legacy fallback only. |
| Fernet encryption for OAuth tokens | Tokens at rest must be encrypted. Key in ENCRYPTION_KEY env var. |
| Service role key backend-only | Never in frontend. Bypasses RLS — privileged. |
| Demo mode (VITE_DEMO_MODE=true) | Allows testing without real API credentials. Never mix with real data. |
| Human approval gate on AI replies | Fundamental product requirement. Never bypass. |
| Soft deletes | `is_active=false` for businesses, `status=disconnected` for accounts. |
| Provider hierarchy in App.jsx | AuthProvider → BusinessProvider → SocialAccountsProvider. Order matters. |
| @/ import alias | Maps to `src/`. Configured in vite.config.js. |

---

## Context Files to Read for Each Phase

| Phase | Key files to read first |
|---|---|
| Phase 5 (Comments) | `api/social_accounts.py`, `services/social_account.py`, `services/oauth/meta.py`, `services/oauth/google.py`, migration 001 (comments table) |
| Phase 6 (Facebook/Instagram Comments) | `services/oauth/meta.py`, Meta Graph API docs |
| Phase 7 (YouTube Comments) | `services/oauth/google.py`, YouTube Data API v3 docs |
| Phase 8 (Inbox) | `pages/dashboard/Inbox.jsx`, `pages/dashboard/Comments.jsx` |
| Phase 9 (AI Analysis) | `schemas/comment.py` (create if needed), Gemini API docs |
| Phase 10 (AI Reply) | `pages/dashboard/AIReplyAssistant.jsx`, `schemas/comment.py` |
| Phase 11 (Insights + Analytics) | `pages/dashboard/BusinessInsights.jsx`, `pages/dashboard/Analytics.jsx` |
| Phase 12 (Testing) | `tests/test_security.py` for patterns, TESTING_GUIDE.md for missing tests |

---

## Questions to Ask Before Starting

If anything is unclear:
1. What is the exact expected behavior?
2. Does a database schema change require a new migration?
3. Does this feature need new OAuth scopes?
4. Will this change affect multi-tenant isolation?
5. Does this feature need explicit user approval before an action is taken?
6. Are there any external API quota or permission restrictions?

Ask before guessing on any of these. Getting them wrong causes regressions.
