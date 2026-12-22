from fastapi import FastAPI, status

app = FastAPI(
    title="Wheelie API",
    description="AI-powered vehicle diagnostics platform backend.",
    version="0.1.0",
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
