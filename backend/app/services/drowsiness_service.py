from dataclasses import dataclass, field
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.enums import (
    DrivingState,
    EventType,
    EyeState,
    HeadDirection,
    Severity,
    VisionStatus,
)
from app.models.safety_event import SafetyEvent
from app.schemas.drowsiness import AnalyzeFrameResponse
from app.services.mediapipe_service import FaceAnalysisResult


@dataclass
class RuntimeSessionState:
    eye_closed_started_at: datetime | None = None
    head_not_forward_started_at: datetime | None = None
    face_lost_started_at: datetime | None = None
    vision_limited_started_at: datetime | None = None
    last_event_at: dict[str, datetime] = field(default_factory=dict)


class DrowsinessService:
    def __init__(self):
        self.states: dict[int, RuntimeSessionState] = {}

    def get_driving_state(self, speed_kmh: float | None) -> DrivingState:
        if speed_kmh is None:
            return DrivingState.UNKNOWN
        if speed_kmh >= 10:
            return DrivingState.DRIVING
        if speed_kmh < 3:
            return DrivingState.STOPPED
        return DrivingState.UNKNOWN

    def analyze_result(
        self,
        *,
        db: Session,
        session_id: int,
        face: FaceAnalysisResult,
        speed_kmh: float | None,
        latitude: float | None,
        longitude: float | None,
    ) -> AnalyzeFrameResponse:
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        runtime = self.states.setdefault(session_id, RuntimeSessionState())
        driving_state = self.get_driving_state(speed_kmh)

        eye_closed_duration = self._update_eye_state(runtime, face.eye_state, now)
        head_not_forward_duration = self._update_head_state(runtime, face.head_direction, now)
        face_lost_duration = self._update_face_lost(runtime, face.face_detected, now)
        vision_limited_duration = self._update_vision_limited(runtime, face.vision_status, now)

        event_type: EventType | None = None
        severity: Severity | None = None
        risk_score = 0
        status = "SAFE"
        should_alert = False
        message = "Driver status is safe"

        if face.vision_status in {VisionStatus.LOW_LIGHT, VisionStatus.BLURRY} and vision_limited_duration >= 3:
            event_type = EventType.VISION_LIMITED
            severity = Severity.LOW
            risk_score = 25
            status = "UNKNOWN"
            should_alert = True
            message = "Vision is limited. Camera is too dark or blurry"

        elif face.vision_status == VisionStatus.LOST or (not face.face_detected and face_lost_duration >= 5):
            event_type = EventType.CAMERA_LOST
            severity = Severity.MEDIUM
            risk_score = 45
            status = "UNKNOWN"
            should_alert = True
            message = "Face is not visible in camera"

        elif face.eye_state == EyeState.CLOSED and eye_closed_duration >= 2.5:
            event_type = EventType.DROWSINESS
            severity = Severity.CRITICAL
            risk_score = 95
            status = "DROWSY"
            should_alert = True
            message = "Eyes closed too long. Critical drowsiness risk"

        elif face.eye_state == EyeState.CLOSED and eye_closed_duration >= 1.5:
            event_type = EventType.DROWSINESS
            severity = Severity.HIGH
            risk_score = 80
            status = "DROWSY"
            should_alert = True
            message = "Eyes closed for more than 1.5 seconds"

        elif face.head_direction != HeadDirection.FORWARD and face.head_direction != HeadDirection.UNKNOWN and head_not_forward_duration >= 2:
            event_type = EventType.DISTRACTION
            severity = Severity.MEDIUM
            risk_score = 60
            status = "DISTRACTED"
            should_alert = True
            message = "Driver is looking away or head is down"

        if severity is not None and driving_state == DrivingState.STOPPED:
            severity = self._downgrade_severity(severity)
            risk_score = max(10, risk_score - 20)
            message += " while vehicle seems stopped"

        if event_type is not None and should_alert:
            if not self._is_in_cooldown(runtime, event_type, now):
                self._save_event(
                    db=db,
                    session_id=session_id,
                    event_type=event_type,
                    severity=severity or Severity.LOW,
                    risk_score=risk_score,
                    latitude=latitude,
                    longitude=longitude,
                    speed_kmh=speed_kmh,
                    driving_state=driving_state,
                    vision_status=face.vision_status,
                    eye_state=face.eye_state,
                    head_direction=face.head_direction,
                    confidence=face.confidence,
                    description=message,
                )
                runtime.last_event_at[event_type.value] = now

        return AnalyzeFrameResponse(
            status=status,
            event_type=event_type,
            severity=severity,
            eye_state=face.eye_state,
            eye_closed_duration=round(eye_closed_duration, 2),
            head_direction=face.head_direction,
            vision_status=face.vision_status,
            driving_state=driving_state,
            confidence=round(face.confidence, 2),
            risk_score=risk_score,
            should_alert=should_alert,
            message=message,
        )

    def _update_eye_state(self, runtime: RuntimeSessionState, eye_state: EyeState, now: datetime) -> float:
        if eye_state == EyeState.CLOSED:
            if runtime.eye_closed_started_at is None:
                runtime.eye_closed_started_at = now
            return (now - runtime.eye_closed_started_at).total_seconds()
        runtime.eye_closed_started_at = None
        return 0.0

    def _update_head_state(self, runtime: RuntimeSessionState, head_direction: HeadDirection, now: datetime) -> float:
        if head_direction not in {HeadDirection.FORWARD, HeadDirection.UNKNOWN}:
            if runtime.head_not_forward_started_at is None:
                runtime.head_not_forward_started_at = now
            return (now - runtime.head_not_forward_started_at).total_seconds()
        runtime.head_not_forward_started_at = None
        return 0.0

    def _update_face_lost(self, runtime: RuntimeSessionState, face_detected: bool, now: datetime) -> float:
        if not face_detected:
            if runtime.face_lost_started_at is None:
                runtime.face_lost_started_at = now
            return (now - runtime.face_lost_started_at).total_seconds()
        runtime.face_lost_started_at = None
        return 0.0

    def _update_vision_limited(self, runtime: RuntimeSessionState, vision_status: VisionStatus, now: datetime) -> float:
        if vision_status in {VisionStatus.LOW_LIGHT, VisionStatus.BLURRY, VisionStatus.OCCLUDED}:
            if runtime.vision_limited_started_at is None:
                runtime.vision_limited_started_at = now
            return (now - runtime.vision_limited_started_at).total_seconds()
        runtime.vision_limited_started_at = None
        return 0.0

    def _downgrade_severity(self, severity: Severity) -> Severity:
        order = [Severity.LOW, Severity.MEDIUM, Severity.HIGH, Severity.CRITICAL]
        idx = max(0, order.index(severity) - 1)
        return order[idx]

    def _is_in_cooldown(self, runtime: RuntimeSessionState, event_type: EventType, now: datetime) -> bool:
        last = runtime.last_event_at.get(event_type.value)
        if last is None:
            return False
        return (now - last).total_seconds() < 10

    def _save_event(
        self,
        *,
        db: Session,
        session_id: int,
        event_type: EventType,
        severity: Severity,
        risk_score: int,
        latitude: float | None,
        longitude: float | None,
        speed_kmh: float | None,
        driving_state: DrivingState,
        vision_status: VisionStatus,
        eye_state: EyeState,
        head_direction: HeadDirection,
        confidence: float,
        description: str,
    ) -> SafetyEvent:
        event = SafetyEvent(
            session_id=session_id,
            event_type=event_type,
            severity=severity,
            risk_score=risk_score,
            latitude=latitude,
            longitude=longitude,
            speed_kmh=speed_kmh,
            driving_state=driving_state,
            vision_status=vision_status,
            eye_state=eye_state,
            head_direction=head_direction,
            confidence=confidence,
            description=description,
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event


drowsiness_service = DrowsinessService()
