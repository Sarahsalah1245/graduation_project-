"""Image-quality checks (S1B/S4A scope reduced to the PoC, IMP-32). Advisory only (SEC-55): the result is
shown to the admin as an assistant warning and never decides anything. Thresholds are configuration
(GAP-32) and are evaluated on synthetic images only (SEC-67)."""
from __future__ import annotations

import os
from dataclasses import asdict, dataclass

import cv2
import numpy as np

BLUR_MIN_VARIANCE = float(os.environ.get("AI_BLUR_MIN_VARIANCE", "100"))
GLARE_MAX_FRACTION = float(os.environ.get("AI_GLARE_MAX_FRACTION", "0.05"))
DARK_MAX_MEAN = float(os.environ.get("AI_DARK_MAX_MEAN", "45"))
BRIGHT_MIN_MEAN = float(os.environ.get("AI_BRIGHT_MIN_MEAN", "215"))
ANALYSIS_EDGE_PX = 1600  # images are scaled down before analysis: same result, bounded memory and time


@dataclass
class Check:
    name: str
    status: str  # "ok" | "warning"
    value: float
    threshold: float
    reason_en: str
    reason_ar: str


def _grey(image_bytes: bytes) -> np.ndarray:
    buf = np.frombuffer(image_bytes, dtype=np.uint8)
    img = cv2.imdecode(buf, cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise ValueError("not a decodable image")
    h, w = img.shape[:2]
    scale = ANALYSIS_EDGE_PX / max(h, w)
    if scale < 1:
        img = cv2.resize(img, (int(w * scale), int(h * scale)), interpolation=cv2.INTER_AREA)
    return img


def analyse(image_bytes: bytes) -> dict:
    g = _grey(image_bytes)
    blur = float(cv2.Laplacian(g, cv2.CV_64F).var())
    glare = float(np.count_nonzero(g >= 250)) / g.size
    mean = float(g.mean())
    checks = [
        Check("sharpness", "ok" if blur >= BLUR_MIN_VARIANCE else "warning", round(blur, 1), BLUR_MIN_VARIANCE,
              "Photo looks blurred: ask for a sharper photo." if blur < BLUR_MIN_VARIANCE else "Sharp enough.",
              "الصورة تبدو غير واضحة: اطلب صورة أوضح." if blur < BLUR_MIN_VARIANCE else "الوضوح مقبول."),
        Check("glare", "ok" if glare <= GLARE_MAX_FRACTION else "warning", round(glare, 4), GLARE_MAX_FRACTION,
              "Strong glare covers part of the document." if glare > GLARE_MAX_FRACTION else "No strong glare.",
              "يوجد انعكاس ضوء قوي على جزء من المستند." if glare > GLARE_MAX_FRACTION else "لا يوجد انعكاس قوي."),
        Check("exposure", "ok" if DARK_MAX_MEAN <= mean <= BRIGHT_MIN_MEAN else "warning", round(mean, 1), DARK_MAX_MEAN,
              "Photo is too dark or too bright." if not DARK_MAX_MEAN <= mean <= BRIGHT_MIN_MEAN else "Exposure is fine.",
              "الصورة مظلمة أو ساطعة جداً." if not DARK_MAX_MEAN <= mean <= BRIGHT_MIN_MEAN else "الإضاءة مناسبة."),
    ]
    return {
        "overall": "warning" if any(c.status == "warning" for c in checks) else "ok",
        "checks": [asdict(c) for c in checks],
        "advisory": True,
    }
