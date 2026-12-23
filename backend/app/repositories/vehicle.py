import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.models.vehicle import Vehicle
from app.schemas.vehicle import VehicleCreate, VehicleUpdate


def create_vehicle(db: Session, payload: VehicleCreate) -> Vehicle:
    vehicle = Vehicle(**payload.model_dump())
    db.add(vehicle)
    db.commit()
    db.refresh(vehicle)
    return vehicle


def list_vehicles(db: Session) -> list[Vehicle]:
    stmt = select(Vehicle).order_by(Vehicle.created_at.desc())
    return list(db.scalars(stmt).all())


def get_vehicle(db: Session, vehicle_id: uuid.UUID) -> Vehicle | None:
    return db.get(Vehicle, vehicle_id)


def update_vehicle(
    db: Session, vehicle: Vehicle, payload: VehicleUpdate
) -> Vehicle:
    for field, value in payload.model_dump().items():
        setattr(vehicle, field, value)
    db.commit()
    db.refresh(vehicle)
    return vehicle


def delete_vehicle(db: Session, vehicle: Vehicle) -> None:
    db.delete(vehicle)
    db.commit()
