"""
laptop_camera_sender.py
=======================
GuardianEye AI Station – sends drowsiness/attention events to the backend.

Key behaviours
--------------
* Polls GET /api/sessions/active every 1 s to pick up a new session automatically.
* Polls GET /api/sessions/{id}/demo-speed every 1 s to reflect speed changes
  made via the frontend buttons.
* Falls back to keyboard 1/2/3 for local speed override when no backend speed
  has been set yet.
* On session gone (HTTP 404/400) resets session_id and waits for the next one.
"""

import os
import time
import threading
import cv2
import requests

from drowsy_detection import VideoFrameHandler

BACKEND_URL = "http://127.0.0.1:8000"

# ------------------------------------------------------------------
# Speed state – updated from backend polling; keyboard is a fallback
# ------------------------------------------------------------------
DEMO_SPEED = {"kmh": 40.0, "state": "running"}

THRESHOLDS = {
    "EAR_THRESH": 0.20,
    "SPEED_KMH": 40.0,
    "VEHICLE_STATE": "running",
    "WAIT_TIME_BY_STATE": {
        "running":      2.5,
        "slow":         8.0,
        "decelerating": 8.0,
        "stopped":      15.0,
    },
    "NO_FACE_WAIT_TIME_BY_STATE": {
        "running":      2.5,
        "slow":         8.0,
        "decelerating": 8.0,
        "stopped":      15.0,
    },
}


# ------------------------------------------------------------------
# Backend helpers
# ------------------------------------------------------------------

def get_active_session():
    """Return (session_id, session_data) or (None, None). Never raises."""
    try:
        resp = requests.get(f"{BACKEND_URL}/api/sessions/active", timeout=5)
        if resp.status_code == 200:
            data = resp.json()
            sid = data.get("id") or data.get("sessionId") or data.get("session_id")
            if sid:
                return int(sid), data
        return None, None
    except Exception as exc:
        print(f"[AI] get_active_session error: {exc}")
        return None, None


def get_demo_speed(session_id: int):
    """
    GET /api/sessions/{session_id}/demo-speed
    Returns (speedKmh, vehicleState) or (None, None) on error.
    """
    try:
        resp = requests.get(
            f"{BACKEND_URL}/api/sessions/{session_id}/demo-speed",
            timeout=5,
        )
        if resp.status_code == 200:
            data = resp.json()
            return float(data.get("speedKmh", 40.0)), str(data.get("vehicleState", "running"))
        return None, None
    except Exception as exc:
        print(f"[AI] get_demo_speed error: {exc}")
        return None, None


def send_ai_event(session_id: int, payload: dict):
    """
    POST event to backend.
    Returns True on success, False when the session is gone (404/400).
    """
    try:
        resp = requests.post(
            f"{BACKEND_URL}/api/events/session/{session_id}",
            json=payload,
            timeout=5,
        )
        if resp.status_code in (200, 201):
            status = resp.json().get("event", {}).get("status", "?")
            print(f"[AI] → session {session_id} | {status}")
            return True
        if resp.status_code in (400, 404):
            print(f"[AI] Session {session_id} gone (HTTP {resp.status_code}). Waiting for new session...")
            return False
        print(f"[AI] Unexpected status {resp.status_code}: {resp.text[:120]}")
        return True  # keep running on other transient errors
    except Exception as exc:
        print(f"[AI] send_ai_event error: {exc}")
        return True  # network hiccup – keep session


def should_send_event(payload, last_status, last_event_type, last_sent_at):
    now = time.time()
    status = payload.get("status")
    event_type = payload.get("eventType")

    if status != last_status or event_type != last_event_type:
        return True
    if status in ("DROWSY", "DISTRACTED") and (now - last_sent_at) >= 0.5:
        return True
    if status == "NORMAL" and (now - last_sent_at) >= 2.0:
        return True
    return False


# ------------------------------------------------------------------
# Keyboard listener (daemon thread) – fallback local speed control
# ------------------------------------------------------------------

def keyboard_listener():
    print("[AI] Keyboard listener ready.")
    print("     1 = 40 km/h (running)  |  2 = 8 km/h (slow)  |  3 = 0 km/h (stopped)")
    while True:
        try:
            key = input().strip()
            if key == "1":
                DEMO_SPEED["kmh"] = 40.0
                DEMO_SPEED["state"] = "running"
                THRESHOLDS["SPEED_KMH"] = 40.0
                THRESHOLDS["VEHICLE_STATE"] = "running"
                print("[AI] [KB] Speed → 40 km/h (running)")
            elif key == "2":
                DEMO_SPEED["kmh"] = 8.0
                DEMO_SPEED["state"] = "slow"
                THRESHOLDS["SPEED_KMH"] = 8.0
                THRESHOLDS["VEHICLE_STATE"] = "slow"
                print("[AI] [KB] Speed → 8 km/h (slow)")
            elif key == "3":
                DEMO_SPEED["kmh"] = 0.0
                DEMO_SPEED["state"] = "stopped"
                THRESHOLDS["SPEED_KMH"] = 0.0
                THRESHOLDS["VEHICLE_STATE"] = "stopped"
                print("[AI] [KB] Speed → 0 km/h (stopped)")
        except EOFError:
            break


# ------------------------------------------------------------------
# Main loop
# ------------------------------------------------------------------

def main():
    # Start keyboard fallback in background
    threading.Thread(target=keyboard_listener, daemon=True).start()

    print("[AI] GuardianEye Laptop AI Station starting...")
    print("[AI] Waiting for an active monitoring session...")

    cap = None
    video_handler = None

    current_session_id = None
    last_session_check_at = 0.0
    last_speed_check_at = 0.0
    last_sent_at = 0.0
    last_status = None
    last_event_type = None

    while True:
        now = time.time()

        # ── 1. Check for active session every 1 s ─────────────────────────
        if current_session_id is None or (now - last_session_check_at) >= 1.0:
            new_sid, _ = get_active_session()
            last_session_check_at = now

            if new_sid != current_session_id:
                current_session_id = new_sid
                # Reset send-state so we immediately send on new session
                last_sent_at = 0.0
                last_status = None
                last_event_type = None
                last_speed_check_at = 0.0  # force speed fetch on next frame

                if current_session_id:
                    print(f"[AI] Using session: {current_session_id}")
                else:
                    print("[AI] Waiting for active session...")

        if current_session_id is None:
            time.sleep(1)
            continue

        # ── 2. Open camera once ───────────────────────────────────────────
        if cap is None or not cap.isOpened():
            cap = cv2.VideoCapture(0)
            if not cap.isOpened():
                print("[AI] Cannot open camera. Retrying in 3 s...")
                cap = None
                time.sleep(3)
                continue
            video_handler = VideoFrameHandler()
            print("[AI] Camera opened.")

        # ── 3. Poll backend speed every 1 s ──────────────────────────────
        if (now - last_speed_check_at) >= 1.0:
            speed_kmh, vehicle_state = get_demo_speed(current_session_id)
            last_speed_check_at = now
            if speed_kmh is not None:
                old_kmh = THRESHOLDS.get("SPEED_KMH", -1)
                THRESHOLDS["SPEED_KMH"] = speed_kmh
                THRESHOLDS["VEHICLE_STATE"] = vehicle_state
                DEMO_SPEED["kmh"] = speed_kmh
                DEMO_SPEED["state"] = vehicle_state
                if abs(speed_kmh - old_kmh) > 0.01:
                    print(
                        f"[AI] Speed updated from backend: {speed_kmh:.0f} km/h | state={vehicle_state}"
                    )

        # ── 4. Capture & process frame ────────────────────────────────────
        ret, frame = cap.read()
        if not ret:
            print("[AI] Camera read failed.")
            time.sleep(0.1)
            continue

        processed_frame, event_payload = video_handler.process(frame, THRESHOLDS)
        cv2.imshow("GuardianEye Laptop AI Station", processed_frame)

        # ── 5. Send event if meaningful change ────────────────────────────
        if event_payload:
            # Ensure payload carries the current demo speed
            event_payload["speedKmh"] = float(DEMO_SPEED["kmh"])
            event_payload["vehicleState"] = DEMO_SPEED["state"]

            if should_send_event(event_payload, last_status, last_event_type, last_sent_at):
                ok = send_ai_event(current_session_id, event_payload)
                if not ok:
                    # Session gone – reset and look for a new one
                    current_session_id = None
                    last_session_check_at = 0.0
                    continue
                last_sent_at = time.time()
                last_status = event_payload.get("status")
                last_event_type = event_payload.get("eventType")

        # ── 6. Keyboard shortcut: q = quit ────────────────────────────────
        key = cv2.waitKey(1) & 0xFF
        if key == ord("q"):
            print("[AI] Quit requested.")
            break

    if cap:
        cap.release()
    cv2.destroyAllWindows()


if __name__ == "__main__":
    main()