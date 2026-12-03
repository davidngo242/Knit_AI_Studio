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

    Một sợi màu c trên hàng y trôi ở mặt sau khi giữa hai mũi liền kề màu c có các
    mũi màu khác. Đoạn trôi dài = số mũi khác màu nằm giữa. Phần trước mũi đầu và
    sau mũi cuối của màu c không tính (sợi bắt đầu/kết thúc ở đó, không bắc qua).
    Kết quả sắp theo (row, start).
    """
    grid = np.asarray(grid)
    out: list[FloatRun] = []
    for y in range(grid.shape[0]):
        row = grid[y]
        for c in np.unique(row):
            pos = np.flatnonzero(row == c)
            gaps = np.diff(pos) - 1
            for i in np.flatnonzero(gaps > max_float):
                out.append(FloatRun(row=y, start=int(pos[i] + 1), length=int(gaps[i]), color=int(c)))
    out.sort(key=lambda f: (f.row, f.start, f.color))
    return out
