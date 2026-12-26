/* Engine tất định chạy trên trình duyệt cho xem trước tức thì: dựng lưới mũi, khử chấm lẻ, kiểm float,
   chèn mũi bắt sợi. Ảnh (tải lên, Image AI, vùng tách, biến tấu) do máy chủ tách màu (photoGrid.ts);
   ở đây chỉ tách màu cho hình tự vẽ từ mô tả (drawDesign).
   Không có AI ở đây: cùng đầu vào luôn cho cùng kết quả. */
import { NAMED, pieceOf } from "./constants";
import { drawDesign } from "./design";
import { eachCell, fillFromBlock, onceFromBlock } from "./motif";
import { pinOf } from "./pins";
import type { DesignSpec, Edit, GaugeInfo, GridResult, PieceShape, Project, RGB, Settings } from "./types";

export const hex2 = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const rgb2hex = (a: number[]) => "#" + a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
export function colorName(rgb: number[]) {
  let b = NAMED[0], bd = 1e9;
  for (const n of NAMED) { const d = d2(rgb, hex2(n[1])); if (d < bd) { bd = d; b = n; } }
  return b[0];
}
/** Tên để hiện trên màn, đọc theo màu: mẫu lưu trước có thể mang tên đặt sai (xanh bạc hà ghi "Be"). Gói xuất vẫn dùng tên đã lưu. */
export const yarnLabels = (pal: string[]) => pal.map((h) => colorName(hex2(h)));
export const isTuck = (v: number) => v === 11 || v === 12;
/** Mã chỉ dệt giường trước, chỉ dệt giường sau: chỉ các kim này mới chèn mũi bắt sợi được. */
const onFront = (v: number) => v === 1 || v === 51, onBack = (v: number) => v === 2 || v === 52;
/** Mũi bắt sợi đúng giường với vòng của kim (AG-023): 11 trên mã 1, 51; 12 trên mã 2, 52. 0 = kim không có vòng đơn. */
export const tuckOn = (loop: number) => (onFront(loop) ? 11 : onBack(loop) ? 12 : 0);

export function mk(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/** u: trái→phải 0..1, v: dưới→trên 0..1 */
export function insideShape(shape: string, u: number, v: number) {
  const d = Math.abs(u - 0.5);
  if (shape === "rect") return true;
  if (v > 1 - 0.05 * (d / 0.5)) return false; // vai xuôi
  if (shape === "round" && (d / 0.17) ** 2 + ((v - 1) / 0.09) ** 2 < 1) return false;
  if (shape === "u" && (d / 0.19) ** 2 + ((v - 1) / 0.27) ** 2 < 1) return false;
  if (shape === "v" && d < 0.17 && v > 1 - 0.32 * (1 - d / 0.17)) return false;
  if (shape === "vest") {
    if ((d / 0.17) ** 2 + ((v - 1) / 0.11) ** 2 < 1) return false;
    if (v > 0.6) { const cut = 0.1 * Math.min(1, Math.sqrt((v - 0.6) / 0.12)); if (d > 0.5 - cut) return false; }
  }
  return true;
}

export function gridSize(G: GaugeInfo, wcm: number, hcm: number) {
  return { W: Math.max(8, Math.round(wcm * G.npc)), H: Math.max(6, Math.round(hcm * G.rpc)) };
}

export const isRibRow = (P: Pick<Project, "rib" | "ribN" | "H">, r: number) =>
  P.rib === "full" || (P.rib === "hem" ? r >= P.H - P.ribN : r < 2 || r >= P.H - 2);
/** Hàng bo không đặt hoa văn. Bo rời thì cả dải là chỗ đặt hoa văn. */
export const isTrimRow = (P: Pick<Project, "rib" | "ribN" | "H">, r: number) => P.rib !== "full" && isRibRow(P, r);

export function stitchBase(P: Pick<Project, "rib" | "ribN" | "H" | "W" | "mask">) {
  const out: number[][] = [];
  for (let r = 0; r < P.H; r++) {
    const row: number[] = [];
    for (let c = 0; c < P.W; c++) row.push(P.mask[r][c] ? (isRibRow(P, r) ? (c % 2 ? 2 : 1) : 1) : 0);
    out.push(row);
  }
  return out;
}

const RIB_JOIN = 4; // hàng một màu kẹp giữa hai phần hình ít hơn số này thì dệt trơn luôn

/** Lớp mũi gốc theo hoa văn đang có. Bo rời dệt 1×1 cả dải; quanh hình nhiều màu thì dệt trơn mặt phải, vì sợi chạy sau kim giường sau sẽ lộ ra mặt phải.
 *  `plain` = số mũi dệt trơn. */
export function baseStitches(P: Pick<Project, "rib" | "W" | "H" | "mask" | "sbase">, m: number[][]): { S: number[][]; plain: number } {
  if (P.rib !== "full") return { S: P.sbase, plain: 0 };
  const span = m.map((row): [number, number] | null => {
    const n = new Map<number, number>();
    for (const v of row) if (v >= 0) n.set(v, (n.get(v) ?? 0) + 1);
    if (n.size < 2) return null;
    const ground = [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0];
    let a = P.W, b = -1;
    row.forEach((v, c) => { if (v >= 0 && v !== ground) { a = Math.min(a, c); b = c; } });
    return [Math.max(0, a - 1), Math.min(P.W - 1, b + 1)];
  });
  const S = P.sbase.slice();
  let plain = 0;
  for (let r = 0; r < P.H; r++) {
    if (!span[r]) continue;
    let end = r, [a, b] = span[r]!;
    for (let q = r + 1; q < P.H && q - end <= RIB_JOIN; q++) { const s = span[q]; if (s) { end = q; a = Math.min(a, s[0]); b = Math.max(b, s[1]); } }
    for (; r <= end; r++) S[r] = S[r].map((v, c) => { if (!v || c < a || c > b) return v; plain++; return 1; });
  }
  return { S, plain };
}

export type Source =
  /** aspect: rộng/cao thật (cm/cm) khi điểm ảnh của nguồn không vuông, ví dụ mẫu thư viện vẽ 1 điểm mỗi mũi. */
  | { kind: "image"; img: CanvasImageSource & { width: number; height: number }; label: string; aspect?: number }
  | { kind: "design"; spec: DesignSpec; label: string };

export interface BuildInput {
  name: string; customer: string; gauge: GaugeInfo; piece: string; wcm: number; hcm: number; src: Source;
  maxColors: number; productName?: string;
  /** Hình mảnh đã tính từ số đo; thiếu (mất kết nối) thì dùng hình gần đúng theo loại mảnh. */
  frame?: Pick<Project, "W" | "H" | "mask" | "ribN" | "inside">; shape?: PieceShape;
}

/** Lưới màu của mảnh: base là chỉ số trong pal, ô ngoài mảnh = 0. */
export interface ColorGrid { base: number[][]; pal: RGB[] }

/** Cỡ lưới và hình mảnh sẽ dựng: hình tính từ số đo nếu có, không thì hình gần đúng theo loại mảnh. */
export function pieceFrame(o: Pick<BuildInput, "gauge" | "piece" | "wcm" | "hcm" | "frame">): Pick<Project, "W" | "H" | "mask"> {
  if (o.frame) return o.frame;
  const { W, H } = gridSize(o.gauge, o.wcm, o.hcm), shape = pieceOf(o.piece).shape;
  return { W, H, mask: Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => insideShape(shape, (c + 0.5) / W, (H - 1 - r) / (H - 1)))) };
}

/** Dựng dự án. Nguồn ảnh cần `colors` do máy chủ tách (photoGrid.ts); hình AI vẽ thì tách màu ngay trên trình duyệt. */
export function buildProject(o: BuildInput, colors?: ColorGrid): Project {
  const G = o.gauge, pc = pieceOf(o.piece), { W, H, mask } = pieceFrame(o);
  const q = { ...(colors ?? designColors(o, W, H, mask)) };
  const ribN = o.frame ? o.frame.ribN : pc.rib === "hem" ? Math.round(4 * G.rpc) : pc.rib === "full" ? H : 2;
  const base = { rib: pc.rib, ribN, H, W, mask };
  // Hình dừng ở mép bo gấu như hoa văn đặt tay: bo 1×1 có kim giường sau, sợi bỏ qua ở đó lộ ra mặt phải
  if (pc.rib === "hem" && ribN < H) q.base = q.base.map((row, r) => (r >= H - ribN ? plainRow(row, mask[r], o.src.kind === "image") : row));
  const blk = o.src.kind === "design" ? o.src.spec.block : null;
  return {
    name: o.name, customer: o.customer, gauge: G.id, piece: pc.id, wcm: o.wcm, hcm: o.hcm, W, H,
    base: q.base, rgb: q.pal, pal: q.pal.map(rgb2hex), names: q.pal.map(colorName), mask,
    sbase: stitchBase(base), rib: pc.rib, ribN, inside: mask.flat().filter(Boolean).length,
    origin: o.src.label, motif: o.src.kind === "design" && !o.src.spec.plain ? o.src.spec.motif : undefined,
    motifs: blk ? [blk.once ? onceFromBlock(blk, base, q.pal.length) : fillFromBlock(blk, W, q.pal.length)] : [], shape: o.shape, pins: pinOf(G),
  };
}

/** Hàng một màu (sọc ngang) giữ nguyên; hàng có hình về màu nền, là màu số 0 vì bảng màu xếp theo số mũi. `own`: về màu nhiều mũi nhất
 *  của chính hàng đó, để bo khác màu thân trên ảnh vẫn giữ màu. */
function plainRow(row: number[], inside: boolean[], own: boolean): number[] {
  const n = new Map<number, number>();
  row.forEach((v, c) => { if (inside[c]) n.set(v, (n.get(v) ?? 0) + 1); });
  if (n.size < 2) return row;
  const v = own ? [...n].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0][0] : 0;
  return row.map(() => v);
}

function designColors(o: BuildInput, W: number, H: number, mask: boolean[][]): ColorGrid {
  if (o.src.kind !== "design") throw new Error("Nguồn ảnh phải qua máy chủ tách màu trước");
  // Khối kho: nền trơn + hoa văn rải kín còn chỉnh được, không qua giảm màu (lưới khối đã là chỉ số màu sợi)
  const blk = o.src.spec.block;
  if (blk) return blockBase(blk.cells, W, H, o.src.spec.pal, o.maxColors);
  if (o.src.spec.plain) return { base: Array.from({ length: H }, () => new Array<number>(W).fill(0)), pal: o.src.spec.pal.map(hex2) as RGB[] };
  const cw = Math.max(W * 3, Math.min(1200, Math.round(o.wcm * 22)));
  const ch = Math.max(H * 3, Math.round((cw * o.hcm) / o.wcm));
  const src = mk(cw, ch);
  drawDesign(src, { ...o.src.spec, wcm: o.wcm });

  // resample: hạ dần ½ về lưới 3× rồi bỏ phiếu đa số mỗi ô, tránh màu lai ở mép
  const F = 3;
  let cur = src;
  while (cur.width / 2 > W * F * 2 && cur.height / 2 > H * F * 2) {
    const n = mk(cur.width / 2, cur.height / 2), nx = n.getContext("2d")!;
    nx.imageSmoothingQuality = "high"; nx.drawImage(cur, 0, 0, n.width, n.height); cur = n;
  }
  const sm = mk(W * F, H * F), smx = sm.getContext("2d", { willReadFrequently: true })!;
  smx.imageSmoothingQuality = "high"; smx.drawImage(cur, 0, 0, W * F, H * F);
  const data = smx.getImageData(0, 0, W * F, H * F).data;
  return quantize(data, W, H, F, mask, Math.min(o.maxColors, new Set(o.src.spec.pal).size));
}

/** Nền trơn cho mẫu dựng từ khối kho; bảng màu cắt về số màu khối dùng, tối đa K màu. */
export function blockBase(cells: number[][], W: number, H: number, pal: string[], K: number) {
  const n = Math.max(2, Math.min(K, pal.length, 1 + Math.max(0, ...cells.flat())));
  return { base: Array.from({ length: H }, () => new Array<number>(W).fill(0)), pal: pal.slice(0, n).map(hex2) as RGB[] };
}

export function quantize(data: Uint8ClampedArray, W: number, H: number, F: number, mask: boolean[][], K: number) {
  const WW = W * F, px: number[] = [];
  for (let y = 0; y < H * F; y++) {
    const r = Math.floor(y / F);
    for (let x = 0; x < WW; x++) if (mask[r][Math.floor(x / F)]) px.push((y * WW + x) * 4);
  }
  const get = (i: number): RGB => [data[i], data[i + 1], data[i + 2]];
  const step = Math.max(1, Math.floor(px.length / 6000)), sample: RGB[] = [];
  for (let j = 0; j < px.length; j += step) sample.push(get(px[j]));
  // khởi tạo: chỉ chọn trong các nhóm màu đủ đông (bỏ màu lai ở mép), xa nhau nhất
  const buck: Record<number, { n: number; s: number[] }> = {};
  for (const p of sample) {
    const k = (p[0] >> 4) * 256 + (p[1] >> 4) * 16 + (p[2] >> 4);
    const b = buck[k] || (buck[k] = { n: 0, s: [0, 0, 0] });
    b.n++; b.s[0] += p[0]; b.s[1] += p[1]; b.s[2] += p[2];
  }
  const minN = Math.max(3, sample.length * 0.006);
  let cand = Object.values(buck).filter((b) => b.n >= minN).map((b) => ({ n: b.n, c: b.s.map((v) => v / b.n) }));
  if (!cand.length) cand = [{ n: 1, c: sample[0] ? [...sample[0]] : [255, 255, 255] }];
  cand.sort((a, b) => b.n - a.n);
  let C: number[][] = [cand[0].c.slice()];
  while (C.length < K) {
    let far: number[] | null = null, fd = -1;
    for (const o of cand) {
      let m = 1e9;
      for (const c of C) { const d = d2(o.c, c); if (d < m) m = d; }
      const sc = m * Math.sqrt(o.n);
      if (m > 1600 && sc > fd) { fd = sc; far = o.c; }
    }
    if (!far) break;
    C.push(far.slice());
  }
  const near = (p: number[]) => {
    let bi = 0, bd = 1e9;
    for (let j = 0; j < C.length; j++) { const d = d2(p, C[j]); if (d < bd) { bd = d; bi = j; } }
    return bi;
  };
  for (let it = 0; it < 8; it++) {
    const sum = C.map(() => [0, 0, 0, 0]);
    for (const p of sample) { const s = sum[near(p)]; s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; }
    C = C.map((c, j) => (sum[j][3] ? [sum[j][0] / sum[j][3], sum[j][1] / sum[j][3], sum[j][2] / sum[j][3]] : c));
  }
  // mỗi ô lưới lấy màu chiếm đa số trong F×F điểm ảnh
  const lab: number[][] = [], cnt = C.map(() => 0);
  for (let r = 0; r < H; r++) {
    const row: number[] = [];
    for (let c = 0; c < W; c++) {
      if (!mask[r][c]) { row.push(-1); continue; }
      const v = C.map(() => 0);
      for (let dy = 0; dy < F; dy++) for (let dx = 0; dx < F; dx++) {
        const i = ((r * F + dy) * WW + (c * F + dx)) * 4;
        v[near([data[i], data[i + 1], data[i + 2]])]++;
      }
      let b = 0;
      for (let j = 1; j < v.length; j++) if (v[j] > v[b]) b = j;
      row.push(b); cnt[b]++;
    }
    lab.push(row);
  }
  const order = C.map((_, j) => j).filter((j) => cnt[j] > 0).sort((a, b) => cnt[b] - cnt[a]);
  const remap: Record<number, number> = {};
  order.forEach((j, k) => (remap[j] = k));
  return {
    base: lab.map((row) => row.map((l) => (l < 0 ? 0 : remap[l]))),
    pal: order.map((j) => C[j].map(Math.round) as RGB),
  };
}

export function mergeMap(rgb: RGB[], k: number) {
  return rgb.map((c, i) => {
    if (i < k) return i;
    let b = 0, bd = 1e9;
    for (let j = 0; j < k; j++) { const d = d2(c, rgb[j]); if (d < bd) { bd = d; b = j; } }
    return b;
  });
}

export interface SmallCluster { color: number; size: number; row: number; needle: number; cells: [number, number][] }

const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

/** Port of backend/engine/denoise.find_small_clusters (Python is the source of truth, AG-011):
 * same-colour 4-connected clusters with fewer than `minSize` stitches. Colours ascending, then clusters
 * in raster order of their first stitch; (row, needle) is that first stitch. Cells < 0 (outside the piece) are skipped. */
export function findSmallClusters(m: number[][], W: number, H: number, minSize: number): SmallCluster[] {
  const seen = m.map((r) => r.map(() => false));
  const found: SmallCluster[] = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (seen[r][c] || m[r][c] < 0) continue;
    const col = m[r][c], stack: [number, number][] = [[r, c]], cells: [number, number][] = [];
    seen[r][c] = true;
    while (stack.length) {
      const p = stack.pop()!; cells.push(p);
      for (const d of D4) {
        const a = p[0] + d[0], b = p[1] + d[1];
        if (a >= 0 && a < H && b >= 0 && b < W && !seen[a][b] && m[a][b] === col) { seen[a][b] = true; stack.push([a, b]); }
      }
    }
    if (cells.length < minSize) found.push({ color: col, size: cells.length, row: r, needle: c, cells });
  }
  // Raster scan already orders clusters by first stitch; stable sort groups them by colour like np.unique.
  return found.sort((a, b) => a.color - b.color);
}

/** Port of backend/engine/denoise.remove_small_clusters (K6), in place: up to 4 passes, smallest cluster first
 * (ties: colour, row, needle); each cluster takes the most common colour among the distinct in-piece cells
 * 4-adjacent to it (ties: lowest colour index). Clusters already changed earlier in the same pass are skipped. */
export function denoise(m: number[][], W: number, H: number, minSize: number) {
  if (minSize <= 1) return;
  for (let pass = 0; pass < 4; pass++) {
    const clusters = findSmallClusters(m, W, H, minSize)
      .sort((a, b) => a.size - b.size || a.color - b.color || a.row - b.row || a.needle - b.needle);
    if (!clusters.length) break;
    for (const cl of clusters) {
      if (cl.cells.some(([r, c]) => m[r][c] !== cl.color)) continue;
      const inside = new Set(cl.cells.map(([r, c]) => r * W + c)), ring = new Set<number>();
      for (const [r, c] of cl.cells) for (const d of D4) {
        const a = r + d[0], b = c + d[1];
        if (a >= 0 && a < H && b >= 0 && b < W && m[a][b] >= 0 && !inside.has(a * W + b)) ring.add(a * W + b);
      }
      if (!ring.size) continue;
      const nb = new Map<number, number>();
      for (const q of ring) { const v = m[Math.floor(q / W)][q % W]; nb.set(v, (nb.get(v) ?? 0) + 1); }
      let best = -1, bn = -1;
      for (const [v, n] of nb) if (n > bn || (n === bn && v < best)) { bn = n; best = v; }
      for (const [r, c] of cl.cells) m[r][c] = best;
    }
  }
}

export function computeGrid(P: Project, set: Settings, edits: Edit[], sedits: Edit[]): GridResult {
  const W = P.W, H = P.H, k = Math.max(1, Math.min(set.colors, P.pal.length)), mm = mergeMap(P.rgb, k);
  const m = P.base.map((row, r) => row.map((v, c) => (P.mask[r][c] ? mm[v] : -1)));
  if (set.clean > 0) denoise(m, W, H, set.clean);
  for (const mo of P.motifs ?? []) eachCell(mo, P, (r, c, v) => { m[r][c] = mm[v] ?? 0; });
  for (const e of edits) if (P.mask[e[0]]?.[e[1]] && e[2] < k) m[e[0]][e[1]] = e[2];
  const { S: B, plain: ribPlain } = baseStitches(P, m), S = B.map((x) => x.slice());
  const hand = new Map<number, number>(); // mã sửa tay sau cùng dưới mũi bắt sợi máy chèn
  for (const e of sedits) if (P.mask[e[0]]?.[e[1]]) {
    const i = e[0] * W + e[1];
    if (!isTuck(e[2])) hand.set(i, e[2]); else if (e[3] && tuckOn(hand.get(i) ?? 0) !== e[2]) hand.delete(i); // tự tay đặt mũi bắt sợi: người dùng đã thay mã cũ
    S[e[0]][e[1]] = e[2];
  }
  const list: [number, number, number][] = [];
  let maxc = 0;
  for (let r = 0; r < H; r++) {
    const pos: Record<number, number[]> = {};
    for (let c = 0; c < W; c++) { const v = m[r][c]; if (v >= 0) (pos[v] = pos[v] || []).push(c); }
    const n = Object.keys(pos).length;
    if (n > maxc) maxc = n;
    for (const v in pos) {
      const a = pos[v];
      for (let i = 1; i < a.length; i++) {
        const from = a[i - 1] + 1, to = a[i] - 1;
        let start = from;
        for (let x = from; x <= to + 1; x++) {
          if (x > to || isTuck(S[r][x]) || m[r][x] < 0) { if (set.back !== "bag" && x - start > set.fl) list.push([r, start, x - 1]); start = x + 1; }
        }
      }
    }
  }
  list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const adj: [number, number][] = [];
  for (let r = 0; r < H; r++) for (let c = 1; c < W; c++) if (isTuck(S[r][c]) && isTuck(S[r][c - 1])) adj.push([r, c]);
  const U = B.map((x) => x.slice()), bed: [number, number][] = [], lost: [number, number, number][] = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const v = S[r][c], h = hand.get(r * W + c);
    if (!isTuck(v)) continue;
    if (h !== undefined && tuckOn(h) === v) U[r][c] = h;
    else if (h !== undefined && h !== U[r][c]) lost.push([r, c, h]);
    if (tuckOn(U[r][c]) && tuckOn(U[r][c]) !== v) bed.push([r, c]);
  }
  let ribBad = 0;
  for (let r = 0; r < H; r++) if (isRibRow(P, r)) for (let c = 0; c < W; c++) if (P.mask[r][c] && (isTuck(S[r][c]) ? U : S)[r][c] !== B[r][c]) ribBad++;
  return { m, S, U, list, maxc, adj, bed, lost, front: frontFloats(m, S), ribBad, ribPlain, k };
}

/** Đoạn sợi không dệt đi qua kim chỉ dệt giường sau: sợi nằm trước vòng nên có thể lộ ra mặt phải vải (AG-107). Máy chủ đo lại trên file. */
function frontFloats(m: number[][], S: number[][]): [number, number, number][] {
  const out: [number, number, number][] = [];
  m.forEach((row, r) => {
    if (!S[r].some(onBack)) return;
    const last: Record<number, number> = {}, first: Record<number, number> = {};
    row.forEach((v, c) => { if (v >= 0) { first[v] ??= c; last[v] = c; } });
    const cols = Object.keys(first).map(Number);
    if (cols.length < 2) return;
    let from = -1;
    for (let c = 0; c <= row.length; c++) {
      const over = c < row.length && row[c] >= 0 && onBack(S[r][c]) && cols.some((v) => v !== row[c] && first[v] < c && c < last[v]);
      if (over && from < 0) from = c;
      else if (!over && from >= 0) { out.push([r, from, c - 1]); from = -1; }
    }
  });
  return out;
}

/** Chèn mũi bắt sợi chia đều float, không đặt 2 mũi bắt sợi cạnh nhau; lặp tối đa 4 lượt.
 *  Mũi bắt sợi nằm cùng giường với vòng của kim, tính theo lớp mũi đang có, gồm cả mũi sửa tay (AG-023, AG-108).
 *  Kim mang mã sửa tay khác (chuyển mũi, vặn thừng...) thì né sang kim bên cạnh. */
export function autoTuck(P: Project, set: Settings, edits: Edit[], sedits: Edit[]): Edit[] {
  const add: Edit[] = [], cur = sedits.slice(), fl = set.fl;
  for (let pass = 0; pass < 4; pass++) {
    const g = computeGrid(P, set, edits, cur), S = g.S, n0 = add.length;
    if (!g.list.length) break;
    for (const f of g.list) {
      const r = f[0], s = f[1], e = f[2], L = e - s + 1, n = Math.ceil((L - fl) / (fl + 1));
      const base = Math.floor((L - n) / (n + 1)), extra = (L - n) % (n + 1);
      let x = s;
      const ok = (q: number) => q >= s && q <= e && !isTuck(S[r][q]) && !isTuck(S[r][q - 1]) && !isTuck(S[r][q + 1]) && tuckOn(S[r][q]) > 0;
      const busy = (q: number) => q >= s && q <= e && !isTuck(S[r][q]) && !tuckOn(S[r][q]);
      for (let i = 0; i < n; i++) {
        x += base + (i < extra ? 1 : 0);
        const near = [x, x - 1, x + 1], p = (near.some(busy) ? [...near, x - 2, x + 2, x - 3, x + 3] : near).find(ok) ?? -1;
        if (p >= 0) { const code = tuckOn(S[r][p]); S[r][p] = code; add.push([r, p, code]); cur.push([r, p, code]); }
        x += 1;
      }
    }
    if (add.length === n0) break;
  }
  return add;
}

/** Sau khi dời hoa văn: bỏ mũi bắt sợi máy đã chèn ở các hàng bị đụng rồi chèn lại theo hình mới. Hàng chưa từng chèn và mũi đặt tay thì để nguyên. */
export function retuck(P: Project, set: Settings, edits: Edit[], sedits: Edit[], rows: Set<number>): Edit[] {
  const auto = (e: Edit) => isTuck(e[2]) && !e[3] && rows.has(e[0]);
  if (!sedits.some(auto)) return sedits;
  const kept = sedits.filter((e) => !auto(e));
  return [...kept, ...autoTuck(P, set, edits, kept).filter((e) => rows.has(e[0]))];
}

/** Mũi bắt sợi cần đặt lại cho đúng giường (AG-109): mẫu lưu trước 23/12 dùng mã 11 trên kim mã 2, hoặc máy đã chèn đè lên mũi sửa tay.
 *  Kim có mã sửa tay không bắt sợi được thì trả lại mã đó. Dấu "đặt tay" của mũi được giữ. */
export function fixTucks(g: Pick<GridResult, "U" | "bed" | "lost">, sedits: Edit[]): Edit[] {
  const mine = new Map<string, 1 | undefined>();
  for (const e of sedits) mine.set(`${e[0]},${e[1]}`, isTuck(e[2]) ? e[3] : undefined);
  const put = (r: number, c: number, code: number): Edit => (isTuck(code) && mine.get(`${r},${c}`) ? [r, c, code, 1] : [r, c, code]);
  return [...g.bed.map(([r, c]) => put(r, c, tuckOn(g.U[r][c]))), ...g.lost.map(([r, c, h]) => put(r, c, tuckOn(h) || h))];
}

/** Đổi màu một dự án theo bảng màu mới (dùng cho Biến tấu): giữ nguyên hình, chỉ thay màu. */
export function recolorCanvas(P: Project, colors: string[] | null) {
  const c = mk(P.W, P.H), x = c.getContext("2d")!;
  const img = x.createImageData(P.W, P.H);
  // ít màu hơn mẫu gốc: chỗ thừa dùng lại màu cuối, không giữ màu cũ
  const pal = P.pal.map((h, i) => hex2(colors?.[Math.min(i, colors.length - 1)] ?? h));
  const base = P.base.map((row) => row.slice());
  for (const mo of P.motifs ?? []) eachCell(mo, P, (r, cc, v) => { base[r][cc] = v; });
  for (let r = 0; r < P.H; r++) for (let cc = 0; cc < P.W; cc++) {
    const i = (r * P.W + cc) * 4, v = P.mask[r][cc] ? pal[base[r][cc]] : [255, 255, 255];
    img.data[i] = v[0]; img.data[i + 1] = v[1]; img.data[i + 2] = v[2]; img.data[i + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

/* --------- lưu / nạp dữ liệu dự án (gọn để lưu SQLite) --------- */
export function serialize(doc: { P: Project; set: Settings; edits: Edit[]; sedits: Edit[]; yarn: string[] }) {
  const { mask, sbase, ...rest } = doc.P;
  void sbase;
  return { v: 1, P: rest, mask: mask.map((r) => r.map((b) => (b ? "1" : "0")).join("")), set: doc.set, edits: doc.edits, sedits: doc.sedits, yarn: doc.yarn };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function deserialize(data: any): { P: Project; set: Settings; edits: Edit[]; sedits: Edit[]; yarn: string[] } {
  if (!data || data.v !== 1 || !data.P || !Array.isArray(data.mask)) throw new Error("Dữ liệu mẫu không đúng định dạng");
  const mask: boolean[][] = data.mask.map((s: string) => Array.from(s).map((ch) => ch === "1"));
  const P: Project = { ...data.P, mask, sbase: [] };
  P.sbase = stitchBase(P);
  return { P, set: data.set, edits: data.edits || [], sedits: data.sedits || [], yarn: data.yarn || [] };
}
