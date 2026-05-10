from typing import Optional
from datetime import datetime
import time

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.monitoring_session import MonitoringSession
from app.services.demo_state import DEMO_SPEEDS, LATEST_EVENTS, ACKED_ALERTS, SESSION_SAFETY

router = APIRouter(prefix="/events", tags=["Safety Events"])


# ──────────────────────────────────────────────────────────────────────────────
# Schemas
# ──────────────────────────────────────────────────────────────────────────────

class AIEventPayload(BaseModel):
    status: str
    eventType: str
    alarm: bool
    message: str
    ear: Optional[float] = None
    drowsyTime: float = 0.0
    noFaceTime: float = 0.0
    speedKmh: Optional[float] = None
    vehicleState: Optional[str] = None


class AckPayload(BaseModel):
    alertType: str  # "FOCUS" | "MEDIUM" | "HIGH" | "SUPERHIGH" | "ALL"


# ──────────────────────────────────────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────────────────────────────────────

def compute_alert_stage(status: str, eventType: str, drowsyTime: float, speedKmh: float) -> str:
    if status == "DISTRACTED" or eventType in ("FACE_LOST", "EYES_LOST"):
        return "FOCUS"

    if eventType == "EYES_CLOSED" or status == "DROWSY":
        if speedKmh <= 0:
            mediumThresh, highThresh, superHighThresh = 15.0, 20.0, 25.0
        elif speedKmh <= 10:
            mediumThresh, highThresh, superHighThresh = 8.0, 13.0, 18.0
        else:
            mediumThresh, highThresh, superHighThresh = 2.5, 7.5, 12.5

        if drowsyTime >= superHighThresh:
            return "SUPERHIGH"
        elif drowsyTime >= highThresh:
            return "HIGH"
        elif drowsyTime >= mediumThresh:
            return "MEDIUM"

    return "NONE"

def apply_safety_penalty(session_id: int, alertStage: str) -> int:
    if session_id not in SESSION_SAFETY:
        SESSION_SAFETY[session_id] = {
            "score": 100,
            "lastPenaltyStage": None,
            "lastPenaltyAt": 0.0
        }

    safety_data = SESSION_SAFETY[session_id]
    
    if alertStage == "NONE":
        return safety_data["score"]

    now = time.time()
    
    # If same alert stage and not passed 5 seconds, don't penalize again
    if alertStage == safety_data["lastPenaltyStage"] and (now - safety_data["lastPenaltyAt"] < 5.0):
        return safety_data["score"]

    penalties = {
        "FOCUS": 8,
        "MEDIUM": 5,
        "HIGH": 12,
        "SUPERHIGH": 25
    }
    
    penalty = penalties.get(alertStage, 0)
    if penalty > 0:
        safety_data["score"] = max(0, safety_data["score"] - penalty)
        safety_data["lastPenaltyStage"] = alertStage
        safety_data["lastPenaltyAt"] = now

    return safety_data["score"]

def _normal_event(session_id: int) -> dict:
    """Return a NORMAL placeholder event."""
    speed_info = DEMO_SPEEDS.get(session_id, {})
    safety_data = SESSION_SAFETY.get(session_id, {})
    return {
        "sessionId": session_id,
        "status": "NORMAL",
        "eventType": "NORMAL",
        "alarm": False,
        "message": "Waiting for AI data...",
        "ear": None,
        "drowsyTime": 0.0,
        "noFaceTime": 0.0,
        "speedKmh": speed_info.get("speedKmh", 40.0),
        "vehicleState": speed_info.get("vehicleState", "running"),
        "alertStage": "NONE",
        "safetyScore": safety_data.get("score", 100),
        "timestamp": datetime.utcnow().isoformat() + "Z",
    }


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/events/session/{session_id}  – AI camera sends events
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/session/{session_id}")
def create_ai_event(
    session_id: int,
    payload: AIEventPayload,
    db: Session = Depends(get_db),
):
    session = db.query(MonitoringSession).filter(MonitoringSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    event_data = payload.model_dump()
    event_data["sessionId"] = session_id
    event_data["timestamp"] = datetime.utcnow().isoformat() + "Z"

    # Fill missing speed from DEMO_SPEEDS store
    speed_info = DEMO_SPEEDS.get(session_id, {})
    if event_data.get("speedKmh") is None:
        event_data["speedKmh"] = speed_info.get("speedKmh", 40.0)
    if event_data.get("vehicleState") is None:
        event_data["vehicleState"] = speed_info.get("vehicleState", "running")

    # Compute alertStage and safetyScore
    alert_stage = compute_alert_stage(
        event_data.get("status", "NORMAL"),
        event_data.get("eventType", "NORMAL"),
        event_data.get("drowsyTime", 0.0),
        event_data.get("speedKmh", 40.0)
    )
    event_data["alertStage"] = alert_stage
    event_data["safetyScore"] = apply_safety_penalty(session_id, alert_stage)

    LATEST_EVENTS[session_id] = event_data
    return {"success": True, "event": event_data}


# ──────────────────────────────────────────────────────────────────────────────
# GET  /api/events/session/{session_id}  – Frontend polls for latest event
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/session/{session_id}")
def get_latest_event(session_id: int, db: Session = Depends(get_db)):
    session = db.query(MonitoringSession).filter(MonitoringSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    event = LATEST_EVENTS.get(session_id)
    if event:
        # Attach ack timestamps for frontend reference
        ack = ACKED_ALERTS.get(session_id, {})
        return {
            **event,
            "ack": {
                "focusAckedAt": ack.get("FOCUS"),
                "mediumAckedAt": ack.get("MEDIUM"),
                "highAckedAt": ack.get("HIGH"),
                "superhighAckedAt": ack.get("SUPERHIGH"),
            },
        }

    return _normal_event(session_id)


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/events/session/{session_id}/ack  – Frontend dismisses an alert
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/session/{session_id}/ack")
def ack_alert(session_id: int, payload: AckPayload, db: Session = Depends(get_db)):
    session = db.query(MonitoringSession).filter(MonitoringSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    alert_type = payload.alertType.upper()
    valid_types = {"FOCUS", "MEDIUM", "HIGH", "SUPERHIGH", "ALL"}
    if alert_type not in valid_types:
        raise HTTPException(status_code=400, detail=f"alertType must be one of {valid_types}")

    now_ts = datetime.utcnow().isoformat() + "Z"

    if session_id not in ACKED_ALERTS:
        ACKED_ALERTS[session_id] = {}

    current_event = LATEST_EVENTS.get(session_id)

    if alert_type == "ALL":
        # Stop session: clear everything
        ACKED_ALERTS[session_id] = {t: now_ts for t in valid_types if t != "ALL"}
        LATEST_EVENTS.pop(session_id, None)
        DEMO_SPEEDS.pop(session_id, None)

    elif alert_type == "FOCUS":
        ACKED_ALERTS[session_id]["FOCUS"] = now_ts
        # Reset to NORMAL if current event is a focus-type alert
        if current_event and current_event.get("alertStage") == "FOCUS":
            LATEST_EVENTS[session_id] = {
                **_normal_event(session_id),
                "message": "Focus alert acknowledged",
                "timestamp": now_ts,
            }

    elif alert_type == "SUPERHIGH":
        ACKED_ALERTS[session_id]["SUPERHIGH"] = now_ts
        if current_event and current_event.get("alertStage") == "SUPERHIGH":
            LATEST_EVENTS[session_id] = {
                **_normal_event(session_id),
                "message": "Superhigh alert acknowledged",
                "timestamp": now_ts,
            }

    elif alert_type == "HIGH":
        ACKED_ALERTS[session_id]["HIGH"] = now_ts
        if current_event and current_event.get("alertStage") == "HIGH":
            LATEST_EVENTS[session_id] = {
                **_normal_event(session_id),
                "message": "High alert acknowledged",
                "timestamp": now_ts,
            }

    elif alert_type == "MEDIUM":
        ACKED_ALERTS[session_id]["MEDIUM"] = now_ts
        if current_event and current_event.get("alertStage") == "MEDIUM":
            LATEST_EVENTS[session_id] = {
                **_normal_event(session_id),
                "message": "Medium alert acknowledged",
                "timestamp": now_ts,
            }

    return {
        "success": True,
        "sessionId": session_id,
        "alertType": alert_type,
        "timestamp": now_ts,
    }
