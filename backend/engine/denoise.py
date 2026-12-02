"""Bước 3 – Khử nhiễu (spec K6, K7)."""

from __future__ import annotations

import numpy as np


def remove_small_clusters(grid: np.ndarray, min_stitches: int) -> np.ndarray:
    """CCA 4-lân cận, gộp cụm < A_min vào màu bao quanh nhiều nhất (K6). TODO(K6)."""
    raise NotImplementedError("K6 remove_small_clusters chưa cài đặt")


def mode_filter_preserve_lines(grid: np.ndarray) -> np.ndarray:
    """Mode filter 3×3, bỏ qua điểm nằm trên nét liên tục (K7). TODO(K7)."""
    raise NotImplementedError("K7 mode_filter_preserve_lines chưa cài đặt")
