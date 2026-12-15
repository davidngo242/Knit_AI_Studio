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
    for color in np.unique(grid[grid >= 0]):  # < 0: ngoài hình mảnh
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
    # Hòa kích thước: theo màu rồi mũi đầu tiên (hàng, kim), cố định thứ tự cho bản TS (AG-011).
    for _ in range(4):
        clusters = sorted(find_small_clusters(grid, min_stitches),
                          key=lambda c: (c["size"], c["color"], c["row"], c["needle"]))
        if not clusters:
            break
        for c in clusters:
            comp = c["mask"]
            if not np.all(grid[comp] == c["color"]):
                continue  # đã bị đổi ở lượt này
            ring = cv2.dilate(comp.astype(np.uint8), np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]],
                                                              np.uint8)).astype(bool) & ~comp & (grid >= 0)
            if not ring.any():
                continue
            vals, cnt = np.unique(grid[ring], return_counts=True)
            grid[comp] = vals[cnt.argmax()]
    return grid


def _on_line(grid: np.ndarray) -> np.ndarray:
    """Mũi thuộc một nét liền ≥ 3 mũi cùng màu thẳng hàng (ngang/dọc/chéo), kể cả đầu nét."""
    h, w = grid.shape
    p = np.pad(grid, 2, mode="constant", constant_values=-1)

    def sh(dy: int, dx: int) -> np.ndarray:
        return p[2 + dy:2 + dy + h, 2 + dx:2 + dx + w]

    out = np.zeros((h, w), bool)
    for dy, dx in ((0, 1), (1, 0), (1, 1), (1, -1)):
        # ba mũi liên tiếp theo hướng (dy,dx): mũi này là đầu hoặc giữa của bộ ba
        for k in (-2, -1, 0):
            a, b, c = sh(k * dy, k * dx), sh((k + 1) * dy, (k + 1) * dx), sh((k + 2) * dy, (k + 2) * dx)
            out |= (a == grid) & (b == grid) & (c == grid) & (grid >= 0)
    return out


def mode_filter_preserve_lines(grid: np.ndarray) -> np.ndarray:
    """Mode filter 3×3, bỏ qua điểm nằm trên nét liên tục (K7).

    Mỗi mũi (không nằm trên nét liền) đổi sang màu chiếm nhiều nhất trong ô 3×3 quanh nó
    nếu màu đó nhiều hơn màu hiện tại; hòa thì giữ nguyên. Không sửa mảng đầu vào.
    """
    grid = np.asarray(grid)
    if grid.ndim != 2:
        raise ValueError("grid phải là mảng 2D")
    h, w = grid.shape
    keep = _on_line(grid)
    colors = np.unique(grid)
    counts = np.empty((len(colors), h, w), np.int32)
    for i, c in enumerate(colors):
        counts[i] = cv2.boxFilter((grid == c).astype(np.float32), -1, (3, 3), normalize=False,
                                  borderType=cv2.BORDER_CONSTANT).round().astype(np.int32)
    best_idx = counts.argmax(axis=0)
    best_cnt = counts.max(axis=0)
    own_idx = np.searchsorted(colors, grid)
    own_cnt = np.take_along_axis(counts, own_idx[None], axis=0)[0]
    change = (best_cnt > own_cnt) & ~keep
    out = grid.copy()
    out[change] = colors[best_idx][change]
    return out
