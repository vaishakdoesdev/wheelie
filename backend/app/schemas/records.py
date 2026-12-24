import uuid
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict

from app.database.models.enums import (
    AnalysisJobStatus,
    FileType,
    ReportSeverity,
    UploadStatus,
)


class UploadResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    vehicle_id: uuid.UUID
    original_filename: str
    file_type: FileType
    storage_path: str
    file_size: int
    upload_status: UploadStatus
    data_quality_report: dict[str, Any] | None = None
    created_at: datetime


class AnalysisJobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    upload_id: uuid.UUID
    status: AnalysisJobStatus
    started_at: datetime | None
    completed_at: datetime | None
    error_message: str | None
    created_at: datetime


class DiagnosticReportResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    analysis_job_id: uuid.UUID
    summary: str
    severity: ReportSeverity
    findings: list[dict[str, Any]]
    recommendations: list[dict[str, Any]]
    created_at: datetime
