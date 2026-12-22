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
└── backend/                # Python + FastAPI backend (Phase 2 in progress)
    ├── app/
    │   ├── api/            # Route handlers
    │   ├── core/           # Shared configuration and helpers
    │   ├── schemas/        # Pydantic request/response models
    │   └── main.py         # FastAPI entry point (scaffolded, not yet implemented)
    ├── tests/
    ├── .gitignore
    └── requirements.txt    # Pinned dependencies (fastapi, uvicorn, pydantic)
```

## Current Status

- **Frontend:** Functional across 5 routes (`/`, `/dashboard`, `/suggestions`, `/chat`, `/settings`). Runs in local preview/mock mode by default (`VITE_USE_MOCK_API="true"`).
- **Backend (Phase 2):** Python virtual environment, directory layout, and `requirements.txt` are set up. FastAPI app endpoints, HTTP demos, and Pydantic validation schemas are next.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router 7, Recharts 3, Motion, Lucide Icons
- **Backend:** Python 3.14, FastAPI, Uvicorn, Pydantic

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

### Backend (Phase 2 setup)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

> `backend/app/main.py` is currently an empty scaffold. Run instructions for Uvicorn and Swagger UI will be added once the first endpoints are implemented.

