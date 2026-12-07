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


@pytest.mark.parametrize("case", SHARED_CASES, ids=[c["id"] for c in SHARED_CASES])
def test_shared_knit_check_case_python(case):
    preset = load_machines().get(case["gauge"])
    assert preset is not None
    limits = CheckLimits.from_preset(preset, back_style=case["back_style"])

    raw_grid = case["grid"]
    grid = np.empty((0, 0), dtype=int) if len(raw_grid) == 0 else np.array(raw_grid, dtype=int)

    floats = find_floats(grid, limits.max_float) if limits.check_float else []
    issues = check_grid(grid, limits)

    div_kind = (case.get("divergence") or {}).get("kind")
    expected = case["expected"]

    if div_kind == "outside_mask_minus_one":
        # Documented divergence: Python treats -1 as a colour index instead of masking it out.
        assert max((len(np.unique(row)) for row in grid), default=0) == 3
        assert any(f.color == 0 and f.length == 6 for f in floats)
        return

    actual_max_colors = max((len(np.unique(row)) for row in grid), default=0)
    assert actual_max_colors == expected["max_colors_per_row"]

    actual_spans = [{"row": f.row, "start": f.start, "length": f.length} for f in floats]
    assert actual_spans == expected["float_spans"]
    assert any(i.code == "FLOAT" for i in issues) is expected["has_float_issue"]

    row_color_errors = [i for i in issues if i.code == "ROW_COLORS" and i.severity == "error"]
    assert bool(row_color_errors) is expected["exceeds_hard_color_limit"]

    # Check documented divergences on Python's side explicitly
    if div_kind == "small_cluster_check":
        assert any(i.code == "SMALL_CLUSTER" for i in issues)
    elif div_kind == "float_hard_severity":
        assert any(i.code == "FLOAT" and i.severity == "error" for i in issues)
    elif div_kind == "row_colors_soft_limit":
        assert any(i.code == "ROW_COLORS" and i.severity == "verify" for i in issues)
    elif div_kind == "row_numbering_and_hard_severity":
        float_issues = [i for i in issues if i.code == "FLOAT"]
        assert [(i.row, i.severity) for i in float_issues] == [(2, "error"), (1, "verify")]
    elif div_kind == "float_sort_order":
        assert [f.start for f in floats] == [1, 8]
