import logging

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, OperationalError, SQLAlchemyError

from app.api import records, uploads, vehicles

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Wheelie API",
    description="AI-powered vehicle diagnostics platform backend.",
    version="0.1.0",
)


@app.exception_handler(IntegrityError)
def handle_integrity_error(_: Request, exc: IntegrityError) -> JSONResponse:
    logger.warning("Database integrity error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_409_CONFLICT,
        content={"detail": "Database constraint violation."},
    )


@app.exception_handler(OperationalError)
def handle_operational_error(_: Request, exc: OperationalError) -> JSONResponse:
    logger.error("Database operational error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        content={"detail": "Database is temporarily unavailable."},
    )


@app.exception_handler(SQLAlchemyError)
def handle_sqlalchemy_error(_: Request, exc: SQLAlchemyError) -> JSONResponse:
    logger.error("Unexpected database error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Internal database error."},
    )


@app.get("/", status_code=status.HTTP_200_OK)
def read_root() -> dict[str, str]:
    return {
        "name": "Wheelie API",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", status_code=status.HTTP_200_OK)
def health_check() -> dict[str, str]:
    return {
        "status": "ok",
    }


app.include_router(vehicles.router)
app.include_router(uploads.router)
app.include_router(records.router)
