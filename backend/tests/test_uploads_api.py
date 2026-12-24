import uuid
from collections.abc import Callable, Generator
from pathlib import Path
from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.database.models import Upload, Vehicle
from app.database.models.enums import FileType, UploadStatus
from app.main import app
from app.services.storage import StorageError

SAMPLE_DATA_DIR = Path(__file__).resolve().parents[1] / "sample_data"


@pytest.fixture()
def storage_dir(tmp_path: Path) -> Path:
    path = tmp_path / "uploads"
    path.mkdir()
    return path


@pytest.fixture()
def override_upload_settings(
    client: TestClient, storage_dir: Path
) -> Generator[Callable[..., Settings], None, None]:
    del client  # Ensure conftest's client fixture has configured get_db first.
    previous = app.dependency_overrides.get(get_settings)
    base_settings = get_settings()

    def apply(*, max_upload_size_bytes: int = 10 * 1024 * 1024) -> Settings:
        custom = Settings(
            database_url=base_settings.database_url,
            test_database_url=base_settings.test_database_url,
            upload_storage_dir=storage_dir,
            max_upload_size_bytes=max_upload_size_bytes,
        )
        app.dependency_overrides[get_settings] = lambda: custom
        return custom

    apply()
    try:
        yield apply
    finally:
        if previous is None:
            app.dependency_overrides.pop(get_settings, None)
        else:
            app.dependency_overrides[get_settings] = previous


def _create_vehicle(client: TestClient) -> str:
    resp = client.post(
        "/vehicles",
        json={
            "make": "Toyota",
            "model": "GR86",
            "manufacturing_year": 2023,
            "fuel_type": "petrol",
        },
    )
    assert resp.status_code == 201
    return resp.json()["id"]


def _post_csv(
    client: TestClient,
    *,
    vehicle_id: str | None,
    filename: str,
    content: bytes,
    content_type: str = "text/csv",
):
    data = {} if vehicle_id is None else {"vehicle_id": vehicle_id}
    return client.post(
        "/uploads/csv",
        data=data,
        files={"file": (filename, content, content_type)},
    )


def test_upload_valid_csv_and_query_endpoints(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)
    other_vehicle_id = _create_vehicle(client)
    csv_bytes = (SAMPLE_DATA_DIR / "valid_obd_sample.csv").read_bytes()

    resp = _post_csv(
        client,
        vehicle_id=vehicle_id,
        filename="my_obd_log.csv",
        content=csv_bytes,
    )
    assert resp.status_code == 201, resp.text
    created = resp.json()
    upload_id = created["id"]

    assert created["vehicle_id"] == vehicle_id
    assert created["original_filename"] == "my_obd_log.csv"
    assert created["file_type"] == FileType.OBD_CSV.value
    assert created["upload_status"] == UploadStatus.UPLOADED.value
    assert created["file_size"] == len(csv_bytes)
    assert created["storage_path"].endswith(".csv")
    assert created["storage_path"] != "my_obd_log.csv"
    uuid.UUID(Path(created["storage_path"]).stem)

    stored_file = storage_dir / created["storage_path"]
    assert stored_file.exists()
    assert stored_file.read_bytes() == csv_bytes

    quality = created["data_quality_report"]
    assert quality["status"] == "valid"
    assert quality["total_rows"] == 10
    assert quality["parsed_rows"] == 10
    assert quality["problematic_rows"] == 0
    assert quality["warnings"] == []
    assert quality["errors"] == []

    # Raw CSV bytes / sensor rows must not be persisted in PostgreSQL uploads table.
    db_upload = db_session.get(Upload, uuid.UUID(upload_id))
    assert db_upload is not None
    assert db_upload.upload_status == UploadStatus.UPLOADED.value
    assert set(Upload.__table__.columns.keys()) == {
        "id",
        "vehicle_id",
        "original_filename",
        "file_type",
        "storage_path",
        "file_size",
        "upload_status",
        "data_quality_report",
        "created_at",
    }
    first_data_line = csv_bytes.decode("utf-8").splitlines()[1]
    assert first_data_line not in str(db_upload.data_quality_report)

    # Read endpoints
    list_all = client.get("/uploads")
    assert list_all.status_code == 200
    assert any(item["id"] == upload_id for item in list_all.json())

    list_filtered = client.get(f"/uploads?vehicle_id={vehicle_id}")
    assert list_filtered.status_code == 200
    assert [item["id"] for item in list_filtered.json()] == [upload_id]

    list_other = client.get(f"/uploads?vehicle_id={other_vehicle_id}")
    assert list_other.status_code == 200
    assert list_other.json() == []

    get_one = client.get(f"/uploads/{upload_id}")
    assert get_one.status_code == 200
    assert get_one.json()["id"] == upload_id

    get_quality = client.get(f"/uploads/{upload_id}/quality")
    assert get_quality.status_code == 200
    assert get_quality.json() == quality


def test_upload_csv_with_warnings_returns_201_and_report(
    client: TestClient,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)
    csv_bytes = (
        "Engine RPM (rpm),Coolant Temp [°C],ambient_note\n"
        "850,88,cold_start\n"
        "NA,90,missing_rpm\n"
        "ERR,91,bad_rpm\n"
    ).encode("utf-8")

    resp = _post_csv(client, vehicle_id=vehicle_id, filename="warn.csv", content=csv_bytes)
    assert resp.status_code == 201, resp.text
    report = resp.json()["data_quality_report"]

    assert report["status"] == "valid_with_warnings"
    assert report.get("detected_timestamp_column") is None
    assert report["missing_value_counts"] == {"Engine RPM (rpm)": 1}
    assert report["invalid_numeric_counts"] == {"Engine RPM (rpm)": 1}
    assert report["unmapped_columns"] == ["ambient_note"]
    assert report["parsed_rows"] == 3
    assert report["problematic_rows"] == 2
    assert len(list(storage_dir.iterdir())) == 1


def test_upload_warnings_sample_csv(
    client: TestClient,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)
    csv_bytes = (SAMPLE_DATA_DIR / "warnings_obd_sample.csv").read_bytes()

    resp = _post_csv(
        client, vehicle_id=vehicle_id, filename="warnings_obd_sample.csv", content=csv_bytes
    )
    assert resp.status_code == 201, resp.text
    report = resp.json()["data_quality_report"]
    assert report["status"] == "valid_with_warnings"
    assert report["duplicate_timestamp_count"] == 1
    assert report["unmapped_columns"] == ["ambient_note"]


def test_upload_empty_csv_returns_400_with_no_file_or_db_row(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)

    resp = _post_csv(client, vehicle_id=vehicle_id, filename="empty.csv", content=b"")
    assert resp.status_code == 400
    assert list(storage_dir.iterdir()) == []
    assert db_session.query(Upload).count() == 0


@pytest.mark.parametrize(
    ("filename", "content"),
    [
        ("header_only.csv", b"timestamp,engine_rpm,vehicle_speed\n"),
        ("malformed.csv", (SAMPLE_DATA_DIR / "invalid_malformed_sample.csv").read_bytes()),
        ("no_sensors.csv", b"name,age,city\nalice,30,nyc\n"),
    ],
)
def test_upload_invalid_csv_content_returns_422_and_cleans_up(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
    filename: str,
    content: bytes,
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)

    resp = _post_csv(client, vehicle_id=vehicle_id, filename=filename, content=content)
    assert resp.status_code == 422
    body = resp.json()
    assert body["quality_report"]["status"] == "invalid"
    assert body["quality_report"]["errors"]
    assert list(storage_dir.iterdir()) == []
    assert db_session.query(Upload).count() == 0


@pytest.mark.parametrize(
    ("filename", "content", "content_type"),
    [
        ("notes.txt", b"timestamp,rpm\n0,800\n", "text/plain"),
        ("manual.pdf", b"%PDF-1.4\nfake", "application/pdf"),
        ("fake_pdf.csv", b"%PDF-1.4\nfake", "text/csv"),
        ("fake_png.csv", b"\x89PNG\r\n\x1a\nrest", "text/csv"),
        ("nul.csv", b"timestamp,rpm\n0,80\x000\n", "text/csv"),
        ("bad_utf8.csv", b"timestamp,rpm\n0,\xff\xfe\n", "text/csv"),
    ],
)
def test_upload_non_csv_extension_or_content_returns_415(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
    filename: str,
    content: bytes,
    content_type: str,
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)

    resp = _post_csv(
        client,
        vehicle_id=vehicle_id,
        filename=filename,
        content=content,
        content_type=content_type,
    )
    assert resp.status_code == 415
    assert list(storage_dir.iterdir()) == []
    assert db_session.query(Upload).count() == 0


def test_upload_vehicle_id_validation_and_not_found(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    csv_bytes = b"time,rpm\n0,800\n"

    missing_vid = _post_csv(client, vehicle_id=None, filename="a.csv", content=csv_bytes)
    assert missing_vid.status_code == 422

    invalid_vid = _post_csv(client, vehicle_id="not-a-uuid", filename="a.csv", content=csv_bytes)
    assert invalid_vid.status_code == 422

    unknown_vid = _post_csv(
        client, vehicle_id=str(uuid.uuid4()), filename="a.csv", content=csv_bytes
    )
    assert unknown_vid.status_code == 404
    assert list(storage_dir.iterdir()) == []
    assert db_session.query(Upload).count() == 0


def test_upload_oversized_file_returns_413_and_cleans_partial(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
) -> None:
    override_upload_settings(max_upload_size_bytes=128)
    vehicle_id = _create_vehicle(client)
    big_csv = b"time,rpm,speed\n" + b"0,850,20\n" * 40
    assert len(big_csv) > 128

    resp = _post_csv(client, vehicle_id=vehicle_id, filename="large.csv", content=big_csv)
    assert resp.status_code == 413
    assert list(storage_dir.iterdir()) == []
    assert db_session.query(Upload).count() == 0


def test_upload_path_traversal_filename_is_sanitized_and_stored_safely(
    client: TestClient,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)
    csv_bytes = b"time,rpm\n0,800\n"

    resp = _post_csv(
        client,
        vehicle_id=vehicle_id,
        filename="../../etc/passwd.csv",
        content=csv_bytes,
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()
    assert data["original_filename"] == "passwd.csv"
    assert "/" not in data["storage_path"]
    assert ".." not in data["storage_path"]
    stored = (storage_dir / data["storage_path"]).resolve()
    assert stored.is_relative_to(storage_dir.resolve())
    assert stored.exists()


def test_upload_storage_failure_returns_sanitized_500(
    client: TestClient,
    db_session: Session,
    override_upload_settings: Callable[..., Settings],
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)

    with patch(
        "app.api.uploads.save_upload_file_stream",
        new=AsyncMock(side_effect=StorageError("Failed to store uploaded file.")),
    ):
        resp = _post_csv(
            client, vehicle_id=vehicle_id, filename="ok.csv", content=b"time,rpm\n0,800\n"
        )

    assert resp.status_code == 500
    assert "/home/" not in resp.text
    assert db_session.query(Upload).count() == 0


@pytest.mark.parametrize(
    ("target", "exc", "expected_status"),
    [
        (
            "app.repositories.records.create_upload",
            OperationalError("INSERT uploads", {}, Exception("secret db detail")),
            503,
        ),
        (
            "app.repositories.records.create_upload",
            IntegrityError("INSERT uploads", {}, Exception("secret constraint detail")),
            409,
        ),
        (
            "app.repositories.records.mark_upload_processed",
            OperationalError("UPDATE uploads", {}, Exception("secret db detail")),
            503,
        ),
        (
            "app.repositories.records.mark_upload_processed",
            IntegrityError("UPDATE uploads", {}, Exception("secret constraint detail")),
            409,
        ),
    ],
)
def test_upload_db_failures_return_sanitized_error_and_delete_stored_file(
    client: TestClient,
    db_session: Session,
    storage_dir: Path,
    override_upload_settings: Callable[..., Settings],
    target: str,
    exc: Exception,
    expected_status: int,
) -> None:
    del override_upload_settings
    vehicle_id = _create_vehicle(client)

    with patch(target, side_effect=exc):
        resp = _post_csv(
            client, vehicle_id=vehicle_id, filename="ok.csv", content=b"time,rpm\n0,800\n"
        )

    assert resp.status_code == expected_status
    assert "secret" not in resp.text
    assert list(storage_dir.iterdir()) == []
    assert db_session.scalars(select(Upload)).all() == []


def test_get_upload_quality_404_when_missing_or_report_is_none(
    client: TestClient,
    db_session: Session,
) -> None:
    missing_id = uuid.uuid4()
    assert client.get(f"/uploads/{missing_id}/quality").status_code == 404

    vehicle = Vehicle(
        make="Ford",
        model="Focus",
        manufacturing_year=2019,
        fuel_type="petrol",
    )
    db_session.add(vehicle)
    db_session.flush()

    upload = Upload(
        vehicle_id=vehicle.id,
        original_filename="legacy.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"{uuid.uuid4()}.csv",
        file_size=123,
        upload_status=UploadStatus.UPLOADED.value,
        data_quality_report=None,
    )
    db_session.add(upload)
    db_session.commit()

    resp = client.get(f"/uploads/{upload.id}/quality")
    assert resp.status_code == 404
    assert resp.json()["detail"] == "Data quality report not found."
