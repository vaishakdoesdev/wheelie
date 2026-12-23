# Wheelie Backend — Database & Persistence (Phase 3)

This document explains Wheelie's PostgreSQL schema, SQLAlchemy 2.0 setup, Alembic migrations, API layer, and test isolation.

## Database Architecture

Wheelie uses **PostgreSQL** with **SQLAlchemy 2.0** and **Psycopg 3**. Raw OBD-II CSV sensor rows and PDF manuals are **not** stored inside PostgreSQL — the `uploads` table stores metadata and a unique `storage_path` reference only.

### Entity-Relationship Diagram

```mermaid
erDiagram
    VEHICLES ||--o{ UPLOADS : has
    UPLOADS ||--o{ ANALYSIS_JOBS : triggers
    ANALYSIS_JOBS ||--o| DIAGNOSTIC_REPORTS : produces

    VEHICLES {
        uuid id PK
        varchar(80) make
        varchar(80) model
        smallint manufacturing_year
        varchar(32) fuel_type
        varchar(64) engine_configuration "nullable"
        numeric(4,2) engine_capacity "nullable, liters"
        timestamptz created_at
        timestamptz updated_at
    }

    UPLOADS {
        uuid id PK
        uuid vehicle_id FK "ON DELETE CASCADE"
        varchar(255) original_filename
        varchar(32) file_type "obd_csv | manual_pdf"
        varchar(512) storage_path "UNIQUE"
        bigint file_size ">= 0"
        varchar(32) upload_status "pending | uploaded | failed"
        timestamptz created_at
    }

    ANALYSIS_JOBS {
        uuid id PK
        uuid upload_id FK "ON DELETE CASCADE"
        varchar(32) status "queued | running | completed | failed"
        timestamptz started_at "nullable"
        timestamptz completed_at "nullable"
        text error_message "nullable"
        timestamptz created_at
    }

    DIAGNOSTIC_REPORTS {
        uuid id PK
        uuid analysis_job_id FK "UNIQUE, ON DELETE CASCADE"
        text summary
        varchar(32) severity "low | medium | high | critical"
        jsonb findings "default []"
        jsonb recommendations "default []"
        timestamptz created_at
    }
```

### Table Responsibilities & Key Design Choices

| Table | Responsibility | Key Constraints & Indexes |
| --- | --- | --- |
| `vehicles` | Vehicle profile metadata. Top-level UUID entity so a future `owner_id` FK can be added cleanly when auth is introduced. | PK `id`; `CHECK` non-empty `make`, `model`, `fuel_type`; `manufacturing_year` in `1886..2100`; positive `engine_capacity`; non-unique index `(make, model, manufacturing_year)` (multiple owners/fleets can share the same model/year). |
| `uploads` | Metadata for uploaded OBD-II CSVs and PDF manuals (no file contents in DB). | PK `id`; FK `vehicle_id` (`ON DELETE CASCADE`, indexed); unique `storage_path`; `file_size >= 0`; `CHECK` valid `file_type` and `upload_status`. |
| `analysis_jobs` | Lifecycle tracking for analysis runs against an upload. Multiple jobs can target the same upload for re-analysis. | PK `id`; FK `upload_id` (`ON DELETE CASCADE`, indexed); indexed `status`; `CHECK` valid `status` and `completed_at >= started_at`. |
| `diagnostic_reports` | Structured output of one analysis job. | PK `id`; unique FK `analysis_job_id` (enforces 1:1 with `analysis_jobs`, `ON DELETE CASCADE`); indexed `severity`; `JSONB` columns for `findings` and `recommendations`. |

## Layer Separation

| Module | Role |
| --- | --- |
| `app/core/config.py` | Loads and validates `DATABASE_URL` (and optional `TEST_DATABASE_URL`) from environment / `backend/.env` via `pydantic-settings`. No hardcoded credentials. |
| `app/database/base.py` | SQLAlchemy 2.0 `DeclarativeBase` and deterministic constraint naming convention. |
| `app/database/connection.py` | Creates the SQLAlchemy `engine` (`pool_pre_ping=True`), `SessionLocal`, and FastAPI `get_db()` dependency (rolls back on error, always closes). |
| `app/database/models/` | SQLAlchemy 2.0 ORM models plus shared `StrEnum` definitions in `enums.py` so DB `CHECK` constraints and Pydantic schemas share one source of truth. |
| `app/schemas/` | Pydantic request/response contracts (`VehicleCreate`, `VehicleUpdate`, `VehicleResponse`, and read-only `UploadResponse`, `AnalysisJobResponse`, `DiagnosticReportResponse`). |
| `app/repositories/` | Encapsulated SQLAlchemy queries and persistence helpers (`vehicle.py` CRUD, `records.py` read-only queries). |
| `app/api/` | FastAPI routers mapping HTTP routes, status codes, validation, and 404 handling. |
| `app/main.py` | FastAPI app wiring, Phase 2 `/` and `/health` routes, routers, and sanitized DB error handlers (`409`/`503`/`500` — never leaks raw SQL or credentials). |

## How Sessions & CRUD Work

1. A client sends an HTTP request (e.g., `POST /vehicles`).
2. FastAPI validates the JSON body with Pydantic (`VehicleCreate`). Invalid payloads fail with `422` before touching the database.
3. FastAPI invokes `Depends(get_db)` to open a short-lived SQLAlchemy `Session` scoped to that request.
4. The router calls the repository function (e.g., `vehicle_repo.create_vehicle(db, payload)`), which writes SQL through SQLAlchemy + Psycopg 3 and commits.
5. On error, `get_db()` rolls back the transaction so no partial writes remain; FastAPI exception handlers convert SQLAlchemy errors to safe JSON responses.
6. The `finally` block in `get_db()` always closes the session and returns the connection to the pool.

## Role of SQLAlchemy vs Alembic

- **SQLAlchemy** maps Python classes (`Vehicle`, `Upload`, `AnalysisJob`, `DiagnosticReport`) to PostgreSQL tables and translates ORM calls into parameterized SQL queries.
- **Alembic** tracks schema changes as versioned migration scripts in `backend/alembic/versions/`. Instead of manually running `ALTER TABLE` statements (which drift across dev/staging/prod), migrations make database creation and evolution repeatable, reviewable, and reversible (`upgrade` / `downgrade`).

## PostgreSQL Configuration

1. Copy the template:
   ```bash
   cd backend
   cp .env.example .env
   ```
2. Set `DATABASE_URL` and `TEST_DATABASE_URL` in `backend/.env` using the Psycopg 3 SQLAlchemy URL format:
   ```text
   postgresql+psycopg://<user>:<password>@<host>:<port>/<database>
   ```
   - `backend/.env` is ignored by Git (see `backend/.gitignore`). Never commit real passwords.
   - `DATABASE_URL` must point to your dev DB (e.g., `wheelie_dev`).
   - `TEST_DATABASE_URL` must point to a **separate** test DB (e.g., `wheelie_test`). Tests refuse to run if both URLs match.

## Running Migrations

From `backend/` with `.venv` activated:

```bash
# Apply all migrations
alembic upgrade head

# Check current revision
alembic current

# Roll back the latest migration (or to empty DB with 'base')
alembic downgrade -1
alembic downgrade base

# Generate a new migration after editing ORM models
alembic revision --autogenerate -m "describe change"
```

## Running the API

```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload
```

Interactive OpenAPI docs are available at `http://127.0.0.1:8000/docs`.

## Endpoints

- Phase 2: `GET /`, `GET /health`
- Vehicles CRUD: `POST /vehicles`, `GET /vehicles`, `GET /vehicles/{vehicle_id}`, `PUT /vehicles/{vehicle_id}`, `DELETE /vehicles/{vehicle_id}`
- Read-only records: `GET /uploads`, `GET /uploads/{upload_id}`, `GET /analysis-jobs`, `GET /analysis-jobs/{job_id}`, `GET /diagnostic-reports`, `GET /diagnostic-reports/{report_id}` (list endpoints accept parent FK query filters: `?vehicle_id=`, `?upload_id=`, `?analysis_job_id=`)

## Running Tests

Tests run against `TEST_DATABASE_URL` (`wheelie_test`), apply Alembic migrations once per session, and wrap every test in a rolled-back transaction (using SQLAlchemy 2.0 `create_savepoint` mode) so tests leave no leftover rows and never touch development data.

```bash
cd backend
source .venv/bin/activate
pytest -v
```
