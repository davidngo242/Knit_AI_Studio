/* Danh sách của bước Kiểm tra ghép với kết quả máy chủ đo trên đúng file sẽ xuất, để Studio và Xuất xưởng báo cùng số mục Đỏ, Vàng. */
import type { DatCheckFinding } from "@/lib/api";
import type { Lang, TFn } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import type { Issue } from "./checks";
import { datCheckLabel } from "./datCheck";

const PLACE = /, ở hàng (\d+), kim (\d+)(?: \(|$)/;

/** Các chỗ mảnh khác 12 mẫu đã dệt đạt (backend/engine/baseline.py), gộp một mục Tin: khác chưa phải là lỗi, không cần ký. */
export function baselineIssue(found: DatCheckFinding[] | undefined, t: TFn, lang: Lang): Issue[] {
  const far = (found ?? []).filter((f) => f.check === "baseline");
  return far.length ? [{ l: "info", check: "baseline", t: t(datCheckLabel("baseline")), d: `${far.map((f) => datText(f.message, lang)).join(". ")}. ${t("Khác chưa phải là lỗi.")}` }] : [];
}

/** Mục cả hai bên cùng báo thì giữ bản của màn hình (có nút sửa); mục chỉ máy chủ thấy thì thêm lên đầu; mục máy chủ đo mà không thấy thì bỏ. */
export function mergeServer(local: Issue[], found: DatCheckFinding[], t: TFn, lang: Lang): Issue[] {
  const real = found.filter((f) => f.level !== "info"), lv = (f: DatCheckFinding) => (f.level === "error" ? "err" as const : "warn" as const);
  const kept = local.filter((i) => {
    if (!i.rule || (!i.server && i.l !== "ok")) return true;
    const same = real.filter((f) => f.check === i.rule);
    return same.length ? same.some((f) => lv(f) === i.l) : i.l !== "warn";
  });
  const red = kept.some((i) => i.l === "err");
  const extra = real.filter((f) => !kept.some((i) => i.rule === f.check && i.l === lv(f)) && !(f.check === "export" && red)).map((f): Issue => {
    const at = PLACE.exec(f.message);
    return { l: lv(f), check: f.check, t: t(datCheckLabel(f.check)), d: datText(f.message, lang), ...(at ? { params: { row: Number(at[1]), needle: Number(at[2]) } } : {}) };
  });
  return [...extra, ...kept, ...baselineIssue(found, t, lang)];
}
