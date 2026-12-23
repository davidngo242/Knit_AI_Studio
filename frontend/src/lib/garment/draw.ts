/* Vẽ mũi dệt và hoa văn lên canvas (dùng cho vải trên áo 3D, mảnh phẳng, ô soi mũi, nút chọn hoa văn). */
import { hex2 } from "@/lib/knit/engine";
import { unpackRows, type Grid } from "./garment";
import type { VecMotif } from "./types";

export type Swatch = Pick<Grid, "W" | "H" | "g" | "pal" | "hem">;
const shade = new Map<string, Float32Array>();
function vee(cw: number, ch: number) { // độ sáng trong một mũi trơn hình chữ V
  const k = `${cw}x${ch}`, hit = shade.get(k);
  if (hit) return hit;
  const a = new Float32Array(cw * ch);
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const u = (x + .5) / cw, v = (y + .5) / ch, l = Math.min(Math.abs(u - .25 - .16 * (v - .5)), Math.abs(u - .75 + .16 * (v - .5)));
    a[y * cw + x] = Math.min(1.08, Math.max(.6, 1.16 - l * 2.1));
  }
  shade.set(k, a);
  return a;
}
/** cw×ch điểm ảnh một mũi; vùng [r0, c0] cỡ rows×cols. fill: màu ngoài mảnh (0 = nền, -1 = trong suốt). */
export function paintStitches(cv: HTMLCanvasElement, gr: Swatch, cw: number, ch: number, o: { r0?: number; c0?: number; rows?: number; cols?: number; fill?: number } = {}) {
  const { r0 = 0, c0 = 0, rows = gr.H, cols = gr.W, fill = 0 } = o, x = cv.getContext("2d");
  if (!x) return;
  cv.width = cols * cw; cv.height = rows * ch;
  const im = x.createImageData(cv.width, cv.height), d = new Uint32Array(im.data.buffer), v = vee(cw, ch), n = cw * ch;
  const lut = gr.pal.map((h) => {
    const p = hex2(h), t = new Uint32Array(n * 2); // nửa sau: mũi mặt trái của bo
    for (let i = 0; i < n * 2; i++) { const k = v[i % n] * (i < n ? 1 : .68), q = p.map((c) => Math.min(255, c * k)); t[i] = ((255 << 24) | (q[2] << 16) | (q[1] << 8) | q[0]) >>> 0; }
    return t;
  });
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const R = r + r0, Q = c + c0;
    let g = R < 0 || Q < 0 || R >= gr.H || Q >= gr.W ? 255 : gr.g[R * gr.W + Q];
    if (g === 255) { if (fill < 0) continue; g = fill; }
    const t = lut[g], off = gr.hem && gr.H - R <= gr.hem && Q % 4 > 1 ? n : 0;
    for (let y = 0; y < ch; y++) { let p = (r * ch + y) * cv.width + c * cw; for (let i = 0; i < cw; i++) d[p++] = t[off + y * cw + i]; }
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
