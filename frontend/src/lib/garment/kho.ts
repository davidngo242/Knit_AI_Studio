/* Áo 3D trong Thư viện mẫu: lưu, mở lại, và lấy hoa văn từ mẫu vẽ kỹ thuật hoặc kho họa tiết đặt lên áo. */
import { ApiError, type MotifBlock, type ProjectIn, type ProjectRecord } from "@/lib/api";
import { openKept } from "@/lib/knit/docio";
import { colorName, computeGrid, hex2 } from "@/lib/knit/engine";
import { tvi, type TFn } from "@/lib/i18n";
import { handEdits, handOf, NO_HAND } from "@/lib/knit/handEdits";
import { putPattern } from "@/lib/knit/keep";
import { pinned, withOldPins } from "@/lib/knit/pins";
import type { Doc, GaugeId, GaugeInfo } from "@/lib/knit/types";
import { keyOf } from "./bridge";
import { fabricsOf, isPiece, type Fabric } from "./fabric";
import { motifOf, newId, packRows, YARNS } from "./garment";
import { specOf } from "./link";
import { loadSet, neckOf, type PieceSet } from "./pieces";
import { PARTS, programOfGarment } from "./program";
import type { Garment, GarmentSpec, PieceKey, VecMotif } from "./types";

const strip = (g: Garment) => { const { sid, saved, rev, hash, carriers, differs, ...rest } = g; void [sid, saved, rev, hash, carriers, differs]; return rest; };
/** Dấu của nội dung áo, không tính chỗ lưu. */
export function markOf(g: Garment): string {
  const s = JSON.stringify(strip(g));
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return s.length + "." + (h >>> 0).toString(36);
}
export const isSaved = (g: Garment) => !!g.sid && g.saved === markOf(g);

/** Tên tự đặt cho áo chưa được đặt tên, theo hình, màu, size: "Trái tim, đỏ mận, size M". */
export function garmentName(g: Garment, t: TFn): string {
  const pics = [...new Set(g.items.flatMap((it) => motifOf(g, it.src)?.name ?? []))].slice(0, 2).map((n) => t(n));
  const yarn = YARNS.find(([hex]) => hex === g.ground.toLowerCase())?.[1] ?? colorName(hex2(g.ground));
  const name = [...(pics.length ? pics : [t("Áo trơn")]), t(yarn).toLowerCase(), `size ${g.size}`].join(", ");
  return (name.charAt(0).toUpperCase() + name.slice(1)).slice(0, 120);
}
/** Áo lưu lần đầu mà còn tên mặc định thì được đặt tên; áo đã lưu giữ nguyên tên. */
export const nameNew = (g: Garment): Garment => (g.sid || !["", "Áo 3D"].includes(g.name.trim()) ? g : { ...g, name: garmentName(g, tvi) });

export function garmentInput(g: Garment, set: PieceSet, thumb: string): ProjectIn {
  const o = set.out.front, cm = (v: number) => Math.round(v * 10) / 10;
  return {
    kind: "garment", name: (g.name.trim() || "Áo 3D").slice(0, 120), customer: "", gauge: g.gauge, piece: "body", wcm: cm(o.widest / set.npc), hcm: cm(o.total_rows / set.rpc),
    needles: o.widest, rows: o.total_rows, status: "Nháp", tags: ["Áo 3D", `Size ${g.size}`], origin: "Áo 3D", thumb, data: { v: 1, garment: strip(g) },
  };
}
/** Lưu áo và hồ sơ bài dệt đủ các mảnh: đè bản đã lưu, hoặc tạo mẫu mới nếu chưa có hay mẫu cũ đã bị xóa. `now` = hồ sơ máy hiện tại;
 *  `parts` = các mảnh đã tính bằng tiếng Việt, nếu có sẵn. Áo đã bị lưu ở nơi khác thì báo StaleError, không ghi gì. */
export async function saveGarment(g: Garment, set: PieceSet, spec: GarmentSpec, now: GaugeInfo, thumb: string, given?: Fabric[]): Promise<Garment> {
  const named = nameNew(g), parts = named === g && given ? given : fabricsOf(named, set, spec, now); // đổi tên thì tên mảnh cũng đổi
  g = named;
  const put = (id: string | null) => putPattern(id, g, garmentInput(g, set, thumb), programOfGarment(g, parts, now), (was) => garmentEdits(g, parts, was));
  let got: Awaited<ReturnType<typeof put>>;
  try { got = await put(g.sid ?? null); } catch (e) { if (!(g.sid && e instanceof ApiError && e.status === 404)) throw e; got = await put(null); }
  const { id, ...kept } = got;
  return { ...g, ...kept, sid: id, saved: markOf(g) };
}
/** Mũi sửa tay (ở Studio) thêm, đổi hay bỏ so với áo đã lưu. Lưới của mảnh đã khác thì so như chưa sửa gì. */
export function garmentEdits(g: Garment, parts: Fabric[], was: unknown) {
  const old = (was as { garment?: Garment } | null)?.garment;
  return parts.flatMap((f) => {
    const { key } = f;
    if (!isPiece(key)) return []; // bo một màu, không sửa tay ở áo 3D
    const { P } = f.doc, a = old?.stitch?.[key], same = a && old!.size === g.size && old!.gauge === g.gauge && (!g.stitch?.[key] || a.key === g.stitch[key]!.key);
    const now = handOf([], f.doc.sedits, P.pal), before = same ? handOf([], a.sedits, P.pal) : NO_HAND;
    return PARTS.filter(([, k]) => k === key).flatMap(([id]) => handEdits(P, now, before, id, g.size));
  });
}
/** Áo từ nháp của bản app cũ: ghi số cũ, áo đã lưu thì vẫn là đã lưu. */
export function oldGarment(g: Garment): Garment {
  const a = withOldPins(g);
  return a !== g && isSaved(g) ? { ...a, saved: markOf(a) } : a;
}
/** Bản sao đứng riêng: lưu sẽ thành mẫu mới. Chép từ áo cũ thì giữ cách đặt cò của áo đó. */
export const copyGarment = (g: Garment, name: string): Garment => ({ ...strip(g), id: newId("ao"), name, ...(g.carriers === "old" ? { carriers: "old" } : {}) });

export function garmentFromRecord(rec: ProjectRecord): Garment {
  const g = (rec.data as { garment?: Garment } | null)?.garment;
  if (!g || g.v !== 1 || !Array.isArray(g.items) || !g.lib) throw new Error("Mẫu này không phải áo 3D hoặc file bị hỏng.");
  const a: Garment = { ...withOldPins(strip(g)), name: rec.name, sid: rec.id };
  return { ...a, saved: markOf(a) };
}

export const openGarment = (id: string, gauges: Record<GaugeId, GaugeInfo>) =>
  openKept(id, garmentFromRecord, async (g) => programOfGarment(g, await fabricsAt(g, gauges[g.gauge]), gauges[g.gauge]).pieces);
/** Tính các mảnh của áo ở size đang lưu, không cần màn 3D. */
export async function fabricsAt(g: Garment, now: GaugeInfo): Promise<Fabric[]> {
  const spec = await specOf(g), neck = neckOf(g);
  return fabricsOf(g, await loadSet(spec, Math.max(0, spec.sizes.indexOf(g.size)), pinned(now, g.pins), neck.cm, neck.kind), spec, now);
}

/** Khối kho họa tiết (0 = nền), giữ đúng từng mũi ở cỡ kim đang chọn. */
export function motifFromBlock(b: Pick<MotifBlock, "name" | "cells" | "colors">, set: Pick<PieceSet, "npc" | "rpc">): VecMotif {
  const cells = b.cells!, top = Math.max(1, ...cells.flat());
  return { id: newId("k"), name: b.name, w: cells[0].length / set.npc, h: cells.length / set.rpc, rows: packRows(cells), kind: "kho", layers: Array.from({ length: top }, (_, i) => ({ color: (b.colors[i + 1] ?? "#efe6d2").toLowerCase(), loops: [] })) };
}

export interface Taken { motif: VecMotif; /** Mảnh gốc của mẫu, null = mảnh khác loại (bo cổ, khăn...). */ piece: PieceKey | null; /** cm: lệch tâm mảnh, từ mép trên */ x: number; y: number; /** Màu nền của mẫu. */ ground: string }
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
    piece: keyOf(P), x: (c0 + w / 2 - P.W / 2) / G.npc, y: (r0 + h / 2) / G.rpc, ground: P.pal[ground].toLowerCase(),
  };
}
