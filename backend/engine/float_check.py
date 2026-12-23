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


def find_floats(grid: np.ndarray, max_float: int, stitches: np.ndarray | None = None) -> list[FloatRun]:
    """Tìm mọi đoạn float dài hơn max_float (L_max) theo từng hàng và từng màu (K8).

    Một sợi màu c trên hàng y trôi ở mặt sau khi giữa hai mũi liền kề màu c có các
    mũi màu khác. Đoạn trôi dài = số mũi khác màu nằm giữa. Phần trước mũi đầu và
    sau mũi cuối của màu c không tính (sợi bắt đầu/kết thúc ở đó, không bắc qua).
    Ô ngoài hình mảnh (< 0) không phải sợi và cắt đoạn float, giống computeGrid ở frontend.
    `stitches` (lớp mũi cùng khổ): mũi bắt sợi 11, 12 cũng cắt đoạn float. Kết quả sắp theo (row, start).
    """
    grid = np.asarray(grid)
    cut = grid < 0
    if stitches is not None:
        cut = cut | np.isin(stitches, (11, 12))
    out: list[FloatRun] = []
    for y in range(grid.shape[0]):
        row = grid[y]
        for c in np.unique(row[row >= 0]):
            pos = np.flatnonzero(row == c)
            for i in np.flatnonzero(np.diff(pos) - 1 > max_float):
                start, end = int(pos[i]) + 1, int(pos[i + 1])
                cuts = start + np.flatnonzero(cut[y, start:end])
                for stop in (*cuts.tolist(), end):
                    if stop - start > max_float:
                        out.append(FloatRun(row=y, start=start, length=stop - start, color=int(c)))
                    start = stop + 1
    out.sort(key=lambda f: (f.row, f.start, f.color))
    return out
