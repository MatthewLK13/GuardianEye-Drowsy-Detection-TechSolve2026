import cv2
import numpy as np

from app.models.enums import VisionStatus


def evaluate_image_quality(frame: np.ndarray) -> tuple[VisionStatus, float, float]:
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    brightness = float(np.mean(gray))
    blur_score = float(cv2.Laplacian(gray, cv2.CV_64F).var())

    if brightness < 45:
        return VisionStatus.LOW_LIGHT, brightness, blur_score
    if blur_score < 35:
        return VisionStatus.BLURRY, brightness, blur_score
    return VisionStatus.CLEAR, brightness, blur_score
