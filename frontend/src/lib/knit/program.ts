/* Mẫu Studio thành nội dung hồ sơ bài dệt (program.json) gửi máy chủ, và đọc lại lớp lưới từ hồ sơ. Máy chủ là nơi duy nhất ghi file. */
import type { PackageIn, PackedLayer, ProgramBody, ProgramPieceIn, ProgramPinsIn } from "@/lib/api";
import { computeGrid } from "./engine";
import { packageOfDoc } from "./package";
import { densityOf, pinned } from "./pins";
import type { Doc, GaugeInfo, GridResult, Pins } from "./types";

/** Lớp lưới trong hồ sơ thành lưới số. Lệch khổ thì báo lỗi, không đoán. */
export function unpackLayer(p: PackedLayer): number[][] {
  const out: number[][] = [];
  for (const [n, text] of p.rows) {
    const row = text.split(",").flatMap((x) => { const [v, k = "1"] = x.split("*"); return Array<number>(Number(k)).fill(Number(v)); });
    if (row.length !== p.w || row.some(Number.isNaN)) throw new Error("Lớp lưới trong hồ sơ bị hỏng.");
    for (let i = 0; i < n; i++) out.push([...row]);
  }
  if (out.length !== p.h) throw new Error("Lớp lưới trong hồ sơ bị hỏng.");
  return out;
}

/** Mật độ, ngưỡng của mẫu, ghi vào hồ sơ. `now` = hồ sơ máy hiện tại. */
export function programPins(now: GaugeInfo, pins?: Pins): ProgramPinsIn {
  const G = pinned(now, pins), d = densityOf(G);
  return { gauge: G.id, density: [d.wales, d.courses], float_limit: G.fl, min: G.minCluster, pending: G.pending };
}

/** Một mảnh của hồ sơ: đúng nội dung mà gói xuất của mảnh đó gửi đi. */
export const programPiece = (p: PackageIn, o: Pick<ProgramPieceIn, "id" | "kind" | "size"> & { name?: string }): ProgramPieceIn => ({
  name: p.piece, count: 1, ...o, grid: p.grid, stitches: p.stitches, base_stitches: p.base_stitches, palette: p.palette, color_names: p.color_names,
  yarn_codes: p.yarn_codes, back: p.back, float_limit: p.float_limit, cm: [p.wcm, p.hcm], notes: p.warnings, ...(p.neck_cut && { neck_cut: p.neck_cut }),
});

/** Size của mẫu Studio trong hồ sơ; "" = không chia size. */
export const sizeOfDoc = (P: Doc["P"]): string => P.shape?.sizes[P.shape.size] ?? "";

/** Mẫu Studio: một mảnh, mã `p1`. Mẫu mới phải gửi thêm `carriers: "table"` (cò theo bảng sợi). `calc`: lưới đã tính sẵn. */
export function programOfDoc(doc: Pick<Doc, "P" | "set" | "yarn" | "edits" | "sedits">, now: GaugeInfo, calc: GridResult = computeGrid(doc.P, doc.set, doc.edits, doc.sedits)): Required<Pick<ProgramBody, "pins" | "pieces">> {
  const { P } = doc;
  const p = packageOfDoc(doc, calc, now, { project_id: null, machine: "apex3", mockup_png: null });
  return { pins: programPins(now, P.pins), pieces: [programPiece(p, { id: "p1", kind: P.piece, size: sizeOfDoc(P) })] };
}
