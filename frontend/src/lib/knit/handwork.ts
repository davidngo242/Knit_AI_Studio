/* Mũi người dùng sửa tay: đếm để báo khi một thao tác làm mất. Mũi bắt sợi do máy chèn không tính, vì máy chèn lại được. */
import type { TFn } from "@/lib/i18n";
import { isTuck, tuckOn } from "./engine";
import type { Edit } from "./types";

/** Nét vẽ, mẫu con, lệnh của người dùng ở lớp mũi: đánh dấu mũi bắt sợi đặt tay để phân biệt với mũi máy chèn. */
export const byHand = (sedits: Edit[]): Edit[] => sedits.map((e) => (isTuck(e[2]) ? [e[0], e[1], e[2], 1] : e));

/** Dấu của phần người dùng đặt ở lớp mũi, để biết hai bản có khác nhau không. */
export const handKey = (sedits: Edit[]): string => JSON.stringify(sedits.filter((e) => !isTuck(e[2]) || e[3]));

const at = (e: Edit) => e[0] * 1e4 + e[1];
/** Các ô sửa tay, mỗi ô tính một lần: ô màu đã sửa, và ô mà mũi sau cùng do người dùng đặt.
 *  Mũi bắt sợi máy chèn cùng giường với mũi sửa tay thì mũi sửa tay vẫn còn (kim vẫn dệt mã đó). */
export function handCells(edits: Edit[], sedits: Edit[]): Set<number> {
  const s = new Set<number>(), code = new Map<number, number>();
  for (const e of sedits) {
    if (!isTuck(e[2])) code.set(at(e), e[2]);
    if (isTuck(e[2]) && !e[3] && tuckOn(code.get(at(e)) ?? 0) !== e[2]) s.delete(at(e)); else if (!isTuck(e[2]) || e[3]) s.add(at(e));
  }
  for (const e of edits) s.add(at(e));
  return s;
}
/** Số ô sửa tay có ở `a` mà không còn ở `b`. */
export const gone = (a: Set<number>, b: Set<number>): number => [...a].filter((x) => !b.has(x)).length;
/** Câu báo khi mũi bắt sợi máy chèn đè lên mũi sửa tay (AG-108): lớp mũi trước và sau khi chèn; "" = không đè. */
export function overNote(before: Edit[], after: Edit[], t: TFn): string {
  const n = gone(handCells([], before), handCells([], after));
  return n ? t("Đè lên {n} mũi sửa tay", { n }) : "";
}
/** Nối các câu báo, bỏ câu rỗng. */
export const say = (...parts: string[]): string => parts.filter(Boolean).map((s) => s.replace(/\.$/, "")).join(". ");
