"""Shared JSON test suite runner for Python engine parity against TypeScript."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import pytest

from app.config import load_machines
from engine.float_check import find_floats
from engine.locate import CheckLimits, check_grid

SHARED_CASES_PATH = Path(__file__).resolve().parents[2] / "tests" / "shared" / "knit_check_cases.json"
SHARED_CASES = json.loads(SHARED_CASES_PATH.read_text(encoding="utf-8"))["cases"]

XFAIL_CASES = {
    "shaped_mask_minus_one_gap_7g": "AG-002: Python find_floats/locate treat -1 outside-shape mask as a real yarn colour",
}


def _params():
    out = []
    for case in SHARED_CASES:
        reason = XFAIL_CASES.get(case["id"])
        marks = [pytest.mark.xfail(strict=True, reason=reason)] if reason else []
        out.append(pytest.param(case, id=case["id"], marks=marks))
    return out


@pytest.mark.parametrize("case", _params())
def test_shared_knit_check_case_python(case):
    preset = load_machines().get(case["gauge"])
    assert preset is not None
    limits = CheckLimits.from_preset(preset, back_style=case["back_style"])

    raw_grid = case["grid"]
    grid = np.empty((0, 0), dtype=int) if len(raw_grid) == 0 else np.array(raw_grid, dtype=int)

    floats = find_floats(grid, limits.max_float) if limits.check_float else []
    issues = check_grid(grid, limits)
    expected = case["expected"]

    actual_max_colors = max((len(np.unique(row)) for row in grid), default=0)
    assert actual_max_colors == expected["max_colors_per_row"]

    actual_spans = [{"row": f.row, "start": f.start, "length": f.length} for f in floats]
    assert actual_spans == expected["float_spans"]
    assert any(i.code == "FLOAT" for i in issues) is expected["has_float_issue"]

    row_color_errors = [i for i in issues if i.code == "ROW_COLORS" and i.severity == "error"]
    assert bool(row_color_errors) is expected["exceeds_hard_color_limit"]
