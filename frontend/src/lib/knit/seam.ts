/* Chừa đường may: phần vải mỗi cạnh nằm trong đường ráp (cm) và phần bù % khi dệt. Máy chủ cộng vào mảnh (engine/shaping.py, add_seam).
   Mẫu và áo lưu trước 25/12/2026 không có mục này nên giữ nguyên lưới. */
import type { ShapeReq } from "../api";
import type { KitPart } from "./types";

export interface Seam { side: number; armhole: number; shoulder: number; neck: number; /** Bù ngang, bù dọc: dệt to hơn số đo bao nhiêu %. */ w: number; l: number }
export type SeamKey = keyof Seam;
/** Cổ, vai, nách 0,5 cm theo Help KnitPaint (Size Input › Execute Seam Allowance); sườn không có trong Help, tạm lấy bằng. Chờ xưởng. */
export const SEAM: Seam = { side: 0.5, armhole: 0.5, shoulder: 0.5, neck: 0.5, w: 0, l: 0 };
export const NO_SEAM: Seam = { side: 0, armhole: 0, shoulder: 0, neck: 0, w: 0, l: 0 };
/** Giới hạn máy chủ nhận. */
export const SEAM_LIMIT: Record<SeamKey, [number, number]> = { side: [0, 3], armhole: [0, 3], shoulder: [0, 3], neck: [0, 3], w: [-20, 30], l: [-20, 30] };

export const sameSeam = (a?: Seam, b?: Seam) => JSON.stringify(a) === JSON.stringify(b);
/** Khăn, khổ tự đặt không may ráp; bo rời lưu trước 26/12/2026 cũng không có mục chừa nên giữ đúng số nhập. */
const sewn = (r: ShapeReq) => r.kind !== "band" || !!r.seam;
/** Ghi phần chừa cho mọi mảnh may, mọi size, để các cạnh ráp vẫn khớp nhau. */
export const seamParts = (parts: KitPart[], seam: Seam): KitPart[] => parts.map((p) => ({ ...p, reqs: p.reqs.map((r) => (sewn(r) ? { ...r, seam } : r)) }));

/** Thân, tay không có bo liền. */
export const looseRib = (r?: ShapeReq): boolean => r?.measurements?.hem_height === 0 || r?.measurements?.cuff_height === 0;
const vn = (v: number) => String(v).replace(".", ",");
/** Ghi chú trên phiếu cho thợ; "" = không chừa, không bù. */
export function seamNote(s: Seam | undefined, kind: ShapeReq["kind"], /** Bo tay, bo gấu dệt rời: mép dưới cũng là cạnh ráp. */ loose = false): string {
  if (!s) return "";
  const edges: [string, number][] = kind === "band" ? [["hai đầu", s.side], ["cạnh ráp", s.neck]] : kind === "sleeve" ? [["bụng tay", s.side], ["mũ tay", s.armhole]] : [["sườn", s.side], ["nách", s.armhole], ["vai", s.shoulder], ["cổ", s.neck]];
  if (loose) edges.push(["mép ráp bo", s.neck]);
  const on = edges.filter(([, v]) => v > 0).map(([n, v]) => `${n} ${vn(v)}`), pct = [["ngang", s.w], ["dọc", s.l]].filter(([, v]) => v).map(([n, v]) => `${n} ${vn(v as number)}%`);
  return [on.length ? `Đã chừa đường may (cm): ${on.join(", ")}.` : "", pct.length ? `Đã bù khi dệt: ${pct.join(", ")}.` : "", on.length || pct.length ? "Số tạm, chờ xưởng." : ""].filter(Boolean).join(" ");
}
