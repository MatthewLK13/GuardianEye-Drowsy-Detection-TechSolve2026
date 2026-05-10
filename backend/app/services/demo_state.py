"""
demo_state.py
=============
Shared in-memory state for demo mode.  Imported by both events.py and sessions.py
to avoid circular imports.
"""

from typing import Dict

# { session_id: { speedKmh, vehicleState, updatedAt } }
DEMO_SPEEDS: Dict[int, dict] = {}

# { session_id: latest event dict }
LATEST_EVENTS: Dict[int, dict] = {}

# { session_id: { "FOCUS": iso_ts, "MEDIUM": iso_ts, "HIGH": iso_ts, "SUPERHIGH": iso_ts, ... } }
ACKED_ALERTS: Dict[int, Dict[str, str]] = {}

# { session_id: { "score": int, "lastPenaltyStage": str|None, "lastPenaltyAt": float } }
SESSION_SAFETY: Dict[int, dict] = {}
