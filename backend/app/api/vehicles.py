from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import require_driver
from app.db.session import get_db
from app.models.driver import Driver
from app.models.user import User
from app.models.vehicle import Vehicle
from app.schemas.vehicle import VehicleResponse

router = APIRouter(prefix="/vehicles", tags=["Vehicles"])


def get_or_create_demo_vehicle(db: Session, driver: Driver) -> Vehicle:
    vehicle = db.query(Vehicle).filter(Vehicle.driver_id == driver.id).first()
    if not vehicle:
        vehicle = Vehicle(
            driver_id=driver.id,
            plate_no=f"DEMO-{driver.id}-123",
            name="Demo Vehicle",
            vehicle_type="CAR",
            status="ACTIVE"
        )
        db.add(vehicle)
        db.commit()
        db.refresh(vehicle)
    return vehicle

@router.get("", response_model=list[VehicleResponse])
@router.get("/my-vehicles", response_model=list[VehicleResponse])
def my_vehicles(current_user: User = Depends(require_driver), db: Session = Depends(get_db)):
    driver: Driver | None = current_user.driver_profile
    if not driver:
        raise HTTPException(status_code=404, detail="Driver profile not found")
    
    vehicles = db.query(Vehicle).filter(Vehicle.driver_id == driver.id).all()
    from app.core.config import settings
    if settings.dev_mode and not vehicles:
        demo_vehicle = get_or_create_demo_vehicle(db, driver)
        vehicles = [demo_vehicle]

    return vehicles

@router.get("/demo", response_model=VehicleResponse)
def get_demo_vehicle(current_user: User = Depends(require_driver), db: Session = Depends(get_db)):
    driver: Driver | None = current_user.driver_profile
    if not driver:
        raise HTTPException(status_code=404, detail="Driver profile not found")
    
    return get_or_create_demo_vehicle(db, driver)
