import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { ProjectRecord } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid } from "@/lib/knit/engine";
import { serialize, deserialize } from "@/lib/knit/engine";
import type { GaugeId } from "@/lib/knit/types";
import { fromStudio } from "@/lib/garment/bridge";
import { collarDoc, inspect, packageOf, pieceDoc } from "@/lib/garment/fabric";
import { BUILTIN, cellsAt, compose, fitOf, freshGarment, knittable, newItem } from "@/lib/garment/garment";
import { copyGarment, garmentFromRecord, garmentInput, isSaved, markOf, motifFromBlock, motifFromDoc } from "@/lib/garment/kho";
import { KEYS, NECK_CM, neckOf, type PieceSet } from "@/lib/garment/pieces";
import type { Garment, GarmentSpec, VecMotif } from "@/lib/garment/types";

const FX = JSON.parse(fs.readFileSync(new URL("./fixtures/ao_3d.json", import.meta.url), "utf8")) as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const t = (s: string) => s, G = FALLBACK_GAUGES;
const doc = (g: Garment, k: (typeof KEYS)[number]) => pieceDoc(g, k, FX.specs[g.gauge], FX.sets[g.gauge + g.size], G[g.gauge], null, t);
const hexes = (g: Garment, k: (typeof KEYS)[number]) => { const c = compose(g, k, FX.sets[g.gauge + g.size]); return Array.from(c.g, (v) => (v === 255 ? "" : c.pal[v])).join(); };

test("Áo mẫu tự chèn mũi đỡ: ba mảnh hết sợi dài, không mũi đỡ liền nhau, màu không đổi; tắt thì còn nguyên", () => {
  for (const gauge of ["12G", "7G"] as GaugeId[]) for (const k of KEYS) {
    const g = { ...freshGarment(), gauge }, f = inspect(k, doc(g, k), G[gauge]);
    assert.ok(f.tucks > 0, gauge + k);
    assert.deepEqual(f.found.filter((i) => i.kind === "float" || i.kind === "adjacent_tuck"), [], gauge + k);
    const off = inspect(k, doc({ ...g, tuck: false }, k), G[gauge]), fl = off.found.find((i) => i.kind === "float")!;
    assert.equal(off.tucks, 0);
    assert.equal(fl.at.length, off.calc.list.length);
    assert.deepEqual(off.calc.m, f.calc.m);
  }
});

test("Mang mảnh đã chèn mũi đỡ sang Studio rồi về: áo không đổi, mũi đỡ còn nguyên", () => {
  const g = freshGarment(), d = doc(g, "front"), res = fromStudio(d, FX.sets["12GM"], g, t).garment;
  assert.deepEqual(res.items, g.items);
  assert.deepEqual(doc(res, "front").sedits, d.sedits);
});

test("Kiểm cả áo chỉ đúng chỗ: hàng quá nhiều màu, chấm lẻ", () => {
  const g = freshGarment(), many: VecMotif = { id: "x", name: "x", w: 12 / 4.7, h: 1 / 6.7, kind: "kho", rows: ["112233445566"], layers: ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666"].map((color) => ({ color, loops: [] })) };
  g.items = [newItem("x", { y: 30 })]; g.lib = { x: many };
  const f = inspect("front", doc(g, "front"), G["12G"]), c = f.found.find((i) => i.kind === "row_colors")!;
  assert.equal(c.l, "err");
  assert.equal(new Set(f.calc.m[c.at[0][0]].filter((v) => v >= 0)).size, 7);
  g.lib = { x: { ...many, rows: ["100000000000"] } };
  const s = inspect("front", doc(g, "front"), G["12G"]), dot = s.found.find((i) => i.kind === "small_cluster")!;
  assert.equal(s.calc.m[dot.at[0][0]][dot.at[0][1]], 1);
});

test("Hoa văn từ ảnh: đốm nhỏ bị bỏ, nét đứng một mũi thành hai mũi, phần còn lại giữ nguyên", () => {
  const c = ["00000000", "01000100", "00000100", "00000100", "01110100", "01110100", "00000000"].map((r) => Array.from(r, Number)), k = knittable(c, 3);
  assert.equal(k.specks, 1);
  assert.deepEqual(c.map((r) => r.join("")), ["00000000", "00000110", "00000110", "00000110", "01110110", "01110110", "00000000"]);
  const tim: VecMotif = { ...BUILTIN[3], kind: "photo" }, set = FX.sets["7GM"];
  assert.equal(fitOf(tim, 1.5, set).ok, true);
  const small = fitOf(tim, .2, set);
  assert.ok(!small.ok && small.need! > .2 && fitOf(tim, small.need!, set).ok);
  assert.deepEqual(cellsAt(BUILTIN[3], 1, 4.7, 6.7).cells, cellsAt(BUILTIN[3], 1, 4.7, 6.7, 3).cells); // hoa văn có sẵn không bị đụng
});

test("Lưu vào thư viện rồi mở lại: đúng áo cũ; sửa thì báo chưa lưu; bản sao tách khỏi mẫu gốc", () => {
  const g = { ...freshGarment(), name: "Áo thử" }, b = garmentInput(g, FX.sets["12GM"], "");
  assert.equal(b.kind, "garment");
  const a = garmentFromRecord({ ...b, id: "abc", created: 0, updated: 0, data: JSON.parse(JSON.stringify(b.data)) } as ProjectRecord);
  for (const k of KEYS) assert.equal(hexes(a, k), hexes(g, k));
  assert.ok(isSaved(a) && !isSaved({ ...a, ground: "#000000" }) && !isSaved(g));
  assert.equal(markOf(a), markOf({ ...a, sid: "khac" }));
  const c = copyGarment(a, "Bản sao");
  assert.ok(!c.sid && c.id !== a.id);
  assert.throws(() => garmentFromRecord({ ...b, id: "x", created: 0, updated: 0, data: {} } as ProjectRecord));
});

test("Lấy hoa văn từ mẫu vẽ kỹ thuật và từ kho họa tiết: đúng từng mũi, đúng chỗ", () => {
  const src = freshGarment(); src.items = [newItem("tim", { x: 4, y: 22 })];
  const d = deserialize(serialize(doc(src, "back"))), got = motifFromDoc({ ...d, serverId: null, status: "Nháp", tags: [] }, G["12G"]);
  assert.equal(got, null); // mặt sau trơn
  const f = doc(src, "front"), m = motifFromDoc(f, G["12G"])!;
  assert.equal(m.piece, "front");
  const dst: Garment = { ...freshGarment(), lib: { [m.motif.id]: m.motif }, items: [newItem(m.motif.id, { piece: m.piece!, x: m.x, y: m.y })] };
  assert.equal(hexes(dst, "front"), hexes(src, "front"));
  const cells = [[0, 1, 0], [1, 2, 1], [0, 1, 0]], v = motifFromBlock({ name: "a", cells, colors: ["#ffffff", "#AA0000", "#00aa00"] }, FX.sets["12GM"]);
  assert.deepEqual(cellsAt(v, 1, 4.7, 6.7).cells, cells);
  assert.deepEqual(v.layers.map((l) => l.color), ["#aa0000", "#00aa00"]);
});

test("Gói xuất: đủ lớp màu, lớp mũi, tay dệt 2 chiếc; bo cổ là bo 1×1", () => {
  const g = freshGarment(), p = packageOf(inspect("sleeve", doc(g, "sleeve"), G["12G"]), g, "A1", "apex3");
  assert.equal(p.count, 2);
  assert.ok(p.stitches.flat().includes(11) && !p.base_stitches.flat().includes(11));
  const out = { ...FX.sets["12GM"].out.front, widest: 40, total_rows: 6, hem_rows: 0, neck_line: [], profile: Array.from({ length: 6 }, () => [[0, 40]]) } as unknown as PieceSet["out"]["front"];
  const c = inspect("collar", collarDoc(g, { ...FX.sets["12GM"], collar: { w: 40, h: 6, out } }, G["12G"], t)!, G["12G"]);
  assert.deepEqual(c.found, []);
  assert.ok(c.calc.S.every((r) => r.every((v, i) => v === (i % 2 ? 2 : 1))));
  assert.equal(computeGrid(c.doc.P, c.doc.set, [], []).maxc, 1);
});

test("Bo cổ: áo cũ giữ cỡ và màu nền; đổi màu thì chỉ mảnh bo cổ đổi; lưu và mở lại còn nguyên", () => {
  const g = freshGarment(), n = { ...g, neck: { cm: 3.5, color: "#ede4d0" } };
  assert.deepEqual(neckOf(g), { kind: "round", cm: NECK_CM, color: g.ground });
  const out = { ...FX.sets["12GM"].out.front, widest: 40, total_rows: 6, hem_rows: 0, neck_line: [], profile: Array.from({ length: 6 }, () => [[0, 40]]) } as unknown as PieceSet["out"]["front"];
  const set = { ...FX.sets["12GM"], collar: { w: 40, h: 6, out } };
  assert.equal(collarDoc(g, set, G["12G"], t)!.P.pal[0], g.ground);
  assert.equal(collarDoc(n, set, G["12G"], t)!.P.pal[0], "#ede4d0");
  for (const k of KEYS) assert.equal(hexes(n, k), hexes(g, k));
  assert.notEqual(markOf(n), markOf(g));
});

test("Bảng bên Áo 3D: màu áo, kiểu cổ, size cùng tab Kiểu áo; cách dệt và người mặc tách riêng (David 24/12)", async () => {
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("../src/components/views/GarmentView.tsx", import.meta.url), "utf8");
  const tab = (k: string) => src.split(`{side === "${k}" && <>`)[1].split("\n          </>}")[0];
  for (const s of ['t("Màu áo")', "<NeckPicker", 't("Màu bo cổ")', 't("Size áo")']) assert.ok(tab("shirt").includes(s), s);
  for (const s of ['t("Cỡ kim")', "<BackPicker", "<CheckPanel"]) assert.ok(tab("knit").includes(s), s);
  assert.ok(!tab("motif").includes('t("Màu áo")'));
});
