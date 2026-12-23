/* Ký nhận mục Vàng (spec A5 23/12): máy chủ trả từng mục kèm khóa, người dùng ghi tên và lý do; mẫu đổi thì khóa đổi, phải ký lại. */
import type { DatCheckFinding, SignIn } from "../api";

export interface SignText { name: string; reason: string }
/** Lý do hay gặp nhất: thợ dựng mặt sau trong KnitPaint nên sợi dài trên bản vẽ không ra vải. */
export const SIGN_REASON = "Thợ dựng mặt sau trong KnitPaint";

export const yellowOf = (findings: DatCheckFinding[] | undefined) => (findings ?? []).filter((f) => f.level === "warning");
export const redOf = (findings: DatCheckFinding[] | undefined) => (findings ?? []).filter((f) => f.level === "error");
export const signReady = (s: SignText) => !!s.name.trim() && !!s.reason.trim();
/** Phần ký nhận gửi kèm: đúng các mục Vàng đang hiện. Không có mục nào thì không gửi. */
export function signOf(findings: DatCheckFinding[] | undefined, s: SignText): SignIn | undefined {
  const keys = yellowOf(findings).flatMap((f) => (f.key ? [f.key] : []));
  return keys.length && signReady(s) ? { name: s.name.trim(), reason: s.reason.trim(), keys } : undefined;
}
/** Còn mục Vàng mà chưa ghi đủ tên và lý do. */
export const mustSign = (findings: DatCheckFinding[] | undefined, s: SignText) => yellowOf(findings).length > 0 && !signReady(s);
