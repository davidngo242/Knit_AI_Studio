"""Bước 2 – Giảm màu & ánh xạ màu sợi (spec K3, K4, K5)."""

from __future__ import annotations

import numpy as np


def quantize_lab(image: np.ndarray, n_colors: int) -> tuple[np.ndarray, np.ndarray]:
    """Gom ảnh về n_colors màu trong CIELAB bằng K-Means++, không dithering (K3).

    Trả về (grid chỉ số màu, palette RGB). TODO(K3).
    """
    raise NotImplementedError("K3 quantize_lab chưa cài đặt")


def map_to_yarn_palette(palette: np.ndarray, yarn_palette: np.ndarray) -> np.ndarray:
    """Ánh xạ từng màu về mã sợi gần nhất theo ΔE (K4). TODO(K4)."""
    raise NotImplementedError("K4 map_to_yarn_palette chưa cài đặt")


def colors_per_row(grid: np.ndarray) -> np.ndarray:
    """Số màu khác nhau trên từng hàng dệt (dùng cho K5)."""
    return np.array([len(np.unique(row)) for row in grid], dtype=int)


def enforce_row_color_limit(grid: np.ndarray, palette: np.ndarray, max_colors: int) -> np.ndarray:
    """Gộp màu thừa trên hàng vượt K_row về màu gần nhất (K5). TODO(K5)."""
    raise NotImplementedError("K5 enforce_row_color_limit chưa cài đặt")
