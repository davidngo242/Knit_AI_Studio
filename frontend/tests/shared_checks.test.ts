import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { checkGrid, rowNo } from "@/lib/knit/checks";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid, hex2, stitchBase } from "@/lib/knit/engine";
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
  api_vs_engine_empty: "xfail AG-008: empty 0x0 grid passes all checks as ok on TS",
  float_hard_severity: "xfail AG-003: float > hard limit stays warn instead of err on TS",
  row_numbering_and_hard_severity: "xfail AG-003/AG-006: float > hard limit stays warn on TS",
  row_colors_soft_limit: "xfail AG-004: 4 colors in row passes ok instead of warning on TS",
  float_sort_order: "xfail AG-005: g.list is ordered by colour key rather than (row, start)",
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

    if (tc.divergence?.kind === "float_sort_order") {
      // Documented TS divergence: computeGrid iterates colour keys (0 before 1), so start=8 precedes start=1
      assert.deepEqual(
        actualSpans.map((s) => s.start),
        [8, 1],
      );
      const floatIssue = issues.find((i) => i.kind === "float");
      assert.equal(floatIssue?.params?.needle, 9);
    } else {
      assert.deepEqual(actualSpans, tc.expected.float_spans);
    }

    const floatIssue = issues.find((i) => i.kind === "float");
    assert.equal(Boolean(floatIssue), tc.expected.has_float_issue);

    const rowColorErr = issues.find((i) => i.kind === "row_colors" && i.l === "err");
    assert.equal(Boolean(rowColorErr), tc.expected.exceeds_hard_color_limit);

    // Explicitly assert known Python-vs-TS divergence behaviors on the TS side
    if (tc.divergence?.kind === "float_hard_severity") {
      assert.equal(floatIssue?.l, "warn");
    } else if (tc.divergence?.kind === "row_colors_soft_limit") {
      assert.equal(issues.find((i) => i.t === "Số màu mỗi hàng")?.l, "ok");
    } else if (tc.divergence?.kind === "row_numbering_and_hard_severity") {
      assert.equal(floatIssue?.l, "warn");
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

      const floatIssue = issues.find((i) => i.kind === "float");
      if (kind === "api_vs_engine_empty") {
        assert.ok(issues.some((i) => i.l === "err"), "Empty grid should fail validation");
      } else if (kind === "float_hard_severity" || kind === "row_numbering_and_hard_severity") {
        assert.equal(floatIssue?.l, "err", "Float above hard range should emit blocking err");
      } else if (kind === "row_colors_soft_limit") {
        assert.notEqual(issues.find((i) => i.t === "Số màu mỗi hàng")?.l, "ok", "4 colors > soft limit 3 should warn");
      }
    });
  }
}
