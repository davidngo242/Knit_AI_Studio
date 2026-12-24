/* Đổi sang cổ khoét sâu mà hình trên ngực bị đường cổ cắt: app phải báo Vàng và dời được hình xuống. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { checkGrid } from "@/lib/knit/checks";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid } from "@/lib/knit/engine";
import { belowNeck, neckCuts, neckCutsOf } from "@/lib/knit/neckCut";
import type { GaugeId, PlacedMotif } from "@/lib/knit/types";
import { inspect, packageOf, pieceDoc } from "@/lib/garment/fabric";
import { BUILTIN, dropBelowNeck, freshGarment, neckLoss, newItem } from "@/lib/garment/garment";
import type { PieceSet } from "@/lib/garment/pieces";
import { programOfGarment } from "@/lib/garment/program";
import { place } from "@/lib/garment/quick";
import type { Garment, GarmentSpec } from "@/lib/garment/types";

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8"));
const FX = read("ao_3d.json") as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const V = (read("ao_3d_neck.json") as { sets: Record<"v", PieceSet> }).sets.v;
const t = (s: string) => s, G = FALLBACK_GAUGES["12G"], spec = FX.specs["12G"];
const chest = (y: number, o = {}): Garment => ({ ...freshGarment(), neck: { kind: "v" }, items: [newItem("tim", { y, ...o })] });
const front = (g: Garment, set = V) => inspect("front", pieceDoc(g, "front", spec, set, G, null, t), G);

test("Cổ tim cắt vào hình giữa ngực: Vàng ở Áo 3D và ở mẫu chuyển sang Studio, gói gửi máy chủ có ghi", () => {
  const g = chest(14), f = front(g), it = f.found.find((i) => i.rule === "neck_cut")!;
  assert.equal(it.l, "warn"); assert.equal(it.act, "neck"); assert.equal(it.at.length, 1);
  assert.equal(neckCutsOf(f.doc.P)[0].stitches, neckLoss(g, V)[0].stitches);
  const p = packageOf(f, g, "", "");
  assert.deepEqual(p.neck_cut, [{ name: "Trái tim", stitches: neckLoss(g, V)[0].stitches }]);
  assert.ok(!p.warnings.join().includes("cổ cắt")); // máy chủ tự ghi lên phiếu, không ghi hai lần
  assert.deepEqual(programOfGarment(g, [f], G).pieces[0].neck_cut, p.neck_cut);
});

test("Bấm dời: hình xuống dưới cổ, hết báo, chỗ ngang và cỡ giữ nguyên", () => {
  const g = chest(14, { x: 2 }), to = dropBelowNeck(g, V);
  assert.equal(neckLoss(to, V).length, 0);
  assert.deepEqual({ ...to.items[0], y: 0 }, { ...g.items[0], y: 0 });
  assert.ok(to.items[0].y > 14 && to.items[0].y < 26, String(to.items[0].y));
  assert.equal(dropBelowNeck(to, V), to);
  const { P } = front(g).doc, moved = { ...P, motifs: belowNeck(P.motifs!, neckCutsOf(P)) }; // cùng nút ở Studio
  assert.equal(neckCutsOf(moved).length, 0);
});

test("Lưới khoét sẵn (7G): nét rơi vào lỗ cổ cũng báo, dù lưới không còn dấu", () => {
  const set = FX.sets["7GM"], g: Garment = { ...chest(3), gauge: "7G", neck: undefined };
  const d = pieceDoc(g, "front", FX.specs["7G"], set, FALLBACK_GAUGES["7G"], null, t);
  assert.ok(d.P.shape!.neck.some(([r, a, b]) => !d.P.mask[r][(a + b) >> 1]));
  assert.ok(checkGrid(d.P, computeGrid(d.P, d.set, d.edits, d.sedits), d.set, FALLBACK_GAUGES["7G"], false, 0).some((i) => i.rule === "neck_cut"));
  assert.equal(neckLoss(dropBelowNeck(g, set), set).length, 0);
});

test("Không báo: áo mặc định, vòng quanh áo, hoa văn lặp, hình máy đặt sẵn dưới từng cổ", () => {
  assert.equal(neckLoss({ ...freshGarment(), neck: { kind: "v" } }, V).length, 0);
  assert.equal(neckLoss(chest(-12, { mode: "band" }), V).length, 0);
  const mo: PlacedMotif = { id: "a", name: "a", cells: [[1]], colors: [0, 1], w: 6, h: 6, r: 2, c: 47, rep: "one", gx: 2, gy: 2 };
  const F = { W: 100, H: 200, ribN: 20, rib: "hem" as const, neck: Array.from({ length: 30 }, (_, r) => [r, 20 + r, 80 - r]), motifs: [mo], gap: 5, ground: 0 };
  assert.equal(neckCuts(F)[0].stitches, 36);
  for (const o of [{ rep: "fill" }, { rep: "row" }, { rep: "orig", inst: [[2, 10], [2, 40], [2, 70]] }, { hidden: true }, { w: 95, c: 2 }, { colors: [0, 0] }] as Partial<PlacedMotif>[])
    assert.equal(neckCuts({ ...F, motifs: [{ ...mo, ...o }] }).length, 0, JSON.stringify(o));
  assert.equal(neckCuts({ ...F, motifs: [{ ...mo, h: 160 }] })[0].down, 0); // cao hơn chỗ trống dưới cổ: không có nút dời
  for (const [kind, set] of [["v", V], ["round", FX.sets["12GM"]], ["round", FX.sets["12GXL"]]] as const) for (const m of BUILTIN) {
    const g = place({ ...freshGarment(), size: set === FX.sets["12GXL"] ? "XL" : "M", neck: kind === "v" ? { kind } : undefined }, m, []);
    assert.deepEqual(neckLoss(g, set), [], kind + m.id);
  }
});
