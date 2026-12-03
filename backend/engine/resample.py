"""Bước 1 – Bù tỷ lệ cỡ kim (spec K2)."""

from __future__ import annotations

import cv2
import numpy as np

PRESHRINK = 4


def target_grid_size(width_cm: float, height_cm: float, wales_per_10cm: float,
                     courses_per_10cm: float) -> tuple[int, int]:
    """Số kim × số hàng cho mảnh kích thước width_cm × height_cm.

    Trả về (needles, rows), làm tròn gần nhất và tối thiểu 1.
    """
    needles = max(1, round(width_cm * wales_per_10cm / 10))
    rows = max(1, round(height_cm * courses_per_10cm / 10))
    return needles, rows


def grid_size_for_image(img_w: int, img_h: int, needles: int, wales_per_10cm: float,
                        courses_per_10cm: float) -> tuple[int, int]:
    """Giữ đúng tỷ lệ hình ảnh khi biết số kim: trả về (needles, rows).

    Một mũi cao/rộng khác nhau nên số hàng = needles × (h/w) × (courses/wales).
    """
    if img_w <= 0 or img_h <= 0 or needles <= 0:
        raise ValueError("Kích thước ảnh và số kim phải > 0")
    rows = max(1, round(needles * (img_h / img_w) * (courses_per_10cm / wales_per_10cm)))
    return needles, rows


def resample_to_grid(image: np.ndarray, needles: int, rows: int) -> np.ndarray:
    """Bilateral Filter giữ cạnh rồi resize INTER_AREA về lưới rows × needles (K2).

    image: mảng uint8 (H, W, 3) RGB. Trả về mảng uint8 (rows, needles, 3).
    """
    if image.ndim != 3 or image.shape[2] != 3:
        raise ValueError("image phải có dạng (H, W, 3) RGB")
    if needles < 1 or rows < 1:
        raise ValueError("needles và rows phải >= 1")
    img = np.ascontiguousarray(image, dtype=np.uint8)
    # Ảnh lớn: thu về ≤ PRESHRINK × lưới đích trước khi lọc song phương (nhanh hơn hàng chục lần,
    # kết quả cuối gần như không đổi vì cuối cùng vẫn INTER_AREA về lưới).
    th, tw = rows * PRESHRINK, needles * PRESHRINK
    if img.shape[0] > th or img.shape[1] > tw:
        img = cv2.resize(img, (min(img.shape[1], tw), min(img.shape[0], th)),
                         interpolation=cv2.INTER_AREA)
    # Bilateral làm phẳng vùng màu, giữ cạnh, trước khi thu nhỏ (tránh viền màu giả).
    smoothed = cv2.bilateralFilter(img, d=5, sigmaColor=40, sigmaSpace=5)
    return cv2.resize(smoothed, (needles, rows), interpolation=cv2.INTER_AREA)
