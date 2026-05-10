from datetime import datetime
from typing import Optional, Dict, Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.monitoring_session import MonitoringSession


API_BASE_URL = "http://127.0.0.1:8000/api"

ACTIVE_SESSION_ENDPOINT = f"{API_BASE_URL}/sessions/active"


def event_ingest_url(session_id: int):
    return f"{API_BASE_URL}/events/session/{session_id}"
    
router = APIRouter(prefix="/events", tags=["Safety Events"])


LATEST_EVENTS: Dict[int, Dict[str, Any]] = {}


class VisionEventPayload(BaseModel):
    status: str
    eventType: str
    alarm: bool = False
    message: str
    ear: Optional[float] = None
    drowsyTime: float = 0.0
    noFaceTime: float = 0.0


@router.post("/session/{session_id}")
def ingest_event(
    session_id: int,
    payload: VisionEventPayload,
    db: Session = Depends(get_db),
):
    session = (
        db.query(MonitoringSession)
        .filter(MonitoringSession.id == session_id)
        .first()
    )

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    event_data = {
        "sessionId": session_id,
        "status": payload.status,
        "eventType": payload.eventType,
        "alarm": payload.alarm,
        "message": payload.message,
        "ear": payload.ear,
        "drowsyTime": payload.drowsyTime,
        "noFaceTime": payload.noFaceTime,
        "timestamp": datetime.utcnow().isoformat(),
    }

    LATEST_EVENTS[session_id] = event_data

    return {
        "ok": True,
        "data": event_data,
    }


@router.get("/session/{session_id}")
def get_latest_event(session_id: int):
    event = LATEST_EVENTS.get(session_id)

    if not event:
        return {
            "sessionId": session_id,
            "status": "NORMAL",
            "eventType": "NORMAL",
            "alarm": False,
            "message": "No event yet",
            "ear": None,
            "drowsyTime": 0.0,
            "noFaceTime": 0.0,
            "timestamp": datetime.utcnow().isoformat(),
        }

    return event