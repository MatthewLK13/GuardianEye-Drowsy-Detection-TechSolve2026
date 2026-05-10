import cv2
import os
import time
import math
import numpy as np
import mediapipe as mp
from mediapipe.tasks import python
from mediapipe.tasks.python import vision
from pathlib import Path
import requests

BACKEND_URL = "http://127.0.0.1:8000"

# Demo speed:
# 40 km/h -> running -> ngưỡng 2.5 giây
# 8 km/h  -> slow    -> ngưỡng 8.0 giây
# 0 km/h  -> stopped -> ngưỡng 15.0 giây
DEFAULT_SPEED_KMH = 40.0

DEFAULT_WAIT_TIME_BY_STATE: dict[str, float] = {
    "running": 2.5,
    "slow": 8.0,
    "decelerating": 8.0,  # alias cho slow
    "stopped": 15.0,
}


def normalize_vehicle_state(raw_state: str | None, speed_kmh: float | None = None) -> str:
    """
    Chuẩn hóa trạng thái xe.
    Nếu có speed_kmh thì ưu tiên suy ra từ tốc độ:
    - <= 0  : stopped
    - <= 10 : slow
    - > 10  : running
    """
    if speed_kmh is not None:
        if speed_kmh <= 0:
            return "stopped"
        if speed_kmh <= 10:
            return "slow"
        return "running"

    state = str(raw_state or "running").strip().lower()
    if state in ("running", "run", "normal"):
        return "running"
    if state in ("slow", "decelerating", "decelerate", "turning"):
        return "slow"
    if state in ("stopped", "stop", "parking", "parked"):
        return "stopped"
    return "running"


def get_demo_speed_from_state(vehicle_state: str) -> float:
    if vehicle_state == "stopped":
        return 0.0
    if vehicle_state == "slow":
        return 8.0
    return 40.0


def resolve_timing_config(thresholds: dict) -> tuple[float, str, float, float]:
    """
    Trả về:
    - speed_kmh
    - vehicle_state
    - eyes_closed_wait_sec: ngưỡng nhắm mắt để chuyển WARNING -> DROWSY
    - no_face_wait_sec: ngưỡng mất mặt/mất mắt để chuyển WARNING -> DISTRACTED
    """
    raw_speed = thresholds.get("SPEED_KMH", os.environ.get("GUARDIANEYE_SPEED_KMH"))

    speed_kmh: float | None
    try:
        speed_kmh = float(raw_speed) if raw_speed is not None and str(raw_speed).strip() != "" else None
    except ValueError:
        speed_kmh = None

    raw_state = thresholds.get(
        "VEHICLE_STATE",
        os.environ.get("GUARDIANEYE_VEHICLE_STATE", "running"),
    )

    vehicle_state = normalize_vehicle_state(raw_state, speed_kmh)

    if speed_kmh is None:
        speed_kmh = get_demo_speed_from_state(vehicle_state)

    wait_time_by_state = thresholds.get("WAIT_TIME_BY_STATE") or thresholds.get("WAIT_TIME_BY_SPEED") or {}
    no_face_wait_time_by_state = thresholds.get("NO_FACE_WAIT_TIME_BY_STATE") or thresholds.get("NO_FACE_WAIT_TIME_BY_SPEED") or {}

    eyes_closed_wait_sec = float(
        wait_time_by_state.get(
            vehicle_state,
            thresholds.get("WAIT_TIME", DEFAULT_WAIT_TIME_BY_STATE[vehicle_state]),
        )
    )

    no_face_wait_sec = float(
        no_face_wait_time_by_state.get(
            vehicle_state,
            thresholds.get("NO_FACE_WAIT_TIME", eyes_closed_wait_sec),
        )
    )

    return speed_kmh, vehicle_state, eyes_closed_wait_sec, no_face_wait_sec


def get_active_session_id():
    try:
        response = requests.get(f"{BACKEND_URL}/api/sessions/active", timeout=10)
        if response.status_code != 200:
            return None

        data = response.json()

        # Backend có thể trả id, sessionId hoặc session_id tùy schema.
        return data.get("id") or data.get("sessionId") or data.get("session_id")
    except Exception as exc:
        print("[AI] Get active session failed:", str(exc))
        return None


def send_event_to_backend(session_id, payload):
    try:
        response = requests.post(
            f"{BACKEND_URL}/api/events/session/{session_id}",
            json=payload,
            timeout=10,
        )
        if response.status_code not in [200, 201]:
            print("[AI] Send event failed:", response.status_code, response.text)
            return False

        print("[AI] Sent event:", response.json())
        return True
    except Exception as exc:
        print("[AI] Send event failed:", str(exc))
        return False


# ==========================================
# CÁC HÀM TOÁN HỌC
# ==========================================
def denormalize_coordinates(normalized_x, normalized_y, image_width, image_height):
    x_px = min(math.floor(normalized_x * image_width), image_width - 1)
    y_px = min(math.floor(normalized_y * image_height), image_height - 1)
    return x_px, y_px


def distance(point_1, point_2):
    return sum([(i - j) ** 2 for i, j in zip(point_1, point_2)]) ** 0.5


def get_ear(landmarks, refer_idxs, frame_width, frame_height):
    try:
        coords_points = []
        for i in refer_idxs:
            lm = landmarks[i]
            coord = denormalize_coordinates(lm.x, lm.y, frame_width, frame_height)
            coords_points.append(coord)

        P2_P6 = distance(coords_points[1], coords_points[5])
        P3_P5 = distance(coords_points[2], coords_points[4])
        P1_P4 = distance(coords_points[0], coords_points[3])

        if P1_P4 == 0:
            return 0.0, None

        ear = (P2_P6 + P3_P5) / (2.0 * P1_P4)
    except Exception:
        ear = 0.0
        coords_points = None

    return ear, coords_points


def calculate_avg_ear(landmarks, left_eye_idxs, right_eye_idxs, image_w, image_h):
    left_ear, left_lm_coordinates = get_ear(landmarks, left_eye_idxs, image_w, image_h)
    right_ear, right_lm_coordinates = get_ear(landmarks, right_eye_idxs, image_w, image_h)
    return (left_ear + right_ear) / 2.0, (left_lm_coordinates, right_lm_coordinates)


def plot_eye_landmarks(frame, left_lm_coordinates, right_lm_coordinates, color):
    for lm_coordinates in [left_lm_coordinates, right_lm_coordinates]:
        if lm_coordinates:
            for coord in lm_coordinates:
                cv2.circle(frame, coord, 2, color, -1)
    return frame


def plot_text(image, text, origin, color, font=cv2.FONT_HERSHEY_SIMPLEX, fntScale=0.8, thickness=2):
    cv2.putText(image, text, origin, font, fntScale, color, thickness)
    return image


# ==========================================
# CLASS XỬ LÝ CHÍNH
# ==========================================
class VideoFrameHandler:
    def __init__(self):
        self.eye_idxs = {
            "left": [362, 385, 387, 263, 373, 380],
            "right": [33, 160, 158, 133, 153, 144],
        }

        self.RED = (0, 0, 255)
        self.GREEN = (0, 255, 0)
        self.YELLOW = (0, 255, 255)

        try:
            model_path = Path(__file__).resolve().parent / "face_landmarker.task"

            base_options = python.BaseOptions(model_asset_path=str(model_path))
            options = vision.FaceLandmarkerOptions(
                base_options=base_options,
                running_mode=vision.RunningMode.IMAGE,
                num_faces=1,
                min_face_detection_confidence=0.5,
                min_face_presence_confidence=0.5,
                min_tracking_confidence=0.5,
            )

            self.detector = vision.FaceLandmarker.create_from_options(options)
        except Exception as exc:
            print("LỖI KHỞI TẠO AI:", exc)
            print("Vui lòng đặt file 'face_landmarker.task' cùng thư mục với drowsy_detection.py")
            raise

        now = time.perf_counter()
        self.state_tracker = {
            "start_time": now,
            "DROWSY_TIME": 0.0,
            "NO_FACE_TIME": 0.0,
            "NO_FACE_START_TIME": now,
            "COLOR": self.GREEN,
            "play_alarm": False,
            "last_vehicle_state": None,
        }

        self.EAR_txt_pos = (10, 30)

        self.active_session_id = None
        self.last_session_check_time = 0.0
        self.last_sent_status = None
        self.last_sent_event_type = None
        self.last_sent_time = 0.0

    def should_send_event(self, payload):
        now = time.perf_counter()
        status = payload.get("status")
        event_type = payload.get("eventType")

        # Gửi ngay khi trạng thái thay đổi.
        if status != self.last_sent_status or event_type != self.last_sent_event_type:
            return True

        # DROWSY / DISTRACTED cần cập nhật nhanh cho frontend polling 0.5s.
        if status in ["DROWSY", "DISTRACTED"] and (now - self.last_sent_time) >= 0.5:
            return True

        # NORMAL gửi thưa hơn để tránh spam backend.
        if status == "NORMAL" and (now - self.last_sent_time) >= 2.0:
            return True

        return False

    def _base_payload(
        self,
        *,
        status: str,
        event_type: str,
        alarm: bool,
        message: str,
        ear,
        speed_kmh: float,
        vehicle_state: str,
    ):
        return {
            "status": status,
            "eventType": event_type,
            "alarm": alarm,
            "message": message,
            "ear": None if ear is None else float(ear),
            "drowsyTime": float(self.state_tracker["DROWSY_TIME"]),
            "noFaceTime": float(self.state_tracker["NO_FACE_TIME"]),
            "speedKmh": float(speed_kmh),
            "vehicleState": vehicle_state,
        }

    def process(self, frame: np.ndarray, thresholds: dict):
        frame_h, frame_w, _ = frame.shape

        drowsy_time_txt_pos = (10, int(frame_h // 2 * 1.70))
        no_face_txt_pos = (10, int(frame_h // 2 * 1.55))
        alarm_txt_pos = (10, int(frame_h // 2 * 1.85))
        speed_txt_pos = (10, 65)
        threshold_txt_pos = (10, 100)

        speed_kmh, vehicle_state, eyes_closed_wait_sec, no_face_wait_sec = resolve_timing_config(thresholds)

        # Khi đổi tốc độ/trạng thái demo, reset timer để tránh cộng thời gian sai từ trạng thái cũ.
        if self.state_tracker.get("last_vehicle_state") != vehicle_state:
            self.state_tracker["last_vehicle_state"] = vehicle_state
            self.state_tracker["DROWSY_TIME"] = 0.0
            self.state_tracker["NO_FACE_TIME"] = 0.0
            now = time.perf_counter()
            self.state_tracker["start_time"] = now
            self.state_tracker["NO_FACE_START_TIME"] = now

        # Vẽ thông tin tốc độ/ngưỡng lên camera để demo dễ hiểu.
        plot_text(
            frame,
            f"Speed: {speed_kmh:.0f} km/h | State: {vehicle_state}",
            speed_txt_pos,
            self.GREEN,
            fntScale=0.65,
        )
        plot_text(
            frame,
            f"Threshold: eye={eyes_closed_wait_sec:.1f}s | face={no_face_wait_sec:.1f}s",
            threshold_txt_pos,
            self.GREEN,
            fntScale=0.65,
        )

        frame_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        mp_image = mp.Image(image_format=mp.ImageFormat.SRGB, data=frame_rgb)
        detection_result = self.detector.detect(mp_image)

        # ==================================================
        # TRƯỜNG HỢP 1: PHÁT HIỆN ĐƯỢC KHUÔN MẶT
        # ==================================================
        if detection_result.face_landmarks:
            landmarks = detection_result.face_landmarks[0]

            ear, coordinates = calculate_avg_ear(
                landmarks,
                self.eye_idxs["left"],
                self.eye_idxs["right"],
                frame_w,
                frame_h,
            )

            left_eye_coordinates, right_eye_coordinates = coordinates
            eyes_missing = left_eye_coordinates is None or right_eye_coordinates is None

            # Có mặt nhưng không lấy được điểm mắt: xem là mất tập trung.
            if eyes_missing:
                now = time.perf_counter()
                self.state_tracker["NO_FACE_TIME"] += now - self.state_tracker["NO_FACE_START_TIME"]
                self.state_tracker["NO_FACE_START_TIME"] = now

                self.state_tracker["DROWSY_TIME"] = 0.0
                self.state_tracker["start_time"] = now
                self.state_tracker["COLOR"] = self.RED

                plot_text(
                    frame,
                    f"EYES NOT DETECTED: {self.state_tracker['NO_FACE_TIME']:.2f}s",
                    no_face_txt_pos,
                    self.RED,
                )

                is_distracted = self.state_tracker["NO_FACE_TIME"] >= no_face_wait_sec
                self.state_tracker["play_alarm"] = is_distracted

                if is_distracted:
                    plot_text(frame, "WARNING! EYES LOST", alarm_txt_pos, self.RED)

                status = "DISTRACTED" if is_distracted else "WARNING"

                return frame, self._base_payload(
                    status=status,
                    event_type="EYES_LOST",
                    alarm=is_distracted,
                    message="Eyes not detected" if is_distracted else "Eyes not detected warning",
                    ear=None,
                    speed_kmh=speed_kmh,
                    vehicle_state=vehicle_state,
                )

            # Thấy mặt và thấy mắt bình thường thì reset timer mất mặt.
            now = time.perf_counter()
            self.state_tracker["NO_FACE_TIME"] = 0.0
            self.state_tracker["NO_FACE_START_TIME"] = now

            # ==================================================
            # TRƯỜNG HỢP 1A: MẮT NHẮM / EAR THẤP
            # ==================================================
            if ear < thresholds.get("EAR_THRESH", 0.20):
                end_time = time.perf_counter()

                self.state_tracker["DROWSY_TIME"] += end_time - self.state_tracker["start_time"]
                self.state_tracker["start_time"] = end_time
                self.state_tracker["COLOR"] = self.RED

                is_drowsy = self.state_tracker["DROWSY_TIME"] >= eyes_closed_wait_sec
                self.state_tracker["play_alarm"] = is_drowsy

                if is_drowsy:
                    plot_text(frame, "WAKE UP! DROWSY", alarm_txt_pos, self.RED)

                status = "DROWSY" if is_drowsy else "WARNING"
                message = "Driver is drowsy" if is_drowsy else "Eyes closed warning"
                event_type = "EYES_CLOSED"

            # ==================================================
            # TRƯỜNG HỢP 1B: MẮT MỞ BÌNH THƯỜNG
            # ==================================================
            else:
                self.state_tracker["start_time"] = time.perf_counter()
                self.state_tracker["DROWSY_TIME"] = 0.0
                self.state_tracker["COLOR"] = self.GREEN
                self.state_tracker["play_alarm"] = False

                status = "NORMAL"
                message = "Driver is normal"
                event_type = "NORMAL"

            frame = plot_eye_landmarks(
                frame,
                left_eye_coordinates,
                right_eye_coordinates,
                self.state_tracker["COLOR"],
            )

            plot_text(frame, f"EAR: {ear:.2f}", self.EAR_txt_pos, self.state_tracker["COLOR"])
            plot_text(
                frame,
                f"DROWSY: {self.state_tracker['DROWSY_TIME']:.2f}s / {eyes_closed_wait_sec:.1f}s",
                drowsy_time_txt_pos,
                self.state_tracker["COLOR"],
            )

            return frame, self._base_payload(
                status=status,
                event_type=event_type,
                alarm=status == "DROWSY",
                message=message,
                ear=ear,
                speed_kmh=speed_kmh,
                vehicle_state=vehicle_state,
            )

        # ==================================================
        # TRƯỜNG HỢP 2: KHÔNG PHÁT HIỆN ĐƯỢC KHUÔN MẶT
        # Ví dụ: tài xế gục đầu, cúi xuống, quay mặt khỏi camera
        # ==================================================
        now = time.perf_counter()
        self.state_tracker["NO_FACE_TIME"] += now - self.state_tracker["NO_FACE_START_TIME"]
        self.state_tracker["NO_FACE_START_TIME"] = now

        self.state_tracker["DROWSY_TIME"] = 0.0
        self.state_tracker["start_time"] = now
        self.state_tracker["COLOR"] = self.RED

        plot_text(
            frame,
            f"FACE NOT DETECTED: {self.state_tracker['NO_FACE_TIME']:.2f}s",
            no_face_txt_pos,
            self.RED,
        )

        is_distracted = self.state_tracker["NO_FACE_TIME"] >= no_face_wait_sec
        self.state_tracker["play_alarm"] = is_distracted

        if is_distracted:
            plot_text(frame, "WARNING! FACE LOST", alarm_txt_pos, self.RED)

        status = "DISTRACTED" if is_distracted else "WARNING"

        return frame, self._base_payload(
            status=status,
            event_type="FACE_LOST",
            alarm=is_distracted,
            message="Face not detected" if is_distracted else "Face not detected warning",
            ear=None,
            speed_kmh=speed_kmh,
            vehicle_state=vehicle_state,
        )


# ==========================================
# KHU VỰC KHỞI CHẠY TRỰC TIẾP FILE NÀY
# ==========================================
if __name__ == "__main__":
    print("--- KHỞI ĐỘNG GUARDIANEYE AI STATION ---")
    cap = cv2.VideoCapture(0)

    if not cap.isOpened():
        print("LỖI: Không thể mở Camera!")
        raise SystemExit(1)

    print("Đang tải AI Face Landmarker...")
    video_handler = VideoFrameHandler()

    thresholds = {
        "EAR_THRESH": 0.20,
        "SPEED_KMH": DEFAULT_SPEED_KMH,
        "VEHICLE_STATE": "running",
        "WAIT_TIME_BY_STATE": {
            "running": 2.5,
            "slow": 8.0,
            "decelerating": 8.0,
            "stopped": 15.0,
        },
        "NO_FACE_WAIT_TIME_BY_STATE": {
            "running": 2.5,
            "slow": 8.0,
            "decelerating": 8.0,
            "stopped": 15.0,
        },
    }

    print("Hệ thống sẵn sàng!")
    print("Phím demo: 1 = 40 km/h, 2 = 8 km/h, 3 = 0 km/h, q = thoát")

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        processed_frame, event_payload = video_handler.process(frame, thresholds)

        now = time.perf_counter()
        if video_handler.active_session_id is None or (now - video_handler.last_session_check_time) >= 1.0:
            video_handler.active_session_id = get_active_session_id()
            video_handler.last_session_check_time = now

        if video_handler.active_session_id and event_payload:
            if video_handler.should_send_event(event_payload):
                sent = send_event_to_backend(video_handler.active_session_id, event_payload)
                if sent:
                    video_handler.last_sent_status = event_payload.get("status")
                    video_handler.last_sent_event_type = event_payload.get("eventType")
                    video_handler.last_sent_time = time.perf_counter()
                else:
                    video_handler.active_session_id = None

        cv2.imshow("GuardianEye AI Station", processed_frame)

        key = cv2.waitKey(1) & 0xFF

        if key == ord("1"):
            thresholds["SPEED_KMH"] = 40.0
            thresholds["VEHICLE_STATE"] = "running"
            print("[DEMO] Speed = 40 km/h | State = running | Threshold = 2.5s")

        elif key == ord("2"):
            thresholds["SPEED_KMH"] = 8.0
            thresholds["VEHICLE_STATE"] = "slow"
            print("[DEMO] Speed = 8 km/h | State = slow | Threshold = 8s")

        elif key == ord("3"):
            thresholds["SPEED_KMH"] = 0.0
            thresholds["VEHICLE_STATE"] = "stopped"
            print("[DEMO] Speed = 0 km/h | State = stopped | Threshold = 15s")

        elif key == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
