/* Đọc ảnh vải ra hoa văn vector (cm): nắn phối cảnh theo 4 góc, khử sáng tối, gom màu, lấy đường viền.
   Chạy trên trình duyệt, ảnh không gửi đi đâu. Không đụng DOM nên đo được độ sai trong Node. */
import type { Pt, VecLayer } from "./types";

export interface Img { width: number; height: number; data: ArrayLike<number> }
export interface PhotoMotif { w: number; h: number; layers: VecLayer[]; ground: string; points: number }

function homography(q: Pt[], W: number, H: number): number[] { // q: 4 góc ảnh (trên trái, trên phải, dưới phải, dưới trái) cho khung W×H
  const s = [[0, 0], [W, 0], [W, H], [0, H]], A: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = s[i], [u, v] = q[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]);
  }
  for (let i = 0; i < 8; i++) {
    let p = i;
    for (let r = i + 1; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]];
    for (let r = 0; r < 8; r++) if (r !== i) {
      const f = A[r][i] / A[i][i];
      for (let k = i; k < 9; k++) A[r][k] -= f * A[i][k];
    }
  }
  return A.map((r, i) => r[8] / r[i]);
}

function rectify(img: Img, q: Pt[], W: number, H: number) { // img {width,height,data}; trả Float32 RGB đã nắn thẳng
  const h = homography(q, W, H), out = new Float32Array(W * H * 3), { width: iw, height: ih, data: d } = img;
  const S = Math.min(6, Math.max(2, Math.ceil(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / W)));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0, g = 0, b = 0;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const X = x + (i + .5) / S, Y = y + (j + .5) / S, k = h[6] * X + h[7] * Y + 1;
      const u = Math.min(iw - 1, Math.max(0, (h[0] * X + h[1] * Y + h[2]) / k | 0));
      const v = Math.min(ih - 1, Math.max(0, (h[3] * X + h[4] * Y + h[5]) / k | 0)), o = (v * iw + u) * 4;
      r += d[o]; g += d[o + 1]; b += d[o + 2];
    }
    const o = (y * W + x) * 3, n = S * S;
    out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n;
  }
  return out;
}

function blur(a: Float32Array, W: number, H: number, r: number, ch = 1) { // hộp, 2 lượt
  if (r < 1) return a;
  let src = a;
  for (let pass = 0; pass < 2; pass++) for (const horiz of [true, false]) {
    const out = new Float32Array(src.length), L = horiz ? W : H, M = horiz ? H : W, st = (horiz ? 1 : W) * ch, sm = (horiz ? W : 1) * ch;
    for (let m = 0; m < M; m++) for (let c = 0; c < ch; c++) {
      const b0 = m * sm + c;
      let s = 0;
      for (let k = -r; k <= r; k++) s += src[b0 + Math.min(L - 1, Math.max(0, k)) * st];
      for (let i = 0; i < L; i++) {
        out[b0 + i * st] = s / (2 * r + 1);
        s += src[b0 + Math.min(L - 1, i + r + 1) * st] - src[b0 + Math.max(0, i - r) * st];
      }
    }
    src = out;
  }
  return src;
}

const lin = (v: number) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const f3 = (t: number) => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
export function lab(r: number, g: number, b: number): [number, number, number] {
  r = lin(r); g = lin(g); b = lin(b);
  const x = f3((.4124 * r + .3576 * g + .1805 * b) / .95047), y = f3(.2126 * r + .7152 * g + .0722 * b), z = f3((.0193 * r + .1192 * g + .9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const hex = (c: number[]) => '#' + c.map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

const TINY = .003;          // mảng nhỏ hơn tỷ lệ này của khung thì gộp; để cao hơn thì mất mắt, cúc áo
const SEED_OUTLIERS = .002; // bỏ qua chừng này điểm lạc màu nhất khi gieo màu

function kmeans(L: Float32Array, n: number, k: number) { // gieo điểm xa nhất, rồi lặp
  const at = (i: number) => [L[i * 3], L[i * 3 + 1], L[i * 3 + 2]], d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const step = Math.max(1, n / 9000 | 0), C = [at(0)];
  while (C.length < k) {
    const ds: [number, number][] = [];
    for (let i = 0; i < n; i += step) { const p = at(i); ds.push([Math.min(...C.map(c => d2(c, p))), i]); }
    ds.sort((a, b) => b[0] - a[0]);
    C.push(at(ds[ds.length * SEED_OUTLIERS | 0][1]));
  }
  for (let it = 0; it < 14; it++) {
    const s = C.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < n; i += step) {
      const p = at(i); let b = 0, bd = 1e9;
      C.forEach((c, j) => { const d = d2(c, p); if (d < bd) { bd = d; b = j; } });
      s[b][0] += p[0]; s[b][1] += p[1]; s[b][2] += p[2]; s[b][3]++;
    }
    s.forEach((v, j) => { if (v[3]) C[j] = [v[0] / v[3], v[1] / v[3], v[2] / v[3]]; });
  }
  const lb = new Uint8Array(n), cnt = C.map(() => 0);
  for (let i = 0; i < n; i++) {
    const p = at(i); let b = 0, bd = 1e9;
    C.forEach((c, j) => { const d = d2(c, p); if (d < bd) { bd = d; b = j; } });
    lb[i] = b; cnt[b]++;
  }
  return { C, lb, cnt };
}

function segment(rgb: Float32Array, W: number, H: number, maxColors: number) {
  const n = W * H, sm = blur(rgb, W, H, Math.max(1, Math.round(W / 150)), 3), L = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const p = lab(sm[i * 3], sm[i * 3 + 1], sm[i * 3 + 2]); L[i * 3] = p[0]; L[i * 3 + 1] = p[1]; L[i * 3 + 2] = p[2]; }
  let bg = 0, km = kmeans(L, n, 1);
  const solve = () => {
    km = kmeans(L, n, maxColors + 4);
    // gộp cụm gần nhau hoặc quá nhỏ
    const map = km.C.map((_, i) => i), size = km.cnt.slice(), C = km.C.map(c => c.slice());
    for (;;) {
      const live = C.map((_, i) => i).filter(i => map[i] === i && size[i]);
      let best = null;
      for (const a of live) for (const b of live) if (a < b) {
        const d = Math.hypot(...C[a].map((v, k) => v - C[b][k])), tiny = Math.min(size[a], size[b]) < n * TINY;
        const cost = tiny ? d * .25 : d;
        if (!best || cost < best[0]) best = [cost, a, b];
      }
      if (!best || (best[0] > 15 && live.length <= maxColors + 1)) break;
      const [, a, b] = best, t = size[a] + size[b];
      C[a] = C[a].map((v, k) => size[a] >= size[b] ? (size[b] < n * TINY ? v : (v * size[a] + C[b][k] * size[b]) / t) : (size[a] < n * TINY ? C[b][k] : (v * size[a] + C[b][k] * size[b]) / t));
      size[a] = t; size[b] = 0;
      for (let i = 0; i < map.length; i++) if (map[i] === b) map[i] = a;
    }
    for (let i = 0; i < n; i++) km.lb[i] = map[km.lb[i]];
    const edge = C.map(() => 0);
    for (let x = 0; x < W; x++) { edge[km.lb[x]]++; edge[km.lb[n - 1 - x]]++; }
    for (let y = 0; y < H; y++) { edge[km.lb[y * W]]++; edge[km.lb[y * W + W - 1]]++; }
    bg = edge.indexOf(Math.max(...edge));
  };
  // khử sáng tối: khớp mặt cong bậc 2 theo độ sáng nền rồi trừ đi. Lượt 1 chỉ tin viền khung, lượt 2 dùng cả nền.
  const flatten = (inside: (i: number, x: number, y: number) => boolean) => {
    const M = Array.from({ length: 6 }, () => new Float64Array(7));
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const i = y * W + x; if (!inside(i, x, y)) continue;
      const X = x / W - .5, Y = y / H - .5, b = [1, X, Y, X * X, X * Y, Y * Y];
      for (let r = 0; r < 6; r++) { for (let c = 0; c < 6; c++) M[r][c] += b[r] * b[c]; M[r][6] += b[r] * L[i * 3]; }
    }
    for (let i = 0; i < 6; i++) { M[i][i] += 1e-3; for (let r = 0; r < 6; r++) if (r !== i) { const f = M[r][i] / M[i][i]; for (let k = i; k < 7; k++) M[r][k] -= f * M[i][k]; } }
    const co = M.map((r, i) => r[6] / r[i]);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const X = x / W - .5, Y = y / H - .5;
      L[(y * W + x) * 3] -= co[1] * X + co[2] * Y + co[3] * X * X + co[4] * X * Y + co[5] * Y * Y;
    }
  };
  const m = Math.round(W * .05);
  flatten((i, x, y) => x < m || y < m || x >= W - m || y >= H - m);
  solve();
  flatten(i => km.lb[i] === bg);
  solve();
  // cụm "giả" ở mép hai màu (nhòe): màu nằm giữa hai cụm khác và chỉ là viền mỏng thì trả về cụm gần hơn
  for (const id of new Set(km.lb)) {
    if (id === bg) continue;
    let all = 0, core = 0; const R = Math.max(2, Math.round(W / 110)), s = [0, 0, 0];
    for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) {
      const i = y * W + x; if (km.lb[i] !== id) continue;
      all++; for (let k = 0; k < 3; k++) s[k] += L[i * 3 + k];
      if (km.lb[i - R] === id && km.lb[i + R] === id && km.lb[i - R * W] === id && km.lb[i + R * W] === id) core++;
    }
    const c = s.map(v => v / (all || 1)), others = [...new Set(km.lb)].filter(o => o !== id), mean: Record<number, number[]> = {};
    if (others.length < 2 || core > all * .3) continue;
    for (const o of others) { const t = [0, 0, 0, 0]; for (let i = 0; i < n; i += 3) if (km.lb[i] === o) { for (let k = 0; k < 3; k++) t[k] += L[i * 3 + k]; t[3]++; } mean[o] = t.slice(0, 3).map(v => v / (t[3] || 1)); }
    let pair: [number, number] | null = null;
    for (const p of others) for (const q of others) if (p < q) {
      const d = mean[q].map((v, k) => v - mean[p][k]), dd = d.reduce((a, v) => a + v * v, 0), t = d.reduce((a, v, k) => a + v * (c[k] - mean[p][k]), 0) / dd;
      const off = Math.hypot(...c.map((v, k) => v - mean[p][k] - t * d[k]));
      if (t > .08 && t < .92 && off < .22 * Math.sqrt(dd)) pair = [p, q];
    }
    if (!pair) continue;
    for (let i = 0; i < n; i++) if (km.lb[i] === id) {
      const [p0, p1] = pair, e = (o: number) => (L[i * 3] - mean[o][0]) ** 2 + (L[i * 3 + 1] - mean[o][1]) ** 2 + (L[i * 3 + 2] - mean[o][2]) ** 2;
      km.lb[i] = e(p0) < e(p1) ? p0 : p1;
    }
  }
  const ids = [...new Set(km.lb)].filter(i => i !== bg), mean = (i: number) => {
    const s = [0, 0, 0, 0];
    for (let p = 0; p < n; p++) if (km.lb[p] === i) { s[0] += rgb[p * 3]; s[1] += rgb[p * 3 + 1]; s[2] += rgb[p * 3 + 2]; s[3]++; }
    return hex(s.slice(0, 3).map(v => v / (s[3] || 1)));
  };
  return { lb: km.lb, bg, ids, bgColor: mean(bg), colors: ids.map(mean) };
}

function dropSpecks(mask: Uint8Array, W: number, H: number, min: number) { // bỏ đốm nhỏ và lấp lỗ nhỏ
  for (const val of [1, 0]) {
    const seen = new Uint8Array(W * H), st: number[] = [];
    for (let i = 0; i < W * H; i++) if (!seen[i] && mask[i] === val) {
      const comp = [i]; seen[i] = 1; st.push(i);
      while (st.length) {
        const p = st.pop()!, x = p % W;
        for (const q of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (q >= 0 && q < W * H && !seen[q] && mask[q] === val) { seen[q] = 1; st.push(q); comp.push(q); }
      }
      if (comp.length < min) for (const p of comp) mask[p] = 1 - val;
    }
  }
  return mask;
}

function contours(f: Float32Array, W: number, H: number): Pt[][] { // marching squares ở mức 0,5; viền ngoài coi là 0
  type E = [number, number, string];
  const v = (x: number, y: number) => x < 0 || y < 0 || x >= W || y >= H ? 0 : f[y * W + x], next = new Map<string, { p: E; q: E }>(), key = (a: number, b: number) => a + ',' + b;
  const add = (p: E, q: E) => next.set(p[2], { p, q });
  for (let y = -1; y < H; y++) for (let x = -1; x < W; x++) {
    const a = v(x, y), b = v(x + 1, y), c = v(x + 1, y + 1), d = v(x, y + 1), k = +(a > .5) | +(b > .5) << 1 | +(c > .5) << 2 | +(d > .5) << 3;
    if (!k || k === 15) continue;
    const t = (p: number, q: number) => (.5 - p) / (q - p);
    const T = (): E => [x + t(a, b), y, key(x, y) + 'h'], R = (): E => [x + 1, y + t(b, c), key(x + 1, y) + 'v'], B = (): E => [x + t(d, c), y + 1, key(x, y + 1) + 'h'], Lf = (): E => [x, y + t(a, d), key(x, y) + 'v'];
    switch (k) {
      case 1: add(Lf(), T()); break; case 2: add(T(), R()); break; case 3: add(Lf(), R()); break; case 4: add(R(), B()); break;
      case 5: add(Lf(), T()); add(R(), B()); break; case 6: add(T(), B()); break; case 7: add(Lf(), B()); break; case 8: add(B(), Lf()); break;
      case 9: add(B(), T()); break; case 10: add(T(), R()); add(B(), Lf()); break; case 11: add(B(), R()); break; case 12: add(R(), Lf()); break;
      case 13: add(R(), T()); break; case 14: add(T(), Lf()); break;
    }
  }
  const loops: Pt[][] = [];
  while (next.size) {
    const start = next.keys().next().value!, loop: Pt[] = [];
    let k = start;
    while (next.has(k)) { const e = next.get(k)!; next.delete(k); loop.push([e.p[0], e.p[1]]); k = e.q[2]; }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}
function simplify(p: Pt[], eps: number): Pt[] { // Douglas–Peucker cho đường khép
  const go = (a: number, b: number): Pt[] => {
    let m = 0, k = -1; const [x1, y1] = p[a], [x2, y2] = p[b % p.length], L = Math.hypot(x2 - x1, y2 - y1) || 1e-9;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((x2 - x1) * (y1 - p[i][1]) - (x1 - p[i][0]) * (y2 - y1)) / L; if (d > m) { m = d; k = i; } }
    return m > eps ? [...go(a, k), ...go(k, b)] : [p[a]];
  };
  const h = p.length >> 1;
  return [...go(0, h), ...go(h, p.length)];
}

/** Ảnh + 4 góc + bề rộng thật (cm) → hoa văn vector tính bằng cm, tâm ở giữa, trục y hướng xuống. */
export function readPhoto(img: Img, quad: Pt[], wcm: number, hcm: number, maxColors = 2): PhotoMotif | null {
  const W = 380, H = Math.max(40, Math.round(W * hcm / wcm)), rgb = rectify(img, quad, W, H), sg = segment(rgb, W, H, maxColors), layers: VecLayer[] = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  sg.ids.forEach((id, i) => {
    const m = new Uint8Array(W * H); for (let p = 0; p < m.length; p++) m[p] = sg.lb[p] === id ? 1 : 0;
    dropSpecks(m, W, H, W * H * .00035);
    const loops = contours(blur(Float32Array.from(m), W, H, 1), W, H).map(l => simplify(l, .45)).filter(l => l.length > 2);
    if (!loops.length) return;
    for (const l of loops) for (const q of l) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    layers.push({ color: sg.colors[i], loops });
  });
  if (!layers.length) return null;
  const k = wcm / W, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  for (const l of layers) l.loops = l.loops.map(p => p.map((q): Pt => [+((q[0] - cx) * k).toFixed(3), +((q[1] - cy) * k).toFixed(3)]));
  return { w: (x1 - x0) * k, h: (y1 - y0) * k, layers, ground: sg.bgColor, points: layers.reduce((s, l) => s + l.loops.reduce((a, b) => a + b.length, 0), 0) };
}
