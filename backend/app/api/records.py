import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.repositories import records as records_repo
from app.schemas.records import (
    AnalysisJobResponse,
    DiagnosticReportResponse,
    UploadResponse,
)

router = APIRouter()


@router.get(
    "/uploads",
    response_model=list[UploadResponse],
    tags=["uploads"],
    status_code=status.HTTP_200_OK,
)
def list_uploads(
    vehicle_id: uuid.UUID | None = None,
    db: Session = Depends(get_db),
) -> list[UploadResponse]:
    return records_repo.list_uploads(db, vehicle_id=vehicle_id)


@router.get(
    "/uploads/{upload_id}",
    response_model=UploadResponse,
    tags=["uploads"],
    status_code=status.HTTP_200_OK,
)
def get_upload(
    upload_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> UploadResponse:
    upload = records_repo.get_upload(db, upload_id)
    if upload is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upload not found.",
        )
    return upload


@router.get(
    "/analysis-jobs",
    response_model=list[AnalysisJobResponse],
    tags=["analysis-jobs"],
    status_code=status.HTTP_200_OK,
)
def list_analysis_jobs(
    upload_id: uuid.UUID | None = None,
    db: Session = Depends(get_db),
) -> list[AnalysisJobResponse]:
    return records_repo.list_analysis_jobs(db, upload_id=upload_id)


@router.get(
    "/analysis-jobs/{job_id}",
    response_model=AnalysisJobResponse,
    tags=["analysis-jobs"],
    status_code=status.HTTP_200_OK,
)
def get_analysis_job(
    job_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> AnalysisJobResponse:
    job = records_repo.get_analysis_job(db, job_id)
    if job is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Analysis job not found.",
        )
    return job


@router.get(
    "/diagnostic-reports",
    response_model=list[DiagnosticReportResponse],
    tags=["diagnostic-reports"],
    status_code=status.HTTP_200_OK,
)
def list_diagnostic_reports(
    analysis_job_id: uuid.UUID | None = None,
    db: Session = Depends(get_db),
) -> list[DiagnosticReportResponse]:
    return records_repo.list_diagnostic_reports(db, analysis_job_id=analysis_job_id)


@router.get(
    "/diagnostic-reports/{report_id}",
    response_model=DiagnosticReportResponse,
    tags=["diagnostic-reports"],
    status_code=status.HTTP_200_OK,
)
def get_diagnostic_report(
    report_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> DiagnosticReportResponse:
    report = records_repo.get_diagnostic_report(db, report_id)
    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Diagnostic report not found.",
        )
    return report
