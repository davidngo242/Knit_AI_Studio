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

/** Bo gấu, bo tay của áo: dệt liền với thân, tay; mảnh rời may ráp vào; hoặc không bo, mép gập vào trong. */
export type RibWay = "join" | "apart" | "none";
export type Trim = "hem" | "cuff";
export const RIB_WAYS: [RibWay, string][] = [["join", "Dệt liền"], ["apart", "Dệt rời"], ["none", "Không bo"]];
export const TRIM_NAME: Record<Trim, string> = { hem: "Bo gấu", cuff: "Bo tay" };
export const RIB_TIP = "Dệt liền: bo nằm ngay trên thân, tay, như các mẫu của xưởng. Dệt rời: bo là mảnh riêng may ráp vào. Không bo: dệt trơn, thêm 2 cm gập vào trong rồi may để mép không cuốn (số tạm). Kiểu nào thì tổng dài áo và tay cũng giữ nguyên.";
/** Phần gấu, cửa tay gập vào trong khi không có bo, cm (số tạm, chờ xưởng). Mép dệt trơn để hở sẽ cuốn. */
export const TURN_CM = 2;
/** Cách làm bo ghi trong số đo của một mảnh thân hoặc tay. */
export function ribWayOf(r?: ShapeReq): RibWay {
  const h = r?.kind === "sleeve" ? r.measurements?.cuff_height : r?.measurements?.hem_height;
  return h !== 0 ? "join" : r!.turn_cm ? "none" : "apart";
}
/** Thân, tay ráp với bo rời. */
export const looseRib = (r?: ShapeReq): boolean => ribWayOf(r) === "apart";
/** Ghi chú trên phiếu cho mảnh không bo; "" = mảnh có bo. */
export const turnNote = (r?: ShapeReq): string => (ribWayOf(r) === "none" ? `Không bo: gập ${vn(r!.turn_cm!)} cm mép dưới vào trong rồi may, để mép không cuốn. Số tạm, chờ xưởng.` : "");
const vn = (v: number) => String(v).replace(".", ",");
/** Ghi chú trên phiếu cho thợ; "" = không chừa, không bù. */
export function seamNote(s: Seam | undefined, kind: ShapeReq["kind"], /** Bo tay, bo gấu dệt rời: mép dưới cũng là cạnh ráp. */ loose = false): string {
  if (!s) return "";
  const edges: [string, number][] = kind === "band" ? [["hai đầu", s.side], ["cạnh ráp", s.neck]] : kind === "sleeve" ? [["bụng tay", s.side], ["mũ tay", s.armhole]] : [["sườn", s.side], ["nách", s.armhole], ["vai", s.shoulder], ["cổ", s.neck]];
  if (loose) edges.push(["mép ráp bo", s.neck]);
  const on = edges.filter(([, v]) => v > 0).map(([n, v]) => `${n} ${vn(v)}`), pct = [["ngang", s.w], ["dọc", s.l]].filter(([, v]) => v).map(([n, v]) => `${n} ${vn(v as number)}%`);
  return [on.length ? `Đã chừa đường may (cm): ${on.join(", ")}.` : "", pct.length ? `Đã bù khi dệt: ${pct.join(", ")}.` : "", on.length || pct.length ? "Số tạm, chờ xưởng." : ""].filter(Boolean).join(" ");
}
