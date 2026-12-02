"""Bước 4 – Quét RLE phát hiện float (spec K8)."""

from __future__ import annotations

from dataclasses import dataclass

import numpy as np


@dataclass(frozen=True)
class FloatRun:
    row: int
    start: int  # kim bắt đầu đoạn float
    length: int  # số kim liên tiếp
    color: int  # màu sợi bị trôi ở mặt sau


def find_floats(grid: np.ndarray, max_float: int) -> list[FloatRun]:
    """Tìm mọi đoạn float dài hơn max_float (L_max) theo từng hàng và từng màu (K8).

    TODO(K8): cài đặt ở Tuần 2, kèm test ma trận cố định → danh sách float kỳ vọng.
    """
    raise NotImplementedError("K8 find_floats chưa cài đặt")
