# Wheelie

Human-centred, AI-powered vehicle diagnostics platform that turns OBD-II sensor logs into annotated telemetry charts and plain-English guidance.

## Project Structure

```text
wheelie/
├── frontend/               # React 19 + TypeScript + Vite web app
│   ├── src/
│   │   ├── components/     # Charts, layout, upload, chat, suggestions UI
│   │   ├── context/        # App state and 5-theme provider
│   │   ├── data/           # Mock datasets and sample telemetry
│   │   ├── pages/          # Home, Dashboard, Suggestions, Chat, Settings
│   │   ├── services/       # API client layer (mock mode by default)
│   │   ├── types/          # Shared TypeScript definitions
│   │   └── utils/          # OBD-II CSV parser, unit conversion, filters + tests
│   └── .env.example
└── backend/                # Python + FastAPI + PostgreSQL backend (Phase 3 complete)
    ├── alembic/            # Versioned database migrations
    ├── app/
    │   ├── api/            # Route handlers (vehicles CRUD, read-only records)
    │   ├── core/           # Environment-based configuration
    │   ├── database/       # Engine, session dependency, SQLAlchemy 2.0 models
    │   ├── repositories/   # Database access layer
    │   ├── schemas/        # Pydantic request/response models
    │   └── main.py         # FastAPI entry point & exception handlers
    ├── tests/              # Pytest suite (isolated test database + savepoint rollback)
    ├── alembic.ini
    ├── DATABASE.md         # Schema, ER diagram, migrations, and test guide
    ├── .env.example        # Placeholder env vars (copy to .env locally)
    ├── .gitignore
    ├── pytest.ini
    └── requirements.txt    # Pinned dependencies
```

## Current Status

- **Frontend:** Functional across 5 routes (`/`, `/dashboard`, `/suggestions`, `/chat`, `/settings`). Runs in local preview/mock mode by default (`VITE_USE_MOCK_API="true"`).
- **Backend (Phase 3):** PostgreSQL + SQLAlchemy 2.0 + Alembic + Psycopg 3 persistence layer is implemented with Vehicle CRUD endpoints, read-only record endpoints, migrations, and an isolated Pytest suite. See [backend/DATABASE.md](backend/DATABASE.md) for the schema ER diagram and full setup guide.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, Recharts 3, Motion, Lucide Icons
- **Backend:** Python 3.14, FastAPI, Uvicorn, Pydantic, PostgreSQL 16, SQLAlchemy 2.0, Alembic, Psycopg 3, Pytest

## Getting Started

### Frontend

```bash
cd frontend
npm ci
npm run dev       # http://localhost:3000
```

Checks:

```bash
cd frontend
npm run lint                       # TypeScript check (tsc --noEmit)
npx tsx --test src/utils/*.test.ts # Unit tests
```

API configuration (optional — see `frontend/.env.example`):
- `VITE_USE_MOCK_API`: defaults to `"true"`. Set to `"false"` when connecting to a live FastAPI server.
- `VITE_API_BASE_URL`: defaults to `"http://localhost:8000"`.

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env       # Set DATABASE_URL and TEST_DATABASE_URL
alembic upgrade head       # Create database tables
uvicorn app.main:app --reload  # http://127.0.0.1:8000/docs
```

Run backend tests (against the isolated `TEST_DATABASE_URL` database):

```bash
cd backend
pytest -v
```

See [backend/DATABASE.md](backend/DATABASE.md) for the full database architecture, ER diagram, and migration workflow.

