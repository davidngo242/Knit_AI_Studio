/* Vẽ mũi dệt và hoa văn lên canvas (dùng cho vải trên áo 3D, mảnh phẳng, ô soi mũi, nút chọn hoa văn). */
import { hex2 } from "@/lib/knit/engine";
import type { BackStyle } from "@/lib/knit/types";
import { backOf } from "./back";
import { unpackRows, type Grid } from "./garment";
import type { VecMotif } from "./types";

/** st: mã mũi từng ô (lớp mũi của Studio). Thiếu thì phần bo là 1×1, còn lại mặt phải. */
export type Swatch = Pick<Grid, "W" | "H" | "g" | "pal" | "hem"> & { st?: number[][] | null; /** Kiểu mặt sau; thiếu = sợi nổi. */ back?: BackStyle };
const PURL = new Set([2, 12, 30, 52]);
/** Mũi nhìn từ mặt phải áo là mũi trái (gợn ngang). */
export const isPurl = (gr: Swatch, r: number, c: number): boolean => { const v = gr.st?.[r]?.[c]; return v ? PURL.has(v) : gr.H - r <= gr.hem && c % 2 === 1; };

interface Shape { /** Điểm ảnh thuộc mũi của hàng nào: -1 trên, 0, 1 dưới. */ dy: Int8Array; lum: Float32Array }
const shapes = new Map<string, Shape>();
/** Hình một mũi: mũi phải là hai nhánh chữ V lồng vào hàng trên, mũi trái là vòng gợn ngang. */
function shapeOf(cw: number, ch: number, purl: boolean): Shape {
  const k = `${cw}x${ch}${purl}`, hit = shapes.get(k);
  if (hit) return hit;
  const dy = new Int8Array(cw * ch), lum = new Float32Array(cw * ch), N = 3; // lấy mẫu 3×3 cho mịn
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    let l = 0;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = (x + (i + .5) / N) / cw, v = (y + (j + .5) / N) / ch;
      if (purl) { const f = (((v - .15 * Math.cos(u * 6.2832)) % 1) + 1) % 1 - .5; l += .42 + .46 * Math.sqrt(Math.max(0, 1 - (f / .47) ** 2)); continue; }
      const a = Math.abs(u - .5), w = v + 1.1 * a - .28, f = w - Math.floor(w) - .5, d = (a - .25) / .28;
      l += .5 + .6 * Math.sqrt(Math.max(0, 1 - d * d)) * (1 - .4 * Math.max(0, Math.abs(f) - .3) / .2);
    }
    lum[y * cw + x] = l / (N * N);
    if (!purl && ch > 3) dy[y * cw + x] = Math.floor((y + .5) / ch + 1.1 * Math.abs((x + .5) / cw - .5) - .28);
  }
  const s = { dy, lum };
  shapes.set(k, s);
  return s;
}
/** cw×ch điểm ảnh một mũi; vùng [r0, c0] cỡ rows×cols. fill: màu ngoài mảnh (0 = nền, -1 = trong suốt). */
export function paintStitches(cv: HTMLCanvasElement, gr: Swatch, cw: number, ch: number, o: { r0?: number; c0?: number; rows?: number; cols?: number; fill?: number } = {}) {
  const { r0 = 0, c0 = 0, rows = gr.H, cols = gr.W, fill = 0 } = o, x = cv.getContext("2d");
  if (!x) return;
  cv.width = cols * cw; cv.height = rows * ch;
  const im = x.createImageData(cv.width, cv.height), d = new Uint32Array(im.data.buffer), n = cw * ch, sh = [shapeOf(cw, ch, false), shapeOf(cw, ch, true)];
  const lut = gr.pal.map((h) => {
    const p = hex2(h);
    return sh.map(({ lum }) => Uint32Array.from({ length: n }, (_, i) => { const q = p.map((c) => Math.min(255, c * lum[i])); return ((255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0; }));
  });
  const at = (R: number, Q: number) => (R < 0 || Q < 0 || R >= gr.H || Q >= gr.W ? 255 : gr.g[R * gr.W + Q]), tiles = new Map<number, Uint32Array>();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const R = r + r0, Q = c + c0;
    let g = at(R, Q);
    if (g === 255) { if (fill < 0) continue; g = fill; }
    const p = isPurl(gr, R, Q) ? 1 : 0, { dy } = sh[p], up = at(R - 1, Q), dn = at(R + 1, Q), near = [up === 255 ? g : up, g, dn === 255 ? g : dn];
    const id = (((near[0] << 8) | near[1]) * 256 + near[2]) * 2 + p;
    let tile = tiles.get(id); // cả nghìn mũi chỉ có vài kiểu: mỗi kiểu ghép một lần rồi chép
    if (!tile) { tile = new Uint32Array(n); for (let k = 0; k < n; k++) tile[k] = lut[near[dy[k] + 1]][p][k]; tiles.set(id, tile); }
    for (let y = 0, k = 0, q = r * ch * cv.width + c * cw; y < ch; y++, q += cv.width) for (let i = 0; i < cw; i++) d[q + i] = tile[k++];
  }
  x.putImageData(im, 0, 0);
}

/** Mặt trong của cùng vùng đó, lật trái phải như khi lộn áo ra xem. */
export function paintBack(cv: HTMLCanvasElement, gr: Swatch, cw: number, ch: number, o: { r0?: number; c0?: number; rows?: number; cols?: number } = {}) {
  const { r0 = 0, c0 = 0, rows = gr.H, cols = gr.W } = o, x = cv.getContext("2d");
  if (!x) return;
  cv.width = cols * cw; cv.height = rows * ch;
  const { d } = backOf(gr, gr.back), im = x.createImageData(cv.width, cv.height), px = new Uint32Array(im.data.buffer), pal = gr.pal.map(hex2), knit = shapeOf(cw, ch, false), purl = shapeOf(cw, ch, true);
  const ink = (v: number, l: number) => { const [a, b, c] = pal[v], q0 = Math.min(255, a * l), q1 = Math.min(255, b * l), q2 = Math.min(255, c * l); return ((255 << 24) | (q2 << 16) | (q1 << 8) | q0) >>> 0; };
  const at = (R: number, Q: number) => (R < 0 || Q < 0 || R >= gr.H || Q >= gr.W ? 255 : gr.g[R * gr.W + Q]), over = (R: number, Q: number) => (at(R, Q) === 255 ? 0 : d[(R * gr.W + Q) * 4 + 2]);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const R = r + r0, Q = c0 + cols - 1 - c, own = at(R, Q);
    if (own === 255) continue;
    const i = (R * gr.W + Q) * 4, two = d[i + 1] > 0, flip = isPurl(gr, R, Q); // gân bo: mặt này trái thì mặt kia phải
    for (let y = 0; y < ch; y++) for (let k = 0; k < cw; k++) {
      const p = y * cw + k, v = (y + .5) / ch, mid = Math.abs((k + .5) / cw - .5), loop = over(R + knit.dy[p], Q);
      let c4: number;
      if (loop) c4 = ink(loop - 1, knit.lum[p]);
      else if (flip) c4 = ink(own, knit.lum[p]);
      else {
        const near = at(R + purl.dy[p], Q), line = two ? (v < .5 ? 0 : 1) : 0, e = Math.abs(v - (two ? (line ? .74 : .26) : .5)) / (two ? .2 : .25), s = d[i + line];
        c4 = s && e < 1 && !(d[i + 3] && mid < .3) ? ink(s - 1, .55 + .5 * Math.sqrt(1 - e * e)) : ink(near === 255 ? own : near, purl.lum[p] * (s ? .72 : 1));
      }
      px[(r * ch + y) * cv.width + c * cw + k] = c4;
    }
  }
  x.putImageData(im, 0, 0);
}

export function drawMotif(cv: HTMLCanvasElement, m: VecMotif, colors: string[], ground: string) {
  const s = 96, x = cv.getContext("2d"), k = (s * .82) / Math.max(m.w, m.h);
  if (!x) return;
  cv.width = cv.height = s;
  x.fillStyle = ground; x.fillRect(0, 0, s, s); x.translate(s / 2, s / 2); x.scale(k, k);
  const col = (i: number) => (colors[i] ?? m.layers[i].color) || ground;
  if (m.rows) {
    const g = unpackRows(m.rows), w = m.w / g[0].length, h = m.h / g.length;
    g.forEach((row, r) => row.forEach((v, c) => { if (v) { x.fillStyle = col(v - 1); x.fillRect(c * w - m.w / 2, r * h - m.h / 2, w * 1.05, h * 1.05); } }));
  } else m.layers.forEach((l, i) => {
    x.fillStyle = col(i); x.beginPath();
    for (const p of l.loops) { p.forEach((q, j) => (j ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.closePath(); }
    x.fill("evenodd");
  });
}
