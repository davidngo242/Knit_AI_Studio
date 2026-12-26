/* Kết quả kiểm trước khi lên máy (P5, backend/engine/dat_check.py) trên màn ghi chữ .DAT (UI-009 phần B).
   Frontend không tự tính lỗi: chỉ đọc `report.check` mà POST /api/dat/text trả về. */
import type { DatCheckFinding, DatCheckReport } from "../api";

/** Tên từng mục kiểm (khóa `check` của backend), câu tiếng Việt để đưa qua t(). */
export const DAT_CHECK_LABELS: Record<string, string> = {
  max_carrier: "Số tổ hợp cò (R3)",
  bed_width: "Bề rộng so với giường kim",
  codes: "Mã trong vùng kim",
  option_line: "Option Line và so với file gốc",
  row_colors: "Số màu mỗi hàng",
  row_colors_many: "Số màu mỗi hàng",
  float: "Sợi dài mặt sau",
  float_front: "Sợi lộ mặt phải",
  neck_cut: "Cổ cắt mất hình",
  narrow_fast: "Giảm kim quá dày",
  rib_multiple: "Số kim của bo",
  yarn_count: "Chi số sợi",
  gap: "Sợi qua khe trống",
  k11: "Kéo sợi giữa hai vùng (K11)",
  tuck_adjacent: "Mũi bắt sợi liền nhau",
  tuck_bed: "Mũi bắt sợi sai giường",
  baseline: "So với mẫu đã dệt đạt",
  export: "Không xuất được",
  read: "Đọc file",
};

export const datCheckLabel = (check: string) => DAT_CHECK_LABELS[check] ?? check;

/** Có lỗi đỏ thì khóa tải và lưu. Máy chủ cũ không trả kết quả kiểm: không khóa, màn ghi “Chưa kiểm”. */
export function datCheckGate(check: DatCheckReport | undefined): { checked: boolean; blocked: boolean } {
  if (!check) return { checked: false, blocked: false };
  return { checked: true, blocked: !check.ok || check.errors > 0 };
}

const ORDER: Record<DatCheckFinding["level"], number> = { error: 0, warning: 1, info: 2 };

/** Đỏ trước, rồi vàng, rồi tin; cùng mức giữ thứ tự máy chủ trả. */
export const sortFindings = (findings: DatCheckFinding[]) =>
  findings.map((f, i) => [f, i] as const).sort((a, b) => ORDER[a[0].level] - ORDER[b[0].level] || a[1] - b[1]).map(([f]) => f);
