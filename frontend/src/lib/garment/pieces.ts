/* Hình mảnh của áo 3D: lấy từ máy chủ (engine/shaping.py) như Studio, nên hai bên luôn cùng số kim, số hàng. */
import { shapeDefaults, shapeGrade, shapePieces, type ShapeMsg, type ShapePieceOut, type ShapeReq } from "@/lib/api";
import { densityOf } from "@/lib/knit/pins";
import { TRIM_NAME, TURN_CM, ribWayOf, type RibWay, type Trim } from "@/lib/knit/seam";
import type { GaugeId, GaugeInfo, KitPart, PieceId, PieceShape } from "@/lib/knit/types";
import type { ClothSet, FlatPiece } from "./cloth";
import { baseIndex } from "./fit";
import type { Garment, GarmentSpec, NeckKind, PieceKey } from "./types";

export const KEYS: PieceKey[] = ["front", "back", "sleeve"];
export const PIECE_NAME: Record<PieceKey, string> = { front: "Thân trước", back: "Thân sau", sleeve: "Tay" };
const PIECE_ID: Record<PieceKey, PieceId> = { front: "body", back: "body", sleeve: "sleeve" };
/** Bo cổ dệt cao gấp đôi rồi gập vào trong khi may; số ở đây là cao sau khi gập (số tạm). */
export const NECK_CM = 2.5;
export interface NeckStyle { kind: NeckKind; name: string; /** Các mức cao nhìn thấy, cm. */ cms: number[]; cm: number }
const LOW = [2, 2.5, 3.5]; // cao hơn thì vòng cổ thấp quá rộng, bo không đứng được
export const NECK_STYLES: NeckStyle[] = [
  { kind: "round", name: "Cổ tròn", cms: LOW, cm: NECK_CM }, { kind: "v", name: "Cổ tim", cms: LOW, cm: NECK_CM }, { kind: "u", name: "Cổ U", cms: LOW, cm: NECK_CM },
  { kind: "mock", name: "Cổ cao", cms: [4, 5, 6], cm: 5 }, { kind: "turtle", name: "Cổ lọ", cms: [7, 8, 9], cm: 8 },
];
export const neckStyle = (kind: NeckKind) => NECK_STYLES.find((s) => s.kind === kind)!;
const cm1 = (v: number) => Math.round(v * 10) / 10;
/** Khoét cổ của từng kiểu, tính theo rộng vai và cao nách của size nên size nào cũng cân (số tạm, chờ xưởng). */
const CUT: Record<NeckKind, { neck: "round" | "u" | "v"; cut: (m: Record<string, number>) => Record<string, number> }> = {
  round: { neck: "round", cut: (m) => ({ neck_depth_front: cm1(m.armhole_depth * .364) }) },
  v: { neck: "v", cut: (m) => ({ neck_depth_front: cm1(m.armhole_depth * .8) }) },
  u: { neck: "u", cut: (m) => ({ neck_depth_front: cm1(m.armhole_depth * .6) }) },
  mock: { neck: "round", cut: (m) => ({ neck_width: cm1(m.shoulder_width * .355), neck_depth_front: cm1(m.armhole_depth * .25), neck_depth_back: 2 }) },
  turtle: { neck: "round", cut: (m) => ({ neck_width: cm1(m.shoulder_width * .355), neck_depth_front: cm1(m.armhole_depth * .25), neck_depth_back: 2 }) },
};
/** Kiểu cổ sẵn có trong số đo của áo. */
export const ownNeck = (spec: GarmentSpec | undefined): NeckKind => (spec && partOf(spec, "front")?.reqs[0].neck) || "round";
export const kindOf = (g: Pick<Garment, "neck" | "spec">): NeckKind => g.neck?.kind ?? ownNeck(g.spec);
export const neckOf = (g: Pick<Garment, "neck" | "ground" | "spec">) => { const kind = kindOf(g), { cms, cm } = neckStyle(kind), own = g.neck?.cm; return { kind, cm: own && cms.includes(own) ? own : cm, color: g.neck?.color ?? g.ground }; };
/** Số đo với kiểu cổ đã chọn; không chọn thì giữ nguyên. Hai thân đổi cùng nhau để vai còn khớp. */
export async function withNeck(spec: GarmentSpec, kind: NeckKind | undefined): Promise<GarmentSpec> {
  if (!kind) return spec;
  const { neck, cut } = CUT[kind], d = await defaults(spec.gauge);
  const parts = spec.parts.map((p) => (["front", "back"].includes(p.reqs[0]?.kind) ? { ...p, reqs: p.reqs.map((r) => ({ ...r, ...(r.kind === "front" ? { neck } : {}), measurements: { ...r.measurements, ...cut({ ...d.measurements, ...r.measurements }) } })) } : p));
  return { ...spec, parts };
}
/** Mã mảnh bo cổ của áo 3D trong bộ mảnh ở Studio. */
export const COLLAR = "collar";
/** Bộ mảnh cho Studio: thêm bo cổ (cỡ theo vòng cổ từng size) sau các mảnh của áo. `at` = bộ của size đang mở; size khác tính lỗi thì tạm lấy cỡ của nó. */
export async function withCollar(spec: GarmentSpec, at: PieceSet, G: GaugeInfo, neck: { cm: number; kind: NeckKind }): Promise<GarmentSpec> {
  if (spec.parts.some((p) => p.piece === "polo")) return spec; // bộ mảnh vẽ từ Studio đã có bo cổ riêng
  const sets = await Promise.all(spec.sizes.map((_, i) => loadSet(spec, i, G, neck.cm, neck.kind).catch(() => at)));
  const reqs = sets.map((s, i): ShapeReq => ({ id: `${COLLAR}.${i}`, kind: "band", preset_id: spec.gauge, ...s.collar.cm }));
  return { ...spec, parts: [...spec.parts, { id: COLLAR, n: "Bo cổ", piece: "polo", gauge: spec.gauge, reqs }] };
}
/* ---------- bo gấu, bo tay ---------- */
export const TRIMS: Trim[] = ["hem", "cuff"];
/** Bo gấu ráp vào hai thân, bo tay ráp vào tay. */
export const TRIM_ON: Record<Trim, PieceKey> = { hem: "front", cuff: "sleeve" };
export const trimOn = (key: PieceKey): Trim => (key === "sleeve" ? "cuff" : "hem");
const TRIM_PIECE: Record<Trim, PieceId> = { hem: "hemband", cuff: "cuff" };
const RIB_CM = 6; // cao bo gấu, bo tay của số đo mặc định (engine/shaping.py, Measurements)
const DIMS: Record<Trim, [high: string, long: string]> = { hem: ["hem_height", "body_length"], cuff: ["cuff_height", "sleeve_length"] };
export const trimPart = (spec: Pick<GarmentSpec, "parts">, trim: Trim) => spec.parts.find((p) => p.piece === TRIM_PIECE[trim] && !!p.reqs[0] && p.id !== "hemf");
/** Cách làm bo ghi trong số đo của áo. */
export const ownRib = (spec: GarmentSpec | undefined, trim: Trim): RibWay => (spec ? ribWayOf(partOf(spec, TRIM_ON[trim])?.reqs[0]) : "join");
export const ribOf = (g: Pick<Garment, "ribs" | "spec">, trim: Trim): RibWay => g.ribs?.[trim] ?? ownRib(g.spec, trim);
const edgeCm = (trim: Trim, m: Record<string, number>) => cm1(trim === "hem" ? m.chest_width : 2 * m.cuff_width);
/** Cao bo của một size, cm: bo liền theo số đo, bo rời theo mảnh bo. */
const ribCm = (spec: GarmentSpec, trim: Trim, i: number): number => partOf(spec, TRIM_ON[trim])?.reqs[i].measurements?.[DIMS[trim][0]] || trimPart(spec, trim)?.reqs[i]?.height_cm || RIB_CM;
/** Số đo với cách làm bo đã chọn. Tổng dài áo, dài tay giữ nguyên: dệt rời thì thân, tay ngắn đi đúng phần bo; không bo thì dệt trơn hết chiều dài. */
export async function withRibs(spec: GarmentSpec, ribs: Garment["ribs"], seam?: Garment["seam"]): Promise<GarmentSpec> {
  for (const trim of TRIMS) {
    const to = ribs?.[trim], was = ownRib(spec, trim);
    if (!to || to === was) continue;
    const d = (await defaults(spec.gauge)).measurements, [high, long] = DIMS[trim], base = spec;
    const on = (r: ShapeReq) => (trim === "cuff" ? r.kind === "sleeve" : r.kind === "front" || r.kind === "back");
    const parts = base.parts.filter((p) => p !== trimPart(base, trim)).map((p) => (!p.reqs[0] || !on(p.reqs[0]) ? p : { ...p, reqs: p.reqs.map((r, i): ShapeReq => {
      const { turn_cm, ...rest } = r, m = { ...d, ...r.measurements }, cm = ribCm(base, trim, i), all = m[long] + (was === "apart" ? cm : 0);
      void turn_cm;
      return { ...rest, measurements: { ...r.measurements, [high]: to === "join" ? cm : 0, [long]: cm1(all - (to === "apart" ? cm : 0)) }, ...(to === "none" && { turn_cm: TURN_CM }) };
    }) }));
    if (to === "apart") parts.push({ id: trim, n: TRIM_NAME[trim], piece: TRIM_PIECE[trim], gauge: base.gauge, reqs: base.sizes.map((_, i): ShapeReq => ({
      id: `${trim}.${i}`, kind: "band", preset_id: base.gauge, width_cm: edgeCm(trim, { ...d, ...partOf(base, TRIM_ON[trim])!.reqs[i].measurements }), height_cm: ribCm(base, trim, i), ...(seam && { seam }),
    })) });
    spec = { ...base, parts };
  }
  return spec;
}
const COLLAR_EASE = 0.9; // bo cổ ngắn hơn vòng cổ 10% để ôm (số tạm)

const SLEEVE_KEYS = ["sleeve_length", "cap_height", "upper_arm_width", "cuff_width", "cuff_height", "cap_top_width"];

export interface PieceSet {
  /** Khóa duy nhất theo việc tính hình; cùng khóa là cùng hình. */
  key: string;
  /** Kim, hàng dệt cho mỗi cm áo, đã gồm phần bù % của áo. */
  gauge: GaugeId; npc: number; rpc: number;
  /** Mật độ của áo, chưa bù. */
  own: { npc: number; rpc: number };
  /** Cụm mũi nhỏ nhất dệt được của cỡ kim. */
  min?: number;
  m: Record<string, number>; base: Record<string, number>;
  sloped: boolean;
  out: Record<PieceKey, ShapePieceOut>;
  collar: { w: number; h: number; /** Kiểu cổ. */ kind?: NeckKind; /** Hình bo cổ đủ để xuất file. */ out?: ShapePieceOut; /** Khổ dải bo gửi máy chủ tính. */ cm?: Pick<ShapeReq, "width_cm" | "height_cm" | "seam" | "folded"> };
  /** Bo dệt rời, cùng cỡ kim với áo; thiếu = bo liền hoặc không bo. w, h: cỡ sau khi may. */
  bands?: Partial<Record<Trim, { w: number; h: number; out: ShapePieceOut }>>;
  notes: ShapeMsg[];
}

export const partOf = (spec: Pick<GarmentSpec, "parts">, key: PieceKey) => spec.parts.find((p) => p.reqs[0]?.kind === key && !p.reqs[0].half);

/** Bộ mảnh của mẫu ở Studio dùng may áo được khi có đủ thân trước (nguyên), thân sau và tay, cùng cỡ kim. */
export function specOfShape(sh: Pick<PieceShape, "parts" | "sizes">): GarmentSpec | null {
  const parts = sh.parts.filter((p) => p.id !== COLLAR); // bo cổ tính ra từ vòng cổ, không phải số đo của áo
  const ps = KEYS.map((k) => partOf(sh, k));
  if (ps.some((p) => !p || p.gauge !== ps[0]!.gauge)) return null;
  return { gauge: ps[0]!.gauge, sizes: sh.sizes, parts };
}

const once = new Map<string, Promise<unknown>>();
function cached<T>(key: string, make: () => Promise<T>): Promise<T> {
  let p = once.get(key) as Promise<T> | undefined;
  if (!p) { p = make(); once.set(key, p); p.catch(() => once.delete(key)); }
  return p;
}
const defaults = (g: GaugeId) => cached("d" + g, () => shapeDefaults(g));

/** Áo cổ tròn mặc định: số đo và gia số size của máy chủ. */
export const defaultSpec = (gauge: GaugeId): Promise<GarmentSpec> => cached("s" + gauge, async () => {
  const d = await defaults(gauge), gr = await shapeGrade({ preset_id: gauge, measurements: d.measurements, rules: d.rules, base_size: d.base_size, sizes: d.sizes, step: d.grade_step });
  const parts: KitPart[] = KEYS.map((k) => ({ id: k, n: PIECE_NAME[k], piece: PIECE_ID[k], gauge, reqs: gr.sizes.map((s, i) => ({ id: `${k}.${i}`, kind: k, preset_id: gauge, measurements: gr.measurements[s] })) }));
  return { gauge, sizes: gr.sizes, parts };
});

/** Cùng số đo, đổi cỡ kim. Quy tắc và mật độ riêng của cỡ kim cũ không mang theo. */
export function regauge(spec: GarmentSpec, gauge: GaugeId): GarmentSpec {
  if (spec.gauge === gauge) return spec;
  return { ...spec, gauge, parts: spec.parts.filter((p) => KEYS.some((k) => partOf(spec, k) === p) || TRIMS.some((k) => trimPart(spec, k) === p)).map((p) => ({ ...p, gauge, reqs: p.reqs.map((r) => ({ ...r, preset_id: gauge, density: undefined, rules: undefined })) })) };
}

/** Tính ba mảnh, bo cổ và bo gấu, bo tay dệt rời (cao `neck` cm sau khi gập) của một size. `G` mang mật độ của áo (pinned): luôn gửi kèm, để máy chủ đổi preset thì hình mảnh không đổi. */
export async function loadSet(spec: GarmentSpec, size: number, G: GaugeInfo, neck = NECK_CM, kind: NeckKind = "round"): Promise<PieceSet> {
  const own = densityOf(G), req = (k: PieceKey, i = size): ShapeReq => { const r = partOf(spec, k)!.reqs[i]; return { ...r, id: k, with_profile: true, density: r.density ?? own }; };
  const items = KEYS.map((k) => req(k)), trims = TRIMS.flatMap((k): ShapeReq[] => { // cỡ bo người dùng đã nhập ở Studio thì giữ
    if (ribWayOf(items.find((r) => r.id === TRIM_ON[k])) !== "apart") return [];
    const own = trimPart(spec, k)?.reqs[size], on = items.find((r) => r.id === TRIM_ON[k])!;
    return [{ id: k, kind: "band", preset_id: spec.gauge, density: on.density, width_cm: own?.width_cm ?? edgeCm(k, on.measurements!), height_cm: own?.height_cm ?? RIB_CM, with_profile: true, ...(on.seam && { seam: on.seam }) }];
  });
  const key = JSON.stringify([items, G.npc, G.rpc, G.minCluster, ...(trims.length ? [trims] : []), ...(neck === NECK_CM ? [] : [neck]), ...(kind === "round" ? [] : [kind])]);
  return cached("p" + key, async () => {
    const d = await defaults(spec.gauge), res = await shapePieces([...items, ...trims]), out = {} as PieceSet["out"];
    for (const k of KEYS) { const p = res.pieces[k]; if ("error" in p) throw new Error(p.error); out[k] = p; }
    const bands: NonNullable<PieceSet["bands"]> = {};
    for (const { id } of trims) { const p = res.pieces[id]; if ("error" in p) throw new Error(p.error); bands[id as Trim] = { w: p.finished?.w ?? p.widest, h: p.finished?.h ?? p.total_rows, out: p }; }
    const dens = items[0].density!, seam = items[0].seam, raw = { npc: dens.wales / 10, rpc: dens.courses / 10 }, npc = raw.npc * (1 + (seam?.w ?? 0) / 100), rpc = raw.rpc * (1 + (seam?.l ?? 0) / 100);
    const cm = { width_cm: Math.round((res.neck_opening_cm ?? 50) * COLLAR_EASE * 10) / 10, height_cm: neck * 2, ...(seam && { seam, folded: kind !== "turtle" }) }, band = (await shapePieces([{ id: "neck", kind: "band", preset_id: spec.gauge, density: dens, ...cm, with_profile: true }])).pieces.neck;
    if ("error" in band) throw new Error(band.error);
    const meas = (i: number): Record<string, number> => {
      const sl = req("sleeve", i).measurements ?? {}, own = Object.fromEntries(SLEEVE_KEYS.filter((k) => sl[k] !== undefined).map((k) => [k, sl[k]]));
      return { ...d.measurements, ...req("front", i).measurements, ...own };
    };
    const style = items[0].rules?.style ?? d.rules.style;
    return { key, gauge: spec.gauge, npc, rpc, own: raw, min: G.minCluster, m: meas(size), base: meas(baseIndex(spec.sizes)), sloped: style !== "block", out, collar: { w: band.finished?.w ?? band.widest, h: band.finished?.h ?? band.total_rows, out: band, cm, ...(kind === "round" ? {} : { kind }) }, ...(trims.length ? { bands } : {}), notes: [...res.checks, ...KEYS.flatMap((k) => out[k].messages)].filter((x) => x.level !== "info") };
  });
}

/** Phần chừa đường may ở mép trên của mảnh, cm. */
export const topOf = (s: Pick<PieceSet, "out" | "rpc">, piece: PieceKey): number => (s.out[piece].finished?.top ?? 0) / s.rpc;

/** Số hàng đầu của mảnh không thấy khi mặc: trong đường ráp bo rời, hoặc phần gấu gập vào trong. */
export const lowOf = (s: Pick<PieceSet, "out">, piece: PieceKey): number => s.out[piece].finished?.bottom ?? 0;
/** Số hàng của mảnh lúc mặc: bỏ phần khuất ở mép dưới, nối thêm bo rời. Hàng trên cùng không đổi chỗ. */
export const wornRows = (s: Pick<PieceSet, "out" | "bands">, piece: PieceKey): number => s.out[piece].total_rows - lowOf(s, piece) + (s.bands?.[trimOn(piece)]?.h ?? 0);

/** Hình để mặc lên người: bỏ phần nằm trong đường may, nối bo rời vào mép dưới; `full` để lấy đúng mũi trên lưới lúc mặc (wornGrid). */
function flat(s: PieceSet, piece: PieceKey): FlatPiece {
  const o = s.out[piece], f = o.finished, low = lowOf(s, piece), rib = s.bands?.[trimOn(piece)]?.h ?? 0;
  const span = (f ? f.span : o.profile!.map((q) => (q.length ? [q[0][0], q[q.length - 1][1]] : [0, o.widest]) as [number, number])).slice(low), dx = f?.dx ?? 0, up = rib - low, h = (f?.h ?? o.total_rows) + up;
  const nl = o.neck_line.map(([r, a, b]) => [r + up, a - dx, b - dx]).filter(([r]) => r < h);
  return { w: f?.w ?? o.widest, h, hem: rib || o.hem_rows, nl, span: [...Array.from({ length: rib }, (): [number, number] => [...span[0]]), ...span], ...(f && { full: { w: o.widest, h: wornRows(s, piece), dx } }) };
}
export const clothSet = (s: PieceSet): ClothSet => ({ npc: s.npc, rpc: s.rpc, sloped: s.sloped, m: { ...s.m, sleeve_length: s.m.sleeve_length + (s.bands?.cuff?.h ?? 0) / s.rpc }, front: flat(s, "front"), back: flat(s, "back"), sleeve: flat(s, "sleeve"), collar: s.collar });
