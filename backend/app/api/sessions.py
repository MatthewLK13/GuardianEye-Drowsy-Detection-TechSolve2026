from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_user, require_driver
from app.db.session import get_db
from app.models.driver import Driver
from app.models.enums import SessionStatus, UserRole
from app.models.monitoring_session import MonitoringSession
from app.models.safety_event import SafetyEvent
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.session import SessionResponse, StartSessionRequest, StopSessionRequest
from app.services.session_service import calculate_safety_score
from app.services.demo_state import DEMO_SPEEDS, LATEST_EVENTS, ACKED_ALERTS, SESSION_SAFETY

router = APIRouter(prefix="/sessions", tags=["Monitoring Sessions"])


# ──────────────────────────────────────────────────────────────────────────────
# Schemas
# ──────────────────────────────────────────────────────────────────────────────

class DemoSpeedPayload(BaseModel):
    speedKmh: float


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/sessions/{session_id}/demo-speed
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{session_id}/demo-speed")
def session_demo_speed(session_id: int, payload: DemoSpeedPayload, db: Session = Depends(get_db)):
    """Update demo speed for a session. Called by frontend speed buttons."""
    # Derive vehicleState from speedKmh
    speed = payload.speedKmh
    if speed <= 0:
        vehicle_state = "stopped"
    elif speed <= 10:
        vehicle_state = "slow"
    else:
        vehicle_state = "running"

    now_ts = datetime.utcnow().isoformat() + "Z"
    DEMO_SPEEDS[session_id] = {
        "speedKmh": speed,
        "vehicleState": vehicle_state,
        "updatedAt": now_ts,
    }

    # Also patch the latest event so frontend polling reflects the new speed immediately
    if session_id in LATEST_EVENTS:
        LATEST_EVENTS[session_id]["speedKmh"] = speed
        LATEST_EVENTS[session_id]["vehicleState"] = vehicle_state

    return {
        "sessionId": session_id,
        "speedKmh": speed,
        "vehicleState": vehicle_state,
    }


# ──────────────────────────────────────────────────────────────────────────────
# GET  /api/sessions/{session_id}/demo-speed
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/{session_id}/demo-speed")
def get_session_demo_speed(session_id: int, db: Session = Depends(get_db)):
    """Return current demo speed for the session. Polled by laptop_camera_sender."""
    if session_id in DEMO_SPEEDS:
        info = DEMO_SPEEDS[session_id]
        return {
            "sessionId": session_id,
            "speedKmh": info["speedKmh"],
            "vehicleState": info["vehicleState"],
        }
    # Default: 40 km/h running
    return {
        "sessionId": session_id,
        "speedKmh": 40.0,
        "vehicleState": "running",
    }


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/sessions/start
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/start", response_model=SessionResponse)
def start_session(
    payload: StartSessionRequest,
    current_user: User = Depends(require_driver),
    db: Session = Depends(get_db),
):
    driver: Driver | None = current_user.driver_profile
    if not driver:
        raise HTTPException(status_code=404, detail="Driver profile not found")

    if payload.vehicle_id is not None:
        vehicle = db.query(Vehicle).filter(
            Vehicle.id == payload.vehicle_id,
            Vehicle.driver_id == driver.id,
        ).first()
    else:
        from app.core.config import settings
        if settings.dev_mode:
            vehicle = db.query(Vehicle).filter(Vehicle.driver_id == driver.id).first()
        else:
            vehicle = None

    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found for current driver")

    active_session = (
        db.query(MonitoringSession)
        .filter(
            MonitoringSession.driver_id == driver.id,
            MonitoringSession.status.in_([SessionStatus.ACTIVE, SessionStatus.PAUSED]),
        )
        .first()
    )
    if active_session:
        from app.core.config import settings
        if settings.dev_mode:
            # In dev mode: return the existing active session so demo doesn't get blocked
            return active_session
        raise HTTPException(status_code=409, detail="Driver already has an active session")

    session = MonitoringSession(
        driver_id=driver.id,
        vehicle_id=vehicle.id,
        start_latitude=payload.latitude,
        start_longitude=payload.longitude,
        status=SessionStatus.ACTIVE,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/sessions/{session_id}/pause
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{session_id}/pause", response_model=SessionResponse)
def pause_session(
    session_id: int,
    current_user: User = Depends(require_driver),
    db: Session = Depends(get_db),
):
    session = _get_driver_session(db, current_user, session_id)
    if session.status != SessionStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="Only ACTIVE session can be paused")
    session.status = SessionStatus.PAUSED
    db.commit()
    db.refresh(session)
    return session


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/sessions/{session_id}/resume
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{session_id}/resume", response_model=SessionResponse)
def resume_session(
    session_id: int,
    current_user: User = Depends(require_driver),
    db: Session = Depends(get_db),
):
    session = _get_driver_session(db, current_user, session_id)
    if session.status != SessionStatus.PAUSED:
        raise HTTPException(status_code=400, detail="Only PAUSED session can be resumed")
    session.status = SessionStatus.ACTIVE
    db.commit()
    db.refresh(session)
    return session


# ──────────────────────────────────────────────────────────────────────────────
# POST  /api/sessions/{session_id}/stop
# ──────────────────────────────────────────────────────────────────────────────

@router.post("/{session_id}/stop", response_model=SessionResponse)
def stop_session(
    session_id: int,
    payload: StopSessionRequest = None,
    current_user: User = Depends(require_driver),
    db: Session = Depends(get_db),
):
    session = _get_driver_session(db, current_user, session_id)
    if session.status == SessionStatus.ENDED:
        # Idempotent: already ended – just return without crashing
        return session

    events = db.query(SafetyEvent).filter(SafetyEvent.session_id == session.id).all()
    if session_id in SESSION_SAFETY:
        session.safety_score = SESSION_SAFETY[session_id]["score"]
    else:
        session.safety_score = calculate_safety_score(events)

    session.status = SessionStatus.ENDED
    session.end_time = datetime.utcnow()
    session.end_latitude = payload.latitude if payload else None
    session.end_longitude = payload.longitude if payload else None
    db.commit()
    db.refresh(session)

    # Clear all in-memory state for this session
    LATEST_EVENTS.pop(session_id, None)
    DEMO_SPEEDS.pop(session_id, None)
    ACKED_ALERTS.pop(session_id, None)
    SESSION_SAFETY.pop(session_id, None)

    return session


# ──────────────────────────────────────────────────────────────────────────────
# GET  /api/sessions/active
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/active", response_model=SessionResponse)
def get_active_session(db: Session = Depends(get_db)):
    session = (
        db.query(MonitoringSession)
        .filter(MonitoringSession.status == SessionStatus.ACTIVE)
        .order_by(MonitoringSession.start_time.desc())
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="No active session found")
    return session


# ──────────────────────────────────────────────────────────────────────────────
# GET  /api/sessions/{session_id}
# ──────────────────────────────────────────────────────────────────────────────

@router.get("/{session_id}", response_model=SessionResponse)
def get_session(
    session_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    session = db.query(MonitoringSession).filter(MonitoringSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    if current_user.role == UserRole.DRIVER:
        if not current_user.driver_profile or session.driver_id != current_user.driver_profile.id:
            raise HTTPException(status_code=403, detail="Forbidden")

    return session


# ──────────────────────────────────────────────────────────────────────────────
# Internal helper
# ──────────────────────────────────────────────────────────────────────────────

def _get_driver_session(db: Session, user: User, session_id: int) -> MonitoringSession:
    driver = user.driver_profile
    if not driver:
        raise HTTPException(status_code=404, detail="Driver profile not found")
    session = db.query(MonitoringSession).filter(
        MonitoringSession.id == session_id,
        MonitoringSession.driver_id == driver.id,
    ).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    return session
