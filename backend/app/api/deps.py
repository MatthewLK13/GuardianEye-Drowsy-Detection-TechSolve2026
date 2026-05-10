from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.db.session import get_db
from app.models.enums import UserRole, UserStatus
from app.models.user import User

from app.core.config import settings

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token", auto_error=False)


def get_or_create_demo_driver_user(db: Session) -> User:
    demo_user = db.query(User).filter(User.role == UserRole.DRIVER).first()
    from app.models.driver import Driver
    from app.models.enums import UserStatus
    
    if demo_user:
        # Kiểm tra xem user này đã có profile driver chưa
        if not demo_user.driver_profile:
            demo_driver = Driver(
                user_id=demo_user.id,
                full_name="Demo Driver",
                status=UserStatus.ACTIVE
            )
            db.add(demo_driver)
            db.commit()
            db.refresh(demo_user)
        return demo_user

    demo_user = User(
        username="demo_driver",
        password_hash="demo",
        role=UserRole.DRIVER,
        status=UserStatus.ACTIVE
    )
    db.add(demo_user)
    db.commit()
    db.refresh(demo_user)
    
    demo_driver = Driver(
        user_id=demo_user.id,
        full_name="Demo Driver",
        status=UserStatus.ACTIVE
    )
    db.add(demo_driver)
    db.commit()
    db.refresh(demo_user)
    return demo_user

def get_current_user(token: str | None = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> User:
    if settings.dev_mode and not token:
        # Trong chế độ dev/demo, nếu không có token, trả về driver đầu tiên
        return get_or_create_demo_driver_user(db)

    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not authenticated")

    payload = decode_access_token(token)
    if payload is None:
        if settings.dev_mode:
            return get_or_create_demo_driver_user(db)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    username = payload.get("sub")
    if not username:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token subject")

    user = db.query(User).filter(User.username == username).first()
    if not user or user.status != UserStatus.ACTIVE:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Inactive or missing user")
    return user


def require_manager(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role not in {UserRole.MANAGER, UserRole.ADMIN}:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Manager permission required")
    return current_user


def require_driver(current_user: User = Depends(get_current_user)) -> User:
    if current_user.role != UserRole.DRIVER:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Driver permission required")
    return current_user
