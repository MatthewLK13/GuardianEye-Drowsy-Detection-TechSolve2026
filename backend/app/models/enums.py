from enum import Enum


class UserRole(str, Enum):
    DRIVER = "DRIVER"
    MANAGER = "MANAGER"
    ADMIN = "ADMIN"


class UserStatus(str, Enum):
    ACTIVE = "ACTIVE"
    LOCKED = "LOCKED"


class VehicleType(str, Enum):
    BIKE = "BIKE"
    CAR = "CAR"
    TRUCK = "TRUCK"


class VehicleStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"


class SessionStatus(str, Enum):
    ACTIVE = "ACTIVE"
    PAUSED = "PAUSED"
    ENDED = "ENDED"
    ERROR = "ERROR"


class EventType(str, Enum):
    DROWSINESS = "DROWSINESS"
    DISTRACTION = "DISTRACTION"
    CAMERA_LOST = "CAMERA_LOST"
    VISION_LIMITED = "VISION_LIMITED"
    SYSTEM = "SYSTEM"


class Severity(str, Enum):
    LOW = "LOW"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"
    CRITICAL = "CRITICAL"


class DrivingState(str, Enum):
    DRIVING = "DRIVING"
    STOPPED = "STOPPED"
    UNKNOWN = "UNKNOWN"


class VisionStatus(str, Enum):
    CLEAR = "CLEAR"
    LOW_LIGHT = "LOW_LIGHT"
    BLURRY = "BLURRY"
    OCCLUDED = "OCCLUDED"
    LOST = "LOST"


class EyeState(str, Enum):
    OPEN = "OPEN"
    CLOSED = "CLOSED"
    UNKNOWN = "UNKNOWN"


class HeadDirection(str, Enum):
    FORWARD = "FORWARD"
    LEFT = "LEFT"
    RIGHT = "RIGHT"
    DOWN = "DOWN"
    UP = "UP"
    UNKNOWN = "UNKNOWN"


class SyncStatus(str, Enum):
    PENDING = "PENDING"
    SYNCED = "SYNCED"
    FAILED = "FAILED"
