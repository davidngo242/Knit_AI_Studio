import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import type { GaugeId } from "@/lib/knit/types";
import { BODIES, personSize, sizeOf } from "@/lib/garment/body";
import { BASE_M, EASES, FIT_SIZE, baseIndex, fitMeasures, minRound, refit, withFit } from "@/lib/garment/fit";
import { freshGarment } from "@/lib/garment/garment";
import { garmentFromRecord, garmentInput } from "@/lib/garment/kho";
import { openPiece, sendPiece, specOf } from "@/lib/garment/link";
import type { PieceSet } from "@/lib/garment/pieces";
import type { Garment, GarmentSpec } from "@/lib/garment/types";
import type { ProjectRecord } from "@/lib/api";

const read = (f: string) => JSON.parse(fs.readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8"));
const FX = read("ao_3d.json") as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const NECK = read("ao_3d_neck.json") as { defaults: { measurements: Record<string, number> }; sets: Record<"v", PieceSet> };
const t = (s: string) => s, G = FALLBACK_GAUGES["12G"], set = FX.sets["12GM"];
/** Máy chủ giả: số đo nào cũng trả hình mảnh size M, đủ để xét đường đi của số đo. */
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  const { pathname } = new URL(url), body = init?.body ? JSON.parse(String(init.body)) : {}, json = (v: unknown) => new Response(JSON.stringify(v), { status: 200, headers: { "content-type": "application/json" } });
  if (pathname === "/api/shaping/defaults") return json(NECK.defaults);
  if (pathname === "/api/shaping/grade") { const s = FX.specs["12G"]; return json({ sizes: s.sizes, measurements: Object.fromEntries(s.sizes.map((q, i) => [q, s.parts[0].reqs[i].measurements])) }); }
  const items = body.items as { id: string; kind: string }[];
  return json({ pieces: Object.fromEntries(items.map((i) => [i.id, i.kind === "band" ? NECK.sets.v.collar.out : set.out[i.kind as "front"]])), checks: [], neck_opening_cm: 50 });
}) as typeof fetch;

const PERSON = { name: "A", size: { height: 172, chest: 104, waist: 92, hip: 101 } };
const tailored = (over: Partial<Garment> = {}): Garment => ({ ...refit({ ...freshGarment(), sex: "nam", person: PERSON, ...over }, 10), size: FIT_SIZE });
const last = (s: GarmentSpec, k: string) => s.parts.find((p) => p.id === k)!.reqs.at(-1)!;

test("Mốc size M khớp số đo mặc định của máy chủ", () => assert.deepEqual(BASE_M, NECK.defaults.measurements));

test("Áo rộng đúng bằng ngực cộng độ rộng, người to hơn thì áo to hơn", () => {
  for (const sex of ["nu", "nam"] as const) for (const [, ease] of EASES) {
    let was = 0;
    for (const s of ["S", "M", "L", "XL"]) {
      const b = BODIES[sex][s], m = fitMeasures(b, ease), want = Math.max(b.chest + ease, minRound(b));
      assert.ok(Math.abs(m.chest_width * 2 - want) <= .5, `${sex} ${s} +${ease}: ${m.chest_width * 2} / ${want}`);
      assert.ok(m.chest_width > was); was = m.chest_width;
      assert.ok(m.shoulder_width < m.chest_width && m.upper_arm_width * 2 > b.arm && m.cuff_width * 2 > b.wrist);
    }
  }
  const tall = fitMeasures(personSize("nam", { height: 190, chest: 95 }), 10), short = fitMeasures(personSize("nam", { height: 160, chest: 95 }), 10);
  assert.ok(tall.body_length > short.body_length + 8 && tall.sleeve_length > short.sleeve_length + 5);
});

test("Người hông to hơn ngực: thân áo nới theo hông", () => {
  const b = personSize("nu", { height: 158, chest: 80, waist: 75, hip: 110 }), m = fitMeasures(b, 4);
  assert.ok(m.chest_width * 2 >= 104 && m.chest_width * 2 < 106);
});

test("Áo lửng tay ngắn may theo người vẫn lửng, tay ngắn", () => {
  const b = BODIES.nu.M, m = fitMeasures(b, 10, { ...BASE_M, body_length: 48, sleeve_length: 14, cuff_height: 3, cuff_width: 16 });
  assert.ok(m.body_length < 50 && m.sleeve_length < 17 && m.cuff_width > 13);
});

test("Thêm size Đo riêng ở cuối, size cũ và size gốc giữ nguyên", async () => {
  const g = tailored(), spec = await specOf(g), std = await specOf({ gauge: "12G", seam: g.seam });
  assert.deepEqual(spec.sizes, [...std.sizes, FIT_SIZE]);
  assert.equal(baseIndex(spec.sizes), baseIndex(std.sizes));
  assert.equal(baseIndex(["A", "B", "C", "D", FIT_SIZE]), baseIndex(["A", "B", "C", "D"]));
  spec.parts.forEach((p, i) => assert.deepEqual(p.reqs.slice(0, -1), std.parts[i].reqs));
  for (const k of ["front", "back", "sleeve"]) assert.equal(last(spec, k).measurements!.chest_width, 57);
  assert.ok(!("cap_block" in last(spec, "front").measurements!)); // máy chủ không nhận số đo lạ
  const once = withFit(FX.specs["12G"], g.fit);
  assert.deepEqual(withFit(once, g.fit), once); // thêm lần nữa thì thay, không nhân đôi
});

test("Đổi cỡ kim: tổng dài tay giữ nguyên, chỉ mũ tay đổi theo kiểu tạo dáng", async () => {
  const m = (await Promise.all((["7G", "12G"] as const).map(async (gauge) => last(withFit(FX.specs[gauge], tailored().fit), "sleeve").measurements!)));
  assert.equal(m[0].sleeve_length + m[0].cap_height, m[1].sleeve_length + m[1].cap_height);
  assert.ok(m[1].cap_height > m[0].cap_height);
});

test("Sửa số đo người thì áo tính lại; áo không may theo người giữ nguyên", () => {
  const g = tailored(), big = refit({ ...g, person: { size: { ...PERSON.size, chest: 120 } } });
  assert.equal(big.fit!.ease, 10);
  assert.equal(big.fit!.m.chest_width, 65);
  const plain = freshGarment();
  assert.equal(refit(plain), plain);
  assert.deepEqual(refit(g).fit, { ease: 10, m: fitMeasures(sizeOf(g), 10) });
});

test("Lưu rồi mở lại giữ đúng số đo áo đã tính", () => {
  const g = tailored(), input = garmentInput(g, set, "");
  assert.ok(input.tags!.includes(`Size ${FIT_SIZE}`));
  const back = garmentFromRecord({ id: "x", name: g.name, data: JSON.parse(JSON.stringify(input.data)) } as unknown as ProjectRecord);
  assert.deepEqual([back.size, back.fit, back.person], [FIT_SIZE, g.fit, PERSON]);
});

test("Mở ở Studio rồi đưa về: vẫn là áo may theo người, kể cả khi đã chọn kiểu cổ", async () => {
  for (const neck of [undefined, { kind: "v" as const }]) {
    const g = tailored(neck && { neck }), { doc } = await openPiece(g, "front", G, null, t);
    assert.equal(doc.P.shape!.sizes[doc.P.shape!.size], FIT_SIZE);
    const { garment } = await sendPiece(doc, g, G, t);
    assert.deepEqual([garment.size, garment.fit, garment.spec, garment.neck?.kind], [FIT_SIZE, g.fit, undefined, neck?.kind]);
  }
});

test("Số đo đã sửa ở Studio thì áo theo số đó, không tính đè", async () => {
  const g = tailored(), { doc } = await openPiece(g, "front", G, null, t), sh = structuredClone(doc.P.shape!);
  for (const p of sh.parts) if (p.reqs[4].measurements) p.reqs[4].measurements.body_length = 70;
  const { garment } = await sendPiece({ ...doc, P: { ...doc.P, shape: sh } }, g, G, t);
  assert.equal(garment.fit, undefined);
  assert.equal(last(await specOf(garment), "front").measurements!.body_length, 70);
  assert.notEqual(last(await specOf(refit(garment, 10)), "front").measurements!.body_length, 70); // bấm May theo người lần nữa thì tính lại
});

test("Vai rộng: cổ sau sâu thêm ở size Đo riêng, size có sẵn không đổi", async () => {
  const spec = await specOf({ ...tailored(), neck: { kind: "turtle" } }), reqs = spec.parts[0].reqs;
  assert.deepEqual(reqs.map((r) => r.measurements!.neck_depth_back), [2, 2, 2, 2, 3]);
});
