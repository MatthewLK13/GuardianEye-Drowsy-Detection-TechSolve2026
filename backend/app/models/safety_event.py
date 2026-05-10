from datetime import datetime

from sqlalchemy import DateTime, Enum, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.session import Base
from app.models.enums import (
    DrivingState,
    EventType,
    EyeState,
    HeadDirection,
    Severity,
    SyncStatus,
    VisionStatus,
)


class SafetyEvent(Base):
    __tablename__ = "safety_events"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("monitoring_sessions.id"), nullable=False)
    event_type: Mapped[EventType] = mapped_column(Enum(EventType), nullable=False)
    severity: Mapped[Severity] = mapped_column(Enum(Severity), nullable=False)
    risk_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    latitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    longitude: Mapped[float | None] = mapped_column(Float, nullable=True)
    speed_kmh: Mapped[float | None] = mapped_column(Float, nullable=True)
    driving_state: Mapped[DrivingState] = mapped_column(Enum(DrivingState), default=DrivingState.UNKNOWN, nullable=False)
    vision_status: Mapped[VisionStatus] = mapped_column(Enum(VisionStatus), default=VisionStatus.CLEAR, nullable=False)
    eye_state: Mapped[EyeState] = mapped_column(Enum(EyeState), default=EyeState.UNKNOWN, nullable=False)
    head_direction: Mapped[HeadDirection] = mapped_column(Enum(HeadDirection), default=HeadDirection.UNKNOWN, nullable=False)
    confidence: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    sync_status: Mapped[SyncStatus] = mapped_column(Enum(SyncStatus), default=SyncStatus.SYNCED, nullable=False)

    session = relationship("MonitoringSession", back_populates="events")
