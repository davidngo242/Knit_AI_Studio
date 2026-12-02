"""Bước 5 – Xuất gói file cho CAD (spec EX4, EX5)."""

from __future__ import annotations

from pathlib import Path

import numpy as np

from engine.bmp_export import encode_bmp


def export_bmp(grid: np.ndarray, palette: np.ndarray, path: Path, bit_depth: int = 8) -> Path:
    """Xuất .bmp không nén, 1 pixel = 1 mũi (EX4).

    grid[hàng][kim] là chỉ số màu trong palette (N×3 RGB). bit_depth 8 (indexed)
    hay 24 (RGB); biến thể CAD nào mở đúng còn chờ khảo sát P1.
    """
    path = Path(path)
    colours = [tuple(int(c) for c in rgb) for rgb in np.asarray(palette)]
    path.write_bytes(encode_bmp(grid, colours, bit_depth=bit_depth))
    return path


def build_tech_sheet(**fields) -> dict:
    """Sinh dữ liệu Tech Sheet: dòng máy, cỡ kim, số kim × số hàng, bảng màu, cảnh báo (EX5).

    TODO(EX5).
    """
    raise NotImplementedError("EX5 build_tech_sheet chưa cài đặt")
