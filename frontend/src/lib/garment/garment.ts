/* Từ cái áo (vector, cm) ra hoa văn trên lưới mũi của từng mảnh. Hoa văn ra dạng PlacedMotif của Studio và được vẽ bằng
   chính hàm eachCell của Studio, nên lưới nhìn thấy trên áo 3D và lưới mở ở Studio là một. */
import { denoise, findSmallClusters } from "@/lib/knit/engine";
import { handCells } from "@/lib/knit/handwork";
import { eachCell, renderMotif } from "@/lib/knit/motif";
import { neckCuts, type NeckCut } from "@/lib/knit/neckCut";
import { maskOf } from "@/lib/knit/pieceShape";
import { SEAM } from "@/lib/knit/seam";
import type { PlacedMotif, Project } from "@/lib/knit/types";
import type { ShapePieceOut } from "@/lib/api";
import { lowOf, topOf, trimOn, type PieceSet } from "./pieces";
import type { Garment, Item, PieceKey, Pt, VecLayer, VecMotif } from "./types";

const star = (n: number, R: number, r: number) => Array.from({ length: n * 2 }, (_, i): Pt => { const a = (i * Math.PI) / n - Math.PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
const mk = (id: string, name: string, loops: Pt[][]): VecMotif => { const q = loops.flat(), f = (j: 0 | 1) => Math.max(...q.map((v) => Math.abs(v[j]))) * 2; return { id, name, w: f(0), h: f(1), layers: [{ color: "#efe6d2", loops }] }; };
/** Hình vẽ theo ô vuông như sơ đồ đan: # là có nét. */
const px = (id: string, name: string, cm: number, rows: string[]): VecMotif => ({ id, name, w: rows[0].length * cm, h: rows.length * cm, layers: [{ color: "#efe6d2", loops: [] }], rows: rows.map((r) => r.replace(/./g, (c) => (c === "#" ? "1" : "0"))) });
const SNOW = [".....#.....", ".#..###..#.", "..#..#..#..", "...#.#.#...", ".#..###..#.", "###########"];
/** Khoảng hở mặc định khi lặp vòng (cm); hình chạy liền thì sát hoặc chồng mép để không đứt ở đường may. */
export const GAP: Record<string, number> = { zigzag: 0, soc: -.8 };
export const BUILTIN: VecMotif[] = [
  mk("tram", "Quả trám", [[[0, -2.2], [1.9, 0], [0, 2.2], [-1.9, 0]], [[0, -1], [.85, 0], [0, 1], [-.85, 0]]]),
  mk("sao", "Sao tám cánh", [star(8, 2.4, 1.15), star(4, .8, .8)]),
  mk("thong", "Cây thông", [[[0, -2.8], [1.1, -1.3], [.6, -1.3], [1.6, .2], [.9, .2], [2.1, 1.9], [.4, 1.9], [.4, 2.8], [-.4, 2.8], [-.4, 1.9], [-2.1, 1.9], [-.9, .2], [-1.6, .2], [-.6, -1.3], [-1.1, -1.3]]]),
  mk("tim", "Trái tim", [Array.from({ length: 72 }, (_, i): Pt => { const t = ((i + .5) / 72) * 6.2832; return [2.08 * Math.sin(t) ** 3, -.13 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) - .3]; })]),
  px("tuyet", "Bông tuyết", .43, [...SNOW, ...SNOW.slice(0, 5).reverse()]),
  px("tuanloc", "Tuần lộc", .43, ["#.#.#........", "#.#.#........", ".###.........", "..##.........", "####.........", "####.........", "..###......#.", "..##########.", "..#########..", "..#########..", "..##.....##..", "..##.....##..", "..#.......#..", "..#.......#.."]),
  mk("zigzag", "Zíc zắc", [[[-1.6, .4], [0, -1.1], [1.6, .4], [1.6, 1.1], [0, -.4], [-1.6, 1.1]]]),
  mk("soc", "Kẻ sọc", [[[-2, -.7], [2, -.7], [2, .7], [-2, .7]]]),
];
export const YARNS: [string, string][] = [["#8e2430", "Đỏ mận"], ["#c4372f", "Đỏ tươi"], ["#d98a2b", "Vàng nghệ"], ["#efe6d2", "Kem"], ["#b9ab95", "Be"], ["#6d4a36", "Nâu"], ["#2f5d46", "Xanh thông"], ["#7f9a86", "Xanh xám"], ["#27406b", "Xanh chàm"], ["#7ba0c4", "Xanh trời"], ["#d9a3a6", "Hồng phấn"], ["#8b8d92", "Ghi"], ["#2b2523", "Đen nâu"]];

let seq = 0;
export const newId = (p: string) => p + Date.now().toString(36) + (seq++).toString(36);
export const motifOf = (g: Pick<Garment, "lib">, src: string): VecMotif | undefined => g.lib[src] ?? BUILTIN.find((m) => m.id === src);
export const newItem = (src: string, o: Partial<Item> = {}): Item => ({ id: newId("i"), src, mode: "one", piece: "front", x: 0, y: 25, scale: 1, gap: GAP[src] ?? 1.1, grow: true, colors: [], ...o });
export const freshGarment = (): Garment => ({
  seam: SEAM,
  v: 1, id: newId("ao"), name: "Áo 3D", size: "M", sex: "nu", body: "M", gauge: "12G", ground: "#8e2430", lib: {},
  items: [newItem("sao", { mode: "band", y: 14, scale: 1.1 }), newItem("tram", { mode: "band", y: 20, scale: .6, gap: .3 })],
});

/* ---------- vector → mũi ---------- */
const SUB = 4;
/** Phủ hoa văn vector lên khung w×h mũi (tâm trùng tâm). 0 = trong suốt, k = lớp k. `wrong`: phần nét bị sai, theo số mũi. */
export function rasterize(m: VecMotif, w: number, h: number, scale: number, npc: number, rpc: number) {
  const cells = Array.from({ length: h }, () => new Array<number>(w).fill(0)), cov = m.layers.map(() => new Uint8Array(w)), full = SUB * SUB;
  let wrong = 0, area = 0;
  for (let r = 0; r < h; r++) {
    cov.forEach((a) => a.fill(0));
    m.layers.forEach((ly, li) => {
      for (let s = 0; s < SUB; s++) {
        const y = (r + (s + .5) / SUB - h / 2) / rpc / scale, xs: number[] = [];
        for (const p of ly.loops) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
          const a = p[j], b = p[i];
          if (a[1] > y !== b[1] > y) xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
        }
        xs.sort((a, b) => a - b);
        const q = (x: number) => Math.min(w * SUB, Math.max(0, Math.ceil((x * scale * npc + w / 2) * SUB - .5)));
        for (let i = 0; i + 1 < xs.length; i += 2) for (let k = q(xs[i]), e = q(xs[i + 1]); k < e; k++) cov[li][(k / SUB) | 0]++;
      }
    });
    for (let c = 0; c < w; c++) {
      let sum = 0, best = -1, bv = 0;
      cov.forEach((a, i) => { sum += a[c]; if (a[c] > bv) { bv = a[c]; best = i; } });
      if (!sum) continue;
      area += sum / full;
      if (sum >= full / 2) { cells[r][c] = best + 1; wrong += (full - Math.min(full, bv)) / full; } else wrong += sum / full;
    }
  }
  return { cells, wrong, area };
}

export const packRows = (cells: number[][]) => cells.map((r) => r.map((v) => v.toString(36)).join(""));
export const unpackRows = (rows: string[]) => rows.map((r) => Array.from(r, (c) => parseInt(c, 36)));

/** Hoa văn đọc từ ảnh thành hình dệt được: bỏ đốm dưới `min` mũi, nét dọc mảnh một mũi thì thêm cho đủ hai mũi. Trả số ô đã đổi. */
export function knittable(cells: number[][], min: number) {
  const H = cells.length, W = cells[0].length, was = cells.map((r) => r.slice()), specks = findSmallClusters(cells, W, H, min).filter((s) => s.color > 0).length;
  denoise(cells, W, H, min);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const v = cells[r][c];
    if (!v || cells[r][c - 1] === v || cells[r][c + 1] === v) continue;
    const free = [c + 1, c - 1].filter((q) => cells[r][q] === 0), side = free.find((q) => cells[r - 1]?.[q] === v) ?? free[0];
    if (side !== undefined) cells[r][side] = v;
  }
  let changed = 0;
  cells.forEach((row, r) => row.forEach((v, c) => { if (v !== was[r][c]) changed++; }));
  return { specks, changed };
}

const drawn = new WeakMap<VecMotif, Map<string, { cells: number[][]; err: number; specks: number }>>();
const SPECK = 3; // đốm nhỏ hơn 3 mũi trong ảnh coi là nhiễu
/** Hoa văn ở một cỡ và một mật độ: lưới lớp màu, và phần nét sai so với bản vector (0–1). `min`: cụm nhỏ nhất dệt được của cỡ kim. */
export function cellsAt(m: VecMotif, scale: number, npc: number, rpc: number, min = 1) {
  const w = Math.max(1, Math.round(m.w * scale * npc)), h = Math.max(1, Math.round(m.h * scale * rpc)), key = `${w}x${h}x${scale.toFixed(4)}x${min}`;
  let by = drawn.get(m);
  if (!by) drawn.set(m, (by = new Map()));
  let hit = by.get(key);
  if (!hit) {
    if (m.rows) {
      const cells = unpackRows(m.rows), mo: PlacedMotif = { id: "", name: "", cells, colors: Array.from({ length: m.layers.length + 1 }, (_, i) => i), w, h, r: 0, c: 0, rep: "one", gx: 0, gy: 0 };
      hit = { cells: cells.length === h && cells[0].length === w ? cells : renderMotif(mo).map((r) => r.map((v) => Math.max(0, v))), err: 0, specks: 0 };
    } else {
      const e = rasterize(m, w, h, scale, npc, rpc), k = m.kind === "photo" ? knittable(e.cells, Math.max(min, SPECK)) : { specks: 0, changed: 0 };
      hit = { cells: e.cells, err: e.area ? (e.wrong + k.changed) / e.area : 0, specks: k.specks };
    }
    if (by.size > 80) by.clear();
    by.set(key, hit);
  }
  return hit;
}

const ROUGH = .3; // sai nét quá 30% thì hình khó nhận ra (số tạm)
/** Hoa văn từ ảnh có đủ lớn cho cỡ kim này không; `need` = cỡ phóng nhỏ nhất để đủ nét (thiếu = phóng 3 lần vẫn chưa đủ). */
export function fitOf(m: VecMotif, scale: number, set: Pick<PieceSet, "npc" | "rpc" | "min">) {
  const { err, specks } = cellsAt(m, scale, set.npc, set.rpc, set.min);
  if (err <= ROUGH) return { ok: true as const, err, specks };
  let need: number | undefined;
  for (let i = Math.floor(scale * 20) + 1; i <= scale * 60 && !need; i++) if (cellsAt(m, i / 20, set.npc, set.rpc, set.min).err <= ROUGH) need = i / 20;
  return { ok: false as const, err, specks, need };
}

/* ---------- đặt lên mảnh ---------- */
export const wales = (o: ShapePieceOut, s: Pick<PieceSet, "npc">) => o.widest / s.npc;
/** Tỉ lệ vị trí theo size so với size gốc, và cỡ phóng của hoa văn. */
export function ratios(set: PieceSet, piece: PieceKey, grow: boolean) {
  const { m, base } = set, x = m.chest_width / base.chest_width;
  const y = piece === "sleeve" ? (m.sleeve_length + m.cap_height) / (base.sleeve_length + base.cap_height) : m.body_length / base.body_length;
  return { x, y, k: grow ? Math.min(1.15, Math.max(.9, x)) : 1 };
}

/** Tâm (cm từ mép trái, từ hàng trên cùng) của mọi bản trên một mảnh. */
export function centers(it: Item, m: VecMotif, piece: PieceKey, set: PieceSet): { at: Pt[]; scale: number } {
  const W = wales(set.out[piece], set), top = topOf(set, piece); // cm trên mảnh đem dệt, kể cả phần chừa đường may
  if (it.mode === "band") { // chạy vòng: giữ cỡ hoa văn, đổi số lần lặp để khớp ở đường may
    if (it.off?.includes(piece)) return { at: [], scale: it.scale };
    const sleeve = piece === "sleeve", fin = set.out[sleeve ? piece : "front"].finished, full = fin ? fin.w / set.npc : sleeve ? W : wales(set.out.front, set), x0 = (fin?.dx ?? 0) / set.npc;
    const cy = top + (sleeve ? set.m.cap_height : set.m.armhole_depth) + it.y, over = fin && it.gap <= 0 ? 1 : 0; // hình chạy liền thì vẽ cả vào phần chừa, may ăn ít hơn dự tính cũng không hở
    const n = Math.max(1, Math.round(full / (m.w * it.scale + it.gap))), pitch = full / n, at: Pt[] = [];
    if (sleeve) { const k = Math.ceil(n / 2) + 1; for (let i = -k; i <= k; i++) at.push([W / 2 + i * pitch, cy]); } else for (let i = -over; i < n + over; i++) at.push([x0 + (i + .5) * pitch, cy]);
    return { at, scale: it.scale };
  }
  if (it.piece !== piece) return { at: [], scale: it.scale };
  const q = ratios(set, piece, it.grow), x = W / 2 + it.x * q.x, y = top + it.y * q.y;
  return { at: (it.inst ?? [[0, 0]]).map(([dx, dy]): Pt => [x + dx * q.x, y + dy * q.y]), scale: it.scale * q.k };
}

/** Độ cao (cm dưới nách) còn trống cho một vòng hoa văn mới, để hình mới không đè hình đang có. */
export function freeBand(g: Garment, m: VecMotif, scale: number, set: PieceSet): number {
  const o = set.out.front, hits = motifsOf(g, "front", set).hits, half = (m.h * scale) / 2, top = topOf(set, "front"), end = (o.total_rows - o.hem_rows - lowOf(set, "front")) / set.rpc - top - set.m.armhole_depth - half - .5;
  for (let y = 4; y <= end; y++) if (hits.every((h) => Math.abs(h.y - top - set.m.armhole_depth - y) > h.h / 2 + half + .6)) return y;
  return 4;
}

export interface Hit { id: string; x: number; y: number; w: number; h: number }
export interface Motifs { pal: string[]; motifs: PlacedMotif[]; hits: Hit[] }
const masks = new WeakMap<ShapePieceOut, boolean[][]>();
export const maskFor = (o: ShapePieceOut) => { let m = masks.get(o); if (!m) masks.set(o, (m = maskOf(o))); return m; };

/** Hoa văn của một mảnh dưới dạng vật thể Studio. pal[0] là màu nền. */
export function motifsOf(g: Garment, piece: PieceKey, set: PieceSet): Motifs {
  const o = set.out[piece], W = o.widest, H = o.total_rows, pal = [g.ground], motifs: PlacedMotif[] = [], hits: Hit[] = [];
  const slot = (c: string) => { if (!c) return 0; let i = pal.indexOf(c); if (i < 0) i = pal.push(c) - 1; return i; };
  for (const it of g.items) {
    const m = motifOf(g, it.src);
    if (!m) continue;
    const { at, scale } = centers(it, m, piece, set);
    if (!at.length) continue;
    const { cells } = cellsAt(m, scale, set.npc, set.rpc, set.min), h = cells.length, w = cells[0].length;
    const inst = at.map(([x, y]): [number, number] => [Math.round(y * set.rpc - h / 2), Math.round(x * set.npc - w / 2)]).filter(([r, c]) => r < H && r + h > 0 && c < W && c + w > 0);
    if (!inst.length) continue;
    const base = { id: it.id, name: m.name, cells, colors: [0, ...m.layers.map((l, i) => slot(it.colors[i] ?? l.color))], w, h, r: inst[0][0], c: inst[0][1], gx: 0, gy: 0 };
    motifs.push(inst.length > 1 ? { ...base, rep: "orig", inst } : { ...base, rep: "one" });
    for (const [r, c] of inst) hits.push({ id: it.id, x: (c + w / 2) / set.npc, y: (r + h / 2) / set.rpc, w: w / set.npc, h: h / set.rpc });
  }
  return { pal, motifs, hits };
}

/** Lưới màu của một mảnh, hàng 0 trên cùng; 255 = ngoài mảnh. */
export interface Grid { W: number; H: number; g: Uint8Array; pal: string[]; hits: Hit[]; hem: number }
export function paintMotifs(o: ShapePieceOut, list: PlacedMotif[]): Uint8Array {
  const W = o.widest, H = o.total_rows, mask = maskFor(o), g = new Uint8Array(W * H).fill(255);
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (mask[r][c]) g[r * W + c] = 0;
  const P: Pick<Project, "W" | "H" | "mask" | "rib" | "ribN"> = { W, H, mask, rib: "hem", ribN: o.hem_rows };
  for (const mo of list) eachCell(mo, P, (r, c, v) => { g[r * W + c] = v; });
  return g;
}
export function compose(g: Garment, piece: PieceKey, set: PieceSet): Grid {
  const o = set.out[piece], { pal, motifs, hits } = motifsOf(g, piece, set);
  return { W: o.widest, H: o.total_rows, g: paintMotifs(o, motifs), pal, hits, hem: o.hem_rows };
}

/** Lưới của mảnh lúc mặc trên người (pieces.ts, wornRows): bỏ hàng khuất ở mép dưới, nối bo rời một màu. Chỉ để vẽ áo 3D. */
export function wornGrid<T extends Pick<Grid, "W" | "H" | "g" | "hem"> & { st?: number[][] | null }>(gr: T, set: PieceSet, piece: PieceKey): T {
  const low = lowOf(set, piece), rib = set.bands?.[trimOn(piece)]?.h ?? 0, keep = gr.H - low;
  if (!low && !rib) return gr;
  const g = new Uint8Array((keep + rib) * gr.W), edge = gr.g.subarray((keep - 1) * gr.W, keep * gr.W);
  g.set(gr.g.subarray(0, keep * gr.W));
  for (let r = keep; r < keep + rib; r++) edge.forEach((v, c) => { if (v === 255) g[r * gr.W + c] = 255; });
  return { ...gr, H: keep + rib, g, hem: rib || gr.hem, ...(gr.st && { st: gr.st.slice(0, keep) }) };
}

/** Hình trên thân trước, thân sau bị đường cổ cắt mất một phần. */
export function neckLoss(g: Garment, set: PieceSet): (NeckCut & { piece: PieceKey })[] {
  const rings = g.items.filter((i) => i.mode === "band").map((i) => i.id);
  return (["front", "back"] as const).flatMap((piece) => {
    const o = set.out[piece], H = o.total_rows;
    return neckCuts({ W: o.widest, H, rib: "hem", ribN: o.hem_rows, neck: o.neck_line.map(([r, a, b]) => [H - 1 - r, a, b]), motifs: motifsOf(g, piece, set).motifs, gap: Math.round(set.rpc), ground: 0, rings }).map((c) => ({ ...c, piece }));
  });
}
/** Dời các hình đó xuống dưới cổ; hình cao hơn chỗ còn trống thì để nguyên. */
export function dropBelowNeck(g: Garment, set: PieceSet): Garment {
  const by = new Map(neckLoss(g, set).filter((c) => c.down).map((c) => [c.id, c]));
  return by.size ? { ...g, items: g.items.map((i) => { const c = by.get(i.id); return c ? { ...i, y: i.y + c.down / set.rpc / ratios(set, c.piece, i.grow).y } : i; }) } : g;
}

/** Sợi dài mặt sau quá ngưỡng, số mũi bắt sợi cần chèn (cùng cách tính với autoTuck của Studio), màu nhiều nhất trong một hàng. */
export function floats(gr: Grid, fl: number) {
  let long = 0, tucks = 0, colors = 1;
  for (let r = 0; r < gr.H; r++) {
    const last = new Map<number, number>();
    let hole = -1;
    for (let c = 0; c < gr.W; c++) {
      const v = gr.g[r * gr.W + c];
      if (v === 255) { hole = c; continue; }
      const p = last.get(v), L = p === undefined || p < hole ? 0 : c - p - 1;
      if (L > fl) { long++; tucks += Math.ceil((L - fl) / (fl + 1)); }
      last.set(v, c);
    }
    colors = Math.max(colors, last.size);
  }
  return { long, tucks, colors };
}

/** Khóa ngắn của lưới màu, để biết mảnh có đổi hay không. */
export function gridKey(g: ArrayLike<number>, W: number) {
  let h = 2166136261;
  for (let i = 0; i < g.length; i++) h = Math.imul(h ^ g[i], 16777619);
  return `${W}.${g.length}.${(h >>> 0).toString(36)}`;
}

/** Số mũi sửa tay ở Studio còn cất trong áo nhưng không khớp lưới `grid` (gridKey) của mảnh, nên không được dùng. */
export const strayHand = (g: Garment, piece: PieceKey, grid: string): number => { const s = g.stitch?.[piece]; return s && s.key !== grid ? handCells([], s.sedits).size : 0; };

export type { VecLayer };
