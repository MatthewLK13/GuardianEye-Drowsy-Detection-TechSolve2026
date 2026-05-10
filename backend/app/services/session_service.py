from app.models.enums import EventType, Severity
from app.models.safety_event import SafetyEvent


def calculate_safety_score(events: list[SafetyEvent]) -> int:
    score = 100
    for event in events:
        if event.event_type == EventType.DROWSINESS and event.severity in {Severity.HIGH, Severity.CRITICAL}:
            score -= 20 if event.severity == Severity.HIGH else 30
        elif event.event_type == EventType.DISTRACTION:
            score -= 10
        elif event.event_type == EventType.CAMERA_LOST:
            score -= 5
        elif event.event_type == EventType.VISION_LIMITED:
            score -= 3
    return max(0, min(100, score))
