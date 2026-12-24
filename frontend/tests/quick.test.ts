import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { BUILTIN, freshGarment, motifOf, newItem } from "@/lib/garment/garment";
import { motifFromBlock } from "@/lib/garment/kho";
import { NECK_STYLES } from "@/lib/garment/pieces";
import { applyPalette, PALETTES, wearing } from "@/lib/garment/palettes";
import { colorsOf, freshQuick, pictureOf, place, type Quick, quickStarted, reach, recolor, saidColors, tidy, wearPalette, withNeckKind } from "@/lib/garment/quick";

const motif = (id: string) => BUILTIN.find((m) => m.id === id)!;
const withMotif = (id: string): Quick => { const q = freshQuick(); return { ...q, src: id, g: place(q.g, motif(id), q.ink) }; };

test("Chưa chọn hình thì chỉ mở được bước 1, 2; chọn rồi mở đủ 4 bước", () => {
  const q = freshQuick();
  assert.equal(quickStarted(q), false);
  assert.deepEqual([0, 1, 2, 3, 4, 9, NaN].map((n) => reach(q, n)), [1, 1, 2, 2, 2, 2, 1]);
  assert.deepEqual([3, 4, 9].map((n) => reach(withMotif("tim"), n)), [3, 4, 4]);
});

test("Mỗi lần đặt chỉ có một hình trên áo; hình vừa ngực, hình từng mũi phóng chẵn lần", () => {
  let g = freshQuick().g;
  for (const m of BUILTIN) {
    g = place(g, m, ["#efe6d2"]);
    assert.equal(g.items.length, 1);
    assert.deepEqual(g.lib, {});
    if (g.items[0].mode === "one") assert.ok(m.w * g.items[0].scale <= 16.1 && m.h * g.items[0].scale <= 17.1, m.id);
  }
  const kho = motifFromBlock({ name: "x", cells: Array.from({ length: 20 }, () => Array(20).fill(1)), colors: ["#efe6d2"] }, { npc: 4.7, rpc: 6.7 });
  g = place(g, kho, ["#111111"]);
  assert.ok(Number.isInteger(g.items[0].scale) && g.items[0].scale > 1);
  assert.deepEqual(Object.keys(g.lib), [kho.id]);
  assert.deepEqual(g.items[0].colors, ["#111111"]);
});

test("Đổi kiểu cổ thì hình máy đặt dời theo; hình người dùng đã kéo thì giữ chỗ", () => {
  const g = withMotif("tim").g, y = g.items[0].y, v = withNeckKind(g, "v");
  assert.ok(v.items[0].y > y);
  assert.equal(withNeckKind(v, "round").items[0].y, y);
  const moved = { ...g, items: [{ ...g.items[0], y: y + 5 }] };
  assert.equal(withNeckKind(moved, "v").items[0].y, y + 5);
});

test("Đổi màu trùng màu bên kia thì hai màu đổi chỗ, hình không chìm vào nền", () => {
  const q = withMotif("tim"), [ground, ink] = [q.g.ground, q.ink[0]];
  for (const next of [recolor(q, "ground", ink), recolor(q, 0, ground)]) {
    assert.equal(next.g.ground, ink);
    assert.equal(pictureOf(next.g)!.it.colors[0], ground);
  }
});

test("Bộ phối màu đổi cả áo, bo cổ, hoa văn trong một lần; lùi lại được", () => {
  const q = withMotif("tim");
  for (const p of PALETTES) {
    const c = wearPalette(q, p);
    assert.deepEqual([c.g.ground, c.g.neck?.color ?? c.g.ground, pictureOf(c.g)!.it.colors[0], c.ink[0]], [p.ground, p.neck, p.ink[0], p.ink[0]], p.name);
    assert.equal(wearing(c.g), p);
    assert.equal(new Set([p.ground, ...p.ink]).size, 4, p.name);
    const back = colorsOf({ ...c, g: { ...c.g, items: [{ ...c.g.items[0], y: 33 }] } }, q);
    assert.deepEqual([back.g.ground, back.g.neck?.color, back.ink, back.g.items[0].colors, back.g.items[0].y], [q.g.ground, undefined, q.ink, q.g.items[0].colors, 33]);
  }
  assert.equal(wearing(q.g), undefined);
});

test("Bộ phối màu: hình cùng màu vẫn cùng màu, màu khác nhau không bị gộp, chỗ xóa về nền giữ nguyên", () => {
  const colors = ["#111111", "#222222", "#333333", "#444444", "#555555", "#8e2430", ""], a = freshGarment();
  const many = { id: "nhieu", name: "x", w: 7, h: 1, rows: ["1234567"], layers: colors.map((color) => ({ color, loops: [] })) };
  const g = { ...a, lib: { nhieu: many }, items: [...a.items, newItem("nhieu")] };
  for (const p of PALETTES) {
    const n = applyPalette(g, p), got = n.items[2].colors;
    assert.equal(new Set(n.items.slice(0, 2).flatMap((i) => i.colors)).size, new Set(a.items.flatMap((i) => motifOf(a, i.src)!.layers.map((l) => l.color))).size);
    assert.equal(new Set(got.slice(0, 5)).size, 5);
    assert.ok(!got.slice(0, 5).includes(p.ground));
    assert.deepEqual(got.slice(5), [p.ground, ""]);
  }
});

test("Màu trong câu mô tả: một màu là màu hình hoặc màu áo, màu thứ ba là viền khi câu nói viền", () => {
  const auto = [{ field: "colors", label: "nền (tự chọn)" }] as Parameters<typeof saidColors>[0]["understood"];
  assert.deepEqual(saidColors({ colors: [], color_names: [], understood: [] }, "con mèo", "#111111"), {});
  assert.deepEqual(saidColors({ colors: ["#FFFFFF", "#111111"], color_names: ["đen"], understood: auto }, "mèo đen", "#d9a0a5"), { ink: ["#111111"] });
  assert.deepEqual(saidColors({ colors: ["#ffffff", "#111111"], color_names: ["đen"], understood: auto }, "mèo đen", "#111111"), { ink: ["#111111"], ground: "#ffffff" });
  const three = { colors: ["#1", "#2", "#3"], color_names: ["a", "b", "c"], understood: [] };
  assert.deepEqual(saidColors(three, "tuyết trắng nền xanh, viền đỏ", "#0"), { ground: "#1", ink: ["#2"], neck: "#3" });
  assert.deepEqual(saidColors(three, "hoa đỏ trắng nền xanh", "#0"), { ground: "#1", ink: ["#2", "#3"] });
});

test("Dọn mũi lẻ và lề của hình máy vẽ, không sửa lưới gốc", () => {
  const src = [[1, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [0, 0, 1, 1, 1, 0], [0, 0, 1, 1, 1, 0], [0, 0, 0, 0, 0, 0]], keep = JSON.stringify(src);
  assert.deepEqual(tidy(src), [[1, 1, 1], [1, 1, 1]]);
  assert.equal(JSON.stringify(src), keep);
});

test("Kiểu cổ nào cũng có hình chọn cho áo nữ và áo nam", () => {
  for (const sex of ["nu", "nam"]) for (const s of NECK_STYLES) assert.ok(fs.existsSync(new URL(`../public/ao/${sex}-${s.kind}.webp`, import.meta.url)), sex + s.kind);
});

test("Từng bước nằm trong tab Áo 3D, không có mục riêng ở thanh bên", () => {
  const read = (f: string) => fs.readFileSync(new URL("../src/components/" + f, import.meta.url), "utf8");
  assert.doesNotMatch(read("store.tsx") + read("KnitApp.tsx"), /bat-dau/);
  assert.match(read("KnitApp.tsx"), /quick \? <QuickView stepParam=\{parts\[2\]\} \/> : <GarmentView \/>/);
  for (const v of ["QuickView", "GarmentView"]) assert.match(read(`views/${v}.tsx`), /<AoWay way=/);
});
