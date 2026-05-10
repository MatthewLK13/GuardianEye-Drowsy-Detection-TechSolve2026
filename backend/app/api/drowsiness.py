from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.session import get_db
from app.models.enums import SessionStatus, UserRole
from app.models.monitoring_session import MonitoringSession
from app.models.user import User
from app.schemas.drowsiness import AnalyzeFrameRequest, AnalyzeFrameResponse
from app.services.drowsiness_service import drowsiness_service
from app.services.mediapipe_service import mediapipe_service

router = APIRouter(prefix="/drowsiness", tags=["AI Drowsiness"])


@router.post("/analyze-frame", response_model=AnalyzeFrameResponse)
def analyze_frame(payload: AnalyzeFrameRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    session = db.query(MonitoringSession).filter(MonitoringSession.id == payload.session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    if session.status != SessionStatus.ACTIVE:
        raise HTTPException(status_code=400, detail="Session is not ACTIVE")

    if current_user.role == UserRole.DRIVER:
        if not current_user.driver_profile or session.driver_id != current_user.driver_profile.id:
            raise HTTPException(status_code=403, detail="Forbidden")

    try:
        face_result = mediapipe_service.analyze(payload.image_base64)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    return drowsiness_service.analyze_result(
        db=db,
        session_id=payload.session_id,
        face=face_result,
        speed_kmh=payload.speed_kmh,
        latitude=payload.latitude,
        longitude=payload.longitude,
    )
