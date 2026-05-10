from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import VehicleStatus, VehicleType


class VehicleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: int
    name: str
    plateNo: str = Field(validation_alias="plate_no")
    vehicleType: VehicleType = Field(validation_alias="vehicle_type")
    status: VehicleStatus
