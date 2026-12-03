/* Kiểm lỗi lưới (luật tất định của engine). Mỗi mục mang `kind` để hỏi AI giải thích. */
import type { IssueKind } from "@/lib/api";
import { pieceOf } from "./constants";
import type { GaugeInfo, GridResult, Project, Settings } from "./types";

export type Level = "ok" | "warn" | "err" | "info";
export interface Issue {
  l: Level; t: string; d: string; act?: "apply" | "loc" | "adj";
  kind?: IssueKind; params?: { count?: number; value?: number; limit?: number; row?: number; needle?: number };
}

export const rowNo = (P: Project, r: number) => P.H - r;

export function checkGrid(P: Project, g: GridResult, set: Settings, G: GaugeInfo, expert: boolean, edited: number): Issue[] {
  const L: Issue[] = [], pc = pieceOf(P.piece);
  L.push(P.W <= G.maxN
    ? { l: "ok", t: "Khổ lưới với máy", d: `Lưới ${P.W} kim × ${P.H} hàng nằm trong khổ máy ${P.gauge} (${G.maxN} kim).` }
    : { l: "err", t: "Khổ lưới với máy", d: `Lưới ${P.W} kim vượt khổ máy ${G.maxN} kim.`, kind: "bed_width", params: { value: P.W, limit: G.maxN } });
  if (pc.shape !== "rect") L.push({ l: "ok", t: "Hình mảnh", d: `Đã khoét ${pc.n.toLowerCase()}: ${P.W * P.H - P.inside} ô ngoài hình mảnh không dệt.` });
  L.push(g.maxc <= G.maxColors
    ? { l: "ok", t: "Số màu mỗi hàng", d: `Tối đa ${g.maxc} màu/hàng, trong giới hạn ${G.maxColors} cò sợi.` }
    : { l: "err", t: "Số màu mỗi hàng", d: `Có hàng dùng ${g.maxc} màu, vượt ${G.maxColors} cò sợi. Giảm số màu.`, kind: "row_colors", params: { value: g.maxc, limit: G.maxColors } });
  L.push(g.ribBad
    ? { l: "warn", t: "Bo 1×1", d: `Bo lệch ${g.ribBad} mũi so với thứ tự mặt phải/trái xen kẽ. Kiểm lại hàng bo.`, kind: "rib", params: { count: g.ribBad } }
    : { l: "ok", t: "Bo 1×1", d: "Mặt phải/trái xen kẽ đúng." });
  if (g.list.length) {
    const f = g.list[0];
    L.push({ l: "warn", t: "Float dài", d: `${g.list.length} đoạn sợi ngầm dài hơn ${set.fl} mũi, đầu tiên ở hàng ${rowNo(P, f[0])}, kim ${f[1] + 1}.`, act: "apply", kind: "float", params: { count: g.list.length, limit: set.fl, value: f[2] - f[1] + 1, row: rowNo(P, f[0]), needle: f[1] + 1 } });
  } else L.push({ l: "ok", t: "Float dài", d: `Không còn sợi ngầm vượt ${set.fl} mũi.` });
  if (g.adj.length) {
    const a = g.adj[0];
    L.push({ l: "err", t: "Mũi bắt sợi liền nhau", d: `${g.adj.length} chỗ hai mũi bắt sợi liền nhau, đầu tiên ở hàng ${rowNo(P, a[0])}, kim ${a[1] + 1}. Dễ thủng vải.`, act: "adj", kind: "adjacent_tuck", params: { count: g.adj.length, row: rowNo(P, a[0]), needle: a[1] + 1 } });
  }
  L.push({ l: "info", t: "Định dạng BMP với phần mềm máy", d: "Chưa có kết quả nạp thử APEX3 / HQ-PDS / Raynen (chờ P1). Nên nạp thử 1 mẫu trước khi chạy hàng.", kind: "bmp_untested" });
  if (expert) L.push({ l: "info", t: "Sửa tay", d: `Đã sửa tay ${edited} mũi/ô. Engine kiểm lại khi xuất.` });
  return L;
}
