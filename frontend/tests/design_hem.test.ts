import assert from "node:assert/strict";
import test from "node:test";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { buildProject, isRibRow, pieceFrame, type BuildInput } from "@/lib/knit/engine";
import { makeVariants } from "@/lib/knit/variants";

const G = FALLBACK_GAUGES["12G"];
const input = (piece: string): BuildInput => ({
  name: "t", customer: "", gauge: G, piece, wcm: 50, hcm: 60, maxColors: 4,
  src: { kind: "design", label: "AI", spec: { motif: "heart", pal: ["#efe6d2", "#b3362f"] } },
});
/** Khối đỏ 6 mũi cách nhau 24 mũi, phủ mọi hàng kể cả bo gấu; hàng cuối có hình đỏ chiếm phần lớn hàng. */
const drawn = (o: BuildInput) => {
  const { mask } = pieceFrame(o);
  return { base: mask.map((row, r) => row.map((inside, c) => (inside && c % 30 < (r === mask.length - 1 ? 20 : 6) ? 1 : 0))), pal: [[239, 230, 210], [179, 54, 47]] as [number, number, number][] };
};

test("Hình tự vẽ dừng ở mép bo gấu, thân giữ nguyên", () => {
  const o = input("body"), src = drawn(o), P = buildProject(o, src);
  assert.equal(P.rib, "hem");
  P.base.forEach((row, r) => {
    if (isRibRow(P, r)) assert.ok(row.every((v) => v === 0), "bo gấu hàng " + r);
    else assert.deepEqual(row, src.base[r]);
  });
  for (const v of makeVariants(P, G, 0, 70)) assert.equal(v.g.front.length, 0, "sợi lộ mặt phải, phương án " + v.id);
});

test("Phương án B và C được chèn mũi bắt sợi, A để thợ tự xem", () => {
  const o = input("body"), [a, b, c] = makeVariants(buildProject(o, drawn(o)), G, 0, 70);
  assert.ok(a.g.list.length > 0 && !a.sedits.length);
  for (const v of [b, c]) {
    assert.ok(v.rawFloats > 0 && v.sedits.length > 0, v.id);
    assert.deepEqual([v.g.list.length, v.g.adj.length], [0, 0], v.id);
  }
});

test("Sọc ngang một màu mỗi hàng vẫn chạy xuống bo gấu", () => {
  const o = input("body"), { mask } = pieceFrame(o);
  const src = { ...drawn(o), base: mask.map((row, r) => row.map((inside) => (inside && r % 10 < 3 ? 1 : 0))) };
  assert.deepEqual(buildProject(o, src).base, src.base);
});
