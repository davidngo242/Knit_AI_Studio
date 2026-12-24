"""Chữ trong câu mô tả thành lưới mũi 0/1 vừa mảnh, dùng font của ``engine.pixel_font``.

Chọn nét to nhất mà chữ còn chừa lề (``COMFORT`` khổ mảnh), xuống dòng ở khoảng trắng khi được nét to hơn; chật thì
dùng gần hết khổ (``TIGHT``). Nét ngang nhân tỉ lệ mũi để chữ không bẹt. Trạng thái: chưa dệt thử.
"""

from __future__ import annotations

from itertools import combinations

import numpy as np

from engine import pixel_font as pf
from engine.motif_blocks import aspect

COMFORT = (0.7, 0.5)  # phần (kim, hàng) của mảnh mà chữ được chiếm
TIGHT = (0.94, 0.8)
MAX_LINES = 3
LINE_GAP = 2          # điểm font giữa hai dòng


def _lines(text: str) -> list[list[str]]:
    words = text.split()
    out = []
    for n in range(1, min(MAX_LINES, len(words)) + 1):
        cuts = [(0, *c, len(words)) for c in combinations(range(1, len(words)), n - 1)]
        out.append(min(([" ".join(words[a:b]) for a, b in zip(c, c[1:])] for c in cuts),
                       key=lambda ls: max(map(len, ls))))
    return out


def _bitmap(lines: list[str]) -> np.ndarray:
    parts = [pf.font_bitmap(ln) for ln in lines]
    width = max(p.shape[1] for p in parts)
    rows = []
    for i, p in enumerate(parts):
        left = (width - p.shape[1]) // 2
        rows += [np.zeros((LINE_GAP, width), np.uint8)] if i else []
        rows.append(np.pad(p, ((0, 0), (left, width - p.shape[1] - left))))
    return np.vstack(rows)


def _known(ch: str) -> bool:
    try:
        pf.glyph(ch)
    except pf.FontError:
        return False
    return True


def build(text: str, *, gauge: str = "12G", max_needles: int, max_rows: int) -> dict:
    """``{text, cells, width, height, lines, dropped}``; ``dropped`` là ký tự font chưa có, đã bỏ."""
    dropped = "".join(dict.fromkeys(c for c in text if not c.isspace() and not _known(c)))
    clean = " ".join("".join(" " if c in dropped else c for c in text.upper()).split())
    pf.text_glyphs(clean)  # báo lỗi khi không còn chữ nào hoặc quá dài
    ratio = aspect(gauge)
    for part_w, part_h in (COMFORT, TIGHT):
        for sx in range(pf.MAX_STROKE, pf.MIN_STROKE - 1, -1):
            sy = max(pf.MIN_STROKE, round(sx * ratio))
            for lines in _lines(clean):
                bmp = _bitmap(lines)
                if bmp.shape[1] * sx <= max_needles * part_w and bmp.shape[0] * sy <= max_rows * part_h:
                    cells = np.kron(bmp, np.ones((sy, sx), np.uint8))
                    return {"text": clean, "cells": cells.tolist(), "width": int(cells.shape[1]),
                            "height": int(cells.shape[0]), "lines": lines, "dropped": dropped}
    raise pf.FontError(f"Chữ “{clean}” dài quá khổ mảnh ({max_needles} kim × {max_rows} hàng). Rút ngắn chữ hoặc chọn mảnh lớn hơn.")
