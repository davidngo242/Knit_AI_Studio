/* Bo rời, nẹp dệt 1×1 cả dải; mỗi áo một kiểu bo; dài bo cổ theo vòng cổ; mẫu lưu cũ giữ lưới. */
import assert from "node:assert/strict";
import test from "node:test";
import type { ShapePieceOut, ShapeReq } from "@/lib/api";
import { FALLBACK_GAUGES, PRODUCTS } from "@/lib/knit/constants";
import { baseStitches, buildProject, computeGrid, stitchBase, type BuildInput } from "@/lib/knit/engine";
import { freshKit, productOf, trimsOf, visibleParts } from "@/lib/knit/kit";
import { fromBlock } from "@/lib/knit/motif";
import { blankProject, checkText, editReq, fieldsOf, kitParts, kitShape } from "@/lib/knit/pieceShape";
import { SEAM, seamNote } from "@/lib/knit/seam";
import { tvi } from "@/lib/i18n";
import type { Project } from "@/lib/knit/types";

const G = FALLBACK_GAUGES["12G"], set = { colors: 2, clean: 0, fl: 5, ratio: 70 };
const out = (W: number, H: number): ShapePieceOut => ({
  piece: "", label: "", cast_on: W, total_rows: H, widest: W, stitches_total: W * H, final_needles: 0, sections: [], messages: [],
  hem_rows: 0, neck_line: [], text: "", profile: Array.from({ length: H }, () => [[0, W]]),
});
const kit = { ...freshKit("round"), apart: true }, parts = kitParts(kit, productOf("round"), "12G");
const band = (id = "cuff", rib: Project["rib"] = "full") => blankProject({ name: "bo", customer: "", gauge: G, piece: "cuff", rib, pal: ["#ffffff", "#b3262e"], out: out(60, 40), shape: kitShape(parts, id), origin: "" });

test("Bo rời dệt 1×1 cả dải, không chỉ 2 hàng mỗi mép", () => {
  const g = computeGrid(band(), set, [], []);
  assert.ok(g.S.every((row) => row.every((v, c) => v === (c % 2 ? 2 : 1))));
  assert.deepEqual([g.ribBad, g.ribPlain], [0, 0]);
});

test("Hoa văn trên bo: chỉ quanh hình dệt trơn, không có sợi lộ mặt phải; phần còn lại vẫn 1×1", () => {
  const P = band();
  P.motifs = [fromBlock({ name: "x", cells: [[1, 0, 0, 1], [0, 1, 1, 0], [1, 0, 0, 1]] }, 2, { r: 18, c: 28 })];
  const g = computeGrid(P, set, [], []);
  assert.equal(g.front.length, 0);
  assert.equal(g.ribBad, 0);
  assert.ok(g.ribPlain > 0 && g.ribPlain < P.inside / 4);
  assert.equal(g.S[0][1], 2); assert.equal(g.S[19][1], 2); assert.equal(g.S[19][29], 1);
  assert.equal(baseStitches(P, g.m).plain, g.ribPlain);
});

test("Bo đã lưu theo cách cũ giữ nguyên lưới", () => {
  const P = band("cuff", "edge");
  assert.deepEqual(stitchBase(P).map((r) => r[1]), Array.from({ length: 40 }, (_, r) => (r < 2 || r >= 38 ? 2 : 1)));
});

test("Mỗi áo một kiểu bo: dệt liền thì không có mảnh bo tay, bo gấu; dệt rời thì thân, tay không có bo, tổng dài giữ nguyên", () => {
  for (const prod of PRODUCTS.filter((p) => trimsOf(p).length)) {
    const one = kitParts(freshKit(prod.id), prod, "12G"), two = kitParts({ ...freshKit(prod.id), apart: true }, prod, "12G");
    const trim = prod.parts.filter((p) => p.trim);
    assert.ok(trim.every((p) => !one.some((x) => x.id === p.id) && two.some((x) => x.id === p.id)), prod.id);
    for (const [t, h, len] of [["hem", "hem_height", "body_length"], ["cuff", "cuff_height", "sleeve_length"]] as const) {
      if (!trim.some((p) => p.trim === t)) { assert.ok(t === "cuff" && prod.id === "vest", prod.id); continue; }
      for (const p of one.filter((x) => (t === "cuff" ? x.reqs[1].kind === "sleeve" : x.reqs[1].kind !== "sleeve" && x.reqs[1].kind !== "band"))) for (let i = 0; i < p.reqs.length; i++) {
        const m1 = p.reqs[i].measurements!, m2 = two.find((x) => x.id === p.id)!.reqs[i].measurements!;
        const b = two.find((x) => x.id === trim.find((q) => q.trim === t && !!q.half === !!p.reqs[i].half)!.id)!, edge = t === "cuff" ? 2 * m2.cuff_width : m2.chest_width / (p.reqs[i].half ? 2 : 1);
        assert.equal(b.reqs[i].width_cm, edge); // bo rộng đúng bằng cạnh ráp
        assert.ok(m1[h] > 0); assert.equal(m2[h], 0);
        assert.ok(Math.abs(m2[len] + b.reqs[i].height_cm! - m1[len]) < 0.06, `${prod.id} ${p.id} ${i}`);
        assert.ok(!fieldsOf(two.find((x) => x.id === p.id)!.reqs[i]).includes(h));
      }
    }
  }
});

test("Ẩn mảnh bo rời thì mảnh thân dệt liền lại, không có áo thiếu bo", () => {
  const p = productOf("round"), hem = p.parts.find((x) => x.trim === "hem")!, k = { ...kit, hidden: { [hem.id]: true } };
  assert.ok(!visibleParts(k, p).includes(hem));
  assert.ok(kitParts(k, p, "12G").find((x) => x.id === "front")!.reqs[1].measurements!.hem_height > 0);
});

test("Bo rời, nẹp có chừa đường may; khăn thì không; phiếu ghi mép ráp bo", () => {
  for (const prod of PRODUCTS) for (const p of kitParts({ ...freshKit(prod.id), apart: true }, prod, "12G")) for (const r of p.reqs) if (r.kind === "band") {
    const sewn = ["polo", "cuff", "hemband", "placket"].includes(p.piece);
    assert.deepEqual(r.seam, sewn ? SEAM : undefined, `${prod.id} ${p.id}`);
    assert.equal(!!r.upright, p.piece === "placket");
  }
  assert.match(seamNote(SEAM, "front", true), /mép ráp bo 0,5/);
  assert.doesNotMatch(seamNote(SEAM, "front"), /mép ráp bo/);
});

test("Bo cổ đi theo số đo hai thân; tự nhập dài thì giữ số đã nhập", () => {
  const neck = (ps: typeof parts) => ps.find((p) => p.id === "neck")!.reqs[1], front = parts.find((p) => p.id === "front")!;
  assert.deepEqual(neck(parts).around!.map((r) => r.kind), ["front", "back"]);
  const req: ShapeReq = { ...front.reqs[1], measurements: { ...front.reqs[1].measurements, neck_width: 21 } };
  assert.deepEqual(neck(editReq(parts, "front", 1, req)).around!.map((r) => r.measurements!.neck_width), [21, 21]);
  const typed = kitParts({ ...kit, ov: { "neck.w.1": 44 } }, productOf("round"), "12G");
  assert.deepEqual([neck(typed).around, neck(typed).width_cm], [undefined, 44]);
});

test("Lời báo hai thân lệch có bản tiếng Việt đủ số", () => {
  const c = { msg: "{edge} thân trước {a} cm, thân sau {b} cm: ráp bị lệch. Chỉnh {what} của hai thân cho bằng nhau.", params: { edge: "Đường vai", a: 11, b: 12, what: "rộng vai, rộng cổ" } };
  assert.equal(checkText(c, tvi), "Đường vai thân trước 11 cm, thân sau 12 cm: ráp bị lệch. Chỉnh rộng vai, rộng cổ của hai thân cho bằng nhau.");
});

test("Ảnh phủ kín mảnh: bo gấu về một màu mỗi hàng ngay khi tạo, giữ màu bo của ảnh", () => {
  const W = 24, H = 60, base = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => (r >= 50 ? (c === 3 ? 0 : 1) : (r + c) % 3 ? 0 : 1)));
  const mask = base.map((r) => r.map(() => true)), frame = { W, H, mask, ribN: 10, inside: W * H, wcm: 5, hcm: 9 };
  const P = buildProject({ gauge: G, piece: "body", wcm: 5, hcm: 9, name: "", customer: "", maxColors: 2, frame, src: { kind: "image", label: "Ảnh: a" } } as unknown as BuildInput, { base, pal: [[255, 255, 255], [200, 0, 0]] });
  assert.ok(P.base.slice(50).every((r) => r.every((v) => v === 1)));
  assert.deepEqual(P.base.slice(0, 50), base.slice(0, 50));
  assert.equal(computeGrid(P, set, [], []).front.length, 0);
});
