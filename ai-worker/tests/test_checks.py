"""Unit tests on synthetic images only (SEC-67): sharp, blurred, glare, dark."""
import unittest

import cv2
import numpy as np

from app.checks import analyse


def jpeg(img: np.ndarray) -> bytes:
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 92])
    assert ok
    return buf.tobytes()


def card(seed: int = 1) -> np.ndarray:
    """A synthetic 'document': text-like strokes on a mid-grey card."""
    rng = np.random.default_rng(seed)
    img = np.full((800, 1280, 3), 150, np.uint8)
    for _ in range(400):
        x, y = int(rng.integers(20, 1200)), int(rng.integers(20, 760))
        cv2.putText(img, "FENAK", (x, y), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (20, 20, 20), 1)
    return img


def by_name(result: dict) -> dict:
    return {c["name"]: c for c in result["checks"]}


class ChecksTest(unittest.TestCase):
    def test_sharp_card_passes(self):
        r = analyse(jpeg(card()))
        self.assertEqual(r["overall"], "ok", r)
        self.assertTrue(r["advisory"])

    def test_blurred_card_warns(self):
        r = by_name(analyse(jpeg(cv2.GaussianBlur(card(), (31, 31), 12))))
        self.assertEqual(r["sharpness"]["status"], "warning")

    def test_glare_warns(self):
        img = card()
        cv2.circle(img, (640, 400), 260, (255, 255, 255), -1)
        self.assertEqual(by_name(analyse(jpeg(img)))["glare"]["status"], "warning")

    def test_dark_warns(self):
        self.assertEqual(by_name(analyse(jpeg((card() * 0.15).astype(np.uint8))))["exposure"]["status"], "warning")

    def test_not_an_image(self):
        with self.assertRaises(ValueError):
            analyse(b"%PDF-1.4 not an image")


if __name__ == "__main__":
    unittest.main()
