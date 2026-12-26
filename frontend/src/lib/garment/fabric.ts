/* Luật dệt cho cả áo: từng mảnh dùng đúng hàm chèn mũi đỡ (autoTuck) và bộ kiểm (checkGrid) của Studio. */
import { checkGrid, type Issue } from "@/lib/knit/checks";
import { autoTuck, computeGrid, findSmallClusters, stitchBase } from "@/lib/knit/engine";
import { defaultRatio } from "@/lib/knit/docio";
import { neckCutIn, sheetDensity } from "@/lib/knit/package";
import { blankProject } from "@/lib/knit/pieceShape";
import { neckCutsOf } from "@/lib/knit/neckCut";
import { pinned } from "@/lib/knit/pins";
import { TRIM_NAME, looseRib, seamNote, turnNote, type Trim } from "@/lib/knit/seam";
import { tvi, type TFn } from "@/lib/i18n";
import type { PackageIn } from "@/lib/api";
import type { Doc, GaugeInfo, GridResult } from "@/lib/knit/types";
import { toStudio } from "./bridge";
import { KEYS, TRIMS, neckOf, type PieceSet } from "./pieces";
import type { Garment, GarmentSpec, NeckKind, PieceKey } from "./types";

export type PartKey = PieceKey | "collar" | Trim;
export const isPiece = (k: PartKey): k is PieceKey => (KEYS as PartKey[]).includes(k);
/** Các mảnh dệt của áo ở size đang tính: bo gấu, bo tay chỉ có khi dệt rời. */
export const partsOf = (set: Pick<PieceSet, "bands"> | null): PartKey[] => [...KEYS, "collar", ...TRIMS.filter((k) => set?.bands?.[k])];
export interface Finding extends Issue { /** Các chỗ [hàng, kim] trên lưới, hàng 0 trên cùng. */ at: [number, number][] }
export interface Fabric {
  key: PartKey; doc: Doc; calc: GridResult; found: Finding[]; density: PackageIn["density"];
  /** Mũi đỡ sợi đang có trên mảnh. */
  tucks: number;
  /** Mũi sửa tay ở Studio không khớp lưới hiện tại nên không có trên mảnh (chỉ báo trên màn hình). */
  stray?: number;
}

/** Mảnh dưới dạng mẫu Studio, đã chèn mũi đỡ sợi nếu áo bật tự chèn. */
export function pieceDoc(g: Garment, key: PieceKey, spec: GarmentSpec, set: PieceSet, G: GaugeInfo, prev: Doc | null, t: (s: string) => string): Doc {
  const d = toStudio(g, key, spec, set, G, prev, t);
  // File .DAT luôn vẽ sợi nổi, nên mũi đỡ tính theo sợi nổi dù áo chọn mặt sau nào
  return g.tuck === false ? d : { ...d, sedits: [...d.sedits, ...autoTuck(d.P, { ...d.set, back: undefined }, d.edits, d.sedits)] };
}

/** Bo cổ: dải bo 1×1 một màu, dệt rời rồi ráp. */
export function collarDoc(g: Garment, set: PieceSet, now: GaugeInfo, t: (s: string) => string): Doc | null {
  const out = set.collar.out, G = pinned(now, g.pins);
  if (!out) return null;
  const { shape, ...P } = blankProject({ name: `${g.name} · ${t("Bo cổ")} · ${g.size}`.slice(0, 120), customer: "", gauge: G, piece: "polo", rib: "hem", pal: [neckOf(g).color], out, shape: { part: "neck", size: 0, sizes: [g.size], parts: [] }, origin: "Áo 3D" });
  void shape;
  P.ribN = P.H; P.sbase = stitchBase(P);
  return { P, set: { colors: 1, clean: 0, fl: G.fl, ratio: defaultRatio(G) }, edits: [], sedits: [], yarn: [], serverId: null, status: "Nháp", tags: [] };
}

/** Bo gấu, bo tay dệt rời: dải bo 1×1 cùng màu nền áo, một mảnh cho mỗi thân, mỗi tay. */
export function trimDoc(g: Garment, trim: Trim, set: PieceSet, now: GaugeInfo, t: (s: string) => string): Doc | null {
  const out = set.bands?.[trim]?.out, G = pinned(now, g.pins);
  if (!out) return null;
  const { shape, ...P } = blankProject({ name: `${g.name} · ${t(TRIM_NAME[trim])} · ${g.size}`.slice(0, 120), customer: "", gauge: G, piece: trim === "hem" ? "hemband" : "cuff", rib: "full", pal: [g.ground], out, shape: { part: trim, size: 0, sizes: [g.size], parts: [] }, origin: "Áo 3D" });
  void shape;
  return { P, set: { colors: 1, clean: 0, fl: G.fl, ratio: defaultRatio(G) }, edits: [], sedits: [], yarn: [], serverId: null, status: "Nháp", tags: [] };
}
/** Bản vẽ của một mảnh bất kỳ của áo; null = áo không có mảnh đó. */
export const docOf = (g: Garment, key: PartKey, spec: GarmentSpec, set: PieceSet, G: GaugeInfo, t: (s: string) => string): Doc | null =>
  key === "collar" ? collarDoc(g, set, G, t) : isPiece(key) ? pieceDoc(g, key, spec, set, G, null, t) : trimDoc(g, key, set, G, t);

function placesOf(i: Issue, doc: Doc, c: GridResult, G: GaugeInfo): [number, number][] {
  if (i.rule === "neck_cut") return neckCutsOf(doc.P).flatMap((q): [number, number][] => { // chỗ đã cắt không còn vải: chỉ vào mũi ngay dưới đường cổ
    const low = q.at.reduce((a, b) => (b[0] > a[0] ? b : a), q.at[0]);
    return low ? [[Math.min(doc.P.H - 1, low[0] + 1), low[1]]] : [];
  });
  switch (i.kind) {
    case "float": return c.list.map(([r, a, b]) => [r, (a + b) >> 1]);
    case "adjacent_tuck": return c.adj;
    case "small_cluster": return findSmallClusters(c.m, doc.P.W, doc.P.H, G.minCluster).map((s) => [s.row, s.needle]);
    case "row_colors": { // mỗi dải hàng liền nhau một chỗ
      const over = c.m.map((row) => new Set(row.filter((v) => v >= 0)).size > (i.params?.limit ?? G.maxColors));
      return over.flatMap((on, r): [number, number][] => (on && !over[r - 1] ? [[r, doc.P.W >> 1]] : []));
    }
    default: return i.at ?? (i.params?.row ? [[doc.P.H - i.params.row, (i.params.needle ?? 1) - 1]] : []);
  }
}

/** Kiểm bằng hồ sơ máy hiện tại (`G`), dù mảnh tính theo mật độ riêng của áo. */
export function inspect(key: PartKey, doc: Doc, G: GaugeInfo, t: TFn = tvi): Fabric {
  const calc = computeGrid(doc.P, doc.set, doc.edits, doc.sedits);
  const found = checkGrid(doc.P, calc, doc.set, G, false, 0, t).filter((i) => i.l !== "ok" && i.kind !== "bmp_untested").map((i) => ({ ...i, at: placesOf(i, doc, calc, G) }));
  let tucks = 0;
  for (const row of calc.S) for (const v of row) if (v === 11 || v === 12) tucks++;
  return { key, doc, calc, tucks, found, density: sheetDensity(doc.P, G) };
}

/** Cả áo ở một size: ba mảnh, bo cổ và bo dệt rời, ghi chú tiếng Việt như phiếu. `G` = hồ sơ máy hiện tại. */
export function fabricsOf(g: Garment, set: PieceSet, spec: GarmentSpec, G: GaugeInfo): Fabric[] {
  return partsOf(set).flatMap((k) => { const d = docOf(g, k, spec, set, G, tvi); return d ? [inspect(k, d, G)] : []; });
}

/** Mảnh dệt hai chiếc giống nhau. */
export const TWICE: PartKey[] = ["sleeve", "cuff", "hem"];
const COLLAR_NOTE: Partial<Record<NeckKind, string>> = { v: "Cổ tim: ghép góc bo ở giữa trước khi may.", turtle: "Cổ lọ: một lớp, may xong gập ra ngoài." };
const NAMES: Record<PartKey, string> = { front: "Thân trước", back: "Thân sau", sleeve: "Tay", collar: "Bo cổ", ...TRIM_NAME };
const TRIM_NOTE: Record<Trim, string> = { hem: "Bo gấu: bo 1×1 dệt phẳng, một mảnh ráp vào thân trước, một mảnh vào thân sau.", cuff: "Bo tay: bo 1×1 dệt phẳng, mỗi tay một mảnh, ráp vào cửa tay." };
/** Nội dung gói xuất của một mảnh, cùng khuôn với màn Xuất xưởng. Phiếu cho thợ luôn là tiếng Việt. */
export function packageOf(f: Fabric, g: Garment, code: string, machine: string, count = TWICE.includes(f.key) ? 2 : 1): PackageIn & { count: number } {
  const { P, set, yarn } = f.doc, { calc } = f, k = calc.k, { kind } = neckOf(g);
  const uncut = P.shape?.neck?.some(([r, a, b]) => P.mask[r]?.[(a + b) >> 1]); // kiểu khối (12G) để nguyên cổ, chỉ có đường khoét
  const req = P.shape?.parts.find((p) => p.id === P.shape!.part)?.reqs[P.shape!.size], allow = seamNote(req?.seam ?? (isPiece(f.key) ? undefined : g.seam), req?.kind ?? "band", looseRib(req)), turn = turnNote(req);
  const notes = [...[allow, turn].filter(Boolean), ...(count > 1 ? [`Dệt ${count} chiếc.`] : []), ...(f.key === "collar" ? ["Bo cổ: bo 1×1 dệt phẳng, cỡ và cách ráp là số tạm, chờ xưởng.", ...(COLLAR_NOTE[kind] ? [COLLAR_NOTE[kind]] : [])] : f.key === "hem" || f.key === "cuff" ? [`${TRIM_NOTE[f.key]} Mật độ bo tạm lấy như vải trơn, chờ xưởng.`] : uncut ? ["Cổ chưa khoét trong file .DAT: khoét theo đường cổ của mảnh khi ráp (số tạm)."] : []),
    ...(f.key !== "collar" && (set.back ?? "float") !== "float" && k > 1 ? ["Lưới trong file vẽ kiểu sợi nổi có mũi bắt sợi: dệt thẳng file này thì mặt sau là sợi nổi."] : [])];
  return {
    project_id: null, name: `${g.name.trim().slice(0, 22) || "Áo 3D"} ${g.size} ${NAMES[f.key]}`, customer: P.customer, yarn_type: "", code, piece: NAMES[f.key], gauge: P.gauge, density: f.density, machine, count,
    wcm: P.wcm, hcm: P.hcm, grid: calc.m, stitches: calc.S, base_stitches: calc.U, back: set.back ?? "float", palette: P.pal.slice(0, k), color_names: P.names.slice(0, k),
    yarn_codes: Array.from({ length: k }, (_, i) => yarn[i] ?? ""), float_limit: set.fl, float_count: calc.list.length,
    warnings: [...notes, ...f.found.filter((w) => !w.server && w.rule !== "neck_cut").map((w) => `${w.t}: ${w.d}`)].slice(0, 20), origin: `Áo 3D · size ${g.size}`, mockup_png: null, ...neckCutIn(P),
  };
}
