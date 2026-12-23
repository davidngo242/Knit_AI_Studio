/* Áo 3D trong Thư viện mẫu: lưu, mở lại, và lấy hoa văn từ mẫu vẽ kỹ thuật hoặc kho họa tiết đặt lên áo. */
import { ApiError, createProject, updateProject, type MotifBlock, type ProjectIn, type ProjectRecord } from "@/lib/api";
import { computeGrid } from "@/lib/knit/engine";
import { pinned, withOldPins } from "@/lib/knit/pins";
import type { Doc, GaugeInfo } from "@/lib/knit/types";
import { keyOf } from "./bridge";
import { newId, packRows } from "./garment";
import type { PieceSet } from "./pieces";
import type { Garment, PieceKey, VecMotif } from "./types";

const strip = (g: Garment) => { const { sid, saved, ...rest } = g; void sid; void saved; return rest; };
/** Dấu của nội dung áo, không tính chỗ lưu. */
export function markOf(g: Garment): string {
  const s = JSON.stringify(strip(g));
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return s.length + "." + (h >>> 0).toString(36);
}
export const isSaved = (g: Garment) => !!g.sid && g.saved === markOf(g);

export function garmentInput(g: Garment, set: PieceSet, thumb: string): ProjectIn {
  const o = set.out.front, cm = (v: number) => Math.round(v * 10) / 10;
  return {
    kind: "garment", name: (g.name.trim() || "Áo 3D").slice(0, 120), customer: "", gauge: g.gauge, piece: "body", wcm: cm(o.widest / set.npc), hcm: cm(o.total_rows / set.rpc),
    needles: o.widest, rows: o.total_rows, status: "Nháp", tags: ["Áo 3D", `Size ${g.size}`], origin: "Áo 3D", thumb, data: { v: 1, garment: strip(g) },
  };
}
/** Lưu áo vào thư viện: đè bản đã lưu, hoặc tạo mẫu mới nếu chưa có hay mẫu cũ đã bị xóa. */
export async function saveGarment(g: Garment, set: PieceSet, thumb: string): Promise<Garment> {
  const body = garmentInput(g, set, thumb);
  let sid = g.sid;
  if (sid) try { await updateProject(sid, body); } catch (e) { if (!(e instanceof ApiError && e.status === 404)) throw e; sid = undefined; }
  sid ??= (await createProject(body)).id;
  return { ...g, sid, saved: markOf(g) };
}
/** Áo từ nháp của bản app cũ: ghi số cũ, áo đã lưu thì vẫn là đã lưu. */
export function oldGarment(g: Garment): Garment {
  const a = withOldPins(g);
  return a !== g && isSaved(g) ? { ...a, saved: markOf(a) } : a;
}
/** Bản sao đứng riêng: lưu sẽ thành mẫu mới. */
export const copyGarment = (g: Garment, name: string): Garment => ({ ...strip(g), id: newId("ao"), name });

export function garmentFromRecord(rec: ProjectRecord): Garment {
  const g = (rec.data as { garment?: Garment } | null)?.garment;
  if (!g || g.v !== 1 || !Array.isArray(g.items) || !g.lib) throw new Error("Mẫu này không phải áo 3D hoặc file bị hỏng.");
  const a: Garment = { ...withOldPins(strip(g)), name: rec.name, sid: rec.id };
  return { ...a, saved: markOf(a) };
}

/** Khối kho họa tiết (0 = nền), giữ đúng từng mũi ở cỡ kim đang chọn. */
export function motifFromBlock(b: Pick<MotifBlock, "name" | "cells" | "colors">, set: Pick<PieceSet, "npc" | "rpc">): VecMotif {
  const cells = b.cells!, top = Math.max(1, ...cells.flat());
  return { id: newId("k"), name: b.name, w: cells[0].length / set.npc, h: cells.length / set.rpc, rows: packRows(cells), kind: "kho", layers: Array.from({ length: top }, (_, i) => ({ color: (b.colors[i + 1] ?? "#efe6d2").toLowerCase(), loops: [] })) };
}

export interface Taken { motif: VecMotif; /** Mảnh gốc của mẫu, null = mảnh khác loại (bo cổ, khăn...). */ piece: PieceKey | null; /** cm: lệch tâm mảnh, từ mép trên */ x: number; y: number }
/** Hoa văn của một mẫu vẽ kỹ thuật: mọi mũi khác màu nền, trừ phần bo; cỡ cm theo mật độ của mẫu. null = mẫu trơn. */
export function motifFromDoc(doc: Doc, now: GaugeInfo): Taken | null {
  const { P } = doc, G = pinned(now, P.pins), m = computeGrid(P, doc.set, doc.edits, doc.sedits).m, H = P.H - (P.rib === "hem" ? P.ribN : 0), count: number[] = [];
  for (let r = 0; r < H; r++) for (const v of m[r]) if (v >= 0) count[v] = (count[v] ?? 0) + 1;
  const ground = count.reduce((b, n, i) => (n > (count[b] ?? 0) ? i : b), 0), used: number[] = [];
  let r0 = H, r1 = -1, c0 = P.W, c1 = -1;
  for (let r = 0; r < H; r++) m[r].forEach((v, c) => { if (v < 0 || v === ground) return; r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); if (!used.includes(v)) used.push(v); });
  if (r1 < 0) return null;
  const cells = m.slice(r0, r1 + 1).map((row) => row.slice(c0, c1 + 1).map((v) => used.indexOf(v) + 1)), w = cells[0].length, h = cells.length;
  return {
    motif: { id: newId("k"), name: P.name, w: w / G.npc, h: h / G.rpc, rows: packRows(cells), kind: "kho", layers: used.map((v) => ({ color: P.pal[v].toLowerCase(), loops: [] })) },
    piece: keyOf(P), x: (c0 + w / 2 - P.W / 2) / G.npc, y: (r0 + h / 2) / G.rpc,
  };
}
