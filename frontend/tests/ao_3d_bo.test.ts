/* Áo 3D: bo gấu, bo tay chọn riêng từng chỗ dệt liền, dệt rời, không bo; tổng dài áo, dài tay giữ nguyên. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import type { ShapePieceOut, ShapeReq } from "@/lib/api";
import { fabricsOf, packageOf, partsOf } from "@/lib/garment/fabric";
import { compose, freshGarment, wornGrid } from "@/lib/garment/garment";
import { sendPiece, specOf, openPiece } from "@/lib/garment/link";
import { clothSet, loadSet, ownRib, partOf, ribOf, trimPart, type PieceSet } from "@/lib/garment/pieces";
import { programOfGarment } from "@/lib/garment/program";
import type { Garment, GarmentSpec } from "@/lib/garment/types";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { freshKit, productOf } from "@/lib/knit/kit";
import { editReq, kitParts } from "@/lib/knit/pieceShape";
import { TURN_CM, type RibWay } from "@/lib/knit/seam";
import type { GaugeId } from "@/lib/knit/types";

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8"));
const FX = read("ao_3d.json") as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const NECK = read("ao_3d_neck.json") as { defaults: { measurements: Record<string, number> } };
const G = FALLBACK_GAUGES["12G"], t = (s: string) => s, BOTTOM = 3;
const band = (W: number, H: number): ShapePieceOut => ({ ...FX.sets["12GM"].out.front, widest: W, total_rows: H, hem_rows: 0, neck_line: [], messages: [], finished: undefined, profile: Array.from({ length: H }, () => [[0, W]]) });

/** Máy chủ giả: hình thân, tay ghi sẵn; mảnh không có bo liền thì khuất 3 hàng đầu. */
let asked: ShapeReq[] = [];
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  const { pathname } = new URL(url), body = init?.body ? JSON.parse(String(init.body)) : {};
  if (pathname === "/api/shaping/defaults") return Response.json(NECK.defaults);
  if (pathname === "/api/shaping/grade") { const s = FX.specs["12G"]; return Response.json({ sizes: s.sizes, measurements: Object.fromEntries(s.sizes.map((q, i) => [q, s.parts[0].reqs[i].measurements])) }); }
  const items = body.items as ShapeReq[], of = (r: ShapeReq): ShapePieceOut => {
    if (r.kind === "band") return band(Math.round(r.width_cm! * G.npc), Math.round(r.height_cm! * G.rpc));
    const o = FX.sets["12GM"].out[r.kind], open = r.measurements?.[r.kind === "sleeve" ? "cuff_height" : "hem_height"] === 0;
    return open ? { ...o, hem_rows: 0, finished: { dx: 0, top: 0, w: o.widest, h: o.total_rows, bottom: BOTTOM, span: o.profile!.map((s) => [s[0][0], s.at(-1)![1]]) } } : o;
  };
  asked = items;
  return Response.json({ pieces: Object.fromEntries(items.map((r) => [r.id, of(r)])), checks: [], neck_opening_cm: 50 });
}) as typeof fetch;

const WAYS: RibWay[] = ["join", "apart", "none"], shirt = (hem?: RibWay, cuff?: RibWay): Garment => ({ ...freshGarment(), ribs: { hem, cuff } });
const at = (s: GarmentSpec, k: "front" | "back" | "sleeve", i = 1) => partOf(s, k)!.reqs[i], M = (r: ShapeReq) => ({ ...NECK.defaults.measurements, ...r.measurements });
const load = async (g: Garment) => { const spec = await specOf(g); return { spec, set: await loadSet(spec, 1, G) }; };

test("Mỗi chỗ một cách làm bo; tổng dài áo, dài tay không đổi ở mọi size", async () => {
  const base = await specOf(shirt());
  for (const hem of WAYS) for (const cuff of WAYS) {
    const s = await specOf(shirt(hem, cuff));
    assert.deepEqual([ownRib(s, "hem"), ownRib(s, "cuff")], [hem, cuff]);
    s.sizes.forEach((_, i) => {
      const rib = (k: "hem" | "cuff") => trimPart(s, k)?.reqs[i].height_cm ?? 0;
      for (const k of ["front", "back"] as const) assert.ok(Math.abs(M(at(s, k, i)).body_length + rib("hem") - M(at(base, k, i)).body_length) < .06);
      assert.ok(Math.abs(M(at(s, "sleeve", i)).sleeve_length + rib("cuff") - M(at(base, "sleeve", i)).sleeve_length) < .06);
      assert.equal(at(s, "back", i).turn_cm, hem === "none" ? TURN_CM : undefined);
      if (hem === "apart") assert.equal(trimPart(s, "hem")!.reqs[i].width_cm, M(at(s, "front", i)).chest_width);
      if (cuff === "apart") assert.equal(trimPart(s, "cuff")!.reqs[i].width_cm, 2 * M(at(s, "sleeve", i)).cuff_width);
    });
    assert.deepEqual([!!trimPart(s, "hem"), !!trimPart(s, "cuff")], [hem === "apart", cuff === "apart"]);
  }
});

test("Xuất cả áo có đủ bo dệt rời, không sinh bo khi dệt liền hoặc không bo; phiếu ghi cách làm mép", async () => {
  for (const hem of WAYS) for (const cuff of WAYS) {
    const g = shirt(hem, cuff), { spec, set } = await load(g), parts = fabricsOf(g, set, spec, G);
    const extra = [...(hem === "apart" ? ["hem"] : []), ...(cuff === "apart" ? ["cuff"] : [])];
    assert.deepEqual(parts.map((p) => p.key), ["front", "back", "sleeve", "collar", ...extra]);
    assert.deepEqual(partsOf(set), parts.map((p) => p.key));
    assert.deepEqual(programOfGarment(g, parts, G).pieces.map((p) => p.id), ["front", "back", "sleeve_l", "sleeve_r", "collar", ...(hem === "apart" ? ["hem_f", "hem_b"] : []), ...(cuff === "apart" ? ["cuff_l", "cuff_r"] : [])]);
    for (const p of parts.filter((x) => x.key === "hem" || x.key === "cuff")) {
      assert.ok(p.calc.S.every((row) => row.every((v, c) => v === (c % 2 ? 2 : 1))));
      const pack = packageOf(p, g, "", "");
      assert.equal(pack.count, 2); assert.match(pack.warnings!.join(" "), /hai đầu 0,5, cạnh ráp 0,5.*bo 1×1/); assert.deepEqual(pack.palette, [g.ground]);
    }
    const notes = (k: string) => packageOf(parts.find((p) => p.key === k)!, g, "", "").warnings!.join(" ");
    assert.equal(/Không bo: gập 2 cm/.test(notes("back")), hem === "none"); assert.equal(/mép ráp bo/.test(notes("back")), hem === "apart");
    assert.equal(/Không bo: gập 2 cm/.test(notes("sleeve")), cuff === "none"); assert.equal(/mép ráp bo/.test(notes("sleeve")), cuff === "apart");
  }
});

test("Áo lúc mặc: bỏ phần khuất, nối bo rời vào mép dưới; hoa văn không đổi chỗ", async () => {
  for (const way of WAYS) {
    const g = shirt(way, way), { set } = await load(g), c = clothSet(set);
    for (const k of ["front", "back", "sleeve"] as const) {
      const gr = compose(g, k, set), w = wornGrid(gr, set, k), rib = set.bands?.[k === "sleeve" ? "cuff" : "hem"]?.h ?? 0;
      assert.equal(w.H, gr.H - (way === "join" ? 0 : BOTTOM) + rib); assert.equal(rib > 0, way === "apart");
      assert.equal(w.H, c[k].full?.h ?? c[k].h); assert.equal(c[k].span.length, c[k].h);
      assert.deepEqual(w.g.slice(0, 50 * gr.W), gr.g.slice(0, 50 * gr.W));
      assert.equal(c[k].hem, way === "none" ? 0 : way === "apart" ? rib : gr.hem);
    }
  }
});

test("Đổi cỡ kim: bo rời theo cỡ kim của áo, kể cả bo 12G của áo 7G vẽ ở Studio", async () => {
  const parts = kitParts({ ...freshKit("round"), ribs: { hem: "apart", cuff: "apart" } }, productOf("round"), "7G");
  assert.equal(parts.find((p) => p.id === "cuff")!.gauge, "12G");
  const g: Garment = { ...freshGarment(), gauge: "7G", spec: { gauge: "7G", sizes: ["S", "M", "L", "XL"], parts } }, spec = await specOf(g);
  assert.deepEqual([ribOf(g, "hem"), ribOf(g, "cuff")], ["apart", "apart"]);
  await loadSet(spec, 1, FALLBACK_GAUGES["7G"]);
  const bo = trimPart(spec, "hem")!.reqs[1];
  assert.ok(asked.every((r) => r.preset_id === "7G"));
  const twelve = await specOf({ ...g, gauge: "12G" });
  assert.equal(trimPart(twelve, "hem")!.reqs[1].height_cm, bo.height_cm); // đổi cỡ kim không mất cỡ bo đã nhập
});

test("Qua Studio rồi về vẫn giữ cách làm bo; sửa rộng ngực, cửa tay thì bo rời đi theo", async () => {
  const g = shirt("none", "apart"), { doc } = await openPiece(g, "front", G, null, t), back = await sendPiece(doc, g, G, t);
  assert.deepEqual(back.garment.ribs, g.ribs); assert.equal(back.garment.spec, undefined);
  const { parts } = await specOf(shirt("apart", "apart")), front = parts.find((p) => p.id === "front")!, sleeve = parts.find((p) => p.id === "sleeve")!, w = (ps: typeof parts, id: string) => ps.find((p) => p.id === id)!.reqs[1].width_cm;
  assert.equal(w(editReq(parts, "front", 1, { ...front.reqs[1], measurements: { ...front.reqs[1].measurements, chest_width: 57 } }), "hem"), 57);
  assert.equal(w(editReq(parts, "sleeve", 1, { ...sleeve.reqs[1], measurements: { ...sleeve.reqs[1].measurements, cuff_width: 10 } }), "cuff"), 20);
  const own = parts.map((p) => (p.id === "hem" ? { ...p, reqs: p.reqs.map((r) => ({ ...r, width_cm: 45 })) } : p));
  assert.equal(w(editReq(own, "front", 1, { ...front.reqs[1], measurements: { ...front.reqs[1].measurements, chest_width: 57 } }), "hem"), 45); // bo tự nhập rộng khác thì giữ
});

test("Tạo mẫu mới: không bo thì không có mảnh bo, dài giữ nguyên; nháp cũ dệt rời cả hai chỗ vẫn mở đúng", () => {
  const p = productOf("round"), ids = (k: Parameters<typeof kitParts>[0]) => kitParts(k, p, "12G").map((x) => x.id), join = kitParts(freshKit("round"), p, "12G");
  assert.deepEqual(ids({ ...freshKit("round"), ribs: { hem: "none", cuff: "apart" } }), ["front", "back", "sleeve", "cuff", "neck"]);
  assert.deepEqual(ids({ ...freshKit("round"), apart: true }), ["front", "back", "sleeve", "cuff", "neck", "hem"]);
  const bare = kitParts({ ...freshKit("round"), ribs: { hem: "none", cuff: "none" } }, p, "12G");
  for (const [i, k, h] of [[0, "body_length", "hem_height"], [2, "sleeve_length", "cuff_height"]] as const) {
    const a = bare[i].reqs[1], b = join[i].reqs[1];
    assert.deepEqual([a.measurements![k], a.measurements![h], a.turn_cm], [b.measurements![k], 0, TURN_CM]);
  }
});
