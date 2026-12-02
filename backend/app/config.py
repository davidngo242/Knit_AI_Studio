"""Đọc cấu hình hồ sơ máy từ presets/machines.json (spec K1).

Đường dẫn mặc định là <repo>/presets/machines.json, có thể đổi bằng biến môi trường
KNITAI_PRESETS_PATH.
"""

from __future__ import annotations

import json
import os
from functools import lru_cache
from pathlib import Path

from app.schemas import MachinesConfig

DEFAULT_PRESETS_PATH = Path(__file__).resolve().parents[2] / "presets" / "machines.json"


def presets_path() -> Path:
    return Path(os.environ.get("KNITAI_PRESETS_PATH", DEFAULT_PRESETS_PATH))


@lru_cache
def load_machines(path: str | None = None) -> MachinesConfig:
    p = Path(path) if path else presets_path()
    with p.open(encoding="utf-8") as f:
        return MachinesConfig.model_validate(json.load(f))
