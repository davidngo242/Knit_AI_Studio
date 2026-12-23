import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { toGauge, type MachinePreset } from "@/lib/api";
import { translate } from "@/lib/i18n";
import { checkGrid, rowNo } from "@/lib/knit/checks";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { autoTuck, computeGrid, hex2, stitchBase } from "@/lib/knit/engine";
import type { BackStyle, Edit, GaugeId, GridResult, PieceId, Project, RGB, Settings } from "@/lib/knit/types";

const SAMPLE_HEX = ["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f", "#2f6b3a", "#9b7fcf"];
const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const MACHINES_JSON = JSON.parse(
  fs.readFileSync(path.resolve(THIS_DIR, "../../presets/machines.json"), "utf8"),
) as { presets: (MachinePreset & { float_limits?: Record<string, { value: number; range: [number, number] }> })[] };

function makeProject(
  grid: number[][],
  opts: {
    gauge?: GaugeId;
    piece?: PieceId;
    W?: number;
    H?: number;
    sbase?: number[][];
    rib?: "hem" | "edge";
    ribN?: number;
    paletteSize?: number;
  } = {},
): Project {
  const gauge = opts.gauge ?? "7G";
  const piece = opts.piece ?? "free";
  const H = opts.H ?? grid.length;
  const W = opts.W ?? (H > 0 ? grid[0].length : 0);
  const maxVal = grid.flat().reduce((a, b) => (b > a ? b : a), 0);
  const palLen = Math.max(2, opts.paletteSize ?? maxVal + 1);
  const pal = Array.from({ length: palLen }, (_, i) => SAMPLE_HEX[i % SAMPLE_HEX.length]);
  const rgb: RGB[] = pal.map(hex2);
  const mask = Array.from({ length: H }, (_, r) =>
    Array.from({ length: W }, (_, c) => (grid[r]?.[c] ?? 0) >= 0),
  );
  const base = Array.from({ length: H }, (_, r) =>
    Array.from({ length: W }, (_, c) => Math.max(0, grid[r]?.[c] ?? 0)),
  );
  const rib = opts.rib ?? "edge";
  const ribN = opts.ribN ?? 2;
  const sbase = opts.sbase ?? stitchBase({ H, W, rib, ribN, mask });
  return {
    name: "Test Pattern",
    customer: "",
    gauge,
    piece,
    wcm: 10,
    hcm: 10,
    W,
    H,
    base,
    rgb,
    pal,
    names: pal.map((_, i) => `Color ${i}`),
    mask,
    sbase,
    rib,
    ribN,
    inside: mask.flat().filter(Boolean).length,
    origin: "unit-test",
  };
}

function makeSettings(gauge: GaugeId, overrides: Partial<Settings> = {}): Settings {
  const G = FALLBACK_GAUGES[gauge];
  return {
    colors: 6,
    clean: 0,
    fl: G.fl,
    ratio: 1,
    back: "float",
    ...overrides,
  };
}

const byTitle = (issues: ReturnType<typeof checkGrid>, title: string) =>
  issues.find((item) => item.t === title);

test("empty grids (0x0, 0x2, 2x0) do not throw and are blocked as err (AG-008)", () => {
  const G = FALLBACK_GAUGES["7G"];
  for (const [grid, W, H] of [
    [[], 0, 0],
    [[[], []], 0, 2],
    [[], 2, 0],
  ] as [number[][], number, number][]) {
    const P = makeProject(grid, { gauge: "7G", W, H });
    const set = makeSettings("7G");
    const g = computeGrid(P, set, [], []);
    assert.equal(g.maxc, 0);
    assert.deepEqual(g.list, []);
    assert.deepEqual(g.adj, []);
    assert.equal(g.ribBad, 0);

    const issues = checkGrid(P, g, set, G, false, 0);
    const bed = byTitle(issues, "Khổ lưới với máy");
    assert.equal(bed?.l, "err");
    assert.equal(bed?.d, `Lưới rỗng (${W} kim × ${H} hàng), không có mũi nào để dệt.`);
    assert.equal(byTitle(issues, "Số màu mỗi hàng")?.l, "ok");
    assert.equal(byTitle(issues, "Bo 1×1")?.l, "ok");
    assert.equal(byTitle(issues, "Sợi dài mặt sau")?.l, "ok");
    assert.equal(byTitle(issues, "Định dạng BMP với phần mềm máy")?.l, "info");
    const en = checkGrid(P, g, set, G, false, 0, (vi, vars) => translate("en", vi, vars));
    assert.equal(en[0].d, `Empty grid (${W} needles × ${H} rows), there are no stitches to knit.`);
  }
});

for (const gauge of ["7G", "12G"] as GaugeId[]) {
  test(`single stitch (1x1) on ${gauge}: clean when knit stitch=1, rib warning when stitch=2`, () => {
    const G = FALLBACK_GAUGES[gauge];
    const P = makeProject([[0]], { gauge });
    const set = makeSettings(gauge);
    assert.equal(rowNo(P, 0), 1);

    const cleanGrid = computeGrid(P, set, [], []);
    assert.equal(cleanGrid.maxc, 1);
    assert.equal(cleanGrid.list.length, 0);
    assert.equal(cleanGrid.ribBad, 0);
    const cleanIssues = checkGrid(P, cleanGrid, set, G, false, 0);
    assert.equal(byTitle(cleanIssues, "Khổ lưới với máy")?.l, "ok");
    assert.equal(byTitle(cleanIssues, "Số màu mỗi hàng")?.l, "ok");
    assert.equal(byTitle(cleanIssues, "Bo 1×1")?.l, "ok");
    assert.equal(byTitle(cleanIssues, "Sợi dài mặt sau")?.l, "ok");

    // On row 0, col 0 (even col), rib expects stitch code 1; stitch code 2 causes ribBad=1
    const badRibGrid = computeGrid(P, set, [], [[0, 0, 2]]);
    assert.equal(badRibGrid.ribBad, 1);
    const ribIssues = checkGrid(P, badRibGrid, set, G, false, 0);
    const ribIssue = byTitle(ribIssues, "Bo 1×1");
    assert.equal(ribIssue?.l, "warn");
    assert.equal(ribIssue?.kind, "rib");
    assert.equal(ribIssue?.params?.count, 1);
  });
}

test("7G float boundaries: exact threshold 4 (ok), 5 (warn), 6 (err > hard range)", () => {
  const G = FALLBACK_GAUGES["7G"];
  const set = makeSettings("7G");

  const exact4 = makeProject([[0, 1, 1, 1, 1, 0]], { gauge: "7G" });
  const g4 = computeGrid(exact4, set, [], []);
  assert.deepEqual(g4.list, []);
  assert.equal(byTitle(checkGrid(exact4, g4, set, G, false, 0), "Sợi dài mặt sau")?.l, "ok");

  const over5 = makeProject([[0, 1, 1, 1, 1, 1, 0]], { gauge: "7G" });
  const g5 = computeGrid(over5, set, [], []);
  assert.deepEqual(g5.list, [[0, 1, 5]]);
  const iss5 = byTitle(checkGrid(over5, g5, set, G, false, 0), "Sợi dài mặt sau");
  assert.equal(iss5?.l, "warn");
  assert.equal(iss5?.act, "apply");
  assert.equal(iss5?.kind, "float");
  assert.deepEqual(iss5?.params, { count: 1, limit: 4, value: 5, row: 1, needle: 2 });

  // AG-003: floats above the hard range G.flRange[1] (5) are blocking, like locate.py
  const over6 = makeProject([[0, 1, 1, 1, 1, 1, 1, 0]], { gauge: "7G" });
  const g6 = computeGrid(over6, set, [], []);
  assert.deepEqual(g6.list, [[0, 1, 6]]);
  const iss6 = byTitle(checkGrid(over6, g6, set, G, false, 0), "Sợi dài mặt sau");
  assert.equal(iss6?.l, "err");
  assert.equal(iss6?.params?.value, 6);
});

test("12G float boundaries: exact threshold 6 (ok), 7 (warn), 8 (err > hard range)", () => {
  const G = FALLBACK_GAUGES["12G"];
  const set = makeSettings("12G");

  const exact6 = makeProject([[0, 1, 1, 1, 1, 1, 1, 0]], { gauge: "12G" });
  const g6 = computeGrid(exact6, set, [], []);
  assert.deepEqual(g6.list, []);
  assert.equal(byTitle(checkGrid(exact6, g6, set, G, false, 0), "Sợi dài mặt sau")?.l, "ok");

  const over7 = makeProject([[0, 1, 1, 1, 1, 1, 1, 1, 0]], { gauge: "12G" });
  const g7 = computeGrid(over7, set, [], []);
  assert.deepEqual(g7.list, [[0, 1, 7]]);
  const iss7 = byTitle(checkGrid(over7, g7, set, G, false, 0), "Sợi dài mặt sau");
  assert.equal(iss7?.l, "warn");
  assert.deepEqual(iss7?.params, { count: 1, limit: 6, value: 7, row: 1, needle: 2 });

  const over8 = makeProject([[0, 1, 1, 1, 1, 1, 1, 1, 1, 0]], { gauge: "12G" });
  const g8 = computeGrid(over8, set, [], []);
  assert.deepEqual(g8.list, [[0, 1, 8]]);
  assert.equal(byTitle(checkGrid(over8, g8, set, G, false, 0), "Sợi dài mặt sau")?.l, "err");
});

test("back styles: bag suppresses floats in computeGrid, birdseye/ladder still check floats", () => {
  const G = FALLBACK_GAUGES["7G"];
  const P = makeProject([[0, 1, 1, 1, 1, 1, 1, 0]], { gauge: "7G" });

  for (const back of ["float", "birdseye", "ladder"] as BackStyle[]) {
    const set = makeSettings("7G", { back });
    const g = computeGrid(P, set, [], []);
    assert.equal(g.list.length, 1);
    assert.equal(byTitle(checkGrid(P, g, set, G, false, 0), "Sợi dài mặt sau")?.l, "err"); // length 6 > hard 5
  }

  const bagSet = makeSettings("7G", { back: "bag" });
  const gBag = computeGrid(P, bagSet, [], []);
  assert.deepEqual(gBag.list, []);
  const bagIssue = byTitle(checkGrid(P, gBag, bagSet, G, false, 0), "Sợi dài mặt sau");
  assert.equal(bagIssue?.l, "ok");
  assert.equal(bagIssue?.d, "Mặt sau bag đặc, không kiểm sợi dài mặt sau.");

  // AG-008: a non-empty g.list passed with back="bag" is still not float-checked
  const prePopulated: GridResult = { ...gBag, list: [[0, 1, 6]] };
  const bagConflict = byTitle(checkGrid(P, prePopulated, bagSet, G, false, 0), "Sợi dài mặt sau");
  assert.equal(bagConflict?.l, "ok");
  assert.equal(bagConflict?.d, "Mặt sau bag đặc, không kiểm sợi dài mặt sau.");
});

test("tuck stitches split floats; adjacent tucks (11/12) emit blocking error", () => {
  const G = FALLBACK_GAUGES["7G"];
  const P = makeProject([[0, 1, 1, 1, 1, 1, 1, 0]], { gauge: "7G" });
  const set = makeSettings("7G");

  // Single tuck at needle 4 splits 6-stitch gap into gaps of 3 and 2 (both <= 4)
  const split = computeGrid(P, set, [], [[0, 4, 11]]);
  assert.deepEqual(split.list, []);
  assert.deepEqual(split.adj, []);
  assert.equal(byTitle(checkGrid(P, split, set, G, false, 0), "Sợi dài mặt sau")?.l, "ok");

  // autoTuck inserts non-adjacent tuck stitches to clear floats
  const autoEdits = autoTuck(P, set, [], []);
  assert.ok(autoEdits.length >= 1);
  const afterAuto = computeGrid(P, set, [], autoEdits);
  assert.deepEqual(afterAuto.list, []);
  assert.deepEqual(afterAuto.adj, []);

  // Adjacent tucks (11 then 12) trigger err with kind="adjacent_tuck"
  const adjSedits: Edit[] = [
    [0, 3, 11],
    [0, 4, 12],
  ];
  const adjGrid = computeGrid(P, set, [], adjSedits);
  assert.deepEqual(adjGrid.adj, [[0, 4]]);
  const adjIssue = byTitle(checkGrid(P, adjGrid, set, G, false, 0), "Mũi bắt sợi liền nhau");
  assert.equal(adjIssue?.l, "err");
  assert.equal(adjIssue?.act, "adj");
  assert.equal(adjIssue?.kind, "adjacent_tuck");
  assert.deepEqual(adjIssue?.params, { count: 1, row: 1, needle: 5 });
});

test("AG-023: autoTuck catches on the bed that holds the loop, 11 over code 1 and 12 over code 2", () => {
  const rows = Array.from({ length: 12 }, (_, r) => Array.from({ length: 44 }, (_, c) => ((c + r) % 14 < 2 ? 1 : 0)));
  const P = makeProject(rows, { gauge: "12G", rib: "hem", ribN: 6 });
  const set = makeSettings("12G");
  const tucks = autoTuck(P, set, [], []);
  const codes = (from: number, to: number) => [...new Set(tucks.filter(([r]) => r >= from && r < to).map((e) => e[2]))].sort();

  assert.deepEqual(codes(0, 6), [11]); // plain body, every needle knits code 1
  assert.deepEqual(codes(6, 12), [11, 12]); // 1x1 rib, codes 1 and 2 alternate
  for (const [r, c, code] of tucks) assert.equal(code, P.sbase[r][c] === 2 ? 12 : 11, `row ${r}, needle ${c}`);
  const after = computeGrid(P, set, [], tucks);
  assert.deepEqual([after.list, after.adj], [[], []]);
});

test("bed width limits for 7G (336) and 12G (576)", () => {
  for (const [gauge, maxN] of [
    ["7G", 336],
    ["12G", 576],
  ] as [GaugeId, number][]) {
    const G = FALLBACK_GAUGES[gauge];
    const set = makeSettings(gauge);

    const atLimit = makeProject([Array(maxN).fill(0)], { gauge });
    const okBed = byTitle(checkGrid(atLimit, computeGrid(atLimit, set, [], []), set, G, false, 0), "Khổ lưới với máy");
    assert.equal(okBed?.l, "ok");

    const overLimit = makeProject([Array(maxN + 1).fill(0)], { gauge });
    const errBed = byTitle(checkGrid(overLimit, computeGrid(overLimit, set, [], []), set, G, false, 0), "Khổ lưới với máy");
    assert.equal(errBed?.l, "err");
    assert.equal(errBed?.kind, "bed_width");
    assert.deepEqual(errBed?.params, { value: maxN + 1, limit: maxN });
  }
});

test("row colors check warns above G.colorsDefault (3) and flags above G.maxColors (4) as err", () => {
  const G = FALLBACK_GAUGES["12G"];
  const set = makeSettings("12G");

  const p3 = makeProject([[0, 1, 2]], { gauge: "12G", paletteSize: 3 });
  const g3 = computeGrid(p3, set, [], []);
  assert.equal(g3.maxc, 3);
  assert.equal(byTitle(checkGrid(p3, g3, set, G, false, 0), "Số màu mỗi hàng")?.l, "ok");

  const p4 = makeProject([[0, 1, 2, 3]], { gauge: "12G", paletteSize: 4 });
  const g4 = computeGrid(p4, set, [], []);
  assert.equal(g4.maxc, 4);
  const warnCol = byTitle(checkGrid(p4, g4, set, G, false, 0), "Số màu mỗi hàng");
  assert.equal(warnCol?.l, "warn");
  assert.equal(warnCol?.kind, "row_colors");
  assert.deepEqual(warnCol?.params, { value: 4, limit: 3 });
  const enWarn = checkGrid(p4, g4, set, G, false, 0, (vi, vars) => translate("en", vi, vars)).find((i) => i.t === "Colours per row");
  assert.equal(enWarn?.d, "A row uses 4 colours, above the default 3 colours/row (max 4 colours/row).");

  const p5 = makeProject([[0, 1, 2, 3, 4]], { gauge: "12G", paletteSize: 5 });
  const g5 = computeGrid(p5, set, [], []);
  assert.equal(g5.maxc, 5);
  const errCol = byTitle(checkGrid(p5, g5, set, G, false, 0), "Số màu mỗi hàng");
  assert.equal(errCol?.l, "err");
  assert.equal(errCol?.kind, "row_colors");
  assert.deepEqual(errCol?.params, { value: 5, limit: 4 });
});

test("shaped piece, expert manual edits count, and English translation output", () => {
  const G = FALLBACK_GAUGES["7G"];
  const P = makeProject(
    [
      [-1, 0, 1, -1],
      [0, 0, 1, 1],
    ],
    { gauge: "7G", piece: "body" },
  );
  const set = makeSettings("7G");
  const g = computeGrid(P, set, [], []);
  assert.equal(P.inside, 6);

  const viIssues = checkGrid(P, g, set, G, true, 5);
  assert.equal(byTitle(viIssues, "Hình mảnh")?.d, "Đã khoét thân áo cổ tròn: 2 ô ngoài hình mảnh không dệt.");
  assert.equal(byTitle(viIssues, "Sửa tay")?.l, "info");
  assert.equal(byTitle(viIssues, "Sửa tay")?.d, "Đã sửa tay 5 mũi/ô. Engine kiểm lại khi xuất.");

  const enIssues = checkGrid(P, g, set, G, true, 5, (vi, vars) => translate("en", vi, vars));
  assert.equal(enIssues[0].t, "Grid width vs machine");
  assert.ok(enIssues.some((i) => i.t === "Manual edits" && i.d.includes("5 stitches/cells")));
});

// ---- xfail (todo) tests for known AG bugs ----

test(
  "float exceeding hard range (7G gap=6, 12G gap=8) should block export as err",
  () => {
    const g7 = FALLBACK_GAUGES["7G"];
    const p7 = makeProject([[0, 1, 1, 1, 1, 1, 1, 0]], { gauge: "7G" });
    const iss7 = byTitle(checkGrid(p7, computeGrid(p7, makeSettings("7G"), [], []), makeSettings("7G"), g7, false, 0), "Sợi dài mặt sau");
    assert.equal(iss7?.l, "err");

    const g12 = FALLBACK_GAUGES["12G"];
    const p12 = makeProject([[0, 1, 1, 1, 1, 1, 1, 1, 1, 0]], { gauge: "12G" });
    const iss12 = byTitle(checkGrid(p12, computeGrid(p12, makeSettings("12G"), [], []), makeSettings("12G"), g12, false, 0), "Sợi dài mặt sau");
    assert.equal(iss12?.l, "err");
  },
);

test("4 colors in one row (> soft default 3, <= hard 4) should emit warn/info matching backend locate.py", () => {
  const G = FALLBACK_GAUGES["12G"];
  const set = makeSettings("12G");
  const P = makeProject([[0, 1, 2, 3]], { gauge: "12G", paletteSize: 4 });
  const colIssue = byTitle(checkGrid(P, computeGrid(P, set, [], []), set, G, false, 0), "Số màu mỗi hàng");
  assert.notEqual(colIssue?.l, "ok");
  assert.equal(colIssue?.l, "warn");
});

test("computeGrid should sort g.list by (row, start) so checks.ts reports the earliest needle", () => {
  const G = FALLBACK_GAUGES["7G"];
  const set = makeSettings("7G");
  const P = makeProject([[1, 2, 2, 2, 2, 2, 1, 0, 2, 2, 2, 2, 2, 0]], { gauge: "7G" });
  const g = computeGrid(P, set, [], []);
  assert.deepEqual(g.list, [
    [0, 1, 5],
    [0, 8, 12],
  ]);
  assert.equal(byTitle(checkGrid(P, g, set, G, false, 0), "Sợi dài mặt sau")?.params?.needle, 2);
});

test(
  "AG-008: empty grids should not pass all checks as ok, and bag mode should suppress pre-populated float list",
  () => {
    const G = FALLBACK_GAUGES["7G"];
    const emptyP = makeProject([], { gauge: "7G", W: 0, H: 0 });
    const emptySet = makeSettings("7G");
    const emptyRes = computeGrid(emptyP, emptySet, [], []);
    const emptyIssues = checkGrid(emptyP, emptyRes, emptySet, G, false, 0);
    assert.ok(emptyIssues.some((i) => i.l === "err"));

    const pBag = makeProject([[0, 1, 1, 1, 1, 1, 0]], { gauge: "7G" });
    const bagSet = makeSettings("7G", { back: "bag" });
    const prePopulated: GridResult = { ...computeGrid(pBag, bagSet, [], []), list: [[0, 1, 5]] };
    assert.equal(byTitle(checkGrid(pBag, prePopulated, bagSet, G, false, 0), "Sợi dài mặt sau")?.l, "ok");
  },
);

test("toGauge should preserve per-back-style float_limits from MachinePreset", () => {
  const base7g = MACHINES_JSON.presets.find((p) => p.id === "7G")!;
  assert.equal(toGauge(base7g).floatLimits?.birdseye?.value, 4);

  const modified: MachinePreset = {
    ...base7g,
    float_limits: {
      birdseye: { value: 9, range: [6, 12] },
      ladder: { value: 5, range: [4, 7] },
    },
  };
  const gauge = toGauge(modified);
  assert.deepEqual(gauge.floatLimits?.birdseye, { value: 9, range: [6, 12] });
  assert.deepEqual(gauge.floatLimits?.ladder, { value: 5, range: [4, 7] });
});


test("AG-098: control codes on the stitch layer block the export, code 99 only warns", () => {
  const P = makeProject([[0, 0, 0, 0], [0, 0, 0, 0]], { gauge: "12G" }), set = makeSettings("12G"), G = FALLBACK_GAUGES["12G"];
  const check = (sedits: Edit[]) => byTitle(checkGrid(P, computeGrid(P, set, [], sedits), set, G, false, 0), "Mã điều khiển");
  assert.equal(check([]), undefined);
  assert.equal(check([[0, 1, 99]])?.l, "warn");
  const err = check([[0, 1, 99], [1, 2, 243], [1, 3, 231]]);
  assert.equal(err?.l, "err");
  assert.match(err?.d ?? "", /2 ô.*231, 243.*hàng 1, kim 3/);
});
