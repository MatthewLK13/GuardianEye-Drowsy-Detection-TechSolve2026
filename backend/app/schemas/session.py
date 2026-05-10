from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, computed_field

from app.models.enums import SessionStatus


class StartSessionRequest(BaseModel):
    vehicle_id: int | None = None
    latitude: float | None = None
    longitude: float | None = None


class StopSessionRequest(BaseModel):
    latitude: float | None = None
    longitude: float | None = None


class SessionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    driver_id: int
    vehicle_id: int
    start_time: datetime
    end_time: Optional[datetime] = None
    start_latitude: Optional[float] = None
    start_longitude: Optional[float] = None
    end_latitude: Optional[float] = None
    end_longitude: Optional[float] = None
    status: SessionStatus
    safety_score: int = 100

    @computed_field  # type: ignore[misc]
    @property
    def sessionId(self) -> int:
        return self.id
