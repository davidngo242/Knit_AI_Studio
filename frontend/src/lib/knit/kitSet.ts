/* Các mảnh của một áo ở Studio. Mỗi mảnh vẫn là một mẫu riêng trong thư viện (đúng cỡ kim, đúng file .DAT của nó); các mảnh cùng áo
   nhận ra nhau bằng một nhãn máy ghi "bo:<mã áo>:<mảnh>:<size>". Mẫu cũ chưa có nhãn chỉ được ghi thêm khi mở sang mảnh khác. */
import type { ProjectSummary, ShapePieceOut } from "../api";
import { pieceOf } from "./constants";
import { autoTuck, isTuck } from "./engine";
import { blankProject, dress } from "./pieceShape";
import type { Doc, Edit, GaugeInfo, KitPart, PieceShape, Project, Settings } from "./types";

const TAG = /^bo:([a-z0-9]+):([^:]+):(\d+)$/;
export interface KitRef { kit: string; part: string; size: number }
export const isKitTag = (tag: string): boolean => TAG.test(tag);
export function kitOf(tags: string[]): KitRef | null {
  const m = tags.map((x) => TAG.exec(x)).find(Boolean);
  return m ? { kit: m[1], part: m[2], size: Number(m[3]) } : null;
}
export const noKit = (tags: string[]): string[] => tags.filter((x) => !isKitTag(x));
/** Nhãn áo đứng đầu, vì lúc lưu chỉ giữ 12 nhãn đầu. */
export const kitTags = (tags: string[], r: KitRef): string[] => [`bo:${r.kit}:${r.part}:${r.size}`, ...noKit(tags)];
export const newKitId = (): string => Math.random().toString(36).slice(2, 10).padEnd(8, "0");
/** Chuỗi tìm trong thư viện ra mọi mảnh của áo. */
export const kitQuery = (kit: string): string => `bo:${kit}:`;

/** Mảnh đã lưu của áo ở một size. `rows` mới nhất trước: hai bản cùng mảnh thì lấy bản mới. */
export function savedParts(rows: ProjectSummary[], kit: string, size: number): Map<string, ProjectSummary> {
  const out = new Map<string, ProjectSummary>();
  for (const row of rows) {
    const r = kitOf(row.tags);
    if (r?.kit === kit && r.size === size && !out.has(r.part)) out.set(r.part, row);
  }
  return out;
}

/** Một ô ở Thư viện: một mẫu, hoặc các mảnh đã lưu của cùng một áo (kit khác null). */
export interface Shelf { kit: string | null; rows: ProjectSummary[] }
const PART_ORDER = ["body", "front", "back", "sleeve"];
/** Gom theo nhãn áo, giữ thứ tự danh sách (áo đứng ở chỗ mảnh đầu tiên gặp). Chỉ đổi cách hiện, không đụng mẫu đã lưu. */
export function shelve(rows: ProjectSummary[]): Shelf[] {
  const out: Shelf[] = [], by = new Map<string, Shelf>();
  for (const row of rows) {
    const kit = (row.kind ?? "app") === "app" ? kitOf(row.tags)?.kit : undefined, had = kit ? by.get(kit) : undefined;
    if (had) { had.rows.push(row); continue; }
    const s: Shelf = { kit: kit ?? null, rows: [row] };
    if (kit) by.set(kit, s);
    out.push(s);
  }
  const rank = (row: ProjectSummary) => { const r = kitOf(row.tags)!, i = PART_ORDER.indexOf(r.part); return (i < 0 ? PART_ORDER.length : i) * 100 + r.size; };
  for (const s of out) {
    if (s.rows.length < 2) s.kit = null; // áo mới có một mảnh: hiện như mẫu thường
    else s.rows.sort((a, b) => rank(a) - rank(b));
  }
  return out;
}

export const isBand = (part: KitPart, size: number): boolean => part.reqs[size].kind === "band";
/** Mảnh đang mở ở mẫu này. */
export const openPart = (sh: PieceShape): KitPart => sh.parts.find((p) => p.id === sh.part)!;

export type PieceSource = Pick<Doc, "P" | "set" | "sedits"> & { /** Số màu đang dùng. */ k: number };
/** Mảnh chưa vẽ: thân, tay lấy hoa văn lặp của mảnh nguồn; bo, nẹp để trơn cùng màu sợi. `out` = hình mảnh máy chủ tính. */
export function newPiece(src: PieceSource, part: KitPart, out: ShapePieceOut, G: GaugeInfo, name: string): { P: Project; set: Settings; edits: Edit[]; sedits: Edit[] } {
  const { P, set } = src, sh = P.shape!, shape = { part: part.id, size: sh.size, sizes: sh.sizes, parts: sh.parts };
  if (G.id === P.gauge && !isBand(part, sh.size) && !isBand(openPart(sh), sh.size)) {
    const nP: Project = { ...dress(P, set, out, G, shape), name, piece: part.piece };
    const tucks = set.back !== "bag" && src.sedits.some((e) => isTuck(e[2]) && !e[3]); // mảnh nguồn đã chèn mũi bắt sợi thì mảnh này cũng chèn
    return { P: nP, set, edits: [], sedits: tucks ? autoTuck(nP, set, [], []) : [] };
  }
  const nP = blankProject({ name, customer: P.customer, gauge: G, piece: part.piece, rib: pieceOf(part.piece).rib, pal: P.pal.slice(0, src.k), out, shape, origin: P.origin });
  nP.pins = { ...P.pins, ...nP.pins };
  return { P: nP, set: { ...set, fl: G.fl, ratio: Math.round((G.npc / G.rpc) * 100) }, edits: [], sedits: [] };
}
