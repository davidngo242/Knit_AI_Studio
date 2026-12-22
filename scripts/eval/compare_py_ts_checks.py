"""Compare Python (backend/engine) and TypeScript (frontend/src/lib/knit) check outputs on tests/shared/knit_check_cases.json.

Usage (from repo root):
  backend/.venv/bin/python scripts/eval/compare_py_ts_checks.py
"""

from __future__ import annotations

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BACKEND_DIR = ROOT / "backend"
FRONTEND_DIR = ROOT / "frontend"
SHARED_CASES = ROOT / "tests" / "shared" / "knit_check_cases.json"

sys.path.insert(0, str(BACKEND_DIR))

import numpy as np  # noqa: E402
from app.config import load_machines  # noqa: E402
from engine.float_check import find_floats  # noqa: E402
from engine.locate import CheckLimits, check_grid  # noqa: E402


TS_RUNNER = r"""
import fs from "node:fs";
import { checkGrid } from "./src/lib/knit/checks.ts";
import { FALLBACK_GAUGES } from "./src/lib/knit/constants.ts";
import { computeGrid, hex2, stitchBase } from "./src/lib/knit/engine.ts";

const data = JSON.parse(fs.readFileSync(process.argv[1], "utf8"));
const PAL = ["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f", "#2f6b3a", "#9b7fcf"];
const out = {};

for (const tc of data.cases) {
  const G = FALLBACK_GAUGES[tc.gauge];
  const H = tc.grid.length;
  const W = H > 0 ? tc.grid[0].length : 0;
  const maxVal = tc.grid.flat().reduce((a, b) => (b > a ? b : a), 0);
  const pal = Array.from({ length: Math.max(2, maxVal + 1) }, (_, i) => PAL[i % PAL.length]);
  const mask = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => tc.grid[r][c] >= 0));
  const base = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => Math.max(0, tc.grid[r][c])));
  const P = {
    name: tc.id, customer: "", gauge: tc.gauge, piece: "free", wcm: 10, hcm: 10, W, H,
    base, rgb: pal.map(hex2), pal, names: pal.map((_, i) => `C${i}`), mask,
    sbase: stitchBase({ H, W, rib: "edge", ribN: 2, mask }), rib: "edge", ribN: 2,
    inside: mask.flat().filter(Boolean).length, origin: "compare",
  };
  const set = { colors: pal.length, clean: 0, fl: G.fl, ratio: 1, back: tc.back_style };
  const g = computeGrid(P, set, [], []);
  const issues = checkGrid(P, g, set, G, false, 0);
  out[tc.id] = {
    maxc: g.maxc,
    floats: g.list.map(([row, start, end]) => ({ row, start, length: end - start + 1 })),
    float_level: issues.find((i) => i.kind === "float")?.l ?? null,
    row_colors_level: issues.find((i) => i.t === "Số màu mỗi hàng")?.l ?? null,
    has_blocking_err: issues.some((i) => i.l === "err"),
    small_cluster: issues.some((i) => i.kind === "small_cluster"),
    first_float_needle_1based: issues.find((i) => i.kind === "float")?.params?.needle ?? null,
  };
}
console.log(JSON.stringify(out));
"""


def run_ts() -> dict:
    proc = subprocess.run(
        ["node", "--import", "./tests/register.mjs", "--input-type=module", "-e", TS_RUNNER, str(SHARED_CASES)],
        cwd=FRONTEND_DIR,
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(proc.stdout)


def main() -> int:
    data = json.loads(SHARED_CASES.read_text(encoding="utf-8"))
    ts_results = run_ts()
    machines = load_machines()

    matches = 0
    diverges = 0
    print("| Case | Gauge / Back | Py maxc | TS maxc | Py floats | TS floats | Py block | TS block | Status |")
    print("|---|---|---:|---:|---|---|---|---|---|")
    for tc in data["cases"]:
        cid = tc["id"]
        preset = machines.get(tc["gauge"])
        lim = CheckLimits.from_preset(preset, tc["back_style"], check_width=True)  # TS always checks bed width
        raw = tc["grid"]
        grid = np.empty((0, 0), dtype=int) if not raw else np.array(raw, dtype=int)
        py_floats = [
            {"row": f.row, "start": f.start, "length": f.length}
            for f in (find_floats(grid, lim.max_float) if lim.check_float else [])
        ]
        py_issues = check_grid(grid, lim)
        py_maxc = max((len(np.unique(r[r >= 0])) for r in grid), default=0)
        py_block = any(i.severity == "error" for i in py_issues)
        py_issue_codes = sorted({f"{i.code}:{i.severity}" for i in py_issues})
        py_small = any(i.code == "SMALL_CLUSTER" for i in py_issues)

        ts = ts_results[cid]
        ts_floats = ts["floats"]
        ts_maxc = ts["maxc"]
        ts_block = ts["has_blocking_err"]

        same = (
            py_maxc == ts_maxc
            and py_floats == ts_floats
            and py_block == ts_block
            and py_small == ts["small_cluster"]
            and not tc.get("divergence")
        )
        if same:
            matches += 1
            status = "MATCH"
        else:
            diverges += 1
            div = tc.get("divergence") or {}
            issue = div.get("issue", "")
            kind = div.get("kind", "unmarked")
            status = f"DIVERGE ({issue}: {kind})" if issue else f"DIVERGE ({kind})"

        print(
            f"| `{cid}` | {tc['gauge']} / {tc['back_style']} | {py_maxc} | {ts_maxc} | "
            f"{len(py_floats)} {py_issue_codes} | {len(ts_floats)} (float={ts['float_level']}, col={ts['row_colors_level']}, "
            f"small={ts['small_cluster']}) | "
            f"{py_block} | {ts_block} | {status} |"
        )
    print(f"\nSummary: {matches} match, {diverges} diverge out of {len(data['cases'])} cases.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
