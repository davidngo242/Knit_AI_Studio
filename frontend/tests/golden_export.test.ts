/* Bộ mẫu chuẩn (tests/shared/golden, đọc README ở đó): mẫu lưu trước 23/12/2026 vẫn ra đúng yêu cầu xuất cũ, dù mật độ trong hồ sơ máy đã đổi.
   Máy chủ giả trả hình mảnh ghi sẵn theo mật độ gửi kèm; không gửi kèm thì theo preset của nó, như máy chủ thật. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test, { after, before } from "node:test";
import { gunzipSync } from "node:zlib";
import { toGauge, type MachinePreset, type PackageIn, type ProjectRecord } from "@/lib/api";
import { collarDoc, inspect, packageOf, pieceDoc } from "@/lib/garment/fabric";
import { compose, strayHand, gridKey, newItem } from "@/lib/garment/garment";
import { garmentFromRecord, isSaved } from "@/lib/garment/kho";
import { densityAsk, openPiece, sendPiece, sentNote, specOf } from "@/lib/garment/link";
import { KEYS, loadSet } from "@/lib/garment/pieces";
import { programOfGarment } from "@/lib/garment/program";
import type { Garment } from "@/lib/garment/types";
import { computeGrid } from "@/lib/knit/engine";
import { docFromRecord } from "@/lib/knit/docio";
import { handCells } from "@/lib/knit/handwork";
import { packageOfDoc } from "@/lib/knit/package";
import { noDensity } from "@/lib/knit/pieceShape";
import { OLD_PINS, pinned, pinsOf } from "@/lib/knit/pins";
import { programOfDoc, unpackLayer } from "@/lib/knit/program";
import type { Doc, GaugeId, GaugeInfo } from "@/lib/knit/types";

type Gauges = Record<GaugeId, GaugeInfo>;
type Density = { wales: number; courses: number };
interface Sample { api: "garment" | "package"; record: ProjectRecord; request: PackageIn & { pieces?: PackageIn[] } }
const DIR = new URL("../../tests/shared/golden/", import.meta.url), raw = (f: string) => fs.readFileSync(new URL(f, DIR));
const unzip = <T,>(f: string): T => JSON.parse(gunzipSync(raw(f)).toString());
const NAMES = Object.keys(JSON.parse(raw("files.json").toString())), sample = (n: string) => unzip<Sample>(`${n}.json.gz`);
const presets = JSON.parse(raw("presets.json").toString()).presets as MachinePreset[];
const frozen = Object.fromEntries(presets.map((p) => [p.id, toGauge({ ...p, pending: true })])) as Gauges;
/** Mật độ David nêu 22/12 (12G 8 kim/cm, 7G 4 kim/cm), để thử. */
const trial: Gauges = { "7G": { ...frozen["7G"], npc: 4, rpc: 5.7 }, "12G": { ...frozen["12G"], npc: 8, rpc: 11.4 } };
const t = (s: string, v?: Record<string, string | number>) => Object.entries(v ?? {}).reduce((x, [k, y]) => x.replaceAll(`{${k}}`, String(y)), s);

/* ---------- máy chủ giả ---------- */
interface Item { preset_id: GaugeId; density?: Density }
const strip = ({ density, ...i }: Item) => { void density; return i; };
const sorted = (v: unknown): unknown => (Array.isArray(v) ? v.map(sorted) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sorted((v as Record<string, unknown>)[k])])) : v);
const keyOf = (path: string, body: { items?: Item[] } | null, d: Density) => JSON.stringify([path, sorted(body?.items ? { items: body.items.map(strip) } : body), d.wales, d.courses]);
const shapes = new Map(unzip<{ path: string; body: { items?: Item[] } | null; density: Density; out: unknown }[]>("shapes.json.gz").map((s) => [keyOf(s.path, s.body, s.density), s.out]));
let server = frozen;
const realFetch = globalThis.fetch;
before(() => {
  globalThis.fetch = (async (url: string, init?: RequestInit) => {
    const path = url.slice(url.indexOf("/api/")), body = init?.body ? JSON.parse(String(init.body)) : null;
    const id: GaugeId = body?.items?.[0].preset_id ?? body?.preset_id ?? path.slice(-3).replace("=", ""), G = server[id];
    const out = shapes.get(keyOf(path, body, body?.items?.[0].density ?? { wales: Math.round(G.npc * 10), courses: Math.round(G.rpc * 10) }));
    return out ? Response.json(out) : Response.json({ detail: `Bộ mẫu chuẩn chưa ghi hình cho ${path}: ${String(init?.body).slice(0, 300)}` }, { status: 500 });
  }) as typeof fetch;
});
after(() => { globalThis.fetch = realFetch; });

/* ---------- như app: mở mẫu rồi bấm xuất ---------- */
const setOf = async (g: Garment, G: GaugeInfo) => { const spec = await specOf(g); return { spec, set: await loadSet(spec, Math.max(0, spec.sizes.indexOf(g.size)), pinned(G, g.pins)) }; };
async function fabrics(g: Garment, gauges: Gauges) {
  const G = gauges[g.gauge], { spec, set } = await setOf(g, G), collar = collarDoc(g, set, G, t);
  return [...KEYS.map((k) => inspect(k, pieceDoc(g, k, spec, set, G, null, t), G)), inspect("collar", collar!, G)];
}
const garmentPieces = async (g: Garment, gauges: Gauges): Promise<PackageIn[]> => (await fabrics(g, gauges)).map((f) => packageOf(f, g, "A1", "apex3"));
const studioPiece = (doc: Doc, gauges: Gauges) => packageOfDoc(doc, computeGrid(doc.P, doc.set, doc.edits, doc.sedits), gauges[doc.P.gauge], { project_id: null, yarn_type: "Cotton", code: "A1", machine: "apex3", mockup_png: null });
const exported = async (s: Sample, gauges: Gauges) => { server = gauges; return s.api === "garment" ? garmentPieces(garmentFromRecord(s.record), gauges) : [studioPiece(docFromRecord(s.record), gauges)]; };
const sizeOf = (p: PackageIn) => `${p.grid[0].length} × ${p.grid.length}`;

for (const [label, gauges] of [["như lúc lưu", frozen], ["đã đổi", trial]] as const) test(`Mẫu đã lưu ra đúng yêu cầu xuất cũ khi mật độ của hồ sơ máy ${label}`, async () => {
  for (const n of NAMES) {
    const s = sample(n), want = s.request.pieces ?? [s.request], got = await exported(s, gauges);
    assert.equal(got.length, want.length, n);
    want.forEach((w, i) => {
      const { density, ...rest } = got[i] as PackageIn & Record<string, unknown>, { wales, courses } = OLD_PINS[w.gauge]!;
      assert.deepEqual(density, { wales, courses, pending: true }, n);
      for (const k of new Set([...Object.keys(w), ...Object.keys(rest)])) assert.ok(JSON.stringify((w as unknown as Record<string, unknown>)[k]) === JSON.stringify(rest[k]), `${n}, ${w.piece}: ${k} khác bản cũ`);
    });
  }
});

test("Không ghi mật độ thì áo đổi lưới theo hồ sơ máy: phép thử trên bắt được lỗi này", async () => {
  server = trial;
  const g = garmentFromRecord(sample("garment_12g_default").record), at = async (x: Garment) => sizeOf((await garmentPieces(x, trial))[0]);
  assert.equal(await at(g), "236 × 415");
  assert.equal(await at({ ...g, pins: undefined }), "400 × 707");
  // bấm "Tính lại theo số hiện tại" thì theo số mới, mẫu có số đo riêng cũng vậy
  assert.equal(await at({ ...g, pins: pinsOf(trial) }), "400 × 707");
  const own = garmentFromRecord(sample("garment_12g_own_sizes").record), was = await at(own), now = await at({ ...own, pins: pinsOf(trial), spec: { ...own.spec!, parts: noDensity(own.spec!.parts) } });
  assert.notEqual(now, was);
});

test("Mở áo cũ chỉ đọc: chưa sửa gì thì vẫn là đã lưu", () => {
  for (const n of NAMES.filter((x) => x.startsWith("garment"))) { const s = sample(n), g = garmentFromRecord(s.record); assert.ok(isSaved(g)); assert.deepEqual(g.pins, OLD_PINS); assert.equal((s.record.data as { garment: Garment }).garment.pins, undefined); }
});

test("Hồ sơ máy đã đổi: mở mảnh của áo cũ ở Studio, sửa rồi đưa về, lưới và mật độ của áo giữ nguyên", async () => {
  server = trial;
  const G = trial["7G"], g = garmentFromRecord(sample("garment_7g_edited").record), { set } = await setOf(g, G), seen = Array.from(compose(g, "front", set).g).join();
  const { doc, stray } = await openPiece(g, "front", G, null, t);
  assert.equal(stray, 0);
  assert.equal(doc.sedits.length, g.stitch!.front!.sedits.length);
  assert.deepEqual(doc.P.pins, OLD_PINS);
  assert.equal(densityAsk(doc, g, G, t), null);
  const res = await sendPiece(doc, g, G, t);
  assert.deepEqual(res.garment.pins, OLD_PINS);
  assert.equal(Array.from(compose(res.garment, "front", set).g).join(), seen);
  assert.deepEqual([res.lost, res.replaced, sentNote(res, t)], [0, 0, ""]);
  // áo đang mở đã tính lại theo số mới: hỏi trước khi đưa mảnh theo số cũ lên
  assert.match(densityAsk(doc, { ...g, pins: pinsOf(trial) }, G, t)!, /28 kim × 40 hàng.*40 kim × 57 hàng/);
  assert.equal(densityAsk(doc, { ...g, id: "khac", pins: pinsOf(trial) }, G, t), null);
});

test("Dời hoa văn trên áo: báo đúng số mũi sửa tay không còn dùng được, và số mũi bị thay khi đưa mảnh về", async () => {
  server = frozen;
  const G = frozen["7G"], g = garmentFromRecord(sample("garment_7g_edited").record), hand = 20; // mẫu có 575 mũi ở lớp mũi: 20 sửa tay, còn lại máy chèn
  const { set } = await setOf(g, G), key = (x: Garment) => { const c = compose(x, "front", set); return gridKey(c.g, c.W); };
  assert.equal(strayHand(g, "front", key(g)), 0);
  const moved: Garment = { ...g, items: [...g.items, newItem("tim", { y: 30, x: 6 })] };
  assert.equal(strayHand(moved, "front", key(moved)), hand);
  const { doc, stray } = await openPiece(moved, "front", G, null, t);
  assert.deepEqual([stray, handCells([], doc.sedits).size], [hand, 0]);
  const res = await sendPiece(doc, moved, G, t);
  assert.equal(res.replaced, hand);
  assert.match(sentNote(res, t), /^20 mũi sửa tay cũ/);
});

test("Hồ sơ bài dệt của mẫu cũ: đúng lưới của gói xuất cũ, áo đủ 5 mảnh, mật độ theo mẫu", async () => {
  server = trial;
  const same = ["grid", "stitches", "base_stitches", "palette", "color_names", "yarn_codes", "back", "float_limit"] as const;
  for (const n of NAMES) {
    const s = sample(n), all = s.request.pieces ?? [s.request], g = s.api === "garment" ? garmentFromRecord(s.record) : null;
    const body = g ? programOfGarment(g, await fabrics(g, trial), trial[g.gauge]) : programOfDoc(docFromRecord(s.record), trial[s.record.gauge as GaugeId]);
    const want = g ? [0, 1, 2, 2, 3].map((i) => all[i]) : all, { wales, courses } = OLD_PINS[s.record.gauge as GaugeId]!;
    if (g) assert.deepEqual(body.pieces!.map((p) => [p.id, p.name, p.count, p.size]), [["front", "Thân trước"], ["back", "Thân sau"], ["sleeve_l", "Tay trái"], ["sleeve_r", "Tay phải"], ["collar", "Bo cổ"]].map((x) => [...x, 1, g.size]));
    assert.deepEqual(body.pins!.density, [wales, courses], n);
    assert.equal(body.pieces!.length, want.length);
    want.forEach((w, i) => { for (const k of same) assert.ok(JSON.stringify(body.pieces![i][k]) === JSON.stringify(w[k]), `${n}, ${w.piece}: ${k}`); });
    assert.ok(body.pieces!.every((p) => !p.notes.some((x) => /^Dệt \d/.test(x))), "hai tay là hai mảnh, không ghi dệt 2 chiếc");
    if (process.env.PROGRAM_OUT) fs.writeFileSync(`${process.env.PROGRAM_OUT}/${n}.json`, JSON.stringify({ record: s.record, body }));
  }
});

test("Lớp lưới trong hồ sơ: trình duyệt đọc ra cùng lưới với máy chủ, file hỏng thì báo", () => {
  const f = JSON.parse(raw("../program_layers.json").toString());
  for (const c of f.cases) assert.deepEqual(unpackLayer(c.packed), c.grid);
  for (const b of f.broken) assert.throws(() => unpackLayer(b));
});
