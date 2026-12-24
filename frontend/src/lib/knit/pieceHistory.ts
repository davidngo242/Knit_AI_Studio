/* Lịch sử hoàn tác của từng mảnh áo, giữ trong phiên khi chuyển qua mảnh khác rồi quay lại.
   Các bước hoàn tác dựa trên đúng bản vẽ lúc rời đi, nên bản mở lại khác đi (sửa ở nơi khác, tính lại theo áo) thì bỏ lịch sử. */
import { serialize } from "./engine";
import type { Doc } from "./types";

/** Phần bản vẽ mà hoàn tác đụng tới, viết ra không phụ thuộc thứ tự khóa. Bản chép áo 3D đi kèm không tính. */
export function faceOf({ P: { garment, ...P }, set, edits, sedits }: Pick<Doc, "P" | "set" | "edits" | "sedits">): string {
  void garment;
  const sorted = (_: string, v: unknown) => (v && typeof v === "object" && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
  return JSON.stringify(serialize({ P, set, edits, sedits, yarn: [] }), sorted);
}

export interface PieceHistory<H, R> { key: number; face: string; hist: H[]; redo: R[] }
export function historyShelf<H, R>() {
  const kept = new Map<string, PieceHistory<H, R>>();
  return {
    put(slot: string, key: number, doc: Doc, hist: H[], redo: R[]) { kept.set(slot, { key, face: faceOf(doc), hist: [...hist], redo: [...redo] }); },
    /** Lịch sử dùng tiếp được cho bản vừa mở ở chỗ này; null = không có hoặc bản vẽ đã khác. */
    take(slot: string, doc: Doc): PieceHistory<H, R> | null { const h = kept.get(slot); return h && h.face === faceOf(doc) ? h : null; },
  };
}
