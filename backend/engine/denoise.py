"""Bước 3 – Khử nhiễu (spec K6, K7)."""

from __future__ import annotations

import cv2
import numpy as np


def find_small_clusters(grid: np.ndarray, min_stitches: int) -> list[dict]:
    """Cụm cùng màu (4-lân cận) có số mũi < min_stitches.

    Mỗi phần tử: {"color", "size", "row", "needle"} với (row, needle) là mũi đầu tiên
    của cụm (quét từ trên xuống, trái sang phải) và "mask" là mặt nạ bool của cụm.
    """
    grid = np.asarray(grid)
    out: list[dict] = []
    for color in np.unique(grid):
        mask = (grid == color).astype(np.uint8)
        n, labels = cv2.connectedComponents(mask, connectivity=4)
        for lab_id in range(1, n):
            comp = labels == lab_id
            size = int(comp.sum())
            if size < min_stitches:
                ys, xs = np.nonzero(comp)
                first = np.lexsort((xs, ys))[0]
                out.append({"color": int(color), "size": size, "row": int(ys[first]),
                            "needle": int(xs[first]), "mask": comp})
    return out


def remove_small_clusters(grid: np.ndarray, min_stitches: int) -> np.ndarray:
    """CCA 4-lân cận, gộp cụm < A_min vào màu bao quanh nhiều nhất (K6)."""
    grid = np.array(grid, copy=True)
    if min_stitches <= 1:
        return grid
    h, w = grid.shape
    # Xử lý cụm nhỏ nhất trước; tính lại sau mỗi lượt để cụm sau khi gộp có thể đủ lớn.
    for _ in range(4):
        clusters = sorted(find_small_clusters(grid, min_stitches), key=lambda c: c["size"])
        if not clusters:
            break
        for c in clusters:
            comp = c["mask"]
            if not np.all(grid[comp] == c["color"]):
                continue  # đã bị đổi ở lượt này
            ring = cv2.dilate(comp.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]],
                                                              np.uint8)).astype(bool) & ~comp
            if not ring.any():
                continue
            vals, cnt = np.unique(grid[ring], return_counts=True)
            grid[comp] = vals[cnt.argmax()]
    return grid


def mode_filter_preserve_lines(grid: np.ndarray) -> np.ndarray:
    """Mode filter 3×3, bỏ qua điểm nằm trên nét liên tục (K7). TODO(K7)."""
    raise NotImplementedError("K7 mode_filter_preserve_lines chưa cài đặt")
