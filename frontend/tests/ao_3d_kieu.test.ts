import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { ProjectRecord } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import type { GaugeId } from "@/lib/knit/types";
import { backOf } from "@/lib/garment/back";
import { makeBody } from "@/lib/garment/body";
import { fromStudio } from "@/lib/garment/bridge";
import { buildCloth, report, stepCloth } from "@/lib/garment/cloth";
import type { Swatch } from "@/lib/garment/draw";
import { collarDoc, inspect, packageOf, pieceDoc } from "@/lib/garment/fabric";
import { freshGarment } from "@/lib/garment/garment";
import { garmentFromRecord, garmentInput } from "@/lib/garment/kho";
import { sendPiece, specOf } from "@/lib/garment/link";
import { NECK_STYLES, clothSet, neckOf, withNeck, type PieceSet } from "@/lib/garment/pieces";
import type { Garment, GarmentSpec } from "@/lib/garment/types";

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8"));
const FX = read("ao_3d.json") as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
/** Sinh từ API với số đo mặc định 12G, size M. */
const NECK = read("ao_3d_neck.json") as { defaults: { measurements: Record<string, number> }; sets: Record<"v" | "turtle", PieceSet> };
const t = (s: string) => s, G = FALLBACK_GAUGES["12G"], set = FX.sets["12GM"];

/** Máy chủ giả: trả đúng hình mảnh đã ghi sẵn. */
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  const { pathname } = new URL(url), body = init?.body ? JSON.parse(String(init.body)) : {};
  const json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { "content-type": "application/json" } });
  if (pathname === "/api/shaping/defaults") return json(NECK.defaults);
  if (pathname === "/api/shaping/grade") { const s = FX.specs["12G"]; return json({ sizes: s.sizes, measurements: Object.fromEntries(s.sizes.map((q, i) => [q, s.parts[0].reqs[i].measurements])) }); }
  assert.equal(pathname, "/api/shaping/pieces");
  const items = body.items as { id: string; kind: string; neck?: string }[], from = items.some((i) => i.neck === "v") ? NECK.sets.v : set;
  return json({ pieces: Object.fromEntries(items.map((i) => [i.id, i.kind === "band" ? NECK.sets.v.collar.out : from.out[i.kind as "front"]])), checks: [], neck_opening_cm: 50 });
}) as typeof fetch;

const swatch = (rows: string[], hem = 0, st?: number[][]): Swatch => ({ W: rows[0].length, H: rows.length, hem, g: Uint8Array.from(rows.join("").split("").map((c) => (c === "." ? 255 : Number(c)))), pal: ["#111111", "#eeeeee"], st } as unknown as Swatch);
const at = (b: ReturnType<typeof backOf>, W: number, r: number, c: number) => Array.from(b.d.slice((r * W + c) * 4, (r * W + c) * 4 + 4));

test("Mặt trong sợi nổi: sợi chỉ chạy giữa hai chỗ nó dệt, có mũi bắt thì giữ lại", () => {
  const b = backOf(swatch(["00100100"], 0, [[0, 0, 0, 0, 11, 0, 0, 0]]));
  assert.deepEqual(at(b, 8, 0, 1), [0, 0, 0, 0]); // trước mũi đầu tiên không có sợi
  assert.deepEqual(at(b, 8, 0, 3), [2, 0, 0, 0]);
  assert.deepEqual(at(b, 8, 0, 4), [2, 0, 0, 1]);
  assert.equal(b.most, 2);
});

test("Mặt trong thang: sợi đi sau dệt một mũi mỗi 4 kim, đúng bảng 16 16 16 52", () => {
  const b = backOf(swatch(["0000000011110000"]), "ladder"), knit = Array.from({ length: 16 }, (_, c) => at(b, 16, 0, c)[2]);
  assert.deepEqual(knit, [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 0, 2]);
});

test("Mặt trong ống: hai mặt đảo màu, hàng một màu mượn màu hàng gần nhất, bo gấu giữ trơn", () => {
  const b = backOf(swatch(["0000", "0110", "0000"], 1), "bag");
  assert.deepEqual([0, 1, 2, 3].map((c) => at(b, 4, 1, c)[2]), [2, 1, 1, 2]);
  assert.deepEqual([0, 1, 2, 3].map((c) => at(b, 4, 0, c)[2]), [2, 2, 2, 2]);
  assert.deepEqual(at(b, 4, 2, 0), [0, 0, 0, 0]);
});

test("Đổi kiểu mặt sau không đổi lưới và mũi của file xuất, phiếu có ghi chú", () => {
  const g = freshGarment(), pack = (q: Garment) => packageOf(inspect("front", pieceDoc(q, "front", FX.specs["12G"], set, G, null, t), G), q, "", "");
  const a = pack(g);
  for (const back of ["ladder", "bag"] as const) {
    const b = pack({ ...g, back });
    assert.deepEqual([b.grid, b.stitches, b.palette], [a.grid, a.stitches, a.palette]);
    assert.equal(b.back, back);
    assert.ok(b.warnings.join().includes("mặt sau là sợi nổi") && !a.warnings.join().includes("mặt sau là sợi nổi"));
  }
});

test("Mặt sau thang mà tắt mũi đỡ: vẫn báo sợi dài, vì file vẫn dệt sợi nổi", () => {
  const f = inspect("front", pieceDoc({ ...freshGarment(), tuck: false, back: "ladder" }, "front", FX.specs["12G"], set, G, null, t), G);
  assert.ok(f.found.some((i) => i.kind === "float"));
});

test("Kiểu mặt sau đi sang Studio rồi về; đổi ở Studio thì cả áo đổi; lưu mở lại còn nguyên", () => {
  const g: Garment = { ...freshGarment(), back: "ladder", neck: { kind: "turtle", cm: 8 } }, d = pieceDoc(g, "front", FX.specs["12G"], set, G, null, t);
  assert.equal(d.set.back, "ladder");
  assert.equal(fromStudio(d, set, g, t).garment.back, "ladder");
  assert.equal(fromStudio({ ...d, set: { ...d.set, back: "bag" } }, set, g, t).garment.back, "bag");
  assert.equal(pieceDoc(freshGarment(), "front", FX.specs["12G"], set, G, null, t).set.back, undefined);
  const r = garmentInput(g, set, ""), a = garmentFromRecord({ ...r, id: "a", created: 0, updated: 0, data: JSON.parse(JSON.stringify(r.data)) } as ProjectRecord);
  assert.deepEqual([a.back, a.neck], [g.back, g.neck]);
});

test("Kiểu cổ: đổi hai thân cùng nhau, làm lại không đổi thêm, không chọn thì giữ nguyên số đo", async () => {
  const s = FX.specs["12G"];
  assert.equal(await withNeck(s, undefined), s);
  for (const { kind, cm, cms } of NECK_STYLES) {
    const a = await withNeck(s, kind), m = (k: string) => a.parts.find((p) => p.reqs[0].kind === k)!.reqs[2].measurements!;
    assert.deepEqual(await withNeck(a, kind), a);
    assert.equal(m("front").neck_width, m("back").neck_width);
    assert.deepEqual(a.parts.find((p) => p.reqs[0].kind === "sleeve"), s.parts.find((p) => p.reqs[0].kind === "sleeve"));
    assert.ok(cms.includes(cm));
  }
  const g = freshGarment();
  assert.equal(neckOf({ ...g, neck: { kind: "turtle", cm: 2.5 } }).cm, 8); // độ cao của kiểu cũ không dùng cho kiểu mới
});

test("Áo cổ tim sang Studio rồi về vẫn là cổ tim, không biến thành số đo riêng", async () => {
  const g: Garment = { ...freshGarment(), neck: { kind: "v" } }, spec = await specOf(g), v = NECK.sets.v;
  const back = await sendPiece(pieceDoc(g, "front", spec, v, G, null, t), g, G, t);
  assert.equal(back.garment.spec, undefined);
  assert.equal(neckOf(back.garment).kind, "v");
});

test("Cổ tim, cổ lọ mặc lên người: đường may khép, cổ lọ đứng và gập ra ngoài", () => {
  for (const [kind, s] of Object.entries(NECK.sets)) {
    const S = buildCloth(clothSet(s), makeBody("nu", "M"));
    for (let i = 0; i < 230; i++) stepCloth(S);
    const q = report(S), tag = `${kind} ${JSON.stringify(q)}`, co = S.panels.at(-1)!;
    assert.ok(S.X.every(Number.isFinite) && q.gap < 1.2 && q.pen > -1.2 && q.p95 < .5, tag);
    const y = (i: number) => { let n = 0; for (let j = 0; j < co.nc; j++) n += S.X[co.at(i, j) * 3 + 1]; return n / co.nc; };
    if (kind === "turtle") assert.ok(co.fold && y(co.fold) - y(0) > 5 && y(co.nr - 1) < y(co.fold) - 4, `${tag} ${y(0)} ${y(co.fold!)}`);
    else assert.ok(co.mitre);
  }
});

test("Phiếu bo cổ ghi cách ráp của cổ tim, cổ lọ", () => {
  for (const [kind, word] of [["v", "ghép góc"], ["turtle", "gập ra ngoài"]] as const) {
    const g: Garment = { ...freshGarment(), neck: { kind } }, f = inspect("collar", collarDoc(g, NECK.sets[kind], G, t)!, G);
    assert.ok(packageOf(f, g, "", "").warnings.join().includes(word));
  }
});
