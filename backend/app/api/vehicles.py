import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.repositories import vehicle as vehicle_repo
from app.schemas.vehicle import VehicleCreate, VehicleResponse, VehicleUpdate

router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.post(
    "",
    response_model=VehicleResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_vehicle(
    payload: VehicleCreate,
    db: Session = Depends(get_db),
) -> VehicleResponse:
    return vehicle_repo.create_vehicle(db, payload)


@router.get("", response_model=list[VehicleResponse], status_code=status.HTTP_200_OK)
def list_vehicles(db: Session = Depends(get_db)) -> list[VehicleResponse]:
    return vehicle_repo.list_vehicles(db)


@router.get(
    "/{vehicle_id}",
    response_model=VehicleResponse,
    status_code=status.HTTP_200_OK,
)
def get_vehicle(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> VehicleResponse:
    vehicle = vehicle_repo.get_vehicle(db, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )
    return vehicle


@router.put(
    "/{vehicle_id}",
    response_model=VehicleResponse,
    status_code=status.HTTP_200_OK,
)
def update_vehicle(
    vehicle_id: uuid.UUID,
    payload: VehicleUpdate,
    db: Session = Depends(get_db),
) -> VehicleResponse:
    vehicle = vehicle_repo.get_vehicle(db, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )
    return vehicle_repo.update_vehicle(db, vehicle, payload)


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_vehicle(
    vehicle_id: uuid.UUID,
    db: Session = Depends(get_db),
) -> Response:
    vehicle = vehicle_repo.get_vehicle(db, vehicle_id)
    if vehicle is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Vehicle not found.",
        )
    vehicle_repo.delete_vehicle(db, vehicle)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
