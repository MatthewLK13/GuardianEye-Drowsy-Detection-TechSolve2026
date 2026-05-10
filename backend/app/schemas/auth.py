from pydantic import BaseModel

from app.models.enums import UserRole


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: UserRole
    user_id: int
    driver_id: int | None = None


class MeResponse(BaseModel):
    id: int
    username: str
    role: UserRole
    driver_id: int | None = None
