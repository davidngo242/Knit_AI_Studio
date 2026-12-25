"""Người đã nhớ ở Áo 3D (tên, số đo riêng), lưu trong thư mục thư viện. Thông tin riêng: không đưa vào git."""

from __future__ import annotations

import json
import os
import uuid

from app import db
from app.library.bodies import LIMITS, SEXES

FILE = "people.json"
MAX = 500


def _person(raw: object) -> dict | None:
    if not isinstance(raw, dict) or raw.get("sex") not in SEXES or not isinstance(raw.get("size"), dict):
        return None
    name = str(raw.get("name") or "").strip()[:40]
    if not name:
        return None
    size = {k: v for k, v in raw["size"].items() if k in LIMITS and isinstance(v, (int, float)) and LIMITS[k][0] <= v <= LIMITS[k][1]}
    return {"name": name, "sex": raw["sex"], "size": size}


def load() -> list[dict]:
    """A missing file is an empty list; a broken one raises, so that it is never overwritten."""
    try:
        text = (db.library_dir() / FILE).read_text(encoding="utf-8")
    except FileNotFoundError:
        return []
    raw = json.loads(text)
    if not isinstance(raw, list):
        raise ValueError(f"{FILE} không đúng dạng")
    return [p for p in map(_person, raw) if p]


def _write(people: list[dict]) -> list[dict]:
    folder = db.library_dir()
    folder.mkdir(parents=True, exist_ok=True)
    tmp = folder / f".{FILE}.{uuid.uuid4().hex[:6]}.tmp"
    tmp.write_text(json.dumps(people, ensure_ascii=False, indent=2), encoding="utf-8")
    os.replace(tmp, folder / FILE)
    return load()


def remember(person: object) -> list[dict]:
    """Add or replace one person by name, newest first."""
    new = _person(person)
    if not new:
        raise ValueError("Thiếu tên, giới hoặc số đo")
    rest = [p for p in load() if p["name"] != new["name"]]
    if len(rest) >= MAX:
        raise ValueError(f"Danh sách đã đủ {MAX} người")
    return _write([new, *rest])


def adopt(people: list) -> list[dict]:
    """Take over a browser's own list without losing anyone: a clashing name with other numbers gets a suffix."""
    out = load()
    for p in filter(None, map(_person, people)):
        name, n = p["name"], 1
        while (had := next((q for q in out if q["name"] == p["name"]), None)) and had != p:
            n += 1
            p = {**p, "name": f"{name[:35]} ({n})"}
        if not had:
            out.append(p)
    return _write(out)


def forget(name: str) -> list[dict]:
    return _write([p for p in load() if p["name"] != name])
