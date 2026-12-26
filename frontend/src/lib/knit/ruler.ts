/* Thước ở Studio: chỗ đo rộng, cao của mảnh, đo hoa văn, đo hai điểm bất kỳ, và so với số đo thật.
   Tọa độ là mép mũi: x từ 0 tới W, y từ 0 (mép trên) tới H. */
import type { RealMeasure } from "../api";
import { hitPlace, pickFigure, placements, renderMotif } from "./motif";
import type { GridResult, Project } from "./types";

export type Pt = [number, number]; // [x, y]
export interface Seg { a: Pt; b: Pt }
export interface Box { x0: number; y0: number; x1: number; y1: number }
export interface Density { wales: number; courses: number }
type Shape = Pick<Project, "W" | "H" | "mask" | "rib" | "ribN">;

/** Khoảng kim liền nhau trên hàng r, chứa kim c nếu nêu; null = hàng trống. */
function runOf(on: (i: number) => boolean, n: number, at?: number): Pt | null {
  let best: Pt | null = null;
  for (let i = 0; i < n; i++) {
    if (!on(i)) continue;
    const a = i;
    while (i < n && on(i)) i++;
    if (at !== undefined ? at >= a && at < i : !best || i - a > best[1] - best[0]) best = [a, i];
  }
  return best;
}
const rowRun = (P: Shape, r: number, c?: number) => runOf((i) => !!P.mask[r]?.[i], P.W, c);
const colRun = (P: Shape, c: number, r?: number) => runOf((i) => !!P.mask[i]?.[c], P.H, r);

/** Cả mảnh là bo 1×1 (bo cổ, bo tay, nẹp dệt rời). */
export const allRib = (P: Pick<Project, "rib" | "ribN" | "H">): boolean => P.rib === "full" || (P.rib === "hem" && P.ribN >= P.H);
/** Hai đường đo của cả mảnh: chỗ rộng nhất và chỗ cao nhất. Thân, tay có bo gấu thì đo phần trên bo, vì bo co khác thân. */
export function pieceSpans(P: Shape): { w: Seg; h: Seg; needles: number; rows: number } {
  const end = P.rib === "hem" && P.ribN < P.H ? P.H - P.ribN : P.H;
  let wide = 0, ties: [number, Pt][] = [];
  for (let r = 0; r < end; r++) {
    const s = rowRun(P, r); if (!s) continue;
    const n = s[1] - s[0];
    if (n > wide) { wide = n; ties = []; }
    if (n === wide) ties.push([r, s]);
  }
  const [r, s] = ties[Math.floor(ties.length * 0.75)] ?? [0, [0, P.W] as Pt];
  let top = end, col = 0;
  for (let c = 0; c < P.W; c++) {
    const v = colRun(P, c, end - 1); if (v && v[0] < top) { top = v[0]; col = c; }
  }
  if (top === end) top = 0;
  return { w: { a: [s[0], r + 0.5], b: [s[1], r + 0.5] }, h: { a: [col + 0.5, top], b: [col + 0.5, end] }, needles: s[1] - s[0], rows: end - top };
}

/** Bấm vào chỗ trống trong lòng một hoa văn (nhụy hoa, kẽ chữ) cũng là hoa văn đó: lấy khung nhỏ nhất chứa mũi. */
function holeOf(P: Project, r: number, c: number): { i: number; k: number } | null {
  let best: { i: number; k: number } | null = null, area = Infinity;
  (P.motifs ?? []).forEach((m, i) => {
    if (m.hidden || m.w * m.h >= area) return;
    const k = placements(m, P.W, P.H).findIndex(([y, x]) => r >= y && r < y + m.h && c >= x && c < x + m.w);
    if (k >= 0) { best = { i, k }; area = m.w * m.h; }
  });
  return best;
}

/** Hoa văn ở mũi (r, c): khung sát các mũi khác nền; null = bấm vào nền hoặc hình phủ gần kín mảnh. */
export function figureBox(P: Project, g: GridResult, r: number, c: number, ground: number): Box | null {
  const on = (y: number, x: number) => !!P.mask[y]?.[x];
  if (!on(r, c)) return null;
  const box: Box = { x0: Infinity, y0: Infinity, x1: -1, y1: -1 };
  const take = (y: number, x: number) => { box.x0 = Math.min(box.x0, x); box.y0 = Math.min(box.y0, y); box.x1 = Math.max(box.x1, x + 1); box.y1 = Math.max(box.y1, y + 1); };
  const hit = hitPlace(P, r, c) ?? holeOf(P, r, c), mo = hit && P.motifs![hit.i];
  if (mo) {
    const [r0, c0] = placements(mo, P.W, P.H)[hit.k];
    renderMotif(mo).forEach((row, y) => row.forEach((v, x) => { if (v >= 0 && on(r0 + y, c0 + x)) take(r0 + y, c0 + x); }));
  } else {
    const cells = pickFigure(g, r, c, ground);
    if (cells.length > 0.35 * P.inside) return null;
    for (const [y, x] of cells) take(y, x);
  }
  return box.x1 > box.x0 ? box : null;
}

/** Từ hoa văn ra bốn mép mảnh, đo ở giữa hoa văn; phía nào sát mép thì bỏ. */
export function gapsOf(P: Shape, b: Box): Seg[] {
  const cx = Math.min(P.W - 1, Math.floor((b.x0 + b.x1) / 2)), cy = Math.min(P.H - 1, Math.floor((b.y0 + b.y1) / 2));
  const row = rowRun(P, cy, cx), col = colRun(P, cx, cy), x = cx + 0.5, y = cy + 0.5, out: Seg[] = [];
  if (row && row[0] < b.x0) out.push({ a: [row[0], y], b: [b.x0, y] });
  if (row && row[1] > b.x1) out.push({ a: [b.x1, y], b: [row[1], y] });
  if (col && col[0] < b.y0) out.push({ a: [x, col[0]], b: [x, b.y0] });
  if (col && col[1] > b.y1) out.push({ a: [x, b.y1], b: [x, col[1]] });
  return out;
}

/** Mép để bắt dính quanh điểm p: mép mảnh ở hàng, cột đó, giữa mảnh, mép trên bo gấu, mép các hoa văn. */
export function snapPoint(P: Project, p: Pt, tol: Pt): Pt {
  const xs = [0, P.W / 2, P.W], ys = [0, P.H], r = Math.max(0, Math.min(P.H - 1, Math.floor(p[1]))), c = Math.max(0, Math.min(P.W - 1, Math.floor(p[0])));
  xs.push(...(rowRun(P, r) ?? [])); ys.push(...(colRun(P, c) ?? []));
  if (P.rib === "hem" && P.ribN) ys.push(P.H - P.ribN);
  for (const m of P.motifs ?? []) if (!m.hidden) for (const [y, x] of placements(m, P.W, P.H)) { xs.push(x, x + m.w); ys.push(y, y + m.h); }
  const near = (v: number, list: number[], t: number, max: number) => {
    let best = Math.round(v), d = t;
    for (const x of list) if (Math.abs(x - v) < d && x >= 0 && x <= max) { d = Math.abs(x - v); best = x; }
    return Math.max(0, Math.min(max, best));
  };
  return [near(p[0], xs, tol[0], P.W), near(p[1], ys, tol[1], P.H)];
}

/** Kéo gần ngang hoặc gần dọc thì giữ thẳng. `px`: số px của một mũi theo hai chiều. */
export function straighten(a: Pt, b: Pt, px: Pt): Pt {
  const dx = Math.abs(b[0] - a[0]) * px[0], dy = Math.abs(b[1] - a[1]) * px[1];
  if (dy < Math.max(8, dx * 0.12) && dy <= dx) return [b[0], a[1]];
  if (dx < Math.max(8, dy * 0.12) && dx < dy) return [a[0], b[1]];
  return b;
}

export const cmW = (needles: number, d: Density) => (needles * 10) / d.wales;
export const cmH = (rows: number, d: Density) => (rows * 10) / d.courses;
export const cm1 = (v: number) => Math.round(v * 10) / 10;
/** Dài đoạn đo, cm, kèm số kim và số hàng nó đi qua. */
export function measure(s: Seg, d: Density): { cm: number; needles: number; rows: number } {
  const needles = Math.abs(s.b[0] - s.a[0]), rows = Math.abs(s.b[1] - s.a[1]);
  return { cm: Math.hypot(cmW(needles, d), cmH(rows, d)), needles, rows };
}

/** Kiểu dệt để nhớ số đo riêng: bo 1×1 co nhiều, nhiều màu trên một hàng dày hơn vải trơn. */
export const knitOf = (P: Pick<Project, "rib" | "ribN" | "H">, g: Pick<GridResult, "maxc">): RealMeasure["knit"] => (allRib(P) ? "rib" : g.maxc > 1 ? "color" : "plain");
export const KNIT_NAME: Record<RealMeasure["knit"], string> = { plain: "Vải trơn", color: "Hoa văn nhiều màu", rib: "Bo 1×1" };

/** Lần đo gần nhất đúng cỡ kim, kiểu dệt, trước hay sau giặt (danh sách mới nhất đứng đầu). */
export const lastReal = (rows: RealMeasure[], gauge: string, knit: string, state: string): RealMeasure | null =>
  rows.find((r) => r.gauge === gauge && r.knit === knit && r.state === state) ?? null;

/** Số thật lệch số ảo bao nhiêu %, làm tròn 0,1. */
export const offBy = (real: number, virtual: number): number => Math.round((real / virtual - 1) * 1000) / 10;
