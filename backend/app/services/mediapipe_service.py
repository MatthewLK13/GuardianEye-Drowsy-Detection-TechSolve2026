import base64
from dataclasses import dataclass

import cv2
import numpy as np

from app.models.enums import EyeState, HeadDirection, VisionStatus
from app.services.image_quality_service import evaluate_image_quality

try:
    import mediapipe as mp
except Exception:  # pragma: no cover
    mp = None


@dataclass
class FaceAnalysisResult:
    face_detected: bool
    eye_state: EyeState
    head_direction: HeadDirection
    vision_status: VisionStatus
    confidence: float
    brightness: float
    blur_score: float
    eye_ratio: float | None = None


class MediaPipeService:
    def __init__(self):
        self.face_mesh = None
        if mp is not None:
            self.face_mesh = mp.solutions.face_mesh.FaceMesh(
                static_image_mode=False,
                max_num_faces=1,
                refine_landmarks=True,
                min_detection_confidence=0.5,
                min_tracking_confidence=0.5,
            )

    def decode_base64_image(self, image_base64: str) -> np.ndarray:
        if "," in image_base64:
            image_base64 = image_base64.split(",", 1)[1]
        image_bytes = base64.b64decode(image_base64)
        np_arr = np.frombuffer(image_bytes, np.uint8)
        frame = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("Invalid image_base64")
        return frame

    def analyze(self, image_base64: str) -> FaceAnalysisResult:
        frame = self.decode_base64_image(image_base64)
        vision_status, brightness, blur_score = evaluate_image_quality(frame)

        if vision_status in {VisionStatus.LOW_LIGHT, VisionStatus.BLURRY}:
            return FaceAnalysisResult(
                face_detected=False,
                eye_state=EyeState.UNKNOWN,
                head_direction=HeadDirection.UNKNOWN,
                vision_status=vision_status,
                confidence=0.3,
                brightness=brightness,
                blur_score=blur_score,
            )

        if self.face_mesh is None:
            return FaceAnalysisResult(
                face_detected=False,
                eye_state=EyeState.UNKNOWN,
                head_direction=HeadDirection.UNKNOWN,
                vision_status=VisionStatus.LOST,
                confidence=0.0,
                brightness=brightness,
                blur_score=blur_score,
            )

        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        result = self.face_mesh.process(rgb)
        if not result.multi_face_landmarks:
            return FaceAnalysisResult(
                face_detected=False,
                eye_state=EyeState.UNKNOWN,
                head_direction=HeadDirection.UNKNOWN,
                vision_status=VisionStatus.LOST,
                confidence=0.2,
                brightness=brightness,
                blur_score=blur_score,
            )

        landmarks = result.multi_face_landmarks[0].landmark
        h, w, _ = frame.shape

        eye_ratio = self._estimate_eye_ratio(landmarks, w, h)
        eye_state = EyeState.CLOSED if eye_ratio < 0.20 else EyeState.OPEN
        head_direction = self._estimate_head_direction(landmarks)

        confidence = 0.85
        return FaceAnalysisResult(
            face_detected=True,
            eye_state=eye_state,
            head_direction=head_direction,
            vision_status=VisionStatus.CLEAR,
            confidence=confidence,
            brightness=brightness,
            blur_score=blur_score,
            eye_ratio=eye_ratio,
        )

    def _point(self, landmarks, idx: int, w: int, h: int) -> np.ndarray:
        lm = landmarks[idx]
        return np.array([lm.x * w, lm.y * h], dtype=np.float32)

    def _eye_aspect(self, landmarks, indices: tuple[int, int, int, int, int, int], w: int, h: int) -> float:
        p1, p2, p3, p4, p5, p6 = [self._point(landmarks, idx, w, h) for idx in indices]
        vertical_1 = np.linalg.norm(p2 - p6)
        vertical_2 = np.linalg.norm(p3 - p5)
        horizontal = np.linalg.norm(p1 - p4)
        if horizontal == 0:
            return 0.0
        return float((vertical_1 + vertical_2) / (2.0 * horizontal))

    def _estimate_eye_ratio(self, landmarks, w: int, h: int) -> float:
        # MediaPipe FaceMesh approximate eye indices.
        left_eye = (33, 160, 158, 133, 153, 144)
        right_eye = (362, 385, 387, 263, 373, 380)
        left_ear = self._eye_aspect(landmarks, left_eye, w, h)
        right_ear = self._eye_aspect(landmarks, right_eye, w, h)
        return float((left_ear + right_ear) / 2.0)

    def _estimate_head_direction(self, landmarks) -> HeadDirection:
        nose = landmarks[1]
        left_face = landmarks[234]
        right_face = landmarks[454]
        forehead = landmarks[10]
        chin = landmarks[152]

        face_center_x = (left_face.x + right_face.x) / 2.0
        face_height = abs(chin.y - forehead.y) or 1.0
        horizontal_shift = nose.x - face_center_x
        vertical_shift = nose.y - ((forehead.y + chin.y) / 2.0)

        if horizontal_shift > 0.045:
            return HeadDirection.RIGHT
        if horizontal_shift < -0.045:
            return HeadDirection.LEFT
        if vertical_shift > 0.08 * face_height:
            return HeadDirection.DOWN
        if vertical_shift < -0.08 * face_height:
            return HeadDirection.UP
        return HeadDirection.FORWARD


mediapipe_service = MediaPipeService()
