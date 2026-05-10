from fastapi import APIRouter, Depends
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import require_manager
from app.db.session import get_db
from app.models.driver import Driver
from app.models.enums import EventType, Severity
from app.models.monitoring_session import MonitoringSession
from app.models.safety_event import SafetyEvent
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.event import EventResponse
from app.schemas.session import SessionResponse

router = APIRouter(prefix="/manager", tags=["Manager Dashboard"])


@router.get("/events", response_model=list[EventResponse])
def all_events(_: User = Depends(require_manager), db: Session = Depends(get_db), limit: int = 100):
    return db.query(SafetyEvent).order_by(SafetyEvent.timestamp.desc()).limit(limit).all()


@router.get("/sessions", response_model=list[SessionResponse])
def all_sessions(_: User = Depends(require_manager), db: Session = Depends(get_db), limit: int = 100):
    return db.query(MonitoringSession).order_by(MonitoringSession.start_time.desc()).limit(limit).all()


@router.get("/summary")
def dashboard_summary(_: User = Depends(require_manager), db: Session = Depends(get_db)):
    total_drivers = db.query(func.count(Driver.id)).scalar() or 0
    total_vehicles = db.query(func.count(Vehicle.id)).scalar() or 0
    total_sessions = db.query(func.count(MonitoringSession.id)).scalar() or 0
    total_events = db.query(func.count(SafetyEvent.id)).scalar() or 0
    high_risk_events = (
        db.query(func.count(SafetyEvent.id))
        .filter(SafetyEvent.severity.in_([Severity.HIGH, Severity.CRITICAL]))
        .scalar()
        or 0
    )
    drowsiness_events = (
        db.query(func.count(SafetyEvent.id)).filter(SafetyEvent.event_type == EventType.DROWSINESS).scalar() or 0
    )
    avg_safety_score = db.query(func.avg(MonitoringSession.safety_score)).scalar()

    return {
        "totalDrivers": total_drivers,
        "totalVehicles": total_vehicles,
        "totalSessions": total_sessions,
        "totalEvents": total_events,
        "highRiskEvents": high_risk_events,
        "drowsinessEvents": drowsiness_events,
        "avgSafetyScore": round(float(avg_safety_score or 100), 2),
    }
