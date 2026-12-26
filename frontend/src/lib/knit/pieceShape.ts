/* Từ số đo của bộ mảnh ra hình mảnh do máy chủ tính (engine/shaping.py), rồi thành lưới vẽ.
   Đổi size hoặc đổi số đo: tính lại hình, hoa văn và ô sửa tay giữ chỗ so với tâm và mép trên của mảnh. */
import type { ShapePieceOut, ShapeReq } from "../api";
import { autoTuck, colorName, computeGrid, hex2, isTuck, stitchBase } from "./engine";
import { handCells } from "./handwork";
import { withAnchor } from "./motif";
import { pinOf } from "./pins";
import { SEAM, TURN_CM, sameSeam, seamParts } from "./seam";
import { BASE_SIZE, SIZES, apartRib, kitRib, trimWidth, gaugeOf, measOf, measValue, visibleParts, type Kit } from "./kit";
import { pieceOf, type PartDef, type ProductDef } from "./constants";
import type { Doc, Edit, GaugeId, GaugeInfo, KitPart, PieceId, PieceShape, Project, Settings } from "./types";

type Density = NonNullable<ShapeReq["density"]>;
const HEM_CM = 4; // cao bo gấu, bo tay dệt liền mảnh (số tạm, như trước nay)

const cm1 = (v: number) => Math.round(v * 10) / 10;
const CAP_TOP_12G = 0.64; // đỉnh mũ tay / khổ tay, đo trên .DAT 12G đã dệt đạt (docs/ky-thuat/03, mục 2.3b)

/** Việc tính của một mảnh ở size thứ i. Thân sau lấy hạ nách, rộng cổ của thân trước để ráp khớp. */
export function shapeReq(kit: Kit | null, prod: ProductDef, pt: PartDef, body: GaugeId, i: number): ShapeReq {
  const ov = kit?.ov ?? {}, g = gaugeOf(pt, body), v = (p: PartDef, k: string) => { const m = measOf(p).find((x) => x.k === k); return m ? measValue(ov, p, m, i) : undefined; };
  const id = `${pt.id}.${i}`, w = trimWidth(kit, prod, pt, i) ?? v(pt, "w") ?? pt.w, h = v(pt, "h") ?? pt.h;
  const front = prod.parts.find((p) => p.id === "front");
  const isFront = pt.id === "front", isBack = pt.id === "back";
  if (isFront || isBack) {
    const half = isFront && !!pt.half, k = half ? 2 : 1;
    const rib = apartRib(kit, prod, "hem", i, half), bare = kitRib(kit, "hem") === "none"; // bo rời: thân ngắn lại đúng phần bo, tổng dài áo giữ nguyên
    const m: Record<string, number> = { chest_width: w * k, body_length: cm1(h - (rib ?? 0)), hem_height: rib === null && !bare ? HEM_CM : 0, shoulder_width: (v(pt, "sh") ?? w * 0.8) * k };
    const ah = v(front ?? pt, "ah"), nw = v(front ?? pt, "nw"), nd = v(pt, "nd");
    if (ah !== undefined) m.armhole_depth = ah;
    if (nw !== undefined) m.neck_width = nw;
    if (nd !== undefined) m[isFront ? "neck_depth_front" : "neck_depth_back"] = nd;
    return { id, kind: isFront ? "front" : "back", preset_id: g, neck: pt.piece === "vneck" ? "v" : pt.piece === "uneck" ? "u" : "round", half, measurements: m, seam: SEAM, ...(bare && { turn_cm: TURN_CM }) };
  }
  if (pt.piece === "sleeve") {
    const cap = v(pt, "cap") ?? 10, rib = apartRib(kit, prod, "cuff", i), bare = kitRib(kit, "cuff") === "none"; // "Dài tay" gồm cả mũ tay
    const top: Record<string, number> = g === "12G" ? { cap_top_width: Math.round(2 * w * CAP_TOP_12G * 10) / 10 } : {};
    return { id, kind: "sleeve", preset_id: g, measurements: { sleeve_length: cm1(h - cap - (rib ?? 0)), cap_height: cap, upper_arm_width: w, cuff_width: v(pt, "cw") ?? w * 0.6, cuff_height: rib === null && !bare ? HEM_CM : 0, ...top }, seam: SEAM, ...(bare && { turn_cm: TURN_CM }) };
  }
  const band: ShapeReq = { id, kind: "band", preset_id: g, width_cm: w, height_cm: h };
  if (pieceOf(pt.piece).rib !== "full") return band;
  const sewn: ShapeReq = { ...band, seam: SEAM, ...(pt.folded && { folded: true }), ...(pt.piece === "placket" && { upright: true }) };
  const back = prod.parts.find((p) => p.id === "back"), typed = ov[`${pt.id}.w.${i}`] ?? ov[`${pt.id}.w.${BASE_SIZE}`];
  if (pt.id !== "neck" || !front || front.half || !back || typed !== undefined) return sewn;
  return { ...sewn, around: [front, back].map((p) => shapeReq(kit, prod, p, body, i)) };
}

/** Mọi mảnh của bộ ở mọi size, lưu kèm mẫu để Studio đổi size hoặc mở mảnh khác. */
export const kitParts = (kit: Kit | null, prod: ProductDef, body: GaugeId): KitPart[] =>
  visibleParts(kit, prod).map((pt) => ({ id: pt.id, n: pt.n, piece: pt.piece, gauge: gaugeOf(pt, body), reqs: SIZES.map((_, i) => shapeReq(kit, prod, pt, body, i)) }));

export const kitShape = (parts: KitPart[], part: string): Omit<PieceShape, "neck"> => ({ part, size: BASE_SIZE, sizes: [...SIZES], parts });

/** Ghi số đo mới của một mảnh. Số đo chung của thân trước và thân sau (ngực, dài, nách, vai, cổ) đi cùng nhau để hai thân ráp khớp. */
export function editReq(parts: KitPart[], part: string, size: number, req: ShapeReq): KitPart[] {
  const old = parts.find((p) => p.id === part)!.reqs[size], isBody = (r: ShapeReq) => r.kind === "front" || r.kind === "back";
  const changed = Object.entries(req.measurements ?? {}).filter(([k, v]) => old.measurements?.[k] !== v && k !== "neck_depth_front" && k !== "neck_depth_back");
  const all = req.seam && !sameSeam(req.seam, old.seam) ? seamParts(parts, req.seam) : parts; // phần chừa là của cả bộ
  return syncAround(followEdges(parts, all.map((p) => ({ ...p, reqs: p.reqs.map((r, i) => {
    if (i !== size) return r;
    if (p.id === part) return req;
    return isBody(req) && isBody(r) && changed.length ? { ...r, measurements: { ...r.measurements, ...Object.fromEntries(changed) } } : r;
  }) })), (i) => i));
}

/** Rộng cạnh mà bo rời này ráp vào, cm, tính cả vòng cửa tay. */
function edgeOf(parts: KitPart[], band: KitPart, i: number): number | undefined {
  const at = (kind: ShapeReq["kind"], half: boolean) => parts.find((p) => p.reqs[i]?.kind === kind && !!p.reqs[i].half === half)?.reqs[i].measurements;
  if (band.piece === "cuff") { const w = at("sleeve", false)?.cuff_width; return w && cm1(2 * w); }
  if (band.piece !== "hemband") return undefined;
  if (band.id === "hemf") { const w = at("front", true)?.chest_width; return w && cm1(w / 2); }
  return (at("back", false) ?? at("front", false))?.chest_width;
}
/** Bo rời đang rộng bằng cạnh ráp thì đi theo cạnh đó khi số đo đổi; bo tự nhập rộng khác thì giữ. `from(i)`: size cũ ứng với size i. */
export const followEdges = (old: KitPart[], now: KitPart[], from: (i: number) => number): KitPart[] => now.map((p) => {
  const was = old.find((q) => q.id === p.id);
  if (!was || (p.piece !== "cuff" && p.piece !== "hemband")) return p;
  return { ...p, reqs: p.reqs.map((r, i) => { const a = edgeOf(old, was, from(i)), b = edgeOf(now, p, i); return a !== undefined && b !== undefined && a !== b && r.width_cm === a ? { ...r, width_cm: b } : r; }) };
});

/** Lời báo của máy chủ; tên cạnh, tên số đo đi kèm cũng dịch. */
export const checkText = (c: { msg: string; params: Record<string, string | number> }, t: (s: string, v?: Record<string, string | number>) => string): string =>
  t(c.msg, Object.fromEntries(Object.entries(c.params).map(([k, v]) => [k, typeof v === "string" ? t(v) : v])));

/** Bo cổ đi theo hai thân: chép lại số đo hai thân mới nhất của từng size. */
export function syncAround(parts: KitPart[]): KitPart[] {
  const at = (kind: ShapeReq["kind"], i: number) => parts.find((p) => p.reqs[i]?.kind === kind && !p.reqs[i].half)?.reqs[i];
  return parts.map((p) => (p.reqs.some((r) => r.around) ? { ...p, reqs: p.reqs.map((r, i) => { const f = at("front", i), b = at("back", i); return r.around && f && b ? { ...r, around: [f, b] } : r; }) } : p));
}

/** Bỏ mật độ đo riêng (màn Tính dáng) ghi ở mọi mảnh, mọi size, để cả bộ cùng tính theo mật độ của mẫu. */
export const noDensity = (parts: KitPart[]): KitPart[] => parts.map((p) => ({ ...p, reqs: p.reqs.map((r) => ({ ...r, density: undefined })) }));

/** Ghi mật độ đo trên vải thật cho mảnh `part` và các mảnh cùng cỡ kim, cùng kiểu (bo với bo, thân với thân). Mảnh kiểu khác ghi rõ số cũ
 *  `old`, vì bo co khác vải trơn. Thân, tay của áo 3D không ghi theo mảnh: số đó đi theo mật độ của mẫu lên cả áo. */
export function withReal(parts: KitPart[], part: string, real: Density, old: Density, worn: boolean): KitPart[] {
  const isRib = (p: KitPart) => pieceOf(p.piece).rib === "full", me = parts.find((p) => p.id === part)!;
  if (worn && !isRib(me)) return syncAround(noDensity(parts));
  return syncAround(parts.map((p) => (p.gauge !== me.gauge ? p : { ...p, reqs: p.reqs.map((r) => ({ ...r, density: isRib(p) === isRib(me) ? real : r.density ?? old })) })));
}

/** Số đo có tác dụng với mảnh này, theo thứ tự hiện ra. */
export function fieldsOf(r: ShapeReq): string[] {
  if (r.kind === "band") return ["width_cm", "height_cm"];
  const block = (r.rules?.style ?? (r.preset_id === "12G" ? "block" : "gradual")) === "block";
  if (r.kind === "sleeve") return ["cuff_width", ...(r.measurements?.cuff_height === 0 ? [] : ["cuff_height"]), "upper_arm_width", "sleeve_length", "cap_height", "cap_top_width"];
  return ["chest_width", "body_length", ...(r.measurements?.hem_height === 0 ? [] : ["hem_height"]), "armhole_depth", "shoulder_width", ...(block ? [] : ["shoulder_slope"]), "neck_width", r.kind === "front" ? "neck_depth_front" : "neck_depth_back"];
}

/** Số đo cho người dùng sửa ở Studio: khóa, tên. */
export const MEAS_LABEL: Record<string, string> = {
  chest_width: "Rộng ngang ngực (nửa vòng)", body_length: "Dài áo (gồm bo gấu)", hem_height: "Cao bo gấu", armhole_depth: "Cao nách",
  shoulder_width: "Rộng vai", neck_width: "Rộng cổ", neck_depth_front: "Sâu cổ trước", neck_depth_back: "Sâu cổ sau",
  cuff_width: "Rộng bo tay", cuff_height: "Cao bo tay", upper_arm_width: "Rộng bắp tay", sleeve_length: "Dài tay tới nách (gồm bo)", cap_height: "Cao mũ tay",
  shoulder_slope: "Độ xuôi vai", cap_top_width: "Rộng đỉnh mũ tay", width_cm: "Rộng", height_cm: "Dài",
};

/** Profile của máy chủ (hàng 0 = hàng dệt đầu) thành mặt nạ màn hình (hàng 0 = trên cùng). */
export function maskOf(out: Pick<ShapePieceOut, "widest" | "total_rows" | "profile">): boolean[][] {
  const W = out.widest, H = out.total_rows;
  return Array.from({ length: H }, (_, r) => {
    const row = new Array<boolean>(W).fill(false);
    for (const [a, b] of out.profile![H - 1 - r]) row.fill(true, a, b);
    return row;
  });
}

type Frame = Pick<Project, "W" | "H" | "mask" | "ribN" | "inside" | "wcm" | "hcm"> & Pick<PieceShape, "neck" | "top" | "fit">;
export function frameOf(out: ShapePieceOut, G: GaugeInfo, rib: Project["rib"]): Frame {
  const mask = maskOf(out), H = out.total_rows, r1 = (v: number) => Math.round(v * 10) / 10;
  return {
    W: out.widest, H, mask, ribN: rib === "hem" ? out.hem_rows : rib === "full" ? H : 2, inside: out.stitches_total,
    wcm: r1(out.widest / G.npc), hcm: r1(H / G.rpc), neck: out.neck_line.map(([r, a, b]) => [H - 1 - r, a, b]),
    ...(out.finished?.top ? { top: out.finished.top } : {}), ...(out.width_cm ? { fit: out.width_cm } : {}),
  };
}

/** Bộ mảnh kèm đường cổ và số hàng chừa ở vai của hình vừa tính. */
const shapeOf = (shape: Omit<PieceShape, "neck">, { neck, top, fit }: Pick<Frame, "neck" | "top" | "fit">): PieceShape => ({ part: shape.part, size: shape.size, sizes: shape.sizes, parts: shape.parts, neck, ...(top ? { top } : {}), ...(fit ? { fit } : {}) });

/** Mảnh trơn đúng hình, sẵn để đặt hoa văn. */
export function blankProject(o: { name: string; customer: string; gauge: GaugeInfo; piece: PieceId; rib: Project["rib"]; pal: string[]; out: ShapePieceOut; shape: Omit<PieceShape, "neck">; origin: string }): Project {
  const { neck, top, fit, ...f } = frameOf(o.out, o.gauge, o.rib);
  const P: Project = {
    name: o.name, customer: o.customer, gauge: o.gauge.id, piece: o.piece, ...f, rib: o.rib,
    base: Array.from({ length: f.H }, () => new Array<number>(f.W).fill(0)),
    rgb: o.pal.map(hex2), pal: o.pal, names: o.pal.map((h) => colorName(hex2(h))), sbase: [], origin: o.origin, motifs: [], shape: shapeOf(o.shape, { neck, top, fit }), pins: pinOf(o.gauge),
  };
  P.sbase = stitchBase(P);
  return P;
}

/** Đặt mẫu đang vẽ lên hình mới (đổi size, đổi số đo): căn giữa ngang, giữ khoảng cách tới mép trên.
 *  Mép trên là đỉnh vai sau khi may: phần chừa ở vai đổi thì hoa văn dời theo.
 *  Bo gấu giữ theo mép dưới, kể cả mũi sửa tay ở bo; phần mảnh rộng thêm được nối tiếp theo nhịp lặp của hoa văn nền (không có nhịp thì để màu nền).
 *  Mẫu đã chèn mũi bắt sợi tự động thì hàng nào đổi hình được chèn lại theo hình mới; mũi đặt tay được giữ. `dropped` = số mũi sửa tay nằm ngoài hình mới nên bị bỏ. */
export function refit(P: Project, set: Settings, edits: Edit[], sedits: Edit[], out: ShapePieceOut, G: GaugeInfo, shape: Omit<PieceShape, "neck">): Pick<Doc, "P" | "edits" | "sedits"> & { dropped: number } {
  const { neck, top: topNew, fit, ...f } = frameOf(out, G, P.rib), dr = (topNew ?? 0) - (P.shape?.top ?? 0), dc = Math.floor((f.W - P.W) / 2);
  const ground = commonest(P);
  const hem = hemOf(P, ground), top = P.H - hem, dh = f.H - P.H;
  // Bo cổ dệt rời là bo 1×1 cả mảnh; máy chủ tính dải thẳng nên không trả số hàng bo
  const allRib = P.rib === "hem" && (P.ribN >= P.H || shape.parts.find((p) => p.id === shape.part)?.reqs[shape.size]?.kind === "band");
  if (allRib) f.ribN = f.H;
  // Hàng đi theo mép dưới: mũi sửa tay ở bo gấu luôn đi cùng bo; màu sửa tay ở bo cũng vậy, trừ khi bo mang hình nền (hình giữ theo mép trên)
  const rib = P.rib === "hem" && !allRib ? P.ribN : 0, low = Math.max(hem, rib);
  const plainRib = P.base.slice(P.H - rib).every((row, i) => row.every((v, c) => v === ground || !P.mask[P.H - rib + i][c]));
  const grows = f.mask.some((row, r) => r < f.H - hem && row.some((on, c) => on && !(r - dr < top && P.mask[r - dr]?.[c - dc])));
  const steps = grows ? latticeOf(P, ground, top) : [];
  const base = f.mask.map((row, r) => row.map((on, c) => {
    const c0 = c - dc;
    if (!on) return -1;
    if (r >= f.H - hem) return P.mask[r - dh]?.[c0] ? P.base[r - dh][c0] : commonIn(P.base[r - dh], ground);
    const r0 = r - dr;
    if (r0 < top && P.mask[r0]?.[c0]) return P.base[r0][c0];
    const s = steps.find(([a, b]) => r0 + a < top && P.mask[r0 + a]?.[c0 + b]);
    return s ? P.base[r0 + s[0]][c0 + s[1]] : ground;
  }));
  const move = (l: Edit[], foot: number) => l.flatMap((e): Edit[] => {
    const under = e[0] >= P.H - foot, r = e[0] + (under ? dh : dr), c = e[1] + dc;
    if (!f.mask[r]?.[c] || (!under && r >= f.H - foot)) return []; // mảnh ngắn lại: mũi của thân không rơi xuống bo
    return [e[3] ? [r, c, e[2], 1] : [r, c, e[2]]];
  });
  const P2: Project = { ...P, ...f, base, sbase: [], motifs: (P.motifs ?? []).map((m) => withAnchor(m, m.r + dr, m.c + dc)), layers: dh || dr ? undefined : P.layers, shape: shapeOf(shape, { neck, top: topNew, fit }), pins: { ...P.pins, ...pinOf(G) } };
  P2.sbase = stitchBase(P2);
  const e2 = move(edits, plainRib ? low : hem), s2 = move(sedits, low);
  const auto = (e: Edit) => isTuck(e[2]) && !e[3];
  let s3 = s2;
  if (set.back !== "bag" && sedits.some(auto)) {
    const rows = changedRows(P, P2, computeGrid(P, set, edits, []).m, computeGrid(P2, set, e2, []).m, P.H - low, dh, dc, dr);
    const kept = s2.filter((e) => !(auto(e) && rows.has(e[0])));
    s3 = [...kept, ...autoTuck(P2, set, e2, kept).filter((e) => rows.has(e[0]))];
  }
  return { P: P2, edits: e2, sedits: s3, dropped: handCells(edits, sedits).size - handCells(e2, s2).size };
}

/** Mảnh khác cùng áo, cùng cỡ kim, mặc sẵn hoa văn của mảnh này: chỉ lấy hoa văn lặp và bo gấu màu.
 *  Hình đặt một chỗ (chữ, logo) và ô sửa tay là của riêng mảnh này nên không theo sang. */
export function dress(P: Project, set: Settings, out: ShapePieceOut, G: GaugeInfo, shape: Omit<PieceShape, "neck">): Project {
  const motifs = (P.motifs ?? []).filter((m) => !m.hidden && m.rep !== "one" && (m.rep !== "orig" || (m.inst?.length ?? 0) > 1));
  const { P: N } = refit({ ...P, motifs }, set, [], [], out, G, shape);
  const ground = commonest(P), hem = hemOf(P, ground), top = P.H - hem, dc = Math.floor((N.W - P.W) / 2), dh = N.H - P.H, dr = (N.shape?.top ?? 0) - (P.shape?.top ?? 0);
  const at = tileOf(P, ground, top);
  const base = N.mask.map((row, r) => {
    if (r < N.H - hem) return row.map((on, c) => (on ? at(r - dr, c - dc) : -1));
    const src = P.base[r - dh], per = rowPeriod(src), mid = Math.floor((src.length - per) / 2); // viền chấm trên bo lặp theo nhịp riêng của hàng
    return row.map((on, c) => (on ? (per ? src[mid + mod(c - dc - mid, per)] : commonIn(src, ground)) : -1));
  });
  return { ...N, base, layers: undefined, garment: undefined };
}

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Nhịp lặp ngang của một hàng, 0 = hàng một màu hoặc không lặp. */
function rowPeriod(row: number[]): number {
  if (row.every((v) => v === row[0])) return 0;
  let best = 0, s = 0.8;
  for (let d = 2; d <= row.length / 3; d++) {
    let hit = 0;
    for (let c = d; c < row.length; c++) if (row[c] === row[c - d]) hit++;
    const v = hit / (row.length - d);
    if (v > s + 0.02) { best = d; s = v; }
  }
  return best;
}

/** Màu của hoa văn nền tại [hàng, kim] bất kỳ, kể cả ngoài mảnh: lấy một ô lặp trọn vẹn giữa mảnh rồi lát ra, nên hình bị cắt dở
 *  ở mép mảnh nguồn không lặp lại trên mảnh mới. Nền không lặp thì là màu nền. */
function tileOf(P: Project, ground: number, top: number): (r: number, c: number) => number {
  const { h, v } = beatOf(P, ground, top), plain = () => ground;
  if (!h && !v) return plain;
  const rows = v ? v[0] : top, cols = h ? h[1] : P.W, slant = v ? v[1] : 0;
  const inside = (r: number, c: number) => r >= 0 && r < top && !!P.mask[r]?.[c];
  // chỉ lặp một chiều thì chiều kia giữ nguyên chỗ
  const pick = (r0: number, c0: number) => (r: number, c: number): number => {
    const i = v ? Math.floor((r - r0) / rows) : 0, y = r - i * rows, x = c - i * slant, x2 = h ? c0 + mod(x - c0, cols) : x;
    return inside(y, x2) ? P.base[y][x2] : ground;
  };
  let best: ((r: number, c: number) => number) | null = null, cost = Infinity;
  const nr = v ? top - rows : 0, nc = h ? P.W - cols : 0, step = Math.max(1, Math.ceil(Math.sqrt(((nr + 1) * (nc + 1)) / 300)));
  const far = Math.max(1, Math.ceil(Math.sqrt((rows * cols) / 500)));
  for (let r0 = 0; r0 <= nr; r0 += step) for (let c0 = 0; c0 <= nc; c0 += step) {
    if (h && v && ![[0, 0], [0, cols - 1], [rows - 1, 0], [rows - 1, cols - 1]].every(([a, b]) => inside(r0 + a, c0 + b))) continue;
    const f = pick(r0, c0);
    let bad = 0, all = 0;
    for (let r = r0 - (rows >> 1); r < r0 + rows * 1.5; r += far) for (let c = c0 - (cols >> 1); c < c0 + cols * 1.5; c += far) if (inside(r, c)) { all++; if (f(r, c) !== P.base[r][c]) bad++; }
    if (all && bad / all < cost) { cost = bad / all; best = f; }
  }
  return best ?? plain;
}

/** Hàng của hình mới có màu, bề rộng hoặc mũi nền khác hàng cũ tương ứng (bo 1×1 dời lẻ kim thì đổi giường). */
function changedRows(P: Project, P2: Project, m: number[][], m2: number[][], top: number, dh: number, dc: number, dr: number): Set<number> {
  const rows = new Set<number>(), from = Math.min(0, dc), to = Math.max(P2.W, P.W + dc);
  for (let r = 0; r < P2.H; r++) {
    const r0 = r >= top + dh ? r - dh : r - dr < top ? r - dr : -1;
    for (let c = from; c < to; c++) {
      const v = m2[r][c] ?? -1;
      if (v !== (m[r0]?.[c - dc] ?? -1) || (v >= 0 && P2.sbase[r][c] !== P.sbase[r0][c - dc])) { rows.add(r); break; }
    }
  }
  return rows;
}

function commonIn(row: number[], none: number): number {
  const n = new Map<number, number>();
  row.forEach((v) => { if (v >= 0) n.set(v, (n.get(v) ?? 0) + 1); });
  return [...n].sort((a, b) => b[1] - a[1])[0]?.[0] ?? none;
}

/** Số hàng bo gấu tô màu riêng ở mép dưới, kèm 3 hàng viền sát trên nó; 0 = không có. */
function hemOf(P: Project, ground: number): number {
  const v = commonIn(P.base[P.H - 1], ground);
  if (v === ground) return 0;
  let n = 0;
  while (n < P.H / 3 && commonIn(P.base[P.H - 1 - n], ground) === v) n++;
  return n < P.H / 3 ? n + 3 : 0;
}

/** Nhịp lặp của hoa văn nền: h = dời ngang, v = dời dọc (có thể so le); null = chiều đó không lặp. */
function beatOf(P: Project, ground: number, top: number): { h: [number, number] | null; v: [number, number] | null } {
  const cells: [number, number, number][] = [];
  for (let r = 0; r < top; r++) for (let c = 0; c < P.W; c++) if (P.mask[r][c] && P.base[r][c] !== ground) cells.push([r, c, P.base[r][c]]);
  if (!cells.length) return { h: null, v: null };
  const step = Math.max(1, Math.floor(cells.length / 4000)), some = cells.filter((_, i) => i % step === 0);
  // tỷ lệ mũi hoa văn gặp đúng màu của nó sau khi dời
  const score = (dr: number, dc: number) => {
    let hit = 0, all = 0;
    for (const [r, c, v] of some) if (r + dr < top && P.mask[r + dr]?.[c + dc]) { all++; if (P.base[r + dr][c + dc] === v) hit++; }
    return all > some.length / 4 ? hit / all : 0;
  };
  const best = (tries: [number, number][]) => {
    let b: [number, number] | null = null, s = 0.8;  // lưới lấy mẫu lại nên nhịp lệch tới nửa mũi, không đòi trùng hết
    for (const t of tries) { const v = score(t[0], t[1]); if (v > s + 0.02) { b = t; s = v; } }
    return b;
  };
  const MIN = 4, range = (n: number) => Array.from({ length: Math.max(0, n - MIN) }, (_, i) => i + MIN);
  const h = best(range(Math.floor(P.W / 2)).map((d) => [0, d]));
  const v = best(range(Math.floor(top / 2)).flatMap((d): [number, number][] => (h ? [[d, 0], [d, Math.round(h[1] / 2)]] : [[d, 0]])));
  return { h, v };
}

/** Các bước dời [hàng, kim] đưa hoa văn nền về trùng chính nó, gần trước xa sau. Rỗng nếu nền không lặp đều. */
function latticeOf(P: Project, ground: number, top: number): [number, number][] {
  const { h, v } = beatOf(P, ground, top);
  const out: [number, number][] = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if ((i || j) && (!i || v) && (!j || h)) out.push([i * (v?.[0] ?? 0), i * (v?.[1] ?? 0) + j * (h?.[1] ?? 0)]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
}

/** Màu nền của mẫu: màu nhiều mũi nhất ở lớp nền. */
export function commonest(P: Project): number {
  const n: number[] = [];
  P.base.forEach((row, r) => row.forEach((v, c) => { if (P.mask[r][c]) n[v] = (n[v] ?? 0) + 1; }));
  let b = 0;
  n.forEach((x, i) => { if (x > (n[b] ?? 0)) b = i; });
  return b;
}

/** Có mũi hoa văn nào bị hình mới cắt mất không (để báo người dùng). */
export function lostCells(before: Project, after: Project, set: Settings): number {
  const count = (P: Project) => { const g = computeGrid(P, set, [], []), k = commonest(P); return g.m.flat().filter((v) => v >= 0 && v !== k).length; };
  return Math.max(0, count(before) - count(after));
}
