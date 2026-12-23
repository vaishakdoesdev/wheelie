import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field


class VehiclePayload(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    make: str = Field(..., min_length=1, max_length=80)
    model: str = Field(..., min_length=1, max_length=80)
    manufacturing_year: int = Field(..., ge=1886, le=2100)
    fuel_type: str = Field(..., min_length=1, max_length=32)
    engine_configuration: str | None = Field(default=None, min_length=1, max_length=64)
    engine_capacity: Decimal | None = Field(
        default=None, gt=0, max_digits=4, decimal_places=2
    )


class VehicleCreate(VehiclePayload):
    pass


class VehicleUpdate(VehiclePayload):
    pass


class VehicleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    make: str
    model: str
    manufacturing_year: int
    fuel_type: str
    engine_configuration: str | None
    engine_capacity: Decimal | None
    created_at: datetime
    updated_at: datetime
