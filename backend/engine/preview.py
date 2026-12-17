"""Ảnh xem trước lưới: mỗi mũi là một ô vuông nguyên (nearest, không làm mịn)."""

from __future__ import annotations

import io
from collections.abc import Sequence

import numpy as np
from PIL import Image


def hex_to_rgb(h: str) -> tuple[int, int, int]:
    h = h.lstrip("#")
    return int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)


def render_png(grid: np.ndarray, palette_hex: Sequence[str], max_side: int = 160) -> bytes:
    """PNG của lưới, cạnh dài nhất ≤ max_side (phóng nguyên số lần nếu lưới nhỏ)."""
    grid = np.asarray(grid)
    pal = np.array([hex_to_rgb(c) for c in palette_hex], dtype=np.uint8)
    img = Image.fromarray(pal[grid], "RGB")
    h, w = grid.shape
    scale = max(1, max_side // max(h, w))
    if scale > 1:
        img = img.resize((w * scale, h * scale), Image.NEAREST)
    elif max(h, w) > max_side:
        r = max_side / max(h, w)
        img = img.resize((max(1, int(w * r)), max(1, int(h * r))), Image.NEAREST)
    buf = io.BytesIO()
    img.save(buf, "PNG")
    return buf.getvalue()
