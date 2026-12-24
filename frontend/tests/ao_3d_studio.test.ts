import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { ProjectRecord } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid, serialize } from "@/lib/knit/engine";
import { kitOf } from "@/lib/knit/kitSet";
import type { Doc, GaugeId } from "@/lib/knit/types";
import { freshGarment, newItem } from "@/lib/garment/garment";
import { isSynced, openPiece, openWorn, sendWorn, wornKey, wornPart } from "@/lib/garment/link";
import type { PieceSet } from "@/lib/garment/pieces";
import type { Garment, GarmentSpec } from "@/lib/garment/types";
import { fakeLibrary } from "./fixtures/fake_library";

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8"));
const FX = read("ao_3d.json") as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const NECK = read("ao_3d_neck.json") as { defaults: unknown; sets: Record<"v" | "turtle", PieceSet> };
const t = (s: string) => s, G = FALLBACK_GAUGES["12G"], never = () => assert.fail("không được hỏi");
const shirt = (over: Partial<Garment> = {}): Garment => ({ ...freshGarment(), items: [newItem("tim", { y: 24 }), newItem("sao", { mode: "band", y: 9 })], ...over });

/** Máy chủ giả: hình mảnh ghi sẵn, và thư viện có các mẫu `docs`. */
function serve(docs: Doc[] = []) {
  const recs = docs.map((d, i) => ({ name: d.P.name, gauge: d.P.gauge, status: d.status, tags: d.tags, data: serialize(d), id: `m${i}`, kind: "app", updated: 100 - i }) as unknown as ProjectRecord), lib = fakeLibrary(recs.map((record) => ({ id: record.id, record })));
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const { pathname } = new URL(url), body = init?.body ? JSON.parse(String(init.body)) : {};
    if (pathname === "/api/projects") return Response.json(recs);
    if (pathname.startsWith("/api/projects/")) return lib.fetch(url, init);
    if (pathname === "/api/shaping/defaults") return Response.json(NECK.defaults);
    if (pathname === "/api/shaping/grade") { const s = FX.specs["12G"]; return Response.json({ sizes: s.sizes, measurements: Object.fromEntries(s.sizes.map((q, i) => [q, s.parts[0].reqs[i].measurements])) }); }
    const items = body.items as { id: string; kind: string; neck?: string }[], from = items.some((i) => i.neck === "v") ? NECK.sets.v : FX.sets["12GM"];
    return Response.json({ pieces: Object.fromEntries(items.map((i) => [i.id, i.kind === "band" ? NECK.sets.v.collar.out : from.out[i.kind as "front"]])), checks: [], neck_opening_cm: 50 });
  }) as typeof fetch;
}
const worn = (g: Garment, key: "front" | "back" | "sleeve" | "collar", live = true, ask: (m: string) => boolean = never, from: Doc | null = null) => openWorn(g, key, FALLBACK_GAUGES, from, live, t, ask);
const paint = (d: Doc): Doc => ({ ...d, edits: [[200, 100, 1], [200, 101, 1]] });

test("Mở áo 3D ở Studio: bộ mảnh đủ thân trước, thân sau, tay, bo cổ; tên mảnh theo kiểu cổ", async () => {
  serve();
  const g = shirt({ neck: { kind: "v", color: "#1f2f4a" } }), front = await worn(g, "front"), sh = front.doc.P.shape!;
  assert.deepEqual(sh.parts.map((p) => wornPart(p, sh.size)), ["front", "back", "sleeve", "collar"]);
  assert.ok(sh.parts.every((p) => p.reqs.length === sh.sizes.length));
  assert.deepEqual(kitOf(front.doc.tags), { kit: g.id, part: "front", size: 1 });
  assert.equal(front.doc.P.piece, "vneck");
  assert.equal((await worn(g, "back")).doc.P.piece, "back");
  const { P } = (await worn(g, "collar")).doc, band = NECK.sets.v.collar;
  assert.deepEqual([wornKey(P), P.W, P.H, P.pal], ["collar", band.w, band.h, ["#1f2f4a"]]);
});

test("Chỉ xem mảnh rồi chuyển: áo giữ nguyên, kể cả màu vừa đổi ở màn 3D", async () => {
  serve();
  const g = shirt(), front = await worn(g, "front"), later = { ...g, ground: "#2f6b4a" };
  assert.ok(isSynced(front.doc));
  assert.equal((await sendWorn({ ...front.doc }, later, G, t)).garment, later);
  const drawn = (await sendWorn(paint(front.doc), later, G, t)).garment; // có sửa thì nhận phần sửa, vẫn giữ màu mới
  assert.deepEqual([drawn.ground, drawn.items.length], ["#2f6b4a", 3]);
  assert.equal(drawn.spec, undefined);
});

test("Bo cổ sửa ở Studio: đổi màu thì áo đổi theo, hoa văn thì báo là áo không hiện", async () => {
  serve();
  const g = shirt(), { doc } = await worn(g, "collar");
  const red = await sendWorn({ ...doc, P: { ...doc.P, pal: ["#ff0000"] } }, g, G, t);
  assert.deepEqual([red.garment.neck?.color, red.note], ["#ff0000", ""]);
  const two: Doc = { ...doc, P: { ...doc.P, pal: [...doc.P.pal, "#ffffff"], rgb: [...doc.P.rgb, [255, 255, 255]], names: [...doc.P.names, "Trắng"] }, set: { ...doc.set, colors: 2 }, edits: [[5, 5, 1]] };
  const res = await sendWorn(two, g, G, t);
  assert.ok(res.note.includes("bo cổ"));
  assert.deepEqual(res.garment.neck, g.neck);
});

test("Mảnh đã lưu: mở lại đúng mẫu đó, không sinh mẫu mới; áo đổi màu thì tính lại trên chính mẫu đó", async () => {
  serve();
  const g = shirt(), first = (await worn(g, "back")).doc;
  serve([first]);
  const again = await worn(g, "back");
  assert.deepEqual([again.doc.serverId, again.dirty, again.row?.id], ["m0", false, "m0"]);
  const next = await worn({ ...g, ground: "#2f6b4a" }, "back");
  assert.deepEqual([next.doc.serverId, next.dirty, next.doc.P.pal[0]], ["m0", true, "#2f6b4a"]);
  assert.equal(kitOf(next.doc.tags)?.part, "back");
});

test("Mảnh đã lưu có sửa riêng mà áo chưa có: hỏi trước khi thay; áo không mở thì lấy bản đã lưu và đưa phần sửa lên áo", async () => {
  serve();
  const g = shirt(), mine = paint((await worn(g, "front")).doc), cell = (d: Doc) => computeGrid(d.P, d.set, d.edits, d.sedits).m[200][100];
  serve([mine]);
  let asked = 0;
  assert.equal(cell((await worn(g, "front", true, () => { asked++; return false; })).doc), 1);
  const taken = await worn(g, "front", true, () => { asked++; return true; });
  assert.deepEqual([asked, cell(taken.doc), taken.doc.serverId], [2, 0, "m0"]);
  const alone = await worn(g, "front", false);
  assert.equal(cell(alone.doc), 1);
  assert.equal(cell((await openPiece(alone.garment, "front", G, null, t)).doc), 1);
});
