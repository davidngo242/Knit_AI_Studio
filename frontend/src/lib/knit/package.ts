/* Nội dung gói xuất của mẫu Studio gửi máy chủ. Phiếu cho thợ máy luôn là tiếng Việt. */
import type { PackageIn } from "@/lib/api";
import { checkGrid } from "./checks";
import { pieceOf } from "./constants";
import { densityOf, pinned } from "./pins";
import type { Doc, GaugeInfo, GridResult, Project } from "./types";

/** Mật độ của mẫu để in lên phiếu. */
export const sheetDensity = (P: Pick<Project, "pins">, now: GaugeInfo) => { const G = pinned(now, P.pins); return { ...densityOf(G), pending: G.pending }; };

/** `now` = hồ sơ máy hiện tại. */
export function packageOfDoc(doc: Pick<Doc, "P" | "set" | "yarn">, g: GridResult, now: GaugeInfo, o: Pick<PackageIn, "project_id" | "yarn_type" | "code" | "machine" | "mockup_png">): PackageIn {
  const { P, set, yarn } = doc, k = g.k;
  const warns = checkGrid(P, g, set, now, false, 0).filter((i) => i.t !== "Hình mảnh" && (i.l === "warn" || i.l === "info") && !i.server);
  return {
    ...o, name: P.name, customer: P.customer, piece: pieceOf(P.piece).n, gauge: P.gauge, density: sheetDensity(P, now),
    wcm: P.wcm, hcm: P.hcm, grid: g.m, stitches: g.S, base_stitches: g.U, back: set.back ?? "float", palette: P.pal.slice(0, k), color_names: P.names.slice(0, k),
    yarn_codes: Array.from({ length: k }, (_, i) => yarn[i] ?? ""), float_limit: set.fl, float_count: g.list.length,
    warnings: warns.map((w) => `${w.t}: ${w.d}`).slice(0, 20), origin: P.origin.slice(0, 300),
  };
}
