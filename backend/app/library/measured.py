"""Số đo thật của mảnh đã dệt, lưu trong thư mục thư viện: đo rộng, cao rồi suy ra mật độ theo cỡ kim và kiểu dệt."""

from __future__ import annotations

import json
import os
import time
import uuid

from app import db

FILE = "real-measures.json"
MAX = 500
GAUGES = ("7G", "12G")
KNITS = ("plain", "color", "rib")  # trơn, nhiều màu trên một hàng, bo 1×1
STATES = ("washed", "raw")
LIMITS = {"needles": (1, 2000), "rows": (1, 5000), "width_cm": (0.5, 400), "height_cm": (0.5, 400)}
WALES, COURSES = (10, 200), (10, 300)  # kim, hàng trên 10 cm; ngoài khoảng này là gõ nhầm


def _row(raw: object) -> dict | None:
    if not isinstance(raw, dict) or raw.get("gauge") not in GAUGES or raw.get("knit") not in KNITS or raw.get("state") not in STATES:
        return None
    out = {}
    for k, (lo, hi) in LIMITS.items():
        v = raw.get(k)
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not lo <= v <= hi:
            return None
        out[k] = v
    wales, courses = round(out["needles"] * 10 / out["width_cm"], 2), round(out["rows"] * 10 / out["height_cm"], 2)
    if not WALES[0] <= wales <= WALES[1] or not COURSES[0] <= courses <= COURSES[1]:
        return None
    at = raw.get("at")
    return {"id": str(raw.get("id") or "")[:20], "at": int(at) if isinstance(at, (int, float)) else 0, "name": str(raw.get("name") or "").strip()[:120],
            "gauge": raw["gauge"], "knit": raw["knit"], "state": raw["state"], **out, "wales": wales, "courses": courses}


def load() -> list[dict]:
    """Newest first. A missing file is an empty list; an unreadable one raises, so it is never overwritten."""
    try:
        raw = json.loads((db.library_dir() / FILE).read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []
    if not isinstance(raw, list):
        raise ValueError(f"{FILE} không đúng dạng")
    return [r for r in map(_row, raw) if r and r["id"]]


def _write(rows: list[dict]) -> list[dict]:
    folder = db.library_dir()
    folder.mkdir(parents=True, exist_ok=True)
    tmp = folder / f".{FILE}.{uuid.uuid4().hex[:6]}.tmp"
    tmp.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, folder / FILE)
    return load()


def add(raw: dict) -> list[dict]:
    new = _row({**raw, "id": uuid.uuid4().hex[:12], "at": int(time.time())})
    if not new:
        raise ValueError("số đo ngoài khoảng dệt được, xem lại số cm vừa gõ")
    return _write([new, *load()][:MAX])


def forget(row_id: str) -> list[dict]:
    return _write([r for r in load() if r["id"] != row_id])
