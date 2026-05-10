from pydantic import BaseModel

from app.models.enums import DrivingState, EventType, EyeState, HeadDirection, Severity, VisionStatus


class AnalyzeFrameRequest(BaseModel):
    session_id: int
    image_base64: str
    speed_kmh: float | None = None
    latitude: float | None = None
    longitude: float | None = None
    timestamp: str | None = None


class AnalyzeFrameResponse(BaseModel):
    status: str
    event_type: EventType | None = None
    severity: Severity | None = None
    eye_state: EyeState
    eye_closed_duration: float
    head_direction: HeadDirection
    vision_status: VisionStatus
    driving_state: DrivingState
    confidence: float
    risk_score: int
    should_alert: bool
    message: str
