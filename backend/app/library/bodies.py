"""Số đo ma nơ canh do xưởng sửa (cm), lưu trong thư mục thư viện để các máy dùng chung. Chỉ lưu các ô đã nhập."""

from __future__ import annotations

import json
import os
import uuid

from app import db

FILE = "body-table.json"
SEXES = ("nu", "nam")
SIZES = ("S", "M", "L", "XL")
# Trùng LIMITS ở frontend/src/lib/garment/body.ts
LIMITS = {
    "height": (140, 205), "chest": (70, 140), "waist": (52, 140), "hip": (72, 150), "back": (32, 52),
    "shoulder": (32, 58), "neck": (28, 54), "arm": (18, 48), "wrist": (12, 24), "armLen": (42, 72),
}


def _clean(raw: object) -> dict:
    def pick(obj: object, key: str) -> dict:
        got = obj.get(key) if isinstance(obj, dict) else None
        return got if isinstance(got, dict) else {}

    return {
        sex: {
            size: {
                k: float(v)
                for k, v in pick(pick(raw, sex), size).items()
                if k in LIMITS and isinstance(v, (int, float)) and LIMITS[k][0] <= v <= LIMITS[k][1]
            }
            for size in SIZES
        }
        for sex in SEXES
    }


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
