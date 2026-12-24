import logging
import uuid
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.config import Settings, get_settings
from app.database.connection import get_db
from app.database.models.enums import FileType, UploadStatus
from app.repositories import records as records_repo
from app.repositories import vehicle as vehicle_repo
from app.schemas.records import UploadResponse
from app.services.csv_processor import (
    DataQualityReport,
    DataQualityStatus,
    process_csv_file,
)
from app.services.storage import (
    FileTooLargeError,
    InvalidFileError,
    StorageError,
    delete_stored_file,
    resolve_storage_path,
    save_upload_file_stream,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/uploads", tags=["uploads"])


def _cleanup_stored_file(storage_path: str, storage_dir: Path) -> None:
    try:
        delete_stored_file(storage_path, storage_dir=storage_dir)
    except StorageError:
        logger.warning("Failed to delete uploaded file during cleanup.")


def _cleanup_pending_upload(db: Session, upload: Any) -> None:
    try:
        db.rollback()
    except SQLAlchemyError:
        logger.warning("Failed to roll back database session during cleanup.")
    try:
        records_repo.delete_upload(db, upload)
    except SQLAlchemyError:
        logger.warning("Failed to delete pending upload record during cleanup.")
        try:
            db.rollback()
        except SQLAlchemyError:
            logger.warning(
                "Failed to roll back database session after delete cleanup error."
            )


@router.post(
    "/csv",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
)
async def upload_csv(
    vehicle_id: uuid.UUID = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> Any:
    vehicle = vehicle_repo.get_vehicle(db, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )

    try:
        stored = await save_upload_file_stream(
            file,
            storage_dir=settings.upload_storage_dir,
            max_size_bytes=settings.max_upload_size_bytes,
        )
    except FileTooLargeError as exc:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=str(exc),
        ) from exc
    except InvalidFileError as exc:
        error_status = (
            status.HTTP_400_BAD_REQUEST
            if "empty" in str(exc).lower()
            else status.HTTP_415_UNSUPPORTED_MEDIA_TYPE
        )
        raise HTTPException(status_code=error_status, detail=str(exc)) from exc
    except StorageError as exc:
        logger.error("Upload storage failure: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to store uploaded file.",
        ) from exc

    keep_file = False
    upload: Any | None = None
    try:
        upload = records_repo.create_upload(
            db,
            vehicle_id=vehicle_id,
            original_filename=stored.original_filename,
            file_type=FileType.OBD_CSV,
            storage_path=stored.storage_path,
            file_size=stored.file_size,
            upload_status=UploadStatus.PENDING,
        )

        try:
            resolved_path = resolve_storage_path(
                stored.storage_path,
                storage_dir=settings.upload_storage_dir,
            )
        except StorageError as exc:
            logger.error("Failed to resolve stored upload path: %s", exc)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to access uploaded file.",
            ) from exc

        processed = await run_in_threadpool(process_csv_file, resolved_path)
        quality_payload = processed.quality_report.model_dump(mode="json")

        if processed.quality_report.status == DataQualityStatus.INVALID:
            records_repo.delete_upload(db, upload)
            upload = None
            return JSONResponse(
                status_code=422,
                content={
                    "detail": "Invalid CSV file.",
                    "quality_report": quality_payload,
                },
            )

        updated_upload = records_repo.mark_upload_processed(
            db,
            upload,
            upload_status=UploadStatus.UPLOADED,
            data_quality_report=quality_payload,
        )
        keep_file = True
        return updated_upload
    finally:
        if not keep_file:
            if upload is not None:
                _cleanup_pending_upload(db, upload)
            _cleanup_stored_file(
                stored.storage_path,
                storage_dir=settings.upload_storage_dir,
            )


@router.get(
    "",
    response_model=list[UploadResponse],
    status_code=status.HTTP_200_OK,
)
def list_uploads(
    vehicle_id: uuid.UUID | None = None,
    db: Session = Depends(get_db),
) -> list[UploadResponse]:
    return records_repo.list_uploads(db, vehicle_id=vehicle_id)


@router.get(
    "/{upload_id}",
    response_model=UploadResponse,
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
    "/{upload_id}/quality",
    response_model=DataQualityReport,
    status_code=status.HTTP_200_OK,
)
def get_upload_quality(
    upload_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> DataQualityReport:
    upload = records_repo.get_upload(db, upload_id)
    if upload is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Upload not found.",
        )
    if upload.data_quality_report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Data quality report not found.",
        )
    return DataQualityReport.model_validate(upload.data_quality_report)
