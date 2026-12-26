/* Nội dung gói xuất của mẫu Studio gửi máy chủ. Phiếu cho thợ máy luôn là tiếng Việt. */
import type { PackageIn } from "@/lib/api";
import { checkGrid } from "./checks";
import { pieceOf } from "./constants";
import { neckCutsOf } from "./neckCut";
import { densityOf, pinned } from "./pins";
import { looseRib, seamNote, turnNote } from "./seam";
import type { Doc, GaugeInfo, GridResult, Project } from "./types";

/** Mật độ của mẫu để in lên phiếu. */
export const sheetDensity = (P: Pick<Project, "pins">, now: GaugeInfo) => { const G = pinned(now, P.pins); return { ...densityOf(G), pending: G.pending }; };

/** Hình bị đường cổ cắt, gửi máy chủ để báo Vàng và ghi lên phiếu. Không có thì không thêm gì vào gói. */
export function neckCutIn(P: Project): Pick<PackageIn, "neck_cut"> {
  const cuts = neckCutsOf(P);
  return cuts.length ? { neck_cut: cuts.slice(0, 40).map((c) => ({ name: c.name.slice(0, 80), stitches: c.stitches })) } : {};
}

/** `now` = hồ sơ máy hiện tại. */
export function packageOfDoc(doc: Pick<Doc, "P" | "set" | "yarn">, g: GridResult, now: GaugeInfo, o: Pick<PackageIn, "project_id" | "yarn_type" | "code" | "machine" | "mockup_png">): PackageIn {
  const { P, set, yarn } = doc, k = g.k;
  const req = P.shape?.parts.find((p) => p.id === P.shape!.part)?.reqs[P.shape!.size], allow = seamNote(req?.seam, req?.kind ?? "band", looseRib(req));
  const warns = checkGrid(P, g, set, now, false, 0).filter((i) => i.t !== "Hình mảnh" && (i.l === "warn" || i.l === "info") && !i.server && i.rule !== "neck_cut");
  return {
    ...o, name: P.name, customer: P.customer, piece: pieceOf(P.piece).n, gauge: P.gauge, density: sheetDensity(P, now),
    wcm: P.wcm, hcm: P.hcm, grid: g.m, stitches: g.S, base_stitches: g.U, back: set.back ?? "float", palette: P.pal.slice(0, k), color_names: P.names.slice(0, k),
    yarn_codes: Array.from({ length: k }, (_, i) => yarn[i] ?? ""), float_limit: set.fl, float_count: g.list.length,
    warnings: [allow, turnNote(req)].filter(Boolean).concat(warns.map((w) => `${w.t}: ${w.d}`)).slice(0, 20), origin: P.origin.slice(0, 300), ...neckCutIn(P),
  };
}
