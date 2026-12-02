"""Bước 1 – Bù tỷ lệ cỡ kim (spec K2)."""

from __future__ import annotations

import numpy as np


def target_grid_size(width_cm: float, height_cm: float, wales_per_10cm: float,
                     courses_per_10cm: float) -> tuple[int, int]:
    """Số kim × số hàng cho mảnh kích thước width_cm × height_cm.

    Trả về (needles, rows), làm tròn gần nhất và tối thiểu 1.
    """
    needles = max(1, round(width_cm * wales_per_10cm / 10))
    rows = max(1, round(height_cm * courses_per_10cm / 10))
    return needles, rows


def resample_to_grid(image: np.ndarray, needles: int, rows: int) -> np.ndarray:
    """Bilateral Filter giữ cạnh rồi resize INTER_AREA về lưới rows × needles (K2).

    TODO(K2): cài đặt ở Tuần 2.
    """
    raise NotImplementedError("K2 resample_to_grid chưa cài đặt")
