import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkGrid, rowNo } from "@/lib/knit/checks";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid, denoise, hex2, stitchBase } from "@/lib/knit/engine";
import type { BackStyle, GaugeId, Project, RGB, Settings } from "@/lib/knit/types";

interface FloatSpan {
  row: number;
  start: number;
  length: number;
}

interface SharedCase {
  id: string;
  description: string;
  gauge: GaugeId;
  back_style: BackStyle;
  grid: number[][];
  expected: {
    max_colors_per_row: number;
    float_spans: FloatSpan[];
    has_float_issue: boolean;
    exceeds_hard_color_limit: boolean;
    has_small_cluster: boolean;
    bed_width_error?: boolean;
    float_error?: boolean;
  };
  divergence?: {
    issue?: string;
    kind: string;
    python_behavior: string;
    ts_behavior: string;
  };
}

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const SHARED_PATH = path.resolve(THIS_DIR, "../../tests/shared/knit_check_cases.json");
const SHARED_DATA = JSON.parse(fs.readFileSync(SHARED_PATH, "utf8")) as { cases: SharedCase[] };
interface DenoiseCase {
  id: string;
  description: string;
  min_cluster: number;
  grid: number[][];
  expected_grid: number[][];
}
const DENOISE_DATA = JSON.parse(
  fs.readFileSync(path.resolve(THIS_DIR, "../../tests/shared/denoise_cases.json"), "utf8"),
) as { cases: DenoiseCase[] };

const PALETTE = ["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f", "#2f6b3a", "#9b7fcf"];

function projectFromGrid(grid: number[][], gauge: GaugeId): Project {
  const H = grid.length;
  const W = H > 0 ? grid[0].length : 0;
  const maxVal = grid.flat().reduce((a, b) => (b > a ? b : a), 0);
  const pal = Array.from({ length: Math.max(2, maxVal + 1) }, (_, i) => PALETTE[i % PALETTE.length]);
  const rgb: RGB[] = pal.map(hex2);
  const mask = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => grid[r][c] >= 0));
  const base = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => Math.max(0, grid[r][c])));
  return {
    name: "Shared Case",
    customer: "",
    gauge,
    piece: "free",
    wcm: 10,
    hcm: 10,
    W,
    H,
    base,
    rgb,
    pal,
    names: pal.map((_, i) => `C${i}`),
    mask,
    sbase: stitchBase({ H, W, rib: "edge", ribN: 2, mask }),
    rib: "edge",
    ribN: 2,
    inside: mask.flat().filter(Boolean).length,
    origin: "shared-json",
  };
}

const TS_XFAIL_KINDS: Record<string, string> = {
  row_numbering: "xfail AG-006: row numbering differs between Python (0-based top-down) and TS (1-based bottom-up)",
};

for (const tc of SHARED_DATA.cases) {
  test(`shared case [${tc.id}]: ${tc.description}`, () => {
    const G = FALLBACK_GAUGES[tc.gauge];
    const P = projectFromGrid(tc.grid, tc.gauge);
    const set: Settings = {
      colors: P.pal.length,
      clean: 0,
      fl: G.fl,
      ratio: 1,
      back: tc.back_style,
    };
    const g = computeGrid(P, set, [], []);
    const issues = checkGrid(P, g, set, G, false, 0);

    assert.equal(g.maxc, tc.expected.max_colors_per_row);
    const actualSpans: FloatSpan[] = g.list.map(([row, start, end]) => ({
      row,
      start,
      length: end - start + 1,
    }));

    assert.deepEqual(actualSpans, tc.expected.float_spans);

    const floatIssue = issues.find((i) => i.kind === "float");
    assert.equal(Boolean(floatIssue), tc.expected.has_float_issue);
    if (tc.id === "unsorted_color_float_order_7g") {
      assert.equal(floatIssue?.params?.needle, 2);
    }

    const rowColorErr = issues.find((i) => i.kind === "row_colors" && i.l === "err");
    assert.equal(Boolean(rowColorErr), tc.expected.exceeds_hard_color_limit);
    if (tc.id === "row_colors_4_soft_vs_hard_12g") {
      assert.equal(issues.find((i) => i.t === "Số màu mỗi hàng")?.l, "warn");
    }

    // AG-011: same small-cluster and bed-width rules as backend/engine/locate.py
    assert.equal(issues.some((i) => i.kind === "small_cluster"), tc.expected.has_small_cluster);
    assert.equal(issues.some((i) => i.kind === "bed_width" && i.l === "err"), tc.expected.bed_width_error ?? false);

    // Explicitly assert known remaining Python-vs-TS divergence behaviors on the TS side
    if ("float_error" in tc.expected) {
      assert.equal(floatIssue?.l === "err", tc.expected.float_error);
    }
    // AG-008: TS blocks empty grids like the API (422), unlike the bare Python engine
    if (tc.divergence?.kind === "api_vs_engine_empty") {
      assert.ok(issues.some((i) => i.l === "err"), "Empty grid should fail validation");
    }
    if (tc.divergence?.kind === "row_numbering") {
      assert.equal(floatIssue?.params?.row, rowNo(P, 1));
    }
  });

  const kind = tc.divergence?.kind ?? "";
  const todoReason = TS_XFAIL_KINDS[kind];
  if (todoReason) {
    test(`shared case parity target [${tc.id}]: ${tc.description}`, { todo: todoReason }, () => {
      const G = FALLBACK_GAUGES[tc.gauge];
      const P = projectFromGrid(tc.grid, tc.gauge);
      const set: Settings = {
        colors: P.pal.length,
        clean: 0,
        fl: G.fl,
        ratio: 1,
        back: tc.back_style,
      };
      const g = computeGrid(P, set, [], []);
      const issues = checkGrid(P, g, set, G, false, 0);
      const actualSpans: FloatSpan[] = g.list.map(([row, start, end]) => ({
        row,
        start,
        length: end - start + 1,
      }));
      assert.deepEqual(actualSpans, tc.expected.float_spans);

      if (kind === "api_vs_engine_empty") {
        assert.ok(issues.some((i) => i.l === "err"), "Empty grid should fail validation");
      }
    });
  }
}

// AG-011: the TS denoise must give the same grid as backend/engine/denoise.remove_small_clusters
for (const dc of DENOISE_DATA.cases) {
  test(`shared denoise case [${dc.id}]: ${dc.description}`, () => {
    const m = dc.grid.map((r) => r.slice());
    const H = m.length, W = H > 0 ? m[0].length : 0;
    denoise(m, W, H, dc.min_cluster);
    assert.deepEqual(m, dc.expected_grid);
  });
}
