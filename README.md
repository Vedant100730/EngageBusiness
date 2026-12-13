# EngageBusiness

> One Platform. Every Conversation. Smarter Business.

EngageBusiness is an AI-powered Social Media Management SaaS platform that helps businesses manage Instagram, Facebook, and YouTube interactions from a single dashboard. It provides AI-generated reply suggestions, customer sentiment analysis, and actionable business recommendations.

---

## Project Status

**Current Phase:** Phase 11 — Business Insights, Analytics & Notifications  
**Overall Status:** In Development

See [docs/DEVELOPMENT_PROGRESS.md](docs/DEVELOPMENT_PROGRESS.md) for detailed progress tracking.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, React Router v6 |
| Backend | Python, FastAPI, Pydantic v2 |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| AI | Gemini primary with Groq fallback for comment analysis and reply drafts |
| Icons | Lucide React |
| Charts | Recharts |
| Deployment | Vercel (frontend), Render (backend), Supabase (DB) |

---

## Local Development

### Prerequisites

- Node.js 18+
- Python 3.11+
- npm or yarn

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:5173

### Backend

```bash
cd backend
python -m venv venv

# Windows
venv\Scripts\activate

# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env with your credentials
uvicorn app.main:app --reload --port 8000
```

Backend runs at: http://localhost:8000  
API docs: http://localhost:8000/docs

---

## Project Structure

```
EngageBusiness/
├── frontend/          # React + Vite application
├── backend/           # FastAPI application
├── docs/              # Project documentation
├── .gitignore
└── README.md
```

---

## Documentation

| Document | Description |
|---|---|
| [README.md](README.md) | Project overview and quick start |
| [docs/DEVELOPMENT_PROGRESS.md](docs/DEVELOPMENT_PROGRESS.md) | Phase-by-phase progress tracker |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture (coming in Phase 2) |
| [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md) | Database design (coming in Phase 2) |
| [docs/SETUP_GUIDE.md](docs/SETUP_GUIDE.md) | Detailed setup instructions (coming in Phase 2) |
| [docs/ENVIRONMENT_VARIABLES.md](docs/ENVIRONMENT_VARIABLES.md) | All required environment variables (coming in Phase 2) |

---

## License

Proprietary — All rights reserved.
"# EngageBusiness" 
