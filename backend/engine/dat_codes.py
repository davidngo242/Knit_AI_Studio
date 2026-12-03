"""Bảng 'lệnh mũi → mã màu' .dat, đọc từ presets/dat_codes.json (CHƯA KIỂM CHỨNG với xưởng)."""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path

DEFAULT_PATH = Path(__file__).resolve().parents[2] / "presets" / "dat_codes.json"


@lru_cache
def load_dat_codes(path: str | None = None) -> dict:
    p = Path(path or os.environ.get("KNITAI_DAT_CODES_PATH", DEFAULT_PATH))
    data = json.loads(p.read_text(encoding="utf-8"))
    ops = data.get("operations", {})
    bad = {k: v for k, v in ops.items() if not isinstance(v, int) or not 0 <= v <= 255}
    if bad:
        raise ValueError(f"Mã màu ngoài 0..255: {bad}")
    return data


def operation_code(name: str) -> int:
    ops = load_dat_codes()["operations"]
    if name not in ops:
        raise KeyError(f"Không có lệnh mũi '{name}' trong bảng .dat")
    return ops[name]


def is_verified() -> bool:
    return bool(load_dat_codes().get("verified_with_workshop"))
