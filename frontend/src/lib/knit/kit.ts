/* Bộ mảnh và số đo theo size cho bước 2 của Tạo mẫu mới (luồng 4 bước, chọn áo trước).
   Số gợi ý là bộ luật tạm, chờ bảng size của xưởng; chỉ dùng để dựng khổ lưới mảnh vẽ trước.
   Bảng size chính thức và mật độ nằm ở màn Tính dáng & nhảy size; lịch tăng giảm mũi ở Studio, bước Bố trí, tab Mảnh. */
import { PRODUCTS, pieceOf, type PartDef, type ProductDef } from "./constants";
import type { RibWay, Trim } from "./seam";
import type { GaugeId } from "./types";

export const SIZES = ["S", "M", "L", "XL"] as const;
/** Size gốc (M): số đo của mảnh vẽ trước lấy ở cột này. */
export const BASE_SIZE = 1;

/** Trạng thái bộ mảnh: mảnh ẩn, dòng đang sửa tay, số sửa tay theo khóa "mảnh.số đo.size". */
export interface Kit { prod: string; hidden: Record<string, boolean>; edit: Record<string, boolean>; ov: Record<string, number>; /** Cách làm bo gấu, bo tay; thiếu = dệt liền. */ ribs?: Partial<Record<Trim, RibWay>>; /** Nháp trước 26/12/2026: cả hai chỗ dệt rời. */ apart?: boolean }
export const freshKit = (prod: string): Kit => ({ prod, hidden: {}, edit: {}, ov: {} });

/** Một số đo: khóa, tên, số gợi ý ở size gốc, gia số mỗi size. */
export interface Meas { k: string; n: string; b: number; g: number }
const M = (k: string, n: string, b: number, g: number): Meas => ({ k, n, b, g });
const r1 = (v: number) => Math.round(v * 10) / 10;

export const productOf = (id: string): ProductDef => PRODUCTS.find((p) => p.id === id) ?? PRODUCTS[0];

/** Cỡ kim của một mảnh: mảnh có cỡ riêng giữ cỡ đó; bo, nẹp, khăn (rib khác "hem") theo cỡ của hình mảnh; còn lại theo cỡ thân. */
export function gaugeOf(pt: PartDef, body: GaugeId): GaugeId {
  if (pt.g) return pt.g;
  const pc = pieceOf(pt.piece);
  return pc.rib === "hem" ? body : pc.g;
}

/** Số đo gợi ý theo loại mảnh (cm, khổ phẳng). */
export function measOf(pt: PartDef): Meas[] {
  const p = pt.piece, w = pt.w, h = pt.h, tall = pt.folded ? "Cao bo (chưa gập đôi)" : "Cao bo";
  if (p === "body" || p === "front" || p === "vneck" || p === "uneck" || p === "vest")
    return [M("w", "Rộng ngực (½)", w, pt.half ? 1 : 2), M("h", "Dài thân", h, 2), M("sh", "Rộng vai", pt.sh ?? Math.round(w * 0.8), pt.half ? 0.5 : 1), M("ah", "Hạ nách", 22, 1), M("nw", "Rộng cổ", 18, 0.5), M("nd", "Sâu cổ trước", p === "vneck" ? 20 : p === "uneck" ? 12 : 8, 0.5)];
  if (p === "back") return [M("w", "Rộng ngực (½)", w, 2), M("h", "Dài thân", h, 2), M("sh", "Rộng vai", Math.round(w * 0.8), 1), M("nd", "Sâu cổ sau", 2, 0)];
  if (p === "sleeve") return [M("h", "Dài tay", h, 1.5), M("w", "Rộng bắp tay (½)", w, 1), M("cw", "Rộng cửa tay (½)", 11, 0.5), M("cap", "Cao đầu tay", 10, 0.5)];
  if (p === "cuff") return [M("w", "Rộng bo tay", w, 1), M("h", "Cao bo", h, 0)];
  if (p === "polo") return [M("w", "Dài bo cổ (theo vòng cổ)", w, 1), M("h", tall, h, 0)];
  if (p === "hemband") return [M("w", "Rộng bo gấu", w, pt.half ? 1 : 2), M("h", "Cao bo", h, 0)];
  if (p === "placket") return [M("h", "Dài nẹp", h, 2), M("w", "Rộng nẹp", w, 0)];
  return [M("w", "Rộng", w, 0), M("h", "Dài", h, 0)];
}

/** Giá trị một số đo ở size i: số sửa tay của ô đó; nếu không, size gốc (sửa tay hoặc gợi ý) cộng gia số. */
export function measValue(ov: Record<string, number>, pt: PartDef, m: Meas, i: number): number {
  const key = `${pt.id}.${m.k}`;
  const own = ov[`${key}.${i}`];
  if (own != null) return own;
  const base = ov[`${key}.${BASE_SIZE}`];
  return r1((base ?? m.b) + m.g * (i - BASE_SIZE));
}

/** Các chỗ chọn được cách làm bo của áo này; bo cổ, khăn không có. */
export const trimsOf = (prod: ProductDef): Trim[] => (["hem", "cuff"] as const).filter((k) => prod.parts.some((pt) => pt.trim === k));
export const kitRib = (kit: Kit | null, trim: Trim): RibWay => kit?.ribs?.[trim] ?? (kit?.apart ? "apart" : "join");
/** Mảnh của bộ theo cách làm bo đang chọn: chỉ dệt rời mới có mảnh bo. */
export const kitPartsOf = (kit: Kit | null, prod: ProductDef): PartDef[] => prod.parts.filter((pt) => !pt.trim || kitRib(kit, pt.trim) === "apart");
export const visibleParts = (kit: Kit | null, prod: ProductDef): PartDef[] => kitPartsOf(kit, prod).filter((pt) => !kit?.hidden[pt.id]);
/** Cao bo dệt rời thay cho bo liền, cm; null = bo dệt liền. */
export function apartRib(kit: Kit | null, prod: ProductDef, trim: Trim, i: number, half = false): number | null {
  const pt = visibleParts(kit, prod).find((p) => p.trim === trim && !!p.half === half), m = pt && measOf(pt).find((x) => x.k === "h");
  return pt && m ? measValue(kit?.ov ?? {}, pt, m, i) : null;
}

/** Rộng bo rời đi theo cạnh nó ráp vào: bo gấu theo rộng thân, bo tay theo vòng cửa tay. null = mảnh khác, hoặc người dùng đã tự nhập. */
export function trimWidth(kit: Kit | null, prod: ProductDef, pt: PartDef, i: number): number | null {
  const ov = kit?.ov ?? {};
  if (!pt.trim || ov[`${pt.id}.w.${i}`] != null || ov[`${pt.id}.w.${BASE_SIZE}`] != null) return null;
  const on = prod.parts.find((p) => p.id === (pt.trim === "cuff" ? "sleeve" : pt.half ? "front" : "back"));
  const m = on && measOf(on).find((x) => x.k === (pt.trim === "cuff" ? "cw" : "w"));
  return on && m ? r1(measValue(ov, on, m, i) * (pt.trim === "cuff" ? 2 : 1)) : null;
}

/** Mảnh vẽ hoa văn trước và khổ (rộng, cao ở size gốc) của nó; mảnh đang chọn bị ẩn thì lấy mảnh hiện đầu tiên. */
export function activePart(kit: Kit | null, prod: ProductDef, partId: string): { pt: PartDef; wcm: number; hcm: number } | null {
  const vis = visibleParts(kit, prod);
  const pt = vis.find((x) => x.id === partId) ?? vis[0];
  if (!pt) return null;
  const ov = kit?.ov ?? {}, ms = measOf(pt);
  const mw = ms.find((m) => m.k === "w"), mh = ms.find((m) => m.k === "h");
  return { pt, wcm: trimWidth(kit, prod, pt, BASE_SIZE) ?? (mw ? measValue(ov, pt, mw, BASE_SIZE) : pt.w), hcm: mh ? measValue(ov, pt, mh, BASE_SIZE) : pt.h };
}
