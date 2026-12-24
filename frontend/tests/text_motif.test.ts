import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { buildProject } from "@/lib/knit/engine";
import { makeVariants } from "@/lib/knit/variants";

const CELLS = Array.from({ length: 21 }, (_, r) => Array.from({ length: 40 }, (_, c) => (c % 8 < 4 && r > 0 ? 1 : 0)));
const build = (piece: string, wcm: number, hcm: number) => buildProject({
  name: "t", customer: "", gauge: FALLBACK_GAUGES["12G"], piece, wcm, hcm, maxColors: 4,
  src: { kind: "design", label: "AI", spec: { motif: "text", pal: ["#b3362f", "#d9a441", "#1f3a5f", "#efe6d2"], text: "TET 2027", block: { id: "text", name: "TET 2027", w: 40, h: 21, cells: CELLS, once: true } } },
});

test("Chữ từ mô tả: đúng màu đã nói, đặt một lần, đủ chữ ở cả 3 phương án", () => {
  const P = build("polo", 40, 8);
  assert.deepEqual(P.pal, ["#b3362f", "#d9a441"]); // nền đỏ, chữ vàng, không thêm màu lạ
  assert.equal(P.motifs?.length, 1);
  const ink = CELLS.flat().filter(Boolean).length;
  for (const v of makeVariants(P, FALLBACK_GAUGES["12G"], 0, 70)) {
    assert.equal(v.g.m.flat().filter((x) => x === 1).length, ink, "phương án " + v.id);
  }
});

test("Chữ trên thân áo nằm trên bo gấu, căn giữa ngang", () => {
  const P = build("free", 50, 60), mo = P.motifs![0];
  assert.ok(mo.r >= 0 && mo.r + mo.h <= P.H);
  assert.ok(Math.abs(mo.c * 2 + mo.w - P.W) <= 1);
});

test("Tạo mẫu mới: chưa có hình hay chữ thì dừng, không tự thay bằng họa tiết khác", () => {
  const src = fs.readFileSync(new URL("../src/components/views/WizardView.tsx", import.meta.url), "utf8");
  assert.match(src, /wz\.src === "ai" \? aiError\(\)/);
});
