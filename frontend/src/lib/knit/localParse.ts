/* Bộ hiểu mô tả dự phòng chạy ngay trên trình duyệt khi mất kết nối máy chủ.
   Rút gọn từ bộ luật ở backend (app/ai/rules.py): chỉ họa tiết, bảng màu, chữ. */
import type { DesignIntent } from "@/lib/api";
import { MOTN, PALN, PALS } from "./constants";
import type { Motif } from "./types";

export function localParse(t: string, base?: Motif | null): DesignIntent {
  const s = (t || "").toLowerCase();
  let motif: Motif | null = null, pal: string | null = null, text: string | null = null;
  const q = (t || "").match(/["“”'](.+?)["“”']/);
  if (q) text = q[1].trim().slice(0, 12).toUpperCase();
  if (/bông tuyết|tuyết/.test(s)) motif = "snow";
  else if (/thoi|kim cương|quả trám/.test(s)) motif = "diamond";
  else if (/sọc|kẻ ngang/.test(s)) motif = "stripe";
  else if (/caro|ca rô|kẻ ô/.test(s)) motif = "check";
  else if (/trái tim|(^|\s)tim(\s|$)/.test(s)) motif = "heart";
  else if (/hoa(?! văn)/.test(s)) motif = "flower";
  if (text || /chữ|logo/.test(s)) motif = "text";
  if (/noel|giáng sinh/.test(s)) pal = "noel";
  else if (/biển|xanh dương/.test(s)) pal = "sea";
  else if (/đen trắng|trắng đen/.test(s)) pal = "bw";
  else if (/pastel|nhạt/.test(s)) pal = "pastel";
  else if (/rêu|xanh lá/.test(s)) pal = "forest";
  else if (/nâu|đất/.test(s)) pal = "earth";
  else if (/navy|xanh đậm/.test(s)) pal = "navy";
  if (!motif && pal === "noel") motif = "snow";
  const found = !!motif;
  const m: Motif = motif ?? base ?? "diamond";
  const understood = [{ field: "motif", label: (found ? "" : "Giữ ") + MOTN[m] + (text ? ` “${text}”` : ""), source: "rules" }];
  if (pal) understood.push({ field: "colors", label: PALN[pal], source: "rules" });
  return {
    motif: m, motif_found: found, palette_id: pal, colors: PALS[pal ?? "navy"], color_names: [], text,
    piece: null, gauge: null, width_cm: null, height_cm: null, n_colors: null, understood, unknown: [],
    confidence: found && pal ? "trung bình" : "thấp", provider: "local", provider_label: "Bộ luật dự phòng trên trình duyệt",
    fallback_reason: "Chưa kết nối máy chủ, dùng bộ luật rút gọn.",
  };
}
