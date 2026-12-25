/* Chừa đường may: chỉ áo, mẫu mới có; bản cũ giữ nguyên lưới; hoa văn tính theo phần còn thấy sau khi may. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { ShapePieceOut, ShapeReq } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { editReq, frameOf } from "@/lib/knit/pieceShape";
import { NO_SEAM, SEAM, seamNote, seamParts } from "@/lib/knit/seam";
import type { GaugeId } from "@/lib/knit/types";
import { fabricsOf, packageOf } from "@/lib/garment/fabric";
import { centers, freshGarment, motifOf, newItem, wales } from "@/lib/garment/garment";
import { specOf } from "@/lib/garment/link";
import { clothSet, loadSet, topOf, type PieceSet } from "@/lib/garment/pieces";
import type { GarmentSpec } from "@/lib/garment/types";

const FX = JSON.parse(fs.readFileSync(new URL("./fixtures/ao_3d.json", import.meta.url), "utf8")) as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const NECK = JSON.parse(fs.readFileSync(new URL("./fixtures/ao_3d_neck.json", import.meta.url), "utf8")) as { defaults: unknown };
const G = FALLBACK_GAUGES["12G"], raw = FX.sets["12GM"], DX = 2, TOP = 3;
/** Máy chủ giả: có mục chừa thì coi 2 kim mỗi bên, 3 hàng trên cùng của hình có sẵn là phần nằm trong đường may. */
const sewn = (o: ShapePieceOut): ShapePieceOut => ({ ...o, finished: { dx: DX, top: TOP, w: o.widest - DX * 2, h: o.total_rows - TOP, span: Array.from({ length: o.total_rows - TOP }, () => [0, o.widest - DX * 2] as [number, number]) } });
let asked: ShapeReq[] = [];
const band = { ...raw.out.front, id: "neck", kind: "band", widest: 200, total_rows: 40, hem_rows: 0, neck_line: [], messages: [] } as unknown as ShapePieceOut;
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  if (new URL(url).pathname === "/api/shaping/defaults") return new Response(JSON.stringify(NECK.defaults), { status: 200 });
  const items = JSON.parse(String(init!.body)).items as ShapeReq[];
  asked.push(...items);
  return new Response(JSON.stringify({ pieces: Object.fromEntries(items.map((i) => { const o = i.kind === "band" ? band : raw.out[i.kind as "front"]; return [i.id, i.seam ? sewn(o) : o]; })), checks: [], neck_opening_cm: 50 }), { status: 200 });
}) as typeof fetch;
const spec = FX.specs["12G"], withSeam = { ...spec, parts: seamParts(spec.parts, SEAM) };
const load = (s: GarmentSpec) => { asked = []; return loadSet(s, 1, G); };

test("Áo mới có chừa 0,5 cm; áo lưu trước đây không gửi gì thêm", async () => {
  assert.deepEqual(freshGarment().seam, { side: .5, armhole: .5, shoulder: .5, neck: .5, w: 0, l: 0 });
  const old = await specOf({ spec, gauge: "12G" }), now = await specOf({ spec, gauge: "12G", seam: SEAM });
  assert.ok(old.parts.every((p) => p.reqs.every((r) => !("seam" in r))));
  assert.ok(now.parts.filter((p) => p.reqs[0].kind !== "band").every((p) => p.reqs.every((r) => r.seam === SEAM)));
  const s = await load(old);
  assert.ok(asked.every((r) => !r.seam && !("folded" in r)));
  assert.equal(topOf(s, "front"), 0);
  assert.deepEqual([s.npc, s.rpc], [s.own.npc, s.own.rpc]);
});

test("Bo cổ đi theo phần chừa của áo, khổ may lên người trừ phần nằm trong đường may", async () => {
  const s = await load(withSeam), neck = asked.find((r) => r.kind === "band")!;
  assert.deepEqual(neck.seam, SEAM); assert.equal(neck.folded, true);
  assert.deepEqual([s.collar.w, s.collar.h], [200 - DX * 2, 40 - TOP]);
  assert.equal(clothSet(s).front.w, s.out.front.widest - DX * 2);
  assert.deepEqual(clothSet(s).front.full, { w: s.out.front.widest, h: s.out.front.total_rows, dx: DX });
});

test("Bù %: mật độ dệt tăng đúng tỉ lệ, mật độ gốc của áo giữ nguyên", async () => {
  const s = await load({ ...spec, parts: seamParts(spec.parts, { ...NO_SEAM, w: 10, l: -5 }) });
  assert.ok(Math.abs(s.npc / s.own.npc - 1.1) < 1e-9 && Math.abs(s.rpc / s.own.rpc - .95) < 1e-9);
});

test("Hoa văn vòng nối khớp ở đường may, tính theo phần còn thấy; hình liền thì chạy hết phần chừa", async () => {
  const s = await load(withSeam), o = s.out.front, m = motifOf({ lib: {} }, "sao")!, vis = (o.widest - DX * 2) / s.npc, x0 = DX / s.npc;
  const apart = centers(newItem("sao", { mode: "band", y: 10, gap: 1 }), m, "front", s).at, step = apart[1][0] - apart[0][0];
  assert.ok(Math.abs(apart.length * step - vis) < 1e-9); // số lần lặp chẵn trên phần còn thấy
  assert.ok(Math.abs(apart[0][0] - x0 - step / 2) < 1e-9 && Math.abs(x0 + vis - apart.at(-1)![0] - step / 2) < 1e-9);
  assert.ok(Math.abs(apart[0][1] - (TOP / s.rpc + s.m.armhole_depth + 10)) < 1e-9); // cách nách đúng 10 cm sau khi may
  const solid = centers(newItem("sao", { mode: "band", y: 10, gap: 0 }), m, "front", s).at, w = solid[1][0] - solid[0][0];
  assert.ok(solid[0][0] - w / 2 < 0 && solid.at(-1)![0] + w / 2 > wales(o, s));
});

test("Studio: đổi phần chừa của một mảnh thì cả bộ đổi theo, bo rời giữ nguyên; mẫu cũ không có số hàng chừa", () => {
  const front = spec.parts.find((p) => p.id === "front")!, cuff = { ...front, id: "bo", reqs: front.reqs.map((r) => ({ ...r, kind: "band" as const })) };
  const next = editReq([...spec.parts, cuff], "front", 1, { ...front.reqs[1], seam: SEAM });
  assert.ok(next.filter((p) => p.id !== "bo").every((p) => p.reqs.every((r) => r.seam === SEAM)));
  assert.ok(next.at(-1)!.reqs.every((r) => !r.seam));
  assert.equal(frameOf(raw.out.front, G, "hem").top, undefined);
  assert.equal(frameOf(sewn(raw.out.front), G, "hem").top, TOP);
});

test("Phiếu cho thợ ghi phần chừa và ghi rõ là số tạm; áo cũ không có dòng này", async () => {
  assert.equal(seamNote(undefined, "front"), ""); assert.equal(seamNote(NO_SEAM, "front"), "");
  assert.equal(seamNote({ ...SEAM, side: .7, w: 3 }, "sleeve"), "Đã chừa đường may (cm): bụng tay 0,7, mũ tay 0,5. Đã bù khi dệt: ngang 3%. Số tạm, chờ xưởng.");
  const notes = async (seam?: typeof SEAM) => { const g = { ...freshGarment(), seam, items: [] }, sp = seam ? withSeam : spec; return fabricsOf(g, await load(sp), sp, G).map((f) => packageOf(f, g, "A", "m").warnings!.filter((w) => w.includes("đường may")).length); };
  assert.deepEqual(await notes(SEAM), [1, 1, 1, 1]);
  assert.deepEqual(await notes(), [0, 0, 0, 0]);
});
