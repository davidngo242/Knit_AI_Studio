/* Nhảy size mẫu vẽ theo số đo (AG-106): đặt mẫu đang vẽ lên hình từng size, giống hệt cách đổi size trong Studio (refit). */
import type { ShapePieceOut } from "../api";
import { lostCells, refit } from "./pieceShape";
import type { Doc, GaugeInfo } from "./types";

export interface Graded {
  size: number; name: string;
  doc: Pick<Doc, "P" | "set" | "yarn" | "edits" | "sedits">;
  /** Mũi sửa tay nằm ngoài hình size này nên bản size này không có. */
  dropped: number;
  /** Số mũi hoa văn ít hơn size đang mở. */
  lost: number;
}

/** `outs`: hình máy chủ tính cho từng size khác size đang mở. `G`: mật độ, ngưỡng của mẫu. Mẫu gốc không đổi. */
export function gradeDoc(doc: Doc, G: GaugeInfo, outs: { size: number; out: ShapePieceOut }[]): Graded[] {
  const { P, set, edits, sedits, yarn } = doc, shape = P.shape!;
  return outs.map(({ size, out }) => {
    const { dropped, ...next } = refit(P, set, edits, sedits, out, G, { ...shape, size });
    return { size, name: shape.sizes[size], doc: { ...next, set, yarn }, dropped, lost: lostCells(P, next.P, set) };
  });
}
