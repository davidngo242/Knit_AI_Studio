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


def build_tech_sheet(
    *,
    name: str,
    machine: str,
    gauge: str,
    grid: np.ndarray,
    palette_hex: list[str],
    color_names: list[str],
    yarn_codes: list[str],
    wales_per_10cm: float,
    courses_per_10cm: float,
    pending: bool,
    customer: str = "",
    piece: str = "",
    size_cm: tuple[float, float] | None = None,
    float_limit: int | None = None,
    float_count: int = 0,
    warnings: list[str] | None = None,
    origin: str = "",
) -> dict:
    """Sinh dữ liệu Tech Sheet (EX5): dòng máy, cỡ kim, mật độ, kim × hàng, bảng màu sợi, cảnh báo.

    ``grid`` dùng -1 cho ô ngoài hình mảnh. Số mũi mỗi màu đếm trên phần trong mảnh.
    """
    g = np.asarray(grid)
    rows, needles = g.shape
    inside = g >= 0
    colours = []
    for i, hx in enumerate(palette_hex):
        colours.append({
            "index": i,
            "hex": hx,
            "name": color_names[i] if i < len(color_names) else "",
            "carrier": i + 1,
            "yarn_code": yarn_codes[i] if i < len(yarn_codes) else "",
            "stitches": int((g == i).sum()),
        })
    per_row = [len(set(r[r >= 0].tolist())) for r in g]
    return {
        "name": name,
        "customer": customer,
        "piece": piece,
        "machine": machine,
        "gauge": gauge,
        "size_cm": list(size_cm) if size_cm else None,
        "density_per_10cm": {"wales": wales_per_10cm, "courses": courses_per_10cm, "pending": pending},
        "needles": needles,
        "rows": rows,
        "stitches_inside": int(inside.sum()),
        "max_colors_per_row": max(per_row) if per_row else 0,
        "colours": colours,
        "float_limit": float_limit,
        "float_count": float_count,
        "warnings": list(warnings or []),
        "origin": origin,
    }
