/* Kiểm lỗi lưới (luật tất định của engine). Mỗi mục mang `kind` để hỏi AI giải thích. */
import type { IssueKind } from "@/lib/api";
import { tvi, type TFn } from "@/lib/i18n";
import { CODES, pieceOf } from "./constants";
import { findSmallClusters } from "./engine";
import { neckCutsOf, type NeckCut } from "./neckCut";
import type { GaugeInfo, GridResult, Project, Settings } from "./types";

export type Level = "ok" | "warn" | "err" | "info";
export interface Issue {
  l: Level; t: string; d: string; act?: "apply" | "loc" | "adj" | "bed" | "neck";
  /** Máy chủ tự đo mục này trên file và ghi lên phiếu: màn hình chỉ báo sớm, không gửi kèm gói. */
  server?: boolean;
  /** Tên luật trong presets/check_rules.json, để ghép với kết quả của máy chủ (serverIssues.ts). */
  rule?: keyof typeof RULE_LEVELS;
  /** Tên luật của máy chủ, với mục chỉ máy chủ thấy. */
  check?: string;
  /** Các chỗ [hàng, kim] trên lưới, hàng 0 trên cùng. */
  at?: [number, number][];
  kind?: IssueKind; params?: { count?: number; value?: number; limit?: number; row?: number; needle?: number };
}

/** Bản chép mức của presets/check_rules.json cho các mục màn hình báo sớm (tests/rules.test.ts so hai bên).
 *  Đỏ = err: phải sửa. Vàng = warn: sửa hoặc ký nhận lúc xuất. Tin = info. Máy chủ quyết định khi xuất. */
export const RULE_LEVELS = {
  bed_width: "err", codes: "err", codes_unknown: "err", codes_package: "warn", row_colors: "err", float: "warn", float_front: "warn", tuck_adjacent: "warn", tuck_bed: "warn", neck_cut: "warn",
  row_colors_many: "info", yarn_count: "info", small_cluster: "info",
} as const satisfies Record<string, Level>;

export const rowNo = (P: Project, r: number) => P.H - r;

/** Câu báo hình bị đường cổ cắt, dùng chung cho Studio và Áo 3D. */
export function neckText(cuts: NeckCut[], t: TFn): string {
  const names = cuts.map((c) => `“${t(c.name)}”`).join(", "), n = cuts.reduce((s, c) => s + c.stitches, 0);
  return cuts.some((c) => c.down) ? t("Đường cổ cắt vào hình {names}, mất {n} mũi. Dời hình xuống dưới cổ.", { names, n }) : t("Đường cổ cắt vào hình {names}, mất {n} mũi. Dưới cổ không đủ chỗ: thu nhỏ hình rồi dời xuống.", { names, n });
}

/** `t` mặc định là tiếng Việt (văn bản gửi máy chủ / phiếu); màn hình truyền t của ngôn ngữ đang chọn. */
export function checkGrid(P: Project, g: GridResult, set: Settings, G: GaugeInfo, expert: boolean, edited: number, t: TFn = tvi): Issue[] {
  const L: Issue[] = [], pc = pieceOf(P.piece);
  // AG-008: an empty grid has nothing to knit; block it like POST /api/grid/check (422).
  L.push(P.W < 1 || P.H < 1
    ? { l: "err", t: t("Khổ lưới với máy"), d: t("Lưới rỗng ({w} kim × {h} hàng), không có mũi nào để dệt.", { w: P.W, h: P.H }) }
    : P.W <= G.maxN
    ? { l: "ok", t: t("Khổ lưới với máy"), d: t("Lưới {w} kim × {h} hàng nằm trong khổ máy {gauge} ({max} kim).", { w: P.W, h: P.H, gauge: P.gauge, max: G.maxN }) }
    : { l: RULE_LEVELS.bed_width, rule: "bed_width", t: t("Khổ lưới với máy"), d: t("Lưới {w} kim vượt khổ máy {max} kim.", { w: P.W, max: G.maxN }), kind: "bed_width", params: { value: P.W, limit: G.maxN } });
  if (pc.shape !== "rect") L.push({ l: "ok", t: t("Hình mảnh"), d: t("Đã khoét {piece}: {n} ô ngoài hình mảnh không dệt.", { piece: t(pc.n).toLowerCase(), n: P.W * P.H - P.inside }) });
  L.push(g.maxc > G.maxColors
    ? { l: RULE_LEVELS.row_colors, rule: "row_colors", t: t("Số màu mỗi hàng"), d: t("Có hàng dùng {n} màu, vượt giới hạn {max} màu/hàng. Giảm số màu.", { n: g.maxc, max: G.maxColors }), kind: "row_colors", params: { value: g.maxc, limit: G.maxColors } }
    : g.maxc > G.colorsDefault
      ? { l: RULE_LEVELS.row_colors_many, rule: "row_colors_many", t: t("Số màu mỗi hàng"), d: t("Có hàng dùng {n} màu, vượt mức mặc định {def} màu/hàng (tối đa {max} màu/hàng).", { n: g.maxc, def: G.colorsDefault, max: G.maxColors }), kind: "row_colors", params: { value: g.maxc, limit: G.colorsDefault } }
      : { l: "ok", t: t("Số màu mỗi hàng"), d: t("Tối đa {n} màu/hàng, trong giới hạn {max} màu/hàng.", { n: g.maxc, max: G.maxColors }) });
  L.push(g.ribBad
    ? { l: "info", t: t("Bo 1×1"), d: t("Bo lệch {n} mũi so với thứ tự mặt phải/trái xen kẽ. Kiểm lại hàng bo.", { n: g.ribBad }), kind: "rib", params: { count: g.ribBad } }
    : { l: "ok", t: t("Bo 1×1"), d: t("Mặt phải/trái xen kẽ đúng.") });
  if (g.ribPlain > P.inside / 2) L.push({ l: "info", t: t("Bo dệt trơn quanh hoa văn"), d: t("Hoa văn phủ quá nửa dải bo nên phần đó dệt trơn, bo dễ cuốn mép và ít co giãn. Thu nhỏ hoa văn, hoặc nhờ thợ dựng jacquard hai giường trong KnitPaint.") });
  // AG-008: bag back never checks floats here, even if the caller passes a non-empty g.list; the server counts them in the file.
  if (set.back === "bag") L.push({ l: "info", server: true, rule: "float", t: t("Sợi dài mặt sau"), d: t("Mặt sau bag đặc chưa vẽ trong file .DAT: lưới không kiểm sợi dài, máy chủ vẫn đếm theo file lúc xuất.") });
  else if (g.list.length) {
    const f = g.list[0];
    L.push({ l: RULE_LEVELS.float, rule: "float", server: true, t: t("Sợi dài mặt sau"), d: t("{n} đoạn sợi ngầm dài hơn {fl} mũi, đầu tiên ở hàng {row}, kim {needle}.", { n: g.list.length, fl: set.fl, row: rowNo(P, f[0]), needle: f[1] + 1 }), act: "apply", kind: "float", params: { count: g.list.length, limit: set.fl, value: f[2] - f[1] + 1, row: rowNo(P, f[0]), needle: f[1] + 1 } });
  } else L.push({ l: "ok", rule: "float", t: t("Sợi dài mặt sau"), d: t("Không còn sợi ngầm vượt {fl} mũi.", { fl: set.fl }) });
  if (g.adj.length) {
    const a = g.adj[0];
    L.push({ l: RULE_LEVELS.tuck_adjacent, rule: "tuck_adjacent", server: true, t: t("Mũi bắt sợi liền nhau"), d: t("{n} chỗ hai mũi bắt sợi liền nhau, đầu tiên ở hàng {row}, kim {needle}. Dễ thủng vải.", { n: g.adj.length, row: rowNo(P, a[0]), needle: a[1] + 1 }), act: "adj", kind: "adjacent_tuck", params: { count: g.adj.length, row: rowNo(P, a[0]), needle: a[1] + 1 } });
  }
  const first = (at: number[][]) => ({ n: at.length, row: rowNo(P, at[0][0]), needle: at[0][1] + 1 });
  const spots = (at: number[][]) => at.map((x): [number, number] => [x[0], x[1]]);
  // AG-109: patterns saved before 23/12 keep code 11 on rib needles that knit code 2; offered, never changed silently
  if (g.bed.length) L.push({ l: RULE_LEVELS.tuck_bed, rule: "tuck_bed", server: true, act: "bed", at: spots(g.bed), t: t("Mũi bắt sợi sai giường"), d: t("{n} mũi bắt sợi khác giường với vòng của kim, đầu tiên ở hàng {row}, kim {needle}. Kim mã 1 dùng 11, kim mã 2 dùng 12. Bấm Đặt lại đúng giường để sửa.", first(g.bed)), params: { row: rowNo(P, g.bed[0][0]), needle: g.bed[0][1] + 1 } });
  // AG-108: automatic tucks that covered a hand stitch before the insertion followed the stitch layer
  if (g.lost.length) L.push({ l: "info", act: "bed", at: spots(g.lost), t: t("Mũi sửa tay bị đè"), d: t("{n} mũi bắt sợi máy chèn đè lên mũi sửa tay, đầu tiên ở hàng {row}, kim {needle}. Bấm Đặt lại đúng giường để lấy lại mũi sửa tay.", first(g.lost)), params: { row: rowNo(P, g.lost[0][0]), needle: g.lost[0][1] + 1 } });
  if (g.front.length) L.push({ l: RULE_LEVELS.float_front, rule: "float_front", server: true, at: spots(g.front), t: t("Sợi lộ mặt phải"), d: t("{n} chỗ sợi màu khác đi qua trước kim mã 2 (hoa văn nhiều màu trên hàng bo), đầu tiên ở hàng {row}, kim {needle}. Sợi có thể lộ ra mặt phải vải.", first(g.front)), params: { row: rowNo(P, g.front[0][0]), needle: g.front[0][1] + 1 } });
  const cuts = neckCutsOf(P);
  if (cuts.length) L.push({ l: RULE_LEVELS.neck_cut, rule: "neck_cut", at: cuts.flatMap((c) => c.at), ...(cuts.some((c) => c.down) && { act: "neck" as const }), t: t("Cổ cắt mất hình"), d: neckText(cuts, t) });
  // AG-098: control codes and codes without a name never leave the app; 99 is untested. AG-111 (David 23/12): a 2xx outside the table is yellow.
  const ctl: [number, number, number][] = [], links: typeof ctl = [], unknown: typeof ctl = [], pack: typeof ctl = [];
  g.S.forEach((row, r) => row.forEach((v, c) => {
    if (P.mask[r][c] && (v >= 99 || !CODES[v])) (v === 99 ? links : v < 100 ? unknown : v >= 200 && !CODES[v] ? pack : ctl).push([r, c, v]);
  }));
  const codesOf = (at: number[][]) => [...new Set(at.map((x) => x[2]))].sort((a, b) => a - b).join(", ");
  if (unknown.length) L.push({ l: RULE_LEVELS.codes_unknown, rule: "codes_unknown", at: spots(unknown), t: t("Mã ngoài bảng"), d: t("Lớp mũi có {n} ô mang mã {codes} chưa có trong bảng mã, đầu tiên ở hàng {row}, kim {needle}. Đổi sang mã khác mới xuất được.", { ...first(unknown), codes: codesOf(unknown) }), params: { row: rowNo(P, unknown[0][0]), needle: unknown[0][1] + 1 } });
  if (pack.length) L.push({ l: RULE_LEVELS.codes_package, rule: "codes_package", server: true, at: spots(pack), t: t("Mã 2xx ngoài bảng"), d: t("Lớp mũi có {n} ô mang mã {codes}, đầu tiên ở hàng {row}, kim {needle}. Nghĩa do KnitPaint của xưởng định nghĩa: thợ kiểm khi chạy Auto Process.", { ...first(pack), codes: codesOf(pack) }), params: { row: rowNo(P, pack[0][0]), needle: pack[0][1] + 1 } });
  if (ctl.length) L.push({ l: RULE_LEVELS.codes, rule: "codes", t: t("Mã điều khiển"), d: t("Lớp mũi có {n} ô mang mã điều khiển {codes}, đầu tiên ở hàng {row}, kim {needle}. Mã này không ra máy, phải xóa mới xuất được.", { n: ctl.length, codes: codesOf(ctl), row: rowNo(P, ctl[0][0]), needle: ctl[0][1] + 1 }), params: { row: rowNo(P, ctl[0][0]), needle: ctl[0][1] + 1 } });
  else if (links.length) L.push({ l: "info", t: t("Mã điều khiển"), d: t("Lớp mũi có {n} ô mã 99 (xử lý links), đầu tiên ở hàng {row}, kim {needle}. Chưa kiểm trên máy xưởng.", { n: links.length, row: rowNo(P, links[0][0]), needle: links[0][1] + 1 }), params: { row: rowNo(P, links[0][0]), needle: links[0][1] + 1 } });
  // AG-011: same rule as backend/engine/locate.py SMALL_CLUSTER: always info.
  const small = G.minCluster > 1 ? findSmallClusters(g.m, P.W, P.H, G.minCluster) : [];
  if (small.length) {
    const s = small.reduce((a, b) => (b.row < a.row || (b.row === a.row && b.needle < a.needle) ? b : a));
    L.push({ l: RULE_LEVELS.small_cluster, rule: "small_cluster", t: t("Ô lẻ / cụm nhỏ"), d: t("{n} cụm màu nhỏ hơn {min} mũi, đầu tiên ở hàng {row}, kim {needle}. Gộp vào màu xung quanh hoặc vẽ lại cho đủ lớn.", { n: small.length, min: G.minCluster, row: rowNo(P, s.row), needle: s.needle + 1 }), kind: "small_cluster", params: { count: small.length, limit: G.minCluster, row: rowNo(P, s.row), needle: s.needle + 1 } });
  }
  if (G.yarnNm?.length) L.push({ l: RULE_LEVELS.yarn_count, rule: "yarn_count", server: true, t: t("Chi số sợi"), d: t("Máy {gauge}: Nm {said}. Hai nguồn khác nhau, dệt miếng thử trước.", { gauge: P.gauge, said: G.yarnNm.map(([a, b, by]) => `${a}–${b} (${by})`).join(", ") }) });
  L.push({ l: "info", t: t("Định dạng BMP với phần mềm máy"), d: t("APEX3 / KnitPaint đã nạp thử được (G0 09/12). HQ-PDS và Raynen chưa nạp thử. Nên nạp thử 1 mẫu trước khi chạy hàng."), kind: "bmp_untested" });
  if (expert) L.push({ l: "info", t: t("Sửa tay"), d: t("Đã sửa tay {n} mũi/ô. Engine kiểm lại khi xuất.", { n: edited }) });
  return L;
}
