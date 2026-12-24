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
/** Mục Vàng gộp theo nguyên nhân: cùng một luật ở nhiều mảnh thành một dòng. Khóa ký vẫn theo từng mảnh. */
export interface YellowCause { check: string; at: { name?: string; f: DatCheckFinding }[] }
export function yellowCauses(groups: { name?: string; findings: DatCheckFinding[] }[]): YellowCause[] {
  const by = new Map<string, YellowCause>();
  for (const g of groups) for (const f of yellowOf(g.findings)) {
    const id = g.name ? f.check : `${f.check}|${f.message}`, had = by.get(id); // một bản vẽ thì mỗi câu một dòng
    if (had) had.at.push({ name: g.name, f }); else by.set(id, { check: f.check, at: [{ name: g.name, f }] });
  }
  return [...by.values()];
}
/** Mảnh còn mục Vàng chưa có chữ ký còn hiệu lực. */
export const toSign = <T extends { findings: DatCheckFinding[]; signed: unknown }>(pieces: T[] | null | undefined): T[] => (pieces ?? []).filter((p) => yellowOf(p.findings).length > 0 && !p.signed);
/** Chữ ký gửi kèm theo mã mảnh, chỉ cho các mảnh cần ký. */
export const signsOf = (pieces: { id: string; findings: DatCheckFinding[]; signed: unknown }[] | null | undefined, s: SignText): Record<string, SignIn> =>
  Object.fromEntries(toSign(pieces).flatMap((p) => { const v = signOf(p.findings, s); return v ? [[p.id, v]] : []; }));
/** Còn mục Vàng mà chưa ghi đủ tên và lý do. */
export const mustSign = (findings: DatCheckFinding[] | undefined, s: SignText) => yellowOf(findings).length > 0 && !signReady(s);
