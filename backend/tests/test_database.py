import uuid
from datetime import UTC, datetime, timedelta
from decimal import Decimal

import pytest
from sqlalchemy import select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database.models import AnalysisJob, DiagnosticReport, Upload, Vehicle
from app.database.models.enums import (
    AnalysisJobStatus,
    FileType,
    ReportSeverity,
    UploadStatus,
)


def _make_vehicle(**overrides) -> Vehicle:
    data = {
        "make": "Toyota",
        "model": "Corolla",
        "manufacturing_year": 2021,
        "fuel_type": "petrol",
        "engine_configuration": "I4",
        "engine_capacity": Decimal("1.80"),
    }
    data.update(overrides)
    return Vehicle(**data)


def test_database_connection_and_session(db_session: Session) -> None:
    assert db_session.execute(text("SELECT 1")).scalar_one() == 1


def test_relationships_and_jsonb_round_trip(db_session: Session) -> None:
    vehicle = _make_vehicle()
    upload = Upload(
        vehicle=vehicle,
        original_filename="commute.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"uploads/{uuid.uuid4()}.csv",
        file_size=4096,
        upload_status=UploadStatus.UPLOADED.value,
    )
    started = datetime.now(UTC) - timedelta(seconds=10)
    completed = datetime.now(UTC)
    job = AnalysisJob(
        upload=upload,
        status=AnalysisJobStatus.COMPLETED.value,
        started_at=started,
        completed_at=completed,
    )
    report = DiagnosticReport(
        analysis_job=job,
        summary="Coolant temperature briefly spiked above normal range.",
        severity=ReportSeverity.MEDIUM.value,
        findings=[{"sensor": "coolant_temp", "peak_c": 106}],
        recommendations=[{"action": "Inspect thermostat and coolant level"}],
    )

    db_session.add(vehicle)
    db_session.commit()

    loaded = db_session.get(Vehicle, vehicle.id)
    assert loaded is not None
    assert len(loaded.uploads) == 1
    assert len(loaded.uploads[0].analysis_jobs) == 1
    loaded_report = loaded.uploads[0].analysis_jobs[0].diagnostic_report
    assert loaded_report is not None
    assert loaded_report.id == report.id
    assert loaded_report.findings == [{"sensor": "coolant_temp", "peak_c": 106}]
    assert loaded_report.recommendations == [
        {"action": "Inspect thermostat and coolant level"}
    ]


def test_vehicle_delete_cascades_without_orphans(db_session: Session) -> None:
    vehicle = _make_vehicle()
    upload = Upload(
        vehicle=vehicle,
        original_filename="run.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"uploads/{uuid.uuid4()}.csv",
        file_size=512,
    )
    job = AnalysisJob(upload=upload)
    report = DiagnosticReport(
        analysis_job=job,
        summary="Normal operating parameters.",
        severity=ReportSeverity.LOW.value,
    )
    db_session.add(vehicle)
    db_session.commit()

    upload_id, job_id, report_id = upload.id, job.id, report.id

    db_session.delete(vehicle)
    db_session.commit()
    db_session.expire_all()

    assert db_session.get(Upload, upload_id) is None
    assert db_session.get(AnalysisJob, job_id) is None
    assert db_session.get(DiagnosticReport, report_id) is None


def test_foreign_key_constraint_rejects_missing_vehicle(db_session: Session) -> None:
    upload = Upload(
        vehicle_id=uuid.uuid4(),
        original_filename="orphan.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"uploads/{uuid.uuid4()}.csv",
        file_size=128,
    )
    db_session.add(upload)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_unique_storage_path_constraint(db_session: Session) -> None:
    vehicle = _make_vehicle()
    shared_path = f"uploads/{uuid.uuid4()}.csv"
    db_session.add_all(
        [
            vehicle,
            Upload(
                vehicle=vehicle,
                original_filename="first.csv",
                file_type=FileType.OBD_CSV.value,
                storage_path=shared_path,
                file_size=100,
            ),
        ]
    )
    db_session.commit()

    db_session.add(
        Upload(
            vehicle_id=vehicle.id,
            original_filename="duplicate.csv",
            file_type=FileType.OBD_CSV.value,
            storage_path=shared_path,
            file_size=200,
        )
    )
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_unique_report_per_analysis_job(db_session: Session) -> None:
    vehicle = _make_vehicle()
    upload = Upload(
        vehicle=vehicle,
        original_filename="scan.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"uploads/{uuid.uuid4()}.csv",
        file_size=256,
    )
    job = AnalysisJob(upload=upload)
    db_session.add_all(
        [
            vehicle,
            DiagnosticReport(
                analysis_job=job,
                summary="First report",
                severity=ReportSeverity.LOW.value,
            ),
        ]
    )
    db_session.commit()

    db_session.add(
        DiagnosticReport(
            analysis_job_id=job.id,
            summary="Second report",
            severity=ReportSeverity.HIGH.value,
        )
    )
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


@pytest.mark.parametrize(
    "bad_kwargs",
    [
        {"make": "   "},
        {"manufacturing_year": 1800},
        {"engine_capacity": Decimal("-1.50")},
    ],
)
def test_vehicle_check_constraints(db_session: Session, bad_kwargs: dict) -> None:
    db_session.add(_make_vehicle(**bad_kwargs))
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()


def test_upload_and_job_check_constraints(db_session: Session) -> None:
    vehicle = _make_vehicle()
    db_session.add(vehicle)
    db_session.commit()

    bad_upload = Upload(
        vehicle_id=vehicle.id,
        original_filename="bad.txt",
        file_type="invalid_type",
        storage_path=f"uploads/{uuid.uuid4()}.txt",
        file_size=10,
    )
    db_session.add(bad_upload)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()

    good_upload = Upload(
        vehicle_id=vehicle.id,
        original_filename="good.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"uploads/{uuid.uuid4()}.csv",
        file_size=10,
    )
    db_session.add(good_upload)
    db_session.commit()

    now = datetime.now(UTC)
    bad_job = AnalysisJob(
        upload_id=good_upload.id,
        status=AnalysisJobStatus.COMPLETED.value,
        started_at=now,
        completed_at=now - timedelta(minutes=1),
    )
    db_session.add(bad_job)
    with pytest.raises(IntegrityError):
        db_session.commit()
    db_session.rollback()
    assert db_session.scalars(select(AnalysisJob)).all() == []
