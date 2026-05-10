from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.security import create_access_token, verify_password
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import LoginRequest, MeResponse, TokenResponse

router = APIRouter(prefix="/auth", tags=["Auth"])


def build_token_response(user: User) -> TokenResponse:
    driver_id = user.driver_profile.id if user.driver_profile else None

    token = create_access_token(
        subject=user.username,
        data={
            "role": user.role.value,
            "user_id": user.id,
            "driver_id": driver_id,
        },
    )

    return TokenResponse(
        access_token=token,
        token_type="bearer",
        role=user.role,
        user_id=user.id,
        driver_id=driver_id,
    )


def authenticate_user(username: str, password: str, db: Session) -> User:
    user = db.query(User).filter(User.username == username).first()

    if not user or not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid username or password",
        )

    return user


@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """
    API cho mobile app / frontend dùng JSON.

    Body:
    {
        "username": "driver01",
        "password": "123456"
    }
    """
    user = authenticate_user(payload.username, payload.password, db)
    return build_token_response(user)


@router.post("/token", response_model=TokenResponse)
def login_for_swagger(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """
    API cho Swagger Authorize.

    Swagger OAuth2 Password flow gửi dữ liệu dạng form,
    nên cần endpoint này để tránh lỗi 422.
    """
    user = authenticate_user(form_data.username, form_data.password, db)
    return build_token_response(user)


@router.get("/me", response_model=MeResponse)
def me(current_user: User = Depends(get_current_user)):
    return MeResponse(
        id=current_user.id,
        username=current_user.username,
        role=current_user.role,
        driver_id=current_user.driver_profile.id if current_user.driver_profile else None,
    )