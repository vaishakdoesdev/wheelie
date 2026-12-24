import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.models.analysis_job import AnalysisJob
from app.database.models.diagnostic_report import DiagnosticReport
from app.database.models.enums import FileType, UploadStatus
from app.database.models.upload import Upload


def create_upload(
    db: Session,
    *,
    vehicle_id: uuid.UUID,
    original_filename: str,
    file_type: FileType,
    storage_path: str,
    file_size: int,
    upload_status: UploadStatus = UploadStatus.PENDING,
) -> Upload:
    upload = Upload(
        vehicle_id=vehicle_id,
        original_filename=original_filename,
        file_type=file_type.value,
        storage_path=storage_path,
        file_size=file_size,
        upload_status=upload_status.value,
    )
    db.add(upload)
    db.commit()
    db.refresh(upload)
    return upload


def mark_upload_processed(
    db: Session,
    upload: Upload,
    *,
    upload_status: UploadStatus,
    data_quality_report: dict[str, Any],
) -> Upload:
    upload.upload_status = upload_status.value
    upload.data_quality_report = data_quality_report
    db.commit()
    db.refresh(upload)
    return upload


def delete_upload(db: Session, upload: Upload) -> None:
    db.delete(upload)
    db.commit()


def list_uploads(
    db: Session, vehicle_id: uuid.UUID | None = None
) -> list[Upload]:
    stmt = select(Upload).order_by(Upload.created_at.desc())
    if vehicle_id is not None:
        stmt = stmt.where(Upload.vehicle_id == vehicle_id)
    return list(db.scalars(stmt).all())


def get_upload(db: Session, upload_id: uuid.UUID) -> Upload | None:
    return db.get(Upload, upload_id)


def list_analysis_jobs(
    db: Session, upload_id: uuid.UUID | None = None
) -> list[AnalysisJob]:
    stmt = select(AnalysisJob).order_by(AnalysisJob.created_at.desc())
    if upload_id is not None:
        stmt = stmt.where(AnalysisJob.upload_id == upload_id)
    return list(db.scalars(stmt).all())


def get_analysis_job(db: Session, job_id: uuid.UUID) -> AnalysisJob | None:
    return db.get(AnalysisJob, job_id)


def list_diagnostic_reports(
    db: Session, analysis_job_id: uuid.UUID | None = None
) -> list[DiagnosticReport]:
    stmt = select(DiagnosticReport).order_by(DiagnosticReport.created_at.desc())
    if analysis_job_id is not None:
        stmt = stmt.where(DiagnosticReport.analysis_job_id == analysis_job_id)
    return list(db.scalars(stmt).all())


def get_diagnostic_report(
    db: Session, report_id: uuid.UUID
) -> DiagnosticReport | None:
    return db.get(DiagnosticReport, report_id)
