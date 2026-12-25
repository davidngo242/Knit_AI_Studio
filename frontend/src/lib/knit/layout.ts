/* Bố trí theo từng họa tiết (David 21/12: "phải nhận diện từng họa tiết").
   Engine tách lưới đang thấy thành lớp nền (bo, nền, dải sọc: không kéo) và các họa tiết: vùng màu liền nhau
   (8 hướng), đốm nhỏ dính vào họa tiết cùng màu gần đó, nét chữ cạnh nhau gộp thành một chữ, họa tiết giống
   nhau gom thành một nhóm ×N. Mỗi họa tiết thành một PlacedMotif "Giữ chỗ cũ" nên đặt, cỡ, kéo được riêng.
   Luật theo prototype 21/12 (objDetect); khác prototype: đốm lẻ đứng riêng được giữ nguyên trên nền, không xóa. */
import { isTrimRow } from "./engine";
import { newMotifId, placements, renderMotif } from "./motif";
import type { Edit, GridResult, Layers, MotifKind, MotifRep, PlacedMotif, Project } from "./types";

export const MAX_MOTIFS = 60;
const STRIPE = 0.85;      // một màu (khác nền) chiếm từ 85% hàng thì cả hàng là dải sọc
const BIG = 30;           // họa tiết từ 30 mũi trở lên giữ được đốm nhỏ cùng màu quanh nó
const SPECK = 8, NEAR = 6, TINY = 3;
const SAME = 0.9;         // hai họa tiết trùng từ 90% số mũi mới là một nhóm ×N
const GAP = 2;            // nét chữ cách nhau tối đa 2 kim theo ngang

type Cell = [number, number];
interface Comp { cells: Cell[]; r0: number; r1: number; c0: number; c1: number }
interface Inst { r0: number; c0: number; w: number; h: number; strokes: number; px: [number, number, number][] }

const KIND_VI: Record<MotifKind, string> = { text: "Chữ", block: "Hoa văn liền khối", dot: "Chấm", diamond: "Hình thoi", motif: "Họa tiết", merged: "Họa tiết gộp" };
const MOTIF_VI: Record<string, string> = { snow: "Bông tuyết", heart: "Trái tim", flower: "Hoa nhí", diamond: "Hình thoi" };
export const EDGE_TAG = " (cắt ở mép)";

const most = (n: Map<number, number>, def: number) => { let b = def, bn = -1; for (const [k, v] of n) if (v > bn) { b = k; bn = v; } return b; };

/** Màu nền và các hàng sọc của lưới đang thấy (bỏ hàng bo). */
export function groundLayers(P: Project, m: number[][]): { bg: number; stripe: (number | undefined)[] } {
  const cnt = new Map<number, number>();
  for (let r = 0; r < P.H; r++) if (!isTrimRow(P, r)) for (let c = 0; c < P.W; c++) if (m[r][c] >= 0) cnt.set(m[r][c], (cnt.get(m[r][c]) ?? 0) + 1);
  const bg = most(cnt, 0), stripe: (number | undefined)[] = new Array(P.H).fill(undefined);
  for (let r = 0; r < P.H; r++) {
    if (isTrimRow(P, r)) continue;
    const k = new Map<number, number>(); let n = 0;
    for (let c = 0; c < P.W; c++) if (m[r][c] >= 0) { k.set(m[r][c], (k.get(m[r][c]) ?? 0) + 1); n++; }
    const top = most(k, bg);
    if (n && top !== bg && (k.get(top) ?? 0) >= STRIPE * n) stripe[r] = top;
  }
  return { bg, stripe };
}

const isHem = (P: Pick<Project, "rib" | "ribN" | "H">, r: number) => P.rib === "hem" && isTrimRow(P, r);
/** Màu nhiều mũi nhất của một hàng. */
function rowTop(P: Project, m: number[][], r: number, def: number): number {
  const k = new Map<number, number>();
  for (let c = 0; c < P.W; c++) if (P.mask[r][c] && m[r][c] >= 0) k.set(m[r][c], (k.get(m[r][c]) ?? 0) + 1);
  return most(k, def);
}

function components(P: Project, m: number[][], isObj: (r: number, c: number) => boolean): Comp[] {
  const { H, W } = P, lab = new Int32Array(H * W).fill(-1), out: Comp[] = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (lab[r * W + c] >= 0 || !isObj(r, c)) continue;
    const cp: Comp = { cells: [], r0: r, r1: r, c0: c, c1: c }, q: Cell[] = [[r, c]];
    lab[r * W + c] = out.length;
    while (q.length) {
      const [y, x] = q.pop()!;
      cp.cells.push([y, x]);
      cp.r0 = Math.min(cp.r0, y); cp.r1 = Math.max(cp.r1, y); cp.c0 = Math.min(cp.c0, x); cp.c1 = Math.max(cp.c1, x);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= H || xx >= W || lab[yy * W + xx] >= 0 || !isObj(yy, xx)) continue;
        lab[yy * W + xx] = out.length; q.push([yy, xx]);
      }
    }
    out.push(cp);
  }
  return out;
}

const near = (a: Comp, b: Comp, d: number) => a.r0 <= b.r1 + d && a.r1 >= b.r0 - d && a.c0 <= b.c1 + d && a.c1 >= b.c0 - d;

/** Số mũi trùng cả vị trí lẫn màu của hai bản đặt cùng góc trên trái (khổ lệch quá 2 thì 0). */
function shared(a: Inst, b: Inst): number {
  if (Math.abs(a.w - b.w) > 2 || Math.abs(a.h - b.h) > 2) return 0;
  const A = new Map(a.px.map(([r, c, v]) => [r * 1000 + c, v]));
  return b.px.filter(([r, c, v]) => A.get(r * 1000 + c) === v).length;
}
/** Tỉ lệ trùng hình, trùng màu của hai bản. */
function iou(a: Inst, b: Inst): number {
  const i = shared(a, b);
  return i / (a.px.length + b.px.length - i);
}

/** Lưới màu (theo bảng màu mẫu, -1 trong suốt) thành ô chỉ số + bảng màu riêng của vật thể. */
export function toCells(px: [number, number, number][], w: number, h: number): { cells: number[][]; colors: number[] } {
  const used = [...new Set(px.map((x) => x[2]))].sort((a, b) => a - b);
  const cells = Array.from({ length: h }, () => new Array<number>(w).fill(0));
  for (const [r, c, v] of px) cells[r][c] = used.indexOf(v) + 1;
  return { cells, colors: [0, ...used] };
}

function kindOf(o: { w: number; h: number; strokes: number; fill: number }, W: number, H: number): MotifKind {
  if (o.strokes >= 3) return "text";
  if (o.w > W * 0.6 || o.h > H * 0.6) return "block";
  if (o.w * o.h <= 12) return "dot";
  if (o.fill > 0.35 && o.fill < 0.65 && Math.abs(o.w - o.h) <= Math.max(2, o.w * 0.25)) return "diamond";
  return "motif";
}

/** Nhận diện lại toàn bộ: `g` là lưới đang thấy, `flat` là lưới khi bỏ hết vật thể và ô sửa tay màu.
 *  Ô do vật thể cũ hoặc ô sửa tay tạo ra được nướng vào nền trước, rồi các họa tiết tìm được nhấc thành vật thể. */
export function detectMotifs(P: Project, g: GridResult, flat: GridResult): { P: Project; edits: Edit[] } {
  const { H, W } = P, m = g.m;
  const { bg, stripe } = groundLayers(P, m);
  // Bo gấu: màu chính của hàng bo là nền bo; phần còn lại chỉ lấy khi dính vào họa tiết ở thân, để họa tiết không bị cắt nửa (AG-099)
  const hemTop = Array.from({ length: H }, (_, r) => (isHem(P, r) ? rowTop(P, m, r, bg) : -1));
  const isObj = (r: number, c: number) => m[r][c] >= 0 && m[r][c] !== bg && (isHem(P, r) ? m[r][c] !== hemTop[r] : !isTrimRow(P, r) && stripe[r] === undefined);
  const comps = components(P, m, isObj).filter((cp) => !isHem(P, cp.r0)), col = (cp: Comp) => m[cp.cells[0][0]][cp.cells[0][1]];

  /* đốm nhỏ cạnh họa tiết lớn cùng màu đi theo họa tiết đó; đốm lẻ rất nhỏ đứng riêng thì giữ trên nền */
  const owner = comps.map((_, i) => i);
  let kept = 0;
  comps.forEach((cp, i) => {
    if (cp.cells.length >= SPECK) return;
    const j = comps.findIndex((o, k) => k !== i && o.cells.length >= BIG && col(o) === col(cp) && near(cp, o, NEAR));
    if (j >= 0) owner[i] = j;
    else if (cp.cells.length < TINY) { owner[i] = -1; kept++; }
  });
  const main = comps.map((_, i) => i).filter((i) => owner[i] === i);
  const absorbed = (i: number) => comps.filter((_, k) => owner[k] === i && k !== i);

  /* gộp nét chữ: cách nhau tối đa GAP kim theo ngang, cùng dòng (chồng dọc ≥ 60%), cao gần bằng nhau */
  const par = comps.map((_, i) => i), f = (i: number): number => (par[i] === i ? i : (par[i] = f(par[i])));
  for (const i of main) for (const j of main) {
    if (j <= i) continue;
    const a = comps[i], b = comps[j];
    const gap = Math.max(a.c0, b.c0) - Math.min(a.c1, b.c1) - 1, ov = Math.min(a.r1, b.r1) - Math.max(a.r0, b.r0) + 1;
    const mh = Math.min(a.r1 - a.r0, b.r1 - b.r0) + 1;
    if (gap <= GAP && ov >= 0.6 * mh && Math.abs((a.r1 - a.r0) - (b.r1 - b.r0)) <= Math.max(2, mh * 0.4)) par[f(j)] = f(i);
  }
  const grp = new Map<number, number[]>();
  for (const i of main) { const k = f(i); grp.set(k, [...(grp.get(k) ?? []), i]); }
  const inst: Inst[] = [...grp.values()].map((ids) => {
    const parts = ids.flatMap((i) => [comps[i], ...absorbed(i)]), cells = parts.flatMap((p) => p.cells);
    const r0 = Math.min(...parts.map((p) => p.r0)), c0 = Math.min(...parts.map((p) => p.c0));
    const r1 = Math.max(...parts.map((p) => p.r1)), c1 = Math.max(...parts.map((p) => p.c1));
    return { r0, c0, w: c1 - c0 + 1, h: r1 - r0 + 1, strokes: ids.length, px: cells.map(([r, c]) => [r - r0, c - c0, m[r][c]] as [number, number, number]) };
  }).sort((a, b) => b.px.length - a.px.length);

  /* gom họa tiết giống nhau: cùng khổ ±2, trùng cả hình lẫn màu từ SAME. Thấp hơn thì hai chữ gần giống hay hai màu khác nhau
     bị vẽ thành một. Các bản trong nhóm vẽ theo bản đầu nên mép có thể đổi vài mũi: `evened` đếm lại để báo. */
  const groups: Inst[][] = [];
  for (const it of inst) { const gr = groups.find((x) => iou(x[0], it) >= SAME); if (gr) gr.push(it); else groups.push([it]); }
  const left = Math.max(0, groups.length - MAX_MOTIFS), use = groups.slice(0, MAX_MOTIFS);
  const evened = use.reduce((n, gr) => n + gr.slice(1).reduce((k, it) => k + new Set([...gr[0].px, ...it.px].map(([r, c]) => r * 1000 + c)).size - shared(gr[0], it), 0), 0);

  const outside = (r: number, c: number) => r < 0 || c < 0 || r >= H || c >= W || !P.mask[r][c];
  const motifs: PlacedMotif[] = use.map((gr) => {
    const a = gr[0], { cells, colors } = toCells(a.px, a.w, a.h);
    const kind = kindOf({ w: a.w, h: a.h, strokes: a.strokes, fill: a.px.length / (a.w * a.h) }, W, H);
    const edge = kind !== "block" && a.px.some(([r, c]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dy, dx]) => outside(a.r0 + r + dy, a.c0 + c + dx)));
    // nhóm liền ngang gần hết khổ là hàng họa tiết đặt sát nhau, không phải chữ
    const name = kind === "text" && a.w > 0.7 * P.W ? "Hàng họa tiết" : (kind === "motif" && P.motif && MOTIF_VI[P.motif]) || KIND_VI[kind];
    return {
      id: newMotifId(), name: name + (edge ? EDGE_TAG : ""), kind, edge, strokes: a.strokes, cells, colors,
      w: a.w, h: a.h, r: a.r0, c: a.c0, rep: "orig" as MotifRep, gx: 0, gy: 0, inst: gr.map((x) => [x.r0, x.c0] as [number, number]),
    };
  });
  const tot = new Map<string, number>(), seen = new Map<string, number>();
  for (const mo of motifs) tot.set(mo.name, (tot.get(mo.name) ?? 0) + 1);
  for (const mo of motifs) if ((tot.get(mo.name) ?? 0) > 1) { const n = (seen.get(mo.name) ?? 0) + 1; seen.set(mo.name, n); mo.name += " " + n; }

  /* nền mới: nướng ô do vật thể cũ / ô sửa tay tạo ra, rồi trả chỗ của họa tiết vừa nhấc về màu nền */
  const base = P.base.map((row) => row.slice());
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (m[r][c] >= 0 && m[r][c] !== flat.m[r][c]) base[r][c] = m[r][c];
  for (const gr of use) for (const it of gr) for (const [r, c] of it.px) if (!isHem(P, it.r0 + r)) base[it.r0 + r][it.c0 + c] = bg; // trong bo gấu giữ nguyên: vật thể không vẽ lên bo

  const bands: Layers["bands"] = [];
  for (let r = 0; r < H; r++) {
    const v = stripe[r]; if (v === undefined) continue;
    const l = bands[bands.length - 1];
    if (l && l.col === v && r === l.r1 + 1) l.r1 = r; else bands.push({ r0: r, r1: r, col: v });
  }
  return { P: { ...P, base, motifs, layers: { bg, bands, kept, left, ...(evened ? { evened } : {}) } }, edits: [] };
}

/* ---------- gộp, tách ---------- */

interface Part { r0: number; c0: number; g: number[][] }
function partsOf(mo: PlacedMotif, P: Project): Part[] {
  const g = renderMotif(mo), at = mo.rep === "orig" ? placements(mo, P.W, P.H) : [[mo.r, mo.c] as [number, number]];
  return at.map(([r0, c0]) => ({ r0, c0, g }));
}
function joined(parts: Part[]): { r0: number; c0: number; w: number; h: number; px: [number, number, number][]; off: string } {
  const r0 = Math.min(...parts.map((p) => p.r0)), c0 = Math.min(...parts.map((p) => p.c0));
  const r1 = Math.max(...parts.map((p) => p.r0 + p.g.length - 1)), c1 = Math.max(...parts.map((p) => p.c0 + (p.g[0]?.length ?? 0) - 1));
  const at = new Map<number, number>();
  for (const p of parts) p.g.forEach((row, y) => row.forEach((v, x) => { if (v >= 0) at.set((p.r0 + y - r0) * 100000 + (p.c0 + x - c0), v); }));
  const px = [...at].map(([k, v]) => [Math.floor(k / 100000), k % 100000, v] as [number, number, number]);
  return { r0, c0, w: c1 - c0 + 1, h: r1 - r0 + 1, px, off: parts.map((p) => `${p.r0 - r0},${p.c0 - c0}`).join(";") };
}
const centre = (p: Part) => [p.r0 + p.g.length / 2, p.c0 + (p.g[0]?.length ?? 0) / 2];

function merged(q: ReturnType<typeof joined>, inst: [number, number][], strokes: number): PlacedMotif {
  const { cells, colors } = toCells(q.px, q.w, q.h);
  return { id: newMotifId(), name: KIND_VI.merged, kind: "merged", strokes, cells, colors, w: q.w, h: q.h, r: inst[0][0], c: inst[0][1], rep: "orig", gx: 0, gy: 0, inst };
}

/** Gộp các họa tiết đã tick. Cùng số bản và mọi cặp bản gần nhau lệch như nhau thì giữ nhóm ×k; còn lại gộp hết thành một. */
export function mergeMotifs(P: Project, ids: string[]): { list: PlacedMotif[]; mo: PlacedMotif; kept: number } | null {
  const L = (P.motifs ?? []).filter((x) => ids.includes(x.id));
  if (L.length < 2) return null;
  const strokes = L.reduce((a, x) => a + (x.strokes ?? 1), 0), rest = (P.motifs ?? []).filter((x) => !ids.includes(x.id));
  const parts = L.map((x) => partsOf(x, P)), k = parts[0].length;
  if (k > 1 && parts.every((p) => p.length === k)) {
    const used = parts.map(() => new Set<number>());
    const groups = parts[0].map((p0) => {
      const c0 = centre(p0);
      return [p0, ...parts.slice(1).map((ps, j) => {
        let b = -1, bd = Infinity;
        ps.forEach((p, ii) => { if (used[j + 1].has(ii)) return; const c = centre(p), d = (c[0] - c0[0]) ** 2 + (c[1] - c0[1]) ** 2; if (d < bd) { bd = d; b = ii; } });
        used[j + 1].add(b);
        return ps[b];
      })];
    });
    const qs = groups.map(joined);
    if (qs.every((q) => q.off === qs[0].off && q.w === qs[0].w && q.h === qs[0].h)) {
      const mo = merged(qs[0], qs.map((q) => [q.r0, q.c0]), strokes);
      return { list: [...rest, mo], mo, kept: k };
    }
  }
  const q = joined(parts.flat()), mo = merged(q, [[q.r0, q.c0]], strokes);
  return { list: [...rest, mo], mo, kept: 1 };
}

/** Tách: nhóm ×N thành từng bản riêng; một bản thì tách theo vùng liền bên trong. null = không tách thêm được. */
export function splitMotif(P: Project, id: string): { list: PlacedMotif[]; first: PlacedMotif; n: number } | null {
  const list = P.motifs ?? [], i = list.findIndex((x) => x.id === id), o = list[i];
  if (!o) return null;
  if (o.rep === "orig" && (o.inst?.length ?? 0) > 1) {
    const extra = o.inst!.slice(1).map((at, k) => ({ ...o, id: newMotifId(), name: `${o.name} (${k + 2})`, r: at[0], c: at[1], inst: [at] }));
    const first = { ...o, inst: [o.inst![0]] };
    return { list: [...list.slice(0, i), first, ...extra, ...list.slice(i + 1)], first, n: extra.length + 1 };
  }
  const g = renderMotif(o), h = g.length, w = g[0]?.length ?? 0, seen = new Set<number>(), cs: [number, number, number][][] = [];
  for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
    if (g[r][c] < 0 || seen.has(r * w + c)) continue;
    const q: Cell[] = [[r, c]], cc: [number, number, number][] = [];
    seen.add(r * w + c);
    while (q.length) {
      const [y, x] = q.pop()!;
      cc.push([y, x, g[y][x]]);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const yy = y + dy, xx = x + dx;
        if (yy < 0 || xx < 0 || yy >= h || xx >= w || g[yy][xx] < 0 || seen.has(yy * w + xx)) continue;
        seen.add(yy * w + xx); q.push([yy, xx]);
      }
    }
    cs.push(cc);
  }
  if (cs.length < 2) return null;
  const out = cs.map((cc, k) => {
    const r0 = Math.min(...cc.map((a) => a[0])), c0 = Math.min(...cc.map((a) => a[1]));
    const ww = Math.max(...cc.map((a) => a[1])) - c0 + 1, hh = Math.max(...cc.map((a) => a[0])) - r0 + 1;
    const { cells, colors } = toCells(cc.map(([r, c, v]) => [r - r0, c - c0, v]), ww, hh);
    const at: [number, number] = [o.r + r0, o.c + c0];
    return { ...o, id: newMotifId(), name: `${o.name} · phần ${k + 1}`, kind: "motif" as MotifKind, strokes: 1, cells, colors, w: ww, h: hh, r: at[0], c: at[1], rep: "orig" as MotifRep, inst: [at], flipX: false, flipY: false };
  });
  return { list: [...list.slice(0, i), ...out, ...list.slice(i + 1)], first: out[0], n: out.length };
}

/** Tách được không (để khóa nút): nhóm nhiều bản, hoặc một bản có từ 2 vùng liền. */
export const canSplit = (P: Project, mo: PlacedMotif) => (mo.rep === "orig" && (mo.inst?.length ?? 0) > 1) || (mo.strokes ?? 1) > 1 || !!splitMotif(P, mo.id);

/* ---------- bo gấu ---------- */

/** Vật thể có phần nằm trong bo gấu, chỗ không được vẽ hoa văn. Lặp một cột và lặp kín luôn chạy tới bo nên không báo. */
export function onHem(P: Project): string[] {
  if (P.rib !== "hem") return [];
  const top = P.H - P.ribN;
  return (P.motifs ?? []).filter((mo) => !mo.hidden && mo.rep !== "col" && mo.rep !== "fill" && placements(mo, P.W, P.H).some(([r0, c0]) =>
    renderMotif(mo).some((row, y) => r0 + y >= top && r0 + y < P.H && row.some((v, x) => v >= 0 && !!P.mask[r0 + y][c0 + x])))).map((mo) => mo.id);
}
/** Bo gấu còn hình vẽ của ảnh gốc (có hàng dùng từ 2 màu). */
export function hemDrawn(P: Project): boolean {
  if (P.rib !== "hem") return false;
  for (let r = P.H - P.ribN; r < P.H; r++) { const v = rowTop(P, P.base, r, 0); if (P.base[r].some((x, c) => P.mask[r][c] && x !== v)) return true; }
  return false;
}
/** Làm trơn bo gấu: mỗi hàng về màu chính của hàng đó, bỏ ô sửa tay màu trong bo. */
export function plainHem(P: Project, m: number[][], edits: Edit[]): { P: Project; edits: Edit[] } {
  const base = P.base.map((row, r) => { if (!isHem(P, r)) return row; const v = rowTop(P, m, r, 0); return row.map((x, c) => (P.mask[r][c] ? v : x)); });
  return { P: { ...P, base }, edits: edits.filter((e) => !isHem(P, e[0])) };
}

/* ---------- chồng lấn, gợi ý ---------- */

/** Cặp vật thể chồng lên nhau [ở dưới, ở trên] và số mũi chồng. */
export function clashes(P: Project): [string, string, number][] {
  const own = new Map<number, string>(), n = new Map<string, number>();
  for (const mo of P.motifs ?? []) {
    if (mo.hidden) continue;
    const g = renderMotif(mo), mine = new Set<number>();
    for (const [r0, c0] of placements(mo, P.W, P.H)) g.forEach((row, y) => row.forEach((v, x) => {
      const r = r0 + y, c = c0 + x;
      if (v < 0 || r < 0 || c < 0 || r >= P.H || c >= P.W || !P.mask[r][c] || isHem(P, r)) return;
      const k = r * P.W + c, o = own.get(k);
      if (o && o !== mo.id && !mine.has(k)) n.set(o + "|" + mo.id, (n.get(o + "|" + mo.id) ?? 0) + 1);
      own.set(k, mo.id); mine.add(k);
    }));
  }
  return [...n].map(([k, v]) => { const [a, b] = k.split("|"); return [a, b, v]; });
}

export type Advice = { rep: MotifRep; text: string; at?: { cx: number; cy?: number } };

/** Gợi ý cách đặt cho từng họa tiết (bộ luật, chưa gọi model). */
export function adviceFor(P: Project, mo: PlacedMotif): Advice {
  const edge = P.rib !== "hem", n = mo.rep === "orig" ? mo.inst?.length ?? 1 : 1;
  if (mo.kind === "text") return edge ? { rep: "one", text: "Chữ trên bo: đặt một lần ở giữa bo.", at: { cx: 0.5 } } : { rep: "one", text: "Chữ trên thân: đặt một lần ở ngực trái người mặc.", at: { cx: 0.68, cy: 0.3 } };
  if (mo.kind === "block") return { rep: "orig", text: "Hoa văn phủ gần cả mảnh: giữ chỗ cũ." };
  if (n >= 2 && n <= 4) return { rep: "orig", text: "Vài họa tiết giống nhau đặt đối xứng: giữ chỗ cũ. Muốn chia đều theo khổ thì chọn Lặp một hàng." };
  if (n > 4) return { rep: "orig", text: edge ? "Họa tiết đang lặp đều: giữ chỗ cũ. Muốn dày hay thưa hơn thì chọn Lặp một hàng rồi chỉnh khoảng cách." : "Họa tiết đang lặp đều: giữ chỗ cũ. Muốn dày hay thưa hơn thì chọn Lặp kín rồi chỉnh khoảng cách." };
  return { rep: "orig", text: "Họa tiết đơn: giữ chỗ cũ, hoặc kéo tới chỗ khác." };
}

/** Vị trí nhanh (tỉ lệ theo khổ mảnh). Bo chỉ đổi theo ngang. */
export const quickSpots = (P: Pick<Project, "rib">): [string, number, number][] => P.rib !== "hem"
  ? [["Giữa", 0.5, 0.5], ["Lệch trái", 0.25, 0.5], ["Lệch phải", 0.75, 0.5]]
  : [["Giữa ngực", 0.5, 0.32], ["Ngực trái (người mặc)", 0.68, 0.3], ["Giữa thân", 0.5, 0.5], ["Trên gấu", 0.5, 0.76]];

/** Đặt tâm vật thể ở (cx, cy) theo tỉ lệ khổ; thiếu cy thì giữ hàng. */
export function placeAt(P: Pick<Project, "W" | "H">, mo: PlacedMotif, cx: number, cy?: number): Pick<PlacedMotif, "r" | "c"> {
  return { c: Math.round(cx * P.W - mo.w / 2), r: cy === undefined ? mo.r : Math.round(cy * P.H - mo.h / 2) };
}

/** Đổi cách đặt; lặp (hàng, cột, kín) thì ẩn các nhóm "cắt ở mép" cùng loại vì lặp đã phủ tới mép. */
export function setRep(list: PlacedMotif[], id: string, rep: MotifRep): { list: PlacedMotif[]; hidden: number } {
  const o = list.find((x) => x.id === id);
  if (!o) return { list, hidden: 0 };
  const base = o.name.replace(EDGE_TAG, "").replace(/ \d+$/, ""), repeat = rep === "row" || rep === "col" || rep === "fill";
  let hidden = 0;
  const out = list.map((x) => {
    if (x.id === id) return { ...x, rep, inst: x.inst ?? [[x.r, x.c] as [number, number]] };
    if (repeat && x.name.startsWith(base + EDGE_TAG) && !x.hidden) { hidden++; return { ...x, hidden: true }; }
    return x;
  });
  return { list: out, hidden };
}
