/* Kiểm lỗi lưới (luật tất định của engine). Mỗi mục mang `kind` để hỏi AI giải thích. */
import type { IssueKind } from "@/lib/api";
import { tvi, type TFn } from "@/lib/i18n";
import { pieceOf } from "./constants";
import { findSmallClusters } from "./engine";
import type { GaugeInfo, GridResult, Project, Settings } from "./types";

export type Level = "ok" | "warn" | "err" | "info";
export interface Issue {
  l: Level; t: string; d: string; act?: "apply" | "loc" | "adj";
  kind?: IssueKind; params?: { count?: number; value?: number; limit?: number; row?: number; needle?: number };
}

export const rowNo = (P: Project, r: number) => P.H - r;

/** `t` mặc định là tiếng Việt (văn bản gửi máy chủ / phiếu); màn hình truyền t của ngôn ngữ đang chọn. */
export function checkGrid(P: Project, g: GridResult, set: Settings, G: GaugeInfo, expert: boolean, edited: number, t: TFn = tvi): Issue[] {
  const L: Issue[] = [], pc = pieceOf(P.piece);
  // AG-008: an empty grid has nothing to knit; block it like POST /api/grid/check (422).
  L.push(P.W < 1 || P.H < 1
    ? { l: "err", t: t("Khổ lưới với máy"), d: t("Lưới rỗng ({w} kim × {h} hàng), không có mũi nào để dệt.", { w: P.W, h: P.H }) }
    : P.W <= G.maxN
    ? { l: "ok", t: t("Khổ lưới với máy"), d: t("Lưới {w} kim × {h} hàng nằm trong khổ máy {gauge} ({max} kim).", { w: P.W, h: P.H, gauge: P.gauge, max: G.maxN }) }
    : { l: "err", t: t("Khổ lưới với máy"), d: t("Lưới {w} kim vượt khổ máy {max} kim.", { w: P.W, max: G.maxN }), kind: "bed_width", params: { value: P.W, limit: G.maxN } });
  if (pc.shape !== "rect") L.push({ l: "ok", t: t("Hình mảnh"), d: t("Đã khoét {piece}: {n} ô ngoài hình mảnh không dệt.", { piece: t(pc.n).toLowerCase(), n: P.W * P.H - P.inside }) });
  L.push(g.maxc > G.maxColors
    ? { l: "err", t: t("Số màu mỗi hàng"), d: t("Có hàng dùng {n} màu, vượt giới hạn {max} màu/hàng. Giảm số màu.", { n: g.maxc, max: G.maxColors }), kind: "row_colors", params: { value: g.maxc, limit: G.maxColors } }
    : g.maxc > G.colorsDefault
      ? { l: "warn", t: t("Số màu mỗi hàng"), d: t("Có hàng dùng {n} màu, vượt mức mặc định {def} màu/hàng (tối đa {max} màu/hàng).", { n: g.maxc, def: G.colorsDefault, max: G.maxColors }), kind: "row_colors", params: { value: g.maxc, limit: G.colorsDefault } }
      : { l: "ok", t: t("Số màu mỗi hàng"), d: t("Tối đa {n} màu/hàng, trong giới hạn {max} màu/hàng.", { n: g.maxc, max: G.maxColors }) });
  L.push(g.ribBad
    ? { l: "warn", t: t("Bo 1×1"), d: t("Bo lệch {n} mũi so với thứ tự mặt phải/trái xen kẽ. Kiểm lại hàng bo.", { n: g.ribBad }), kind: "rib", params: { count: g.ribBad } }
    : { l: "ok", t: t("Bo 1×1"), d: t("Mặt phải/trái xen kẽ đúng.") });
  // AG-008: bag back never checks floats, even if the caller passes a non-empty g.list.
  if (set.back === "bag") L.push({ l: "ok", t: t("Sợi dài mặt sau"), d: t("Mặt sau bag đặc, không kiểm sợi dài mặt sau.") });
  else if (g.list.length) {
    const f = g.list[0];
    const hard = G.floatLimits?.[set.back as keyof NonNullable<GaugeInfo["floatLimits"]>]?.range[1] ?? G.flRange[1];
    const longest = Math.max(...g.list.map((x) => x[2] - x[1] + 1));
    L.push({ l: longest > hard ? "err" : "warn", t: t("Sợi dài mặt sau"), d: t("{n} đoạn sợi ngầm dài hơn {fl} mũi, đầu tiên ở hàng {row}, kim {needle}.", { n: g.list.length, fl: set.fl, row: rowNo(P, f[0]), needle: f[1] + 1 }), act: "apply", kind: "float", params: { count: g.list.length, limit: set.fl, value: f[2] - f[1] + 1, row: rowNo(P, f[0]), needle: f[1] + 1 } });
  } else L.push({ l: "ok", t: t("Sợi dài mặt sau"), d: t("Không còn sợi ngầm vượt {fl} mũi.", { fl: set.fl }) });
  if (g.adj.length) {
    const a = g.adj[0];
    L.push({ l: "err", t: t("Mũi bắt sợi liền nhau"), d: t("{n} chỗ hai mũi bắt sợi liền nhau, đầu tiên ở hàng {row}, kim {needle}. Dễ thủng vải.", { n: g.adj.length, row: rowNo(P, a[0]), needle: a[1] + 1 }), act: "adj", kind: "adjacent_tuck", params: { count: g.adj.length, row: rowNo(P, a[0]), needle: a[1] + 1 } });
  }
  // AG-098: codes from 100 up are package and control codes, POST /api/export/package refuses them; 99 is untested.
  const ctl: [number, number, number][] = [], links: [number, number, number][] = [];
  g.S.forEach((row, r) => row.forEach((v, c) => { if (P.mask[r][c] && v >= 99) (v > 99 ? ctl : links).push([r, c, v]); }));
  if (ctl.length) L.push({ l: "err", t: t("Mã điều khiển"), d: t("Lớp mũi có {n} ô mang mã điều khiển {codes} (từ 100 trở lên), đầu tiên ở hàng {row}, kim {needle}. Mã này không ra máy, phải xóa mới xuất được.", { n: ctl.length, codes: [...new Set(ctl.map((x) => x[2]))].sort((a, b) => a - b).join(", "), row: rowNo(P, ctl[0][0]), needle: ctl[0][1] + 1 }), params: { row: rowNo(P, ctl[0][0]), needle: ctl[0][1] + 1 } });
  else if (links.length) L.push({ l: "warn", t: t("Mã điều khiển"), d: t("Lớp mũi có {n} ô mã 99 (xử lý links), đầu tiên ở hàng {row}, kim {needle}. Chưa kiểm trên máy xưởng.", { n: links.length, row: rowNo(P, links[0][0]), needle: links[0][1] + 1 }), params: { row: rowNo(P, links[0][0]), needle: links[0][1] + 1 } });
  // AG-011: same rule as backend/engine/locate.py SMALL_CLUSTER: verify ("info") while thresholds are pending, else warning; never blocking.
  const small = G.minCluster > 1 ? findSmallClusters(g.m, P.W, P.H, G.minCluster) : [];
  if (small.length) {
    const s = small.reduce((a, b) => (b.row < a.row || (b.row === a.row && b.needle < a.needle) ? b : a));
    L.push({ l: G.pending ? "info" : "warn", t: t("Ô lẻ / cụm nhỏ"), d: t("{n} cụm màu nhỏ hơn {min} mũi, đầu tiên ở hàng {row}, kim {needle}. Gộp vào màu xung quanh hoặc vẽ lại cho đủ lớn.", { n: small.length, min: G.minCluster, row: rowNo(P, s.row), needle: s.needle + 1 }), kind: "small_cluster", params: { count: small.length, limit: G.minCluster, row: rowNo(P, s.row), needle: s.needle + 1 } });
  }
  L.push({ l: "info", t: t("Định dạng BMP với phần mềm máy"), d: t("APEX3 / KnitPaint đã nạp thử được (G0 09/12). HQ-PDS và Raynen chưa nạp thử. Nên nạp thử 1 mẫu trước khi chạy hàng."), kind: "bmp_untested" });
  if (expert) L.push({ l: "info", t: t("Sửa tay"), d: t("Đã sửa tay {n} mũi/ô. Engine kiểm lại khi xuất.", { n: edited }) });
  return L;
}
