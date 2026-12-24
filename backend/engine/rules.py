"""One set of check rules, three levels (spec A5 23/12): ``error`` red, must be fixed; ``warning`` yellow, fix or sign;
``info`` for information. Levels and limits live in ``presets/check_rules.json``; every checker asks here.

A yellow finding is signed by its :func:`finding_key`, which changes with the counts and sizes in the finding: a
signature stops counting when the drawing changes the finding.
"""

from __future__ import annotations

import hashlib
import json
from collections.abc import Iterable
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from typing import Literal

Level = Literal["error", "warning", "info"]
ERROR, WARNING, INFO = "error", "warning", "info"
LEVELS = (ERROR, WARNING, INFO)
LABEL = {ERROR: "Đỏ", WARNING: "Vàng", INFO: "Tin"}
PATH = Path(__file__).resolve().parents[2] / "presets" / "check_rules.json"


@cache
def _table() -> dict:
    return json.loads(PATH.read_text(encoding="utf-8"))


def level(rule: str) -> Level:
    """Level of a rule; an unknown rule is a mistake in the code, not a pass."""
    return _table()["levels"][rule]


def version() -> str:
    """Name of this rule set, written into the program (``pins.rules``)."""
    return _table()["version"]


@cache
def stitch_codes() -> frozenset[int]:
    """Codes that have a name in the code table of the app."""
    return frozenset(_table()["stitch_codes"]["value"])


def open_gap() -> int:
    """Needles one yarn may cross where nothing is knitted."""
    return int(_table()["open_gap_needles"]["value"])


def carrier_drag() -> tuple[int, int]:
    """Needles from which a crossing is reported as a carrier drag (K11), and from which as a long one."""
    t = _table()["carrier_drag_needles"]
    return int(t["value"]), int(t["long"])


def narrowing() -> tuple[int, int, int]:
    """Rows wanted between two decreases of an edge, the most needles of one decrease, and the needles from which a step
    is a bind-off."""
    t = _table()["narrowing"]
    return int(t["min_rows"]), int(t["max_needles"]), int(t["bindoff_needles"])


def finding_key(rule: str, message: str, piece: int | None = None) -> str:
    """Name of one yellow finding. The message holds its counts and sizes, so any change gives another key."""
    return f"{rule}-{hashlib.sha1(f'{piece}|{message}'.encode()).hexdigest()[:10]}"


@dataclass(frozen=True)
class Sign:
    """Who accepts the yellow findings, why, and which ones they saw."""

    name: str
    reason: str
    keys: frozenset[str]

    @property
    def valid(self) -> bool:
        return bool(self.name.strip() and self.reason.strip())


def unsigned(keys: Iterable[str], sign: Sign | None) -> list[str]:
    """Yellow keys that nobody accepted."""
    return [k for k in keys if sign is None or not sign.valid or k not in sign.keys]
