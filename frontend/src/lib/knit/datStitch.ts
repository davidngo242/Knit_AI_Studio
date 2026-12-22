/* Sửa từng mũi trên một mảnh .DAT (bước Cách dệt của Studio .DAT). Phần tính thuần, không React.
   Ô đếm từ trên xuống, từ trái sang như trong file; số hàng hiện cho người dùng đếm từ dưới lên như KnitPaint.
   Máy chủ (backend/engine/dat_stitch.py) kiểm lại mọi luật ở đây trước khi ghi. */
export type RegionKind =
  | "start" | "join" | "end" | "rib11" | "rib22" | "rib" | "front" | "back" | "double" | "tube" | "jacquard" | "transfer" | "package" | "mixed" | "empty";
export interface StitchRegion {
  kind: RegionKind; rows: [number, number][]; stitches: number; codes: number[]; changeable: boolean;
  /** Tổ hợp cò (R3) và độ chặt (R6) có trong file, giá trị dùng nhiều đứng trước. */
  carriers?: number[]; tension?: number[];
}
export interface StitchInfo {
  status: string; piece: number; width: number; height: number; option_line: boolean;
  cells: string; locked: [number, number][]; codes: number[]; structure_codes: number[]; regions: StitchRegion[];
}

export const REGION_NAME: Record<RegionKind, string> = {
  start: "Hàng khởi đầu", join: "Chỗ nối hai tấm", end: "Hàng kết thúc",
  rib11: "Bo 1×1", rib22: "Bo 2×2", rib: "Bo khác (mã 1 và 2)", front: "Trơn mặt phải", back: "Trơn mặt trái",
  double: "Dệt hai mặt", tube: "Dệt ống, từng mặt một", jacquard: "Hoa văn mã 51 và 52", transfer: "Lỗ thoáng, chuyển mũi",
  package: "Màu package, chưa Dev.", mixed: "Trộn nhiều loại mũi", empty: "Hàng trống",
};
/** Cách dệt chỉ gồm mã 1 và 2, đổi qua lại được mà không thêm bớt mũi. */
export const FILLS = ["rib11", "rib22", "front", "back"] as const;
export type Fill = (typeof FILLS)[number];

const RELIEF = [1, 2];
const PLAIN = [1, 2, 3, 51, 52];

export type Lock = "row" | "structure" | "code";
export interface Patch { at: number[]; prev: number[]; next: number[] }
export interface Bed { w: number; h: number; cells: Uint8Array }

export function decodeBed(info: Pick<StitchInfo, "cells" | "width" | "height">): Bed {
  const bin = atob(info.cells), cells = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) cells[i] = bin.charCodeAt(i);
  if (cells.length !== info.width * info.height) throw new Error("Lưới mũi không đủ ô");
  return { w: info.width, h: info.height, cells };
}

export const rowLocked = (locked: [number, number][], y: number) => locked.some(([a, b]) => y >= a && y < b);

/** Vì sao ô không sửa được; null là sửa được. */
export function lockOf(bed: Bed, locked: [number, number][], allow: boolean, x: number, y: number): Lock | null {
  const v = bed.cells[y * bed.w + x];
  if (!PLAIN.includes(v)) return "code";
  if (rowLocked(locked, y)) return "row";
  return allow || RELIEF.includes(v) ? null : "structure";
}

/** Đổi các ô [hàng, kim] thành `code(kim, hàng)`; ô khóa và ô đã đúng mã thì bỏ qua. */
export function paint(bed: Bed, locked: [number, number][], allow: boolean, cells: Iterable<[number, number]>,
  code: (x: number, y: number) => number): { patch: Patch; skipped: number } {
  const patch: Patch = { at: [], prev: [], next: [] };
  let skipped = 0;
  for (const [y, x] of cells) {
    if (x < 0 || y < 0 || x >= bed.w || y >= bed.h) continue;
    const i = y * bed.w + x, v = bed.cells[i], c = code(x, y);
    if (v === 0 || v === 13) continue; // ngoài mép mảnh
    if (lockOf(bed, locked, allow, x, y)) { skipped++; continue; }
    if (v === c) continue;
    patch.at.push(i); patch.prev.push(v); patch.next.push(c);
  }
  return { patch, skipped };
}

export function apply(cells: Uint8Array, p: Patch, undo = false): Uint8Array {
  const out = cells.slice();
  const v = undo ? p.prev : p.next;
  // hoàn tác đi ngược: một nét có thể qua một ô hai lần
  if (undo) for (let k = p.at.length - 1; k >= 0; k--) out[p.at[k]] = v[k];
  else p.at.forEach((i, k) => { out[i] = v[k]; });
  return out;
}

export const joinPatch = (a: Patch, b: Patch): Patch =>
  ({ at: a.at.concat(b.at), prev: a.prev.concat(b.prev), next: a.next.concat(b.next) });

/** Mã của cách dệt ở kim x. `x0`: kim dệt đầu tiên của mảnh, để bo bắt đầu bằng mũi phải ở mép trái. */
export function fillCode(kind: Fill, x: number, x0: number): number {
  const n = (((x - x0) % 4) + 4) % 4;
  if (kind === "front") return 1;
  if (kind === "back") return 2;
  return kind === "rib11" ? (n % 2 ? 2 : 1) : n < 2 ? 1 : 2;
}

export function firstNeedle(bed: Bed): number {
  for (let x = 0; x < bed.w; x++) for (let y = 0; y < bed.h; y++) if (PLAIN.includes(bed.cells[y * bed.w + x])) return x;
  return 0;
}

export function* rectCells(a: [number, number], b: [number, number]): Generator<[number, number]> {
  for (let y = Math.min(a[0], b[0]); y <= Math.max(a[0], b[0]); y++)
    for (let x = Math.min(a[1], b[1]); x <= Math.max(a[1], b[1]); x++) yield [y, x];
}

/** Chỗ khác bản đang làm, gộp mũi liền nhau cùng mã: [kim, hàng, số mũi, mã]. */
export function toRuns(base: Uint8Array, cur: Uint8Array, w: number): { runs: [number, number, number, number][]; changed: number } {
  const runs: [number, number, number, number][] = [];
  let changed = 0;
  for (let i = 0; i < cur.length; i++) {
    if (cur[i] === base[i]) continue;
    changed++;
    const x = i % w, y = (i - x) / w, last = runs[runs.length - 1];
    if (last && last[1] === y && last[0] + last[2] === x && last[3] === cur[i]) last[2]++;
    else runs.push([x, y, 1, cur[i]]);
  }
  return { runs, changed };
}

/** Các dải hàng đếm từ dưới lên, nhiều nhất `max` dải; `more` là số dải không ghi ra. */
export function rowsText(rows: [number, number][], h: number, max = 3): { text: string; more: number } {
  const seg = rows.map(([a, b]) => [h - b + 1, h - a]).sort((p, q) => p[0] - q[0]);
  return { text: seg.slice(0, max).map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", "), more: Math.max(0, seg.length - max) };
}

/* Phần sửa chưa lưu, giữ trong phiên để đổi bước, đổi bản hay sang màn khác rồi quay lại vẫn còn. */
export interface StitchDraft { cells: Uint8Array; undo: Patch[]; redo: Patch[]; allow: boolean }
const drafts = new Map<string, StitchDraft>();
export const stitchKey = (id: string, version: number, piece: number) => `${id}:${version}:${piece}`;
export const getDraft = (key: string) => drafts.get(key);
export const putDraft = (key: string, d: StitchDraft | null) => { if (d && d.undo.length) drafts.set(key, d); else drafts.delete(key); };
/** Có phần sửa mũi chưa lưu ở bản này (mảnh bất kỳ). */
export const hasDraft = (id: string, version: number) => [...drafts.keys()].some((k) => k.startsWith(`${id}:${version}:`));
export const anyDraft = () => drafts.size > 0;
