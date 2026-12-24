/* Từ số đo của bộ mảnh ra hình mảnh do máy chủ tính (engine/shaping.py), rồi thành lưới vẽ.
   Đổi size hoặc đổi số đo: tính lại hình, hoa văn và ô sửa tay giữ chỗ so với tâm và mép trên của mảnh. */
import type { ShapePieceOut, ShapeReq } from "../api";
import { autoTuck, colorName, computeGrid, hex2, isTuck, stitchBase } from "./engine";
import { handCells } from "./handwork";
import { withAnchor } from "./motif";
import { pinOf } from "./pins";
import { BASE_SIZE, SIZES, gaugeOf, measOf, measValue, visibleParts, type Kit } from "./kit";
import type { PartDef, ProductDef } from "./constants";
import type { Doc, Edit, GaugeId, GaugeInfo, KitPart, PieceId, PieceShape, Project, Settings } from "./types";

const HEM_CM = 4; // cao bo gấu, bo tay dệt liền mảnh (số tạm, như trước nay)

const CAP_TOP_12G = 0.64; // đỉnh mũ tay / khổ tay, đo trên .DAT 12G đã dệt đạt (docs/ky-thuat/03, mục 2.3b)

/** Việc tính của một mảnh ở size thứ i. Thân sau lấy hạ nách, rộng cổ của thân trước để ráp khớp. */
export function shapeReq(kit: Kit | null, prod: ProductDef, pt: PartDef, body: GaugeId, i: number): ShapeReq {
  const ov = kit?.ov ?? {}, g = gaugeOf(pt, body), v = (p: PartDef, k: string) => { const m = measOf(p).find((x) => x.k === k); return m ? measValue(ov, p, m, i) : undefined; };
  const id = `${pt.id}.${i}`, w = v(pt, "w") ?? pt.w, h = v(pt, "h") ?? pt.h;
  const front = prod.parts.find((p) => p.id === "front");
  const isFront = pt.id === "front", isBack = pt.id === "back";
  if (isFront || isBack) {
    const half = isFront && prod.id === "cardigan", k = half ? 2 : 1;
    const m: Record<string, number> = { chest_width: w * k, body_length: h, hem_height: HEM_CM, shoulder_width: (v(pt, "sh") ?? w * 0.8) * k };
    const ah = v(front ?? pt, "ah"), nw = v(front ?? pt, "nw"), nd = v(pt, "nd");
    if (ah !== undefined) m.armhole_depth = ah;
    if (nw !== undefined) m.neck_width = nw;
    if (nd !== undefined) m[isFront ? "neck_depth_front" : "neck_depth_back"] = nd;
    return { id, kind: isFront ? "front" : "back", preset_id: g, neck: pt.piece === "vneck" ? "v" : pt.piece === "uneck" ? "u" : "round", half, measurements: m };
  }
  if (pt.piece === "sleeve") {
    const cap = v(pt, "cap") ?? 10; // "Dài tay" gồm cả mũ tay
    const top: Record<string, number> = g === "12G" ? { cap_top_width: Math.round(2 * w * CAP_TOP_12G * 10) / 10 } : {};
    return { id, kind: "sleeve", preset_id: g, measurements: { sleeve_length: Math.round((h - cap) * 10) / 10, cap_height: cap, upper_arm_width: w, cuff_width: v(pt, "cw") ?? w * 0.6, cuff_height: HEM_CM, ...top } };
  }
  return { id, kind: "band", preset_id: g, width_cm: w, height_cm: h };
}

/** Mọi mảnh của bộ ở mọi size, lưu kèm mẫu để Studio đổi size hoặc mở mảnh khác. */
export const kitParts = (kit: Kit | null, prod: ProductDef, body: GaugeId): KitPart[] =>
  visibleParts(kit, prod).map((pt) => ({ id: pt.id, n: pt.n, piece: pt.piece, gauge: gaugeOf(pt, body), reqs: SIZES.map((_, i) => shapeReq(kit, prod, pt, body, i)) }));

export const kitShape = (parts: KitPart[], part: string): Omit<PieceShape, "neck"> => ({ part, size: BASE_SIZE, sizes: [...SIZES], parts });

/** Ghi số đo mới của một mảnh. Số đo chung của thân trước và thân sau (ngực, dài, nách, vai, cổ) đi cùng nhau để hai thân ráp khớp. */
export function editReq(parts: KitPart[], part: string, size: number, req: ShapeReq): KitPart[] {
  const old = parts.find((p) => p.id === part)!.reqs[size], isBody = (r: ShapeReq) => r.kind === "front" || r.kind === "back";
  const changed = Object.entries(req.measurements ?? {}).filter(([k, v]) => old.measurements?.[k] !== v && k !== "neck_depth_front" && k !== "neck_depth_back");
  return parts.map((p) => ({ ...p, reqs: p.reqs.map((r, i) => {
    if (i !== size) return r;
    if (p.id === part) return req;
    return isBody(req) && isBody(r) && changed.length ? { ...r, measurements: { ...r.measurements, ...Object.fromEntries(changed) } } : r;
  }) }));
}

/** Bỏ mật độ đo riêng (màn Tính dáng) ghi ở mọi mảnh, mọi size, để cả bộ cùng tính theo mật độ của mẫu. */
export const noDensity = (parts: KitPart[]): KitPart[] => parts.map((p) => ({ ...p, reqs: p.reqs.map((r) => ({ ...r, density: undefined })) }));

/** Số đo có tác dụng với mảnh này, theo thứ tự hiện ra. */
export function fieldsOf(r: ShapeReq): string[] {
  if (r.kind === "band") return ["width_cm", "height_cm"];
  const block = (r.rules?.style ?? (r.preset_id === "12G" ? "block" : "gradual")) === "block";
  if (r.kind === "sleeve") return ["cuff_width", "cuff_height", "upper_arm_width", "sleeve_length", "cap_height", "cap_top_width"];
  return ["chest_width", "body_length", "hem_height", "armhole_depth", "shoulder_width", ...(block ? [] : ["shoulder_slope"]), "neck_width", r.kind === "front" ? "neck_depth_front" : "neck_depth_back"];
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

type Frame = Pick<Project, "W" | "H" | "mask" | "ribN" | "inside" | "wcm" | "hcm"> & { neck: number[][] };
export function frameOf(out: ShapePieceOut, G: GaugeInfo, rib: Project["rib"]): Frame {
  const mask = maskOf(out), H = out.total_rows, r1 = (v: number) => Math.round(v * 10) / 10;
  return {
    W: out.widest, H, mask, ribN: rib === "hem" ? out.hem_rows : 2, inside: out.stitches_total,
    wcm: r1(out.widest / G.npc), hcm: r1(H / G.rpc), neck: out.neck_line.map(([r, a, b]) => [H - 1 - r, a, b]),
  };
}

/** Mảnh trơn đúng hình, sẵn để đặt hoa văn. */
export function blankProject(o: { name: string; customer: string; gauge: GaugeInfo; piece: PieceId; rib: Project["rib"]; pal: string[]; out: ShapePieceOut; shape: Omit<PieceShape, "neck">; origin: string }): Project {
  const { neck, ...f } = frameOf(o.out, o.gauge, o.rib);
  const P: Project = {
    name: o.name, customer: o.customer, gauge: o.gauge.id, piece: o.piece, ...f, rib: o.rib,
    base: Array.from({ length: f.H }, () => new Array<number>(f.W).fill(0)),
    rgb: o.pal.map(hex2), pal: o.pal, names: o.pal.map((h) => colorName(hex2(h))), sbase: [], origin: o.origin, motifs: [], shape: { ...o.shape, neck }, pins: pinOf(o.gauge),
  };
  P.sbase = stitchBase(P);
  return P;
}

/** Đặt mẫu đang vẽ lên hình mới (đổi size, đổi số đo): căn giữa ngang, giữ khoảng cách tới mép trên.
 *  Bo gấu giữ theo mép dưới; phần mảnh rộng thêm được nối tiếp theo nhịp lặp của hoa văn nền (không có nhịp thì để màu nền).
 *  Mẫu đã chèn mũi bắt sợi tự động thì hàng nào đổi hình được chèn lại theo hình mới; mũi đặt tay được giữ. `dropped` = số mũi sửa tay nằm ngoài hình mới nên bị bỏ. */
export function refit(P: Project, set: Settings, edits: Edit[], sedits: Edit[], out: ShapePieceOut, G: GaugeInfo, shape: Omit<PieceShape, "neck">): Pick<Doc, "P" | "edits" | "sedits"> & { dropped: number } {
  const { neck, ...f } = frameOf(out, G, P.rib), dc = Math.floor((f.W - P.W) / 2);
  const ground = commonest(P);
  const hem = hemOf(P, ground), top = P.H - hem, dh = f.H - P.H;
  const grows = f.mask.some((row, r) => r < f.H - hem && row.some((on, c) => on && !(r < top && P.mask[r]?.[c - dc])));
  const steps = grows ? latticeOf(P, ground, top) : [];
  const base = f.mask.map((row, r) => row.map((on, c) => {
    const c0 = c - dc;
    if (!on) return -1;
    if (r >= f.H - hem) return P.mask[r - dh]?.[c0] ? P.base[r - dh][c0] : commonIn(P.base[r - dh], ground);
    if (r < top && P.mask[r]?.[c0]) return P.base[r][c0];
    const s = steps.find(([a, b]) => r + a < top && P.mask[r + a]?.[c0 + b]);
    return s ? P.base[r + s[0]][c0 + s[1]] : ground;
  }));
  const move = (l: Edit[]) => l.map((e): Edit => { const r = e[0] >= top ? e[0] + dh : e[0], c = e[1] + dc; return e[3] ? [r, c, e[2], 1] : [r, c, e[2]]; }).filter((e) => f.mask[e[0]]?.[e[1]]);
  const P2: Project = { ...P, ...f, base, sbase: [], motifs: (P.motifs ?? []).map((m) => withAnchor(m, m.r, m.c + dc)), layers: dh ? undefined : P.layers, shape: { ...shape, neck }, pins: { ...P.pins, ...pinOf(G) } };
  P2.sbase = stitchBase(P2);
  const e2 = move(edits), s2 = move(sedits);
  const auto = (e: Edit) => isTuck(e[2]) && !e[3];
  let s3 = s2;
  if (set.back !== "bag" && sedits.some(auto)) {
    const rows = changedRows(P, P2, computeGrid(P, set, edits, []).m, computeGrid(P2, set, e2, []).m, top, dh, dc);
    const kept = s2.filter((e) => !(auto(e) && rows.has(e[0])));
    s3 = [...kept, ...autoTuck(P2, set, e2, kept).filter((e) => rows.has(e[0]))];
  }
  return { P: P2, edits: e2, sedits: s3, dropped: handCells(edits, sedits).size - handCells(e2, s2).size };
}

/** Hàng của hình mới có màu, bề rộng hoặc mũi nền khác hàng cũ tương ứng (bo 1×1 dời lẻ kim thì đổi giường). */
function changedRows(P: Project, P2: Project, m: number[][], m2: number[][], top: number, dh: number, dc: number): Set<number> {
  const rows = new Set<number>(), from = Math.min(0, dc), to = Math.max(P2.W, P.W + dc);
  for (let r = 0; r < P2.H; r++) {
    const r0 = r >= top + dh ? r - dh : r < top ? r : -1;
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

/** Các bước dời [hàng, kim] đưa hoa văn nền về trùng chính nó, gần trước xa sau. Rỗng nếu nền không lặp đều. */
function latticeOf(P: Project, ground: number, top: number): [number, number][] {
  const cells: [number, number, number][] = [];
  for (let r = 0; r < top; r++) for (let c = 0; c < P.W; c++) if (P.mask[r][c] && P.base[r][c] !== ground) cells.push([r, c, P.base[r][c]]);
  if (!cells.length) return [];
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
  const out: [number, number][] = [];
  for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) if ((i || j) && (!i || v) && (!j || h)) out.push([i * (v?.[0] ?? 0), i * (v?.[1] ?? 0) + j * (h?.[1] ?? 0)]);
  return out.sort((a, b) => Math.hypot(...a) - Math.hypot(...b));
}

function commonest(P: Project): number {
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
