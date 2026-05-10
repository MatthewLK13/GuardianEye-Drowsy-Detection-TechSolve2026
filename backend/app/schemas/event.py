from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import (
    DrivingState,
    EventType,
    EyeState,
    HeadDirection,
    Severity,
    SyncStatus,
    VisionStatus,
)


class CreateEventRequest(BaseModel):
    session_id: int
    event_type: EventType
    severity: Severity
    risk_score: int = 0
    latitude: float | None = None
    longitude: float | None = None
    speed_kmh: float | None = None
    driving_state: DrivingState = DrivingState.UNKNOWN
    vision_status: VisionStatus = VisionStatus.CLEAR
    eye_state: EyeState = EyeState.UNKNOWN
    head_direction: HeadDirection = HeadDirection.UNKNOWN
    confidence: float = 0.0
    description: str | None = None
    sync_status: SyncStatus = SyncStatus.SYNCED


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    session_id: int
    event_type: EventType
    severity: Severity
    risk_score: int
    timestamp: datetime
    latitude: float | None
    longitude: float | None
    speed_kmh: float | None
    driving_state: DrivingState
    vision_status: VisionStatus
    eye_state: EyeState
    head_direction: HeadDirection
    confidence: float
    description: str | None
    sync_status: SyncStatus
