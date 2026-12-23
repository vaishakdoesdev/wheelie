import uuid
from unittest.mock import patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError, OperationalError
from sqlalchemy.orm import Session

from app.database.models import AnalysisJob, DiagnosticReport, Upload, Vehicle
from app.database.models.enums import (
    AnalysisJobStatus,
    FileType,
    ReportSeverity,
    UploadStatus,
)

SAMPLE_VEHICLE = {
    "make": "Honda",
    "model": "Civic",
    "manufacturing_year": 2022,
    "fuel_type": "petrol",
    "engine_configuration": "I4 Turbo",
    "engine_capacity": 1.5,
}


def test_vehicle_crud_lifecycle(client: TestClient) -> None:
    create_resp = client.post("/vehicles", json=SAMPLE_VEHICLE)
    assert create_resp.status_code == 201
    created = create_resp.json()
    vehicle_id = created["id"]
    assert created["make"] == "Honda"
    assert created["model"] == "Civic"
    assert created["manufacturing_year"] == 2022
    assert created["engine_capacity"] == "1.50"
    assert created["created_at"]
    assert created["updated_at"]

    list_resp = client.get("/vehicles")
    assert list_resp.status_code == 200
    assert any(item["id"] == vehicle_id for item in list_resp.json())

    get_resp = client.get(f"/vehicles/{vehicle_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["id"] == vehicle_id

    updated_payload = {
        "make": "Honda",
        "model": "Civic Touring",
        "manufacturing_year": 2023,
        "fuel_type": "hybrid",
        "engine_configuration": None,
        "engine_capacity": None,
    }
    update_resp = client.put(f"/vehicles/{vehicle_id}", json=updated_payload)
    assert update_resp.status_code == 200
    updated = update_resp.json()
    assert updated["model"] == "Civic Touring"
    assert updated["manufacturing_year"] == 2023
    assert updated["fuel_type"] == "hybrid"
    assert updated["engine_configuration"] is None
    assert updated["engine_capacity"] is None

    delete_resp = client.delete(f"/vehicles/{vehicle_id}")
    assert delete_resp.status_code == 204
    assert client.get(f"/vehicles/{vehicle_id}").status_code == 404


def test_vehicle_minimal_optional_fields(client: TestClient) -> None:
    payload = {
        "make": "Mazda",
        "model": "3",
        "manufacturing_year": 2020,
        "fuel_type": "petrol",
    }
    resp = client.post("/vehicles", json=payload)
    assert resp.status_code == 201
    data = resp.json()
    assert data["engine_configuration"] is None
    assert data["engine_capacity"] is None


@pytest.mark.parametrize(
    "bad_payload",
    [
        {**SAMPLE_VEHICLE, "make": "   "},
        {**SAMPLE_VEHICLE, "manufacturing_year": 1800},
        {**SAMPLE_VEHICLE, "engine_capacity": -2.0},
        {**SAMPLE_VEHICLE, "engine_capacity": 100.0},
        {
            "make": "Ford",
            "model": "Focus",
            "fuel_type": "petrol",
        },
    ],
)
def test_create_vehicle_validation_errors(
    client: TestClient, bad_payload: dict
) -> None:
    assert client.post("/vehicles", json=bad_payload).status_code == 422


def test_nonexistent_and_malformed_vehicle_ids(client: TestClient) -> None:
    missing_id = uuid.uuid4()
    assert client.get(f"/vehicles/{missing_id}").status_code == 404
    assert client.put(f"/vehicles/{missing_id}", json=SAMPLE_VEHICLE).status_code == 404
    assert client.delete(f"/vehicles/{missing_id}").status_code == 404
    assert client.get("/vehicles/not-a-uuid").status_code == 422


def test_read_endpoints_and_cascade_delete(
    client: TestClient, db_session: Session
) -> None:
    vehicle = Vehicle(
        make="Subaru",
        model="Outback",
        manufacturing_year=2019,
        fuel_type="petrol",
    )
    upload = Upload(
        vehicle=vehicle,
        original_filename="trip.csv",
        file_type=FileType.OBD_CSV.value,
        storage_path=f"uploads/{uuid.uuid4()}.csv",
        file_size=2048,
        upload_status=UploadStatus.UPLOADED.value,
    )
    job = AnalysisJob(
        upload=upload,
        status=AnalysisJobStatus.COMPLETED.value,
    )
    report = DiagnosticReport(
        analysis_job=job,
        summary="Minor airflow variance observed.",
        severity=ReportSeverity.LOW.value,
        findings=[{"code": "airflow_variance"}],
        recommendations=[{"action": "Check air filter"}],
    )
    db_session.add(vehicle)
    db_session.commit()

    assert client.get(f"/uploads?vehicle_id={vehicle.id}").json()[0]["id"] == str(
        upload.id
    )
    assert client.get(f"/uploads/{upload.id}").status_code == 200
    assert client.get(f"/analysis-jobs?upload_id={upload.id}").json()[0]["id"] == str(
        job.id
    )
    assert client.get(f"/analysis-jobs/{job.id}").status_code == 200
    assert client.get(
        f"/diagnostic-reports?analysis_job_id={job.id}"
    ).json()[0]["id"] == str(report.id)
    assert client.get(f"/diagnostic-reports/{report.id}").status_code == 200

    assert client.get(f"/uploads/{uuid.uuid4()}").status_code == 404
    assert client.get(f"/analysis-jobs/{uuid.uuid4()}").status_code == 404
    assert client.get(f"/diagnostic-reports/{uuid.uuid4()}").status_code == 404

    assert client.delete(f"/vehicles/{vehicle.id}").status_code == 204
    assert client.get(f"/uploads/{upload.id}").status_code == 404
    assert client.get(f"/analysis-jobs/{job.id}").status_code == 404
    assert client.get(f"/diagnostic-reports/{report.id}").status_code == 404


def test_database_errors_do_not_leak_internals(client: TestClient) -> None:
    with patch(
        "app.repositories.vehicle.list_vehicles",
        side_effect=OperationalError("SELECT * FROM secret", {}, Exception("conn refused")),
    ):
        resp = client.get("/vehicles")
    assert resp.status_code == 503
    assert resp.json() == {"detail": "Database is temporarily unavailable."}

    with patch(
        "app.repositories.vehicle.create_vehicle",
        side_effect=IntegrityError("INSERT secret", {}, Exception("dup key")),
    ):
        resp = client.post("/vehicles", json=SAMPLE_VEHICLE)
    assert resp.status_code == 409
    assert resp.json() == {"detail": "Database constraint violation."}
