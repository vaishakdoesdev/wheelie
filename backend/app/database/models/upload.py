import uuid
from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import BigInteger, CheckConstraint, DateTime, ForeignKey, String, func
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base
from app.database.models.enums import FileType, UploadStatus, sql_enum_values

if TYPE_CHECKING:
    from app.database.models.analysis_job import AnalysisJob
    from app.database.models.vehicle import Vehicle


class Upload(Base):
    __tablename__ = "uploads"
    __table_args__ = (
        CheckConstraint(
            "length(btrim(original_filename)) > 0",
            name="original_filename_non_empty",
        ),
        CheckConstraint(
            "length(btrim(storage_path)) > 0",
            name="storage_path_non_empty",
        ),
        CheckConstraint("file_size >= 0", name="file_size_non_negative"),
        CheckConstraint(
            f"file_type IN ({sql_enum_values(FileType)})",
            name="file_type_valid",
        ),
        CheckConstraint(
            f"upload_status IN ({sql_enum_values(UploadStatus)})",
            name="upload_status_valid",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    vehicle_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("vehicles.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_type: Mapped[str] = mapped_column(String(32), nullable=False)
    storage_path: Mapped[str] = mapped_column(String(512), nullable=False, unique=True)
    file_size: Mapped[int] = mapped_column(BigInteger, nullable=False)
    upload_status: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=UploadStatus.PENDING.value,
        server_default=UploadStatus.PENDING.value,
    )
    data_quality_report: Mapped[dict[str, Any] | None] = mapped_column(
        JSONB, nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )

    vehicle: Mapped["Vehicle"] = relationship(back_populates="uploads")
    analysis_jobs: Mapped[list["AnalysisJob"]] = relationship(
        back_populates="upload",
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
