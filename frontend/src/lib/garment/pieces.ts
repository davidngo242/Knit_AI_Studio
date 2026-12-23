/* Hình mảnh của áo 3D: lấy từ máy chủ (engine/shaping.py) như Studio, nên hai bên luôn cùng số kim, số hàng. */
import { shapeDefaults, shapeGrade, shapePieces, type ShapeMsg, type ShapePieceOut, type ShapeReq } from "@/lib/api";
import { densityOf } from "@/lib/knit/pins";
import type { GaugeId, GaugeInfo, KitPart, PieceId, PieceShape } from "@/lib/knit/types";
import type { ClothSet, FlatPiece } from "./cloth";
import type { Garment, GarmentSpec, PieceKey } from "./types";

export const KEYS: PieceKey[] = ["front", "back", "sleeve"];
export const PIECE_NAME: Record<PieceKey, string> = { front: "Thân trước", back: "Thân sau", sleeve: "Tay" };
const PIECE_ID: Record<PieceKey, PieceId> = { front: "body", back: "body", sleeve: "sleeve" };
/** Bo cổ dệt cao gấp đôi rồi gập vào trong khi may; số ở đây là cao sau khi gập (số tạm). */
export const NECK_CM = 2.5;
export const NECKS = [2, 2.5, 3.5]; // cao hơn thì vòng cổ này quá rộng, bo không đứng được
export const neckOf = (g: Pick<Garment, "neck" | "ground">) => ({ cm: g.neck?.cm ?? NECK_CM, color: g.neck?.color ?? g.ground });
const COLLAR_EASE = 0.9; // bo cổ ngắn hơn vòng cổ 10% để ôm (số tạm)

const SLEEVE_KEYS = ["sleeve_length", "cap_height", "upper_arm_width", "cuff_width", "cuff_height", "cap_top_width"];

export interface PieceSet {
  /** Khóa duy nhất theo việc tính hình; cùng khóa là cùng hình. */
  key: string;
  gauge: GaugeId; npc: number; rpc: number;
  /** Cụm mũi nhỏ nhất dệt được của cỡ kim. */
  min?: number;
  m: Record<string, number>; base: Record<string, number>;
  sloped: boolean;
  out: Record<PieceKey, ShapePieceOut>;
  collar: { w: number; h: number; /** Hình bo cổ đủ để xuất file. */ out?: ShapePieceOut };
  notes: ShapeMsg[];
}

export const partOf = (spec: Pick<GarmentSpec, "parts">, key: PieceKey) => spec.parts.find((p) => p.reqs[0]?.kind === key && !p.reqs[0].half);

/** Bộ mảnh của mẫu ở Studio dùng may áo được khi có đủ thân trước (nguyên), thân sau và tay, cùng cỡ kim. */
export function specOfShape(sh: Pick<PieceShape, "parts" | "sizes">): GarmentSpec | null {
  const ps = KEYS.map((k) => partOf(sh, k));
  if (ps.some((p) => !p || p.gauge !== ps[0]!.gauge)) return null;
  return { gauge: ps[0]!.gauge, sizes: sh.sizes, parts: sh.parts };
}

/** Size gốc của bộ: M nếu có, không thì size giữa. */
export const baseIndex = (sizes: string[]) => { const i = sizes.indexOf("M"); return i >= 0 ? i : Math.floor((sizes.length - 1) / 2); };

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
  return { ...spec, gauge, parts: spec.parts.filter((p) => KEYS.some((k) => partOf(spec, k) === p)).map((p) => ({ ...p, gauge, reqs: p.reqs.map((r) => ({ ...r, preset_id: gauge, density: undefined, rules: undefined })) })) };
}

/** Tính ba mảnh và bo cổ (cao `neck` cm sau khi gập) của một size. `G` mang mật độ của áo (pinned): luôn gửi kèm, để máy chủ đổi preset thì hình mảnh không đổi. */
export async function loadSet(spec: GarmentSpec, size: number, G: GaugeInfo, neck = NECK_CM): Promise<PieceSet> {
  const own = densityOf(G), req = (k: PieceKey, i = size): ShapeReq => { const r = partOf(spec, k)!.reqs[i]; return { ...r, id: k, with_profile: true, density: r.density ?? own }; };
  const items = KEYS.map((k) => req(k)), key = JSON.stringify([items, G.npc, G.rpc, G.minCluster, ...(neck === NECK_CM ? [] : [neck])]);
  return cached("p" + key, async () => {
    const d = await defaults(spec.gauge), res = await shapePieces(items), out = {} as PieceSet["out"];
    for (const k of KEYS) { const p = res.pieces[k]; if ("error" in p) throw new Error(p.error); out[k] = p; }
    const dens = items[0].density!, npc = dens.wales / 10, rpc = dens.courses / 10;
    const open = res.neck_opening_cm ?? 50, band = (await shapePieces([{ id: "neck", kind: "band", preset_id: spec.gauge, density: dens, width_cm: Math.round(open * COLLAR_EASE * 10) / 10, height_cm: neck * 2, with_profile: true }])).pieces.neck;
    if ("error" in band) throw new Error(band.error);
    const meas = (i: number): Record<string, number> => {
      const sl = req("sleeve", i).measurements ?? {}, own = Object.fromEntries(SLEEVE_KEYS.filter((k) => sl[k] !== undefined).map((k) => [k, sl[k]]));
      return { ...d.measurements, ...req("front", i).measurements, ...own };
    };
    const style = items[0].rules?.style ?? d.rules.style;
    return { key, gauge: spec.gauge, npc, rpc, min: G.minCluster, m: meas(size), base: meas(baseIndex(spec.sizes)), sloped: style !== "block", out, collar: { w: band.widest, h: band.total_rows, out: band }, notes: [...res.checks, ...KEYS.flatMap((k) => out[k].messages)].filter((x) => x.level !== "info") };
  });
}

function flat(o: ShapePieceOut): FlatPiece {
  return { w: o.widest, h: o.total_rows, hem: o.hem_rows, nl: o.neck_line, span: o.profile!.map((s) => (s.length ? [s[0][0], s[s.length - 1][1]] : [0, o.widest]) as [number, number]) };
}
export const clothSet = (s: PieceSet): ClothSet => ({ npc: s.npc, rpc: s.rpc, sloped: s.sloped, m: s.m, front: flat(s.out.front), back: flat(s.out.back), sleeve: flat(s.out.sleeve), collar: s.collar });
