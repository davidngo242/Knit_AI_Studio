/* Thước ở Studio: chỗ đo, bắt dính, đổi mũi ra cm, và mật độ thật chỉ ghi cho mảnh cùng kiểu dệt. */
import assert from "node:assert/strict";
import test from "node:test";
import type { RealMeasure } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid } from "@/lib/knit/engine";
import { withReal } from "@/lib/knit/pieceShape";
import { dense, densityOf } from "@/lib/knit/pins";
import { cm1, figureBox, gapsOf, knitOf, lastReal, measure, offBy, pieceSpans, snapPoint, straighten } from "@/lib/knit/ruler";
import type { KitPart, Project, Settings } from "@/lib/knit/types";

const W = 40, H = 30, RIB = 6;
/** Thân: hẹp 4 kim mỗi bên ở 8 hàng trên, khuyết cổ 10 kim ở 3 hàng đầu, bo gấu 6 hàng. */
const mask = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => !(r < 8 && (c < 4 || c >= W - 4)) && !(r < 3 && c >= 15 && c < 25)));
const P = {
  name: "Thử", customer: "", gauge: "12G", piece: "front", W, H, mask, rib: "hem", ribN: RIB, wcm: 0, hcm: 0, pal: ["#fff", "#000"], names: ["a", "b"], rgb: [[255, 255, 255], [0, 0, 0]],
  base: mask.map((row) => row.map((on) => (on ? 0 : -1))), sbase: mask.map((row) => row.map(() => 1)), inside: mask.flat().filter(Boolean).length, origin: "",
  motifs: [{ id: "m", name: "ô", cells: [[0, 1, 1], [0, 1, 1]], colors: [0, 1], w: 3, h: 2, r: 12, c: 9, rep: "one", gx: 0, gy: 0 }],
} as unknown as Project;
const set: Settings = { colors: 2, clean: 0, fl: 6, ratio: 70 }, g = computeGrid(P, set, [], []);

test("Cả mảnh: rộng nhất và cao nhất, không tính bo gấu", () => {
  const s = pieceSpans(P);
  assert.deepEqual([s.needles, s.rows], [40, H - RIB]);
  assert.ok(s.w.a[1] >= 8 && s.w.a[1] < H - RIB);
  assert.ok(mask[0][Math.floor(s.h.a[0])]);
  const band = pieceSpans({ ...P, rib: "full", ribN: H, mask: mask.map((r) => r.map(() => true)) });
  assert.deepEqual([band.needles, band.rows], [W, H]);
});

test("Đoạn đo ra cm, số kim, số hàng", () => {
  const d = { wales: 50, courses: 80 };
  assert.deepEqual(measure({ a: [0, 4], b: [40, 4] }, d), { cm: 8, needles: 40, rows: 0 });
  assert.equal(measure({ a: [0, 0], b: [15, 32] }, d).cm, 5);
});

test("Bấm hoa văn: khung sát mũi thấy được, bốn khoảng tới mép cộng lại đủ bề mảnh", () => {
  const b = figureBox(P, g, 12, 10, 0)!;
  assert.deepEqual(b, { x0: 10, y0: 12, x1: 12, y1: 14 });
  assert.deepEqual(figureBox(P, g, 12, 9, 0), b, "chỗ trống trong khung hoa văn");
  assert.equal(figureBox(P, g, 20, 30, 0), null);
  const n = gapsOf(P, b).map((s) => Math.abs(s.b[0] - s.a[0]) + Math.abs(s.b[1] - s.a[1]));
  assert.equal(n[0] + 2 + n[1], W);
  assert.equal(n[2] + 2 + n[3], H);
});

test("Bắt dính mép mảnh, mép hoa văn, mép bo; kéo gần thẳng thì giữ thẳng", () => {
  assert.deepEqual(snapPoint(P, [1.4, 20.4], [2, 0.3]), [0, 20]);
  assert.deepEqual(snapPoint(P, [8.2, 23.2], [1.5, 1.5]), [9, H - RIB]);
  assert.deepEqual(snapPoint(P, [-5, 99], [1, 1]), [0, H]);
  assert.deepEqual(straighten([0, 10], [30, 11], [5, 4]), [30, 10]);
  assert.deepEqual(straighten([0, 0], [20, 20], [5, 4]), [20, 20]);
});

test("Số đo thật: đúng loại mới lấy, lần mới nhất trước", () => {
  const r = (id: string, knit: string, state = "washed") => ({ id, gauge: "12G", knit, state }) as RealMeasure;
  const rows = [r("3", "rib"), r("2", "plain", "raw"), r("1", "plain"), r("0", "plain")];
  assert.equal(lastReal(rows, "12G", "plain", "washed")?.id, "1");
  assert.equal(lastReal(rows, "7G", "plain", "washed"), null);
  assert.equal(knitOf(P, g), "color");
  assert.equal(knitOf({ rib: "full", ribN: H, H }, g), "rib");
  assert.equal(knitOf({ rib: "hem", ribN: H, H }, g), "rib"); // bo cổ mở từ Áo 3D
  assert.equal(offBy(36, 40), -10);
  assert.equal(cm1(8.04), 8);
});

test("Tính lại theo số thật: bo với bo, thân với thân; cỡ kim khác để nguyên", () => {
  const part = (id: string, piece: string, gauge = "12G") => ({ id, n: id, piece, gauge, reqs: [0, 1].map((i) => ({ id: `${id}.${i}`, kind: piece === "polo" ? "band" : id, preset_id: gauge })) }) as unknown as KitPart;
  const parts = [part("front", "front"), part("back", "back"), part("neck", "polo"), part("cuff7", "cuff", "7G")], real = { wales: 60, courses: 70 }, old = { wales: 47, courses: 67 };
  const dens = (l: KitPart[]) => l.map((p) => p.reqs.map((r) => r.density));
  assert.deepEqual(dens(withReal(parts, "neck", real, old, false)), [[old, old], [old, old], [real, real], [undefined, undefined]]);
  assert.deepEqual(dens(withReal(parts, "front", real, old, false)), [[real, real], [real, real], [old, old], [undefined, undefined]]);
  // mảnh của áo 3D: mật độ đi theo mẫu, không ghi riêng từng mảnh
  assert.ok(dens(withReal(parts, "front", real, old, true)).flat().every((d) => !d));
  const G = FALLBACK_GAUGES["12G"];
  assert.equal(dense(G), G);
  assert.equal(dense(G, densityOf(G)), G);
  assert.deepEqual(densityOf(dense(G, real)), real);
});
