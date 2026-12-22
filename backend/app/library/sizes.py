"""Bảng size của xưởng: rộng khổ phẳng (cm) theo size, lưu trong thư mục thư viện để các máy dùng chung."""

from __future__ import annotations

import json
import os
import uuid

from app import db

FILE = "size-table.json"
ROWS = ("body", "polo", "cuff")  # thân áo len 7G, bo cổ polo 12G, bo tay 12G
SIZES = ("S", "M", "L", "XL")


def _clean(raw: object) -> dict:
    raw = raw if isinstance(raw, dict) else {}
    out = {}
    for row in ROWS:
        got = raw.get(row) if isinstance(raw.get(row), dict) else {}
        out[row] = {s: float(v) if isinstance(v := got.get(s), (int, float)) and v > 0 else None for s in SIZES}
    return out


def load() -> dict:
    try:
        return _clean(json.loads((db.library_dir() / FILE).read_text(encoding="utf-8")))
    except (OSError, ValueError):
        return _clean({})


def save(table: dict) -> dict:
    folder = db.library_dir()
    folder.mkdir(parents=True, exist_ok=True)
    tmp = folder / f".{FILE}.{uuid.uuid4().hex[:6]}.tmp"
    tmp.write_text(json.dumps(_clean(table), indent=2), encoding="utf-8")
    os.replace(tmp, folder / FILE)
    return load()


def ratios(row: str) -> dict[str, float] | None:
    """Fraction of each size against M, or None while any of the four sizes is empty."""
    cm = load()[row]
    if any(v is None for v in cm.values()):
        return None
    return {s: cm[s] / cm["M"] - 1 for s in SIZES}
