from app.core.security import hash_password
from app.db.session import Base, SessionLocal, engine
from app.models.driver import Driver
from app.models.enums import UserRole, UserStatus, VehicleStatus, VehicleType
from app.models.user import User
from app.models.vehicle import Vehicle
import app.models  # noqa: F401


def seed():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(User).filter(User.username == "driver01").first():
            print("Seed data already exists")
            return

        driver_user = User(
            username="driver01",
            password_hash=hash_password("123456"),
            role=UserRole.DRIVER,
            status=UserStatus.ACTIVE,
        )
        manager_user = User(
            username="manager01",
            password_hash=hash_password("123456"),
            role=UserRole.MANAGER,
            status=UserStatus.ACTIVE,
        )
        db.add_all([driver_user, manager_user])
        db.commit()
        db.refresh(driver_user)

        driver = Driver(
            user_id=driver_user.id,
            full_name="Nguyen Van A",
            phone="0900000001",
            license_no="GPLX-001",
            status=UserStatus.ACTIVE,
        )
        db.add(driver)
        db.commit()
        db.refresh(driver)

        vehicles = [
            Vehicle(
                driver_id=driver.id,
                plate_no="51F-67890",
                name="Toyota Vios",
                vehicle_type=VehicleType.CAR,
                status=VehicleStatus.ACTIVE,
            ),
        ]
        db.add_all(vehicles)
        db.commit()
        print("Seed completed")
        print("Driver:  driver01 / 123456")
        print("Manager: manager01 / 123456")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
