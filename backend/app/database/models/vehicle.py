import uuid
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import CheckConstraint, DateTime, Index, Numeric, SmallInteger, String, func
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.database.models.upload import Upload


class Vehicle(Base):
    __tablename__ = "vehicles"
    __table_args__ = (
        CheckConstraint("length(btrim(make)) > 0", name="make_non_empty"),
        CheckConstraint("length(btrim(model)) > 0", name="model_non_empty"),
        CheckConstraint("length(btrim(fuel_type)) > 0", name="fuel_type_non_empty"),
        CheckConstraint(
            "manufacturing_year >= 1886 AND manufacturing_year <= 2100",
            name="manufacturing_year_range",
        ),
        CheckConstraint(
            "engine_capacity IS NULL OR engine_capacity > 0",
            name="engine_capacity_positive",
        ),
        # Non-unique because multiple vehicles can share make, model, and year.
        Index("ix_vehicles_make_model_year", "make", "model", "manufacturing_year"),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    make: Mapped[str] = mapped_column(String(80), nullable=False)
    model: Mapped[str] = mapped_column(String(80), nullable=False)
    manufacturing_year: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    fuel_type: Mapped[str] = mapped_column(String(32), nullable=False)
    engine_configuration: Mapped[str | None] = mapped_column(String(64), nullable=True)
    engine_capacity: Mapped[Decimal | None] = mapped_column(Numeric(4, 2), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        server_default=func.now(),
        onupdate=func.now(),
    )

    uploads: Mapped[list["Upload"]] = relationship(
        back_populates="vehicle",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
