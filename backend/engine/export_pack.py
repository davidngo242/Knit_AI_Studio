"""Bước 5 – Xuất gói file cho CAD (spec EX4, EX5)."""

from __future__ import annotations

from pathlib import Path

import numpy as np


def export_bmp(grid: np.ndarray, palette: np.ndarray, path: Path, bit_depth: int = 8) -> Path:
    """Xuất .bmp không nén, 1 pixel = 1 mũi (EX4).

    bit_depth 8 (indexed) hay 24 (RGB) chờ chốt ở khảo sát P1. TODO(EX4).
    """
    raise NotImplementedError("EX4 export_bmp chưa cài đặt")


def build_tech_sheet(**fields) -> dict:
    """Sinh dữ liệu Tech Sheet: dòng máy, cỡ kim, số kim × số hàng, bảng màu, cảnh báo (EX5).

    TODO(EX5).
    """
    raise NotImplementedError("EX5 build_tech_sheet chưa cài đặt")
