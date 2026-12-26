import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { autoTuck, computeGrid } from "@/lib/knit/engine";
import { newMotifId, withAnchor } from "@/lib/knit/motif";
import type { Doc, GaugeId } from "@/lib/knit/types";
import { parsePeople } from "@/lib/garment/people";
import { BODIES, BODY_SIZES, LIMITS, makeBody, nearSize, personSize, sizeOf } from "@/lib/garment/body";
import { fromStudio, keyOf, toStudio } from "@/lib/garment/bridge";
import { buildCloth, report, stepCloth } from "@/lib/garment/cloth";
import { foldsOf, raise, shade } from "@/lib/garment/folds";
import { BUILTIN, compose, floats, freeBand, freshGarment, newItem, rasterize } from "@/lib/garment/garment";
import { readPhoto } from "@/lib/garment/photo";
import { KEYS, clothSet, type PieceSet } from "@/lib/garment/pieces";
import { refine, wholeBody } from "@/lib/garment/surface";
import type { Garment, GarmentSpec, PieceKey, Sex } from "@/lib/garment/types";

/* Hình mảnh thật do máy chủ trả về (cổ tròn, số đo mặc định, size M và XL). */
const FX = JSON.parse(fs.readFileSync(new URL("./fixtures/ao_3d.json", import.meta.url), "utf8")) as { specs: Record<GaugeId, GarmentSpec>; sets: Record<string, PieceSet> };
const t = (s: string) => s;
const design = (gauge: GaugeId = "12G", size = "M"): Garment => ({ ...freshGarment(), gauge, size, items: [
  newItem("tim", { y: 24, x: 3 }), newItem("sao", { mode: "band", y: 9 }), newItem("thong", { piece: "back", y: 20 }), newItem("tram", { mode: "band", y: 15, scale: .6, gap: .4 }),
] });
const open = (g: Garment, k: PieceKey, prev: Doc | null = null) => toStudio(g, k, FX.specs[g.gauge], FX.sets[g.gauge + g.size], FALLBACK_GAUGES[g.gauge], prev, t);
const back = (d: Doc, into: Garment | null) => fromStudio(d, FX.sets[d.P.gauge + d.P.shape!.sizes[d.P.shape!.size]], into, t);
const hexGrid = (g: Garment, k: PieceKey) => { const c = compose(g, k, FX.sets[g.gauge + g.size]); return Array.from(c.g, (v) => (v === 255 ? "" : c.pal[v])).join(); };
const docGrid = (d: Doc) => computeGrid(d.P, d.set, d.edits, d.sedits).m.flat().map((v) => (v < 0 ? "" : d.P.pal[v])).join();

test("Áo 3D và Studio thấy cùng một lưới mũi, mọi mảnh, hai cỡ kim", () => {
  for (const [ga, s] of [["12G", "M"], ["7G", "M"], ["12G", "XL"], ["7G", "XL"]] as [GaugeId, string][]) for (const k of KEYS) {
    const g = design(ga, s), d = open(g, k);
    assert.equal(keyOf(d.P), k);
    assert.equal(docGrid(d), hexGrid(g, k), ga + s + k);
  }
});

test("Đi sang Studio rồi về, không sửa gì: áo giữ nguyên từng hoa văn vector", () => {
  const g = design();
  for (const k of KEYS) assert.deepEqual(back(open(g, k), g).garment.items, g.items, k);
});

test("Sửa tay, dời và vẽ thêm ở Studio: áo 3D ra đúng lưới đã sửa; mở lại Studio vẫn đúng", () => {
  const g = design(), d = open(g, "front"), r = 60;
  d.edits = [[r, 40, 1], [r, 41, 1], [r + 1, 40, 0], [100, 118, 0]];
  d.P.motifs = d.P.motifs!.map((m, i) => (i === 0 ? withAnchor(m, m.r + 12, m.c - 9) : m));
  d.P.motifs.push({ id: newMotifId(), name: "Chữ", cells: [[1, 0, 1], [1, 1, 1]], colors: [0, 1], w: 3, h: 2, r: 130, c: 60, rep: "row", gx: 4, gy: 0 });
  const seen = docGrid(d), res = back(d, g);
  assert.equal(hexGrid(res.garment, "front"), seen);
  assert.equal(res.garment.items[0].src, "tim"); // dời chỗ thì vẫn là vector
  assert.equal(hexGrid(res.garment, "back"), hexGrid(g, "back")); // mảnh khác không đổi
  const again = open(res.garment, "front", d);
  assert.equal(docGrid(again), seen);
  const twice = back(again, res.garment).garment;
  assert.equal(hexGrid(twice, "front"), seen);
  assert.equal(twice.items.length, res.garment.items.length); // lớp sửa tay không chồng thêm
});

test("Sửa vòng lặp trên một mảnh chỉ tách mảnh đó; đổi màu sợi thì đổi cả vòng", () => {
  const g = design(), d = open(g, "sleeve"), band = g.items[1].id;
  d.P.motifs = d.P.motifs!.filter((m) => m.id !== band);
  const res = back(d, g).garment;
  assert.deepEqual(res.items.find((i) => i.id === band)!.off, ["sleeve"]);
  assert.equal(hexGrid(res, "front"), hexGrid(g, "front"));
  const e = open(g, "front");
  e.P.pal = e.P.pal.map((c) => (c === "#efe6d2" ? "#27406b" : c));
  assert.deepEqual(back(e, g).garment.items.find((i) => i.id === band)!.colors, ["#27406b"]);
});

test("Dời vòng lặp trên thân trước (như lúc tính lại mảnh): các mảnh khác vẫn còn hoa văn", () => {
  const g = design(), d = open(g, "front"), band = g.items[1].id;
  d.P.motifs = d.P.motifs!.map((m) => (m.id === band ? withAnchor(m, m.r - 3, m.c + 2) : m));
  const res = back(d, g).garment;
  assert.deepEqual(res.items.find((i) => i.id === band)!.off, ["front"]);
  assert.equal(hexGrid(res, "back"), hexGrid(g, "back"));
  assert.equal(hexGrid(res, "sleeve"), hexGrid(g, "sleeve"));
  assert.equal(hexGrid(res, "front"), docGrid(d));
});

test("Nhập vào áo đang mở: phần vừa sửa trên 3D ở mảnh khác không mất", () => {
  const g = design(), d = open(g, "front"), later: Garment = { ...g, items: [...g.items, newItem("tim", { piece: "back", y: 40 })] };
  d.edits = [[70, 70, 1]];
  const res = back(d, later).garment;
  assert.equal(hexGrid(res, "back"), hexGrid(later, "back"));
  assert.equal(hexGrid(res, "front"), docGrid(d));
});

test("Mũi bắt sợi đặt ở Studio còn nguyên khi mở lại, và bỏ đi khi hoa văn mảnh đó đổi", () => {
  const g = design(), d = open(g, "front");
  d.sedits = autoTuck(d.P, d.set, d.edits, []);
  assert.ok(d.sedits.length > 0);
  const res = back(d, g).garment;
  assert.deepEqual(open(res, "front").sedits, d.sedits);
  assert.deepEqual(open({ ...res, items: res.items.slice(1) }, "front").sedits, []);
});

test("Số sợi dài và số mũi bắt sợi khớp cách tính của Studio", () => {
  for (const ga of ["7G", "12G"] as const) {
    const g = design(ga), d = open(g, "front"), f = floats(compose(g, "front", FX.sets[ga + "M"]), FALLBACK_GAUGES[ga].fl);
    assert.equal(f.long, computeGrid(d.P, d.set, [], []).list.length);
    assert.equal(f.colors, computeGrid(d.P, d.set, [], []).maxc);
  }
});

test("Ma nơ canh nam và nữ đúng vòng ngực, eo, mông của bảng size", () => {
  for (const sex of ["nu", "nam"] as Sex[]) for (const s of BODY_SIZES) {
    const b = makeBody(sex, s), q = BODIES[sex][s], ys = Array.from({ length: 200 }, (_, i) => b.chestY - i * .25), g = ys.map(b.girth), low = Math.min(...g);
    assert.ok(Math.abs(b.girth(b.chestY) - q.chest) < .5, `${sex} ${s} ngực`);
    assert.ok(Math.abs(low - q.waist) < 1, `${sex} ${s} eo ${low}`);
    assert.ok(Math.abs(Math.max(...g.slice(g.indexOf(low))) - q.hip) < 1.5, `${sex} ${s} mông`);
    assert.ok(Math.abs(b.girth(2) - q.neck) < 1, `${sex} ${s} cổ ${b.girth(2)}`);
  }
});

test("Số đo riêng: hình khớp số nhập, số bỏ trống suy từ bảng, ngoài khoảng thì chặn", () => {
  const near = (sex: Sex, p: Parameters<typeof personSize>[1], tag: string) => {
    const q = personSize(sex, p), b = makeBody(sex, q);
    for (const [y, want, n] of [[b.chestY, q.chest, "ngực"], [b.waistY, q.waist, "eo"], [b.hipY, q.hip, "mông"], [2, q.neck, "cổ"]] as [number, number, string][]) assert.ok(Math.abs(b.girth(y) - want) < 1.2, `${tag} ${n} ${b.girth(y).toFixed(1)} / ${want}`);
    assert.ok(b.chestY > b.waistY && b.waistY > b.hipY && b.arms[0].wrist === q.armLen, tag);
  };
  near("nu", { height: 150, chest: 78, waist: 60, hip: 84 }, "nữ nhỏ"); near("nu", { height: 165, chest: 112, waist: 104, hip: 118 }, "nữ lớn");
  near("nam", { height: 188, chest: 104, waist: 88, hip: 104 }, "nam cao"); near("nam", { height: 168, chest: 108, waist: 116, hip: 108 }, "nam bụng to");
  for (const sex of ["nu", "nam"] as Sex[]) for (const s of BODY_SIZES) {
    const q = BODIES[sex][s], a = personSize(sex, { height: q.height, chest: q.chest });
    assert.ok(Math.abs(a.neck - q.neck) < .2 && Math.abs(a.waist - q.waist) < .2 && Math.abs(a.armLen - q.armLen) < 1.2, sex + s);
    assert.equal(nearSize(sex, q), s);
  }
  assert.equal(personSize("nu", { chest: 90, waist: 80 }).waist, 80);
  assert.equal(personSize("nu", { height: 999 }).height, LIMITS.height[1]);
  assert.equal(sizeOf({ sex: "nam", body: "L" }), BODIES.nam.L);
});

test("Người đã lưu: mục hỏng, số ngoài khoảng thì bỏ", () => {
  assert.deepEqual(parsePeople(null), []); assert.deepEqual(parsePeople("{hỏng"), []);
  assert.deepEqual(parsePeople(JSON.stringify([{ name: " An ", sex: "nu", size: { chest: 88, waist: 9999, la: 1 } }, { name: "", sex: "nu", size: {} }, null, { name: "B", sex: "x", size: {} }])), [{ name: "An", sex: "nu", size: { chest: 88 } }]);
});

test("Mặc áo cho người số đo riêng: đường may khép, vải không lọt vào người", () => {
  for (const [sex, p, key] of [["nu", { height: 150, chest: 78, waist: 60, hip: 84 }, "12GM"], ["nam", { height: 188, chest: 104, waist: 88, hip: 104 }, "12GXL"], ["nam", { height: 168, chest: 104, waist: 112, hip: 106 }, "7GXL"]] as [Sex, Parameters<typeof personSize>[1], string][]) {
    const S = buildCloth(clothSet(FX.sets[key]), makeBody(sex, personSize(sex, p)));
    for (let i = 0; i < 230; i++) stepCloth(S);
    const q = report(S), tag = `${sex} ${key} ${JSON.stringify(q)}`;
    assert.ok(S.X.every(Number.isFinite), tag);
    assert.ok(q.gap < 1.2 && q.pen > -1.2, tag);
  }
});

test("Mặc áo: vải nằm ngoài người, đường may khép, không nổ", () => {
  for (const [sex, s, key] of [["nu", "M", "12GM"], ["nam", "M", "7GM"], ["nam", "XL", "12GM"], ["nu", "S", "7GXL"]] as [Sex, string, string][]) {
    const S = buildCloth(clothSet(FX.sets[key]), makeBody(sex, s));
    for (let i = 0; i < 230; i++) stepCloth(S);
    const q = report(S), tag = `${sex} ${s} ${key} ${JSON.stringify(q)}`;
    assert.ok(S.X.every(Number.isFinite), tag);
    assert.ok(q.gap < 1.2 && q.pen > -1.2 && q.p95 < .5, tag);
  }
});

test("Lưới để vẽ mịn hơn nhưng đi qua đúng các điểm mô phỏng; người liền khối nằm sát khối va chạm", () => {
  const b = makeBody("nu", "M"), S = buildCloth(clothSet(FX.sets["12GM"]), b);
  for (const p of S.panels) {
    const f = refine(p), nc = (p.nc - 1) * 3 + 1;
    for (let k = 0; k < f.n; k++) {
      let w = 0, l = 0;
      for (let i = f.start[k]; i < f.start[k + 1]; i++) { w += f.w[i]; l += f.l[i]; }
      assert.ok(Math.abs(w - 1) < 1e-4 && Math.abs(l - 1) < 1e-4, p.id);
    }
    for (let i = 0; i < p.nr; i++) for (let j = 0; j < p.nc; j++) if (p.used[i * p.nc + j]) {
      const k = i * 3 * nc + j * 3, own = Array.from({ length: f.start[k + 1] - f.start[k] }, (_, q) => f.start[k] + q).find((q) => f.node[q] === p.at(i, j))!;
      assert.ok(Math.abs(f.w[own] - 1) < 1e-4, p.id);
    }
  }
  const m = wholeBody(b);
  let far = 0;
  for (let i = 0; i < m.pos.length; i += 3) if (m.pos[i + 1] < b.waistY && Math.abs(m.pos[i]) < 8) far = Math.max(far, Math.abs(b.F(m.pos[i], m.pos[i + 1], m.pos[i + 2])));
  assert.ok(m.faces.length > 1000 && far < .3, String(far));
});

test("Nếp gấp chỉ để nhìn: chỉ nhô ra ngoài, bo và đường may vẫn phẳng, bụng tay liền nếp, mô phỏng không đổi", () => {
  for (const key of ["12GM", "7GXL"]) {
    const set = clothSet(FX.sets[key]), S = buildCloth(set, makeBody("nu", "M"));
    for (let i = 0; i < 60; i++) stepCloth(S);
    const before = S.X.slice();
    for (const p of S.panels) {
      const f = refine(p), sleeve = p.id === "sleeveL" || p.id === "sleeveR", hemCm = (sleeve ? set.sleeve.hem : set.front.hem) / set.rpc;
      const { h, deep, nc } = foldsOf(p, f, S, { hemCm, pit: 40 }), top = Math.max(...h), tag = key + p.id;
      assert.ok(h.every((v) => Number.isFinite(v) && v >= 0) && top < 2 && deep.every((v) => v >= 0 && v <= 1), tag);
      assert.equal(top > .2, p.id !== "collar", tag);
      const at = (k: number) => { let x = 0, y = 0; for (let q = f.start[k]; q < f.start[k + 1]; q++) { const o = f.node[q] - p.base; x += p.rest[o * 2] * f.l[q]; y += p.rest[o * 2 + 1] * f.l[q]; } return [x, y]; };
      for (let k = 0; k < f.n; k++) if (at(k)[1] <= hemCm) assert.equal(h[k], 0, tag);
      if (sleeve) for (let i = 0; i < f.n / nc; i++) if (at(i * nc)[1] < set.sleeve.h / set.rpc * .5) assert.ok(Math.abs(h[i * nc] - h[i * nc + nc - 1]) < .02, `${tag} hàng ${i}`);
      const P = new Float32Array(f.n * 3), N = new Float32Array(f.n * 3), lit = new Float32Array(f.n * 3);
      for (let k = 0; k < f.n; k++) { const [x, y] = at(k); P.set([x, y, 30], k * 3); N.set([0, 0, 1], k * 3); }
      raise(P, N, { h, deep, nc });
      for (let k = 0; k < f.n; k++) assert.ok(Math.abs(P[k * 3 + 2] - 30 - h[k]) < 1e-4 && N[k * 3 + 2] > 0 && Math.abs(Math.hypot(N[k * 3], N[k * 3 + 1], N[k * 3 + 2]) - 1) < 1e-4, tag);
      shade(P, N, { h, deep, nc }, S.m, -1, lit);
      assert.ok(lit.every((v) => v > 0 && v <= 1), tag);
    }
    assert.deepEqual(S.X, before);
  }
});

test("Hoa văn vòng mới nằm vào chỗ trống, không đè hình đang có", () => {
  const set = FX.sets["12GM"], g = freshGarment(), m = BUILTIN.find((q) => q.id === "thong")!, y = freeBand(g, m, 1, set);
  const old = compose(g, "front", set).hits, it = newItem("thong", { mode: "band", y }), h = compose({ ...g, items: [it] }, "front", set).hits[0];
  assert.ok(old.length && old.every((q) => Math.abs(q.y - h.y) >= (q.h + h.h) / 2));
});

test("Hình có sẵn: hình nào cũng ra mũi ở 7G và 12G; kẻ sọc chạy liền, không đứt mũi", () => {
  for (const key of ["7GM", "12GM"]) {
    const set = FX.sets[key];
    for (const m of BUILTIN) assert.ok(compose({ ...freshGarment(), items: [newItem(m.id, { y: 20 })] }, "front", set).g.some((v) => v > 0), m.id + key);
    for (const piece of ["front", "sleeve"] as const) {
      const gr = compose({ ...freshGarment(), items: [newItem("soc", { mode: "band", y: 14 })] }, piece, set), full = compose({ ...freshGarment(), items: [] }, piece, set);
      let rows = 0;
      for (let r = 0; r < gr.H; r++) {
        const row = Array.from(gr.g.subarray(r * gr.W, (r + 1) * gr.W)), base = full.g.subarray(r * gr.W, (r + 1) * gr.W);
        if (row.every((v, c) => v === base[c])) continue;
        rows++; assert.ok(row.every((v, c) => (v !== base[c]) || base[c] !== base[gr.W >> 1]), `${key} ${piece} hàng ${r}`);
      }
      assert.ok(rows > 2);
    }
  }
});

test("Đọc ảnh giữ được chi tiết nhỏ khác màu, kể cả khi bóng đổ một bên", () => {
  const W = 600, H = 600, cols = [[240, 236, 225], [30, 60, 120], [200, 40, 40]];
  for (const dark of [0, .5]) {
    const data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const eye = Math.hypot(x - 230, y - 250) < 22, body = Math.hypot(x - 300, y - 300) < 190, l = 1 - dark * (x / W) + (((x * 7 + y * 13) % 11) / 11 - .5) * .08;
      for (let q = 0; q < 3; q++) data[(y * W + x) * 4 + q] = cols[eye ? 2 : body ? 1 : 0][q] * l;
    }
    const m = readPhoto({ width: W, height: H, data }, [[0, 0], [W, 0], [W, H], [0, H]], 20, 20, 2)!;
    assert.equal(m.layers.length, 2, `bóng ${dark}`);
    const wide = m.layers.map((l) => { const xs = l.loops.flat().map((p) => p[0]); return Math.max(...xs) - Math.min(...xs); }).sort((a, b) => a - b);
    assert.ok(Math.abs(wide[0] - 44 / 30) < .3, `mắt rộng ${wide[0]} cm`);
  }
});

test("Đọc ảnh chụp nghiêng, ánh sáng lệch: hình ra khớp bản gốc trên 90%", () => {
  const W = 640, H = 520, tim = BUILTIN[3], data = new Uint8ClampedArray(W * H * 4), pxcm = 40, cols = [[142, 36, 48], [239, 230, 210]];
  const true_ = rasterize(tim, 200, 200, 1, 40, 40).cells; // 40 điểm ảnh / cm
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x - W / 2 - (y - H / 2) * .12, v = y - H / 2, on = true_[Math.round(v + 100)]?.[Math.round(u + 100)] ? 1 : 0, l = .75 + .35 * (x / W) + (((x * 7 + y * 13) % 11) / 11 - .5) * .12;
    for (let q = 0; q < 3; q++) data[(y * W + x) * 4 + q] = cols[on][q] * l;
  }
  const cm = (a: number, b: number): [number, number] => [W / 2 + a * pxcm + b * pxcm * .12, H / 2 + b * pxcm];
  const m = readPhoto({ width: W, height: H, data }, [cm(-4, -3.5), cm(4, -3.5), cm(4, 3.5), cm(-4, 3.5)], 8, 7, 1)!;
  assert.equal(m.layers.length, 1);
  assert.ok(Math.abs(m.w - 4.16) < .15, String(m.w));
  const a = rasterize({ ...m, id: "", name: "" }, 100, 100, 1, 20, 20).cells.flat(), b = rasterize(tim, 100, 100, 1, 20, 20).cells.flat();
  // tâm khung của ảnh là giữa hình, của mẫu là gốc tọa độ: so theo diện tích và độ phủ sau khi căn
  const fit = (dy: number) => { let i = 0, u = 0; for (let y = 0; y < 100; y++) for (let x = 0; x < 100; x++) { const p = a[(y + dy) * 100 + x] ? 1 : 0, q = b[y * 100 + x] ? 1 : 0; i += p & q; u += p | q; } return i / u; };
  const best = Math.max(...Array.from({ length: 21 }, (_, i) => fit(i - 10)));
  assert.ok(best > .9, String(best));
});
