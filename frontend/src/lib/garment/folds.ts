/* Nếp gấp và chỗ khuất sáng của áo đang mặc. Lưới mô phỏng thưa (2 cm) chỉ ra dáng áo; nếp nhỏ ở khuỷu tay, trên cổ tay, trên bo gấu,
   dưới nách được đặt thêm ở đây lên lưới mịn. Chỉ để nhìn: không đổi mô phỏng, độ căng hay lưới mũi. */
import type { Body } from "./body";
import type { Panel, Sim } from "./cloth";
import type { Fine } from "./surface";

const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bell = (x: number, w: number) => Math.exp(-(x * x) / (w * w));
const rnd = (x: number, y: number, z: number) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
/** Nhiễu mượt 0–1 trong không gian. */
export function noise(x: number, y: number, z: number): number {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), e = (t: number) => t * t * (3 - 2 * t), u = e(x - i), v = e(y - j), w = e(z - k);
  let s = 0;
  for (let q = 0; q < 8; q++) { const a = q & 1, b = (q >> 1) & 1, c = q >> 2; s += rnd(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); }
  return s;
}
/** Sống nếp tròn, rãnh hẹp như vải len gập. */
const ridge = (x: number) => Math.abs(Math.sin(Math.PI * x));

export interface Folds { /** Độ nhô ra ngoài (cm) tại từng điểm mịn. */ h: Float32Array; /** Rãnh nếp: 0 = phẳng, 1 = khuất nhất. */ deep: Float32Array; nc: number }
export interface Wear { hemCm: number; /** Hàng nách của thân, hàng hết ống tay của tay, cm tính từ dưới lên. */ pit: number }

export function foldsOf(p: Panel, f: Fine, sim: Sim, { hemCm, pit }: Wear): Folds {
  const nc = (p.nc - 1) * 3 + 1, h = new Float32Array(f.n), deep = new Float32Array(f.n);
  if (p.id === "collar") return { h, deep, nc };
  const sleeve = p.id !== "front" && p.id !== "back", back = p.id === "back", salt = p.id === "sleeveR" ? 40 : 0, mine = (n: number) => n >= p.base && n < p.base + p.nr * p.nc;
  // đường may giữ vải phẳng: nách, cổ, vai (sườn và bụng tay thì nếp chạy liền qua)
  const seam: number[] = [], add = (n: number) => { if (mine(n)) seam.push(p.rest[(n - p.base) * 2], p.rest[(n - p.base) * 2 + 1]); };
  for (const [a, , b] of sim.zips) { a.forEach(add); b.forEach(add); }
  if (!sleeve) for (let j = 0; j < p.nc; j++) add(p.at(p.nr - 1, j));
  let half = 1;
  for (let k = 0; k < p.nr * p.nc; k++) half = Math.max(half, Math.abs(p.rest[k * 2]));
  for (let i = 0; i < f.n; i++) {
    let x = 0, y = 0, L = 0, R = 0;
    for (let k = f.start[i]; k < f.start[i + 1]; k++) { const o = f.node[k] - p.base, row = Math.floor(o / p.nc) * p.nc, g = f.l[k]; x += p.rest[o * 2] * g; y += p.rest[o * 2 + 1] * g; L += p.rest[row * 2] * g; R += p.rest[(row + p.nc - 1) * 2] * g; }
    const up = y - hemCm, w = Math.max(1, R - L), t = (x - L) / w; // t: 0–1 từ mép trái sang mép phải
    if (up <= 0) continue;
    let d = 1e9;
    for (let k = 0; k < seam.length; k += 2) d = Math.min(d, (seam[k] - x) ** 2 + (seam[k + 1] - y) ** 2);
    const free = step(.4, 5, Math.sqrt(d));
    let a = 0, s = 0, amp = 0; // tổng độ nhô, tổng rãnh
    const fold = (A: number, at: number) => { if (A < .004) return; const r = ridge(at); a += A * r; s += A * (1 - r) ** 2; amp += A; };
    if (sleeve) {
      const phi = t * 2 * Math.PI, c = Math.cos(phi), z = Math.sin(phi), n = noise(c * 1.1 + salt, y / 9, z * 1.1), m = noise(c * 2 + salt, y / 4, z * 2 + 9), bend = step(-.7, .8, z * .8 + n - .5);
      fold(.52 * bell(up - 5.5, 4.6) * (.35 + .65 * m), up / 3.7 + .55 * n + .16 * c); // dồn trên cổ tay
      fold(.62 * bell(y - pit * .56, 6.2) * bend, y / 4.3 + .8 * n + .3 * c); // khuỷu
      fold(.3 * bell(y - pit * .9, 7) * (.3 + .7 * m), y / 5.2 + .9 * c + n); // dưới nách
      fold(.2 * step(4, 12, up), y / 13 + t * 2 + n * 1.4); // vặn nhẹ dọc ống tay
    } else {
      const phi = (t - .5) * Math.PI + (back ? Math.PI : 0), c = Math.cos(phi), z = Math.sin(phi), n = noise(c * 1.6, y / 10, z * 1.6), m = noise(c * 3.2, y / 6, z * 3.2 + 5), side = Math.abs(t - .5) * 2;
      fold(.6 * bell(up - 4, 4.2) * (.25 + .75 * m), up / 4.4 + .9 * n - .5 * side * side); // vải phồng trên bo gấu
      fold(.42 * bell(up - 15, 8) * step(.3, .95, side) * (.3 + .7 * n), up / 6.4 + 1.1 * side + n); // sườn
      const dx = (1 - side) * w / 2, dy = pit - y, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx); // tỏa từ nách
      fold(.36 * bell(r - 8, 6) * step(-.5, .2, th) * (.35 + .65 * m), th * 2.1 + .3 * n + .2);
      a += .55 * n * step(0, 14, up); // vải buông không phẳng lì: sóng rộng, không thành rãnh
    }
    h[i] = a * free; deep[i] = amp ? Math.min(1, (s / amp) * Math.min(1, amp / .42)) * free : 0;
  }
  return { h, deep, nc };
}

/** Nâng nếp lên mặt vải đã tính, nghiêng pháp tuyến theo. */
export function raise(P: Float32Array, N: Float32Array, { h, nc }: Folds) {
  const n = h.length, Q = P.slice();
  for (let i = 0; i < n; i++) {
    const c = i % nc, l = c ? i - 1 : i, r = c < nc - 1 ? i + 1 : i, d = i >= nc ? i - nc : i, u = i + nc < n ? i + nc : i;
    if (!h[i] && !h[l] && !h[r] && !h[d] && !h[u]) continue;
    const o = i * 3, nx = N[o], ny = N[o + 1], nz = N[o + 2];
    let gx = 0, gy = 0, gz = 0;
    for (const [a, b] of [[l, r], [d, u]]) { const tx = Q[b * 3] - Q[a * 3], ty = Q[b * 3 + 1] - Q[a * 3 + 1], tz = Q[b * 3 + 2] - Q[a * 3 + 2], q = tx * tx + ty * ty + tz * tz; if (q < 1e-6) continue; const k = (h[b] - h[a]) / q; gx += tx * k; gy += ty * k; gz += tz * k; }
    const X = nx - gx, Y = ny - gy, Z = nz - gz, q = Math.hypot(X, Y, Z) || 1;
    P[o] += nx * h[i]; P[o + 1] += ny * h[i]; P[o + 2] += nz * h[i]; N[o] = X / q; N[o + 1] = Y / q; N[o + 2] = Z / q;
  }
}

/** Ánh sáng lọt tới từng điểm (1 = thoáng): tối dần ở nách, giữa tay và thân, dưới bo cổ, trong rãnh nếp. */
export function shade(P: ArrayLike<number>, N: ArrayLike<number>, { deep }: Folds, m: Body, sleeve: -1 | 0 | 1, out: Float32Array) {
  for (let i = 0; i < deep.length; i++) {
    const o = i * 3; let v = 1;
    for (const [s, k] of [[2.5, .3], [7, .42]]) { // dò ra phía trước mặt vải xem vướng gì
      const x = P[o] + N[o] * s, y = P[o + 1] + N[o + 1] * s, z = P[o + 2] + N[o + 2] * s;
      let d = s;
      if (y < m.top && y > m.bottom) d = Math.min(d, m.F(x, y, z) - (sleeve < 0 ? -1 : 2.5));
      for (let a = 0; a < 2; a++) { if (sleeve === a) continue; const A = m.arms[a], q = Math.min(A.len, Math.max(0, (x - A.a[0]) * A.d[0] + (y - A.a[1]) * A.d[1] + (z - A.a[2]) * A.d[2])); d = Math.min(d, Math.hypot(x - A.a[0] - A.d[0] * q, y - A.a[1] - A.d[1] * q, z - A.a[2] - A.d[2] * q) - m.rad(A, q) - 2.2 + (sleeve < 0 ? s * step(-20, -7, y) : 0)); } // sát vai thì thân áo và tay liền nhau, không tính là vướng
      v *= 1 - k * Math.min(1, Math.max(0, 1 - d / s));
    }
    out[o] = out[o + 1] = out[o + 2] = v * (1 - .42 * deep[i]);
  }
}
