/* Nếp gấp và chỗ khuất sáng của áo đang mặc. Lưới mô phỏng thưa (2 cm) chỉ ra dáng áo; vài nếp mềm ở khuỷu tay, trên cổ tay,
   trên bo gấu được đặt thêm ở đây lên lưới mịn. Chỉ để nhìn: không đổi mô phỏng, độ căng hay lưới mũi. */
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
/** Một nếp: tâm ở góc `phi` quanh người hoặc ống tay (rad) và độ cao `y` (cm), nghiêng `tilt` cm mỗi cm ngang, dài `len`, rộng `w`, nhô `a` (cm). */
type Crease = [phi: number, y: number, tilt: number, len: number, w: number, a: number];
/** Vải len dày nên nếp ít, to và mềm, chỉ ở chỗ vải thật sự dồn. Đặt tay từng nếp: sóng lặp đều trông như cao su nhăn. */
const elbow: Crease[] = [[.75, 1.6, .34, 4.6, 1.7, .34], [1.5, -3.1, -.2, 3.6, 1.45, .24]];
const cuff: Crease[] = [[2.7, 4.4, .16, 3.8, 1.5, .26], [5.2, 6.8, -.24, 3.4, 1.4, .2]];
const hem: Crease[] = [[-1.2, 6.2, .2, 6.5, 1.8, .3], [.55, 4.4, -.1, 8, 1.6, .22], [1.5, 9.6, -.3, 5.5, 1.9, .28], [2.7, 5.4, .14, 8, 1.7, .26], [-2.1, 8.2, -.2, 5.5, 1.8, .24]];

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
  for (let i = 0; i < f.n; i++) {
    let x = 0, y = 0, L = 0, R = 0;
    for (let k = f.start[i]; k < f.start[i + 1]; k++) { const o = f.node[k] - p.base, row = Math.floor(o / p.nc) * p.nc, g = f.l[k]; x += p.rest[o * 2] * g; y += p.rest[o * 2 + 1] * g; L += p.rest[row * 2] * g; R += p.rest[(row + p.nc - 1) * 2] * g; }
    const up = y - hemCm, w = Math.max(1, R - L), t = (x - L) / w; // t: 0–1 từ mép trái sang mép phải
    if (up <= 0) continue;
    let d = 1e9;
    for (let k = 0; k < seam.length; k += 2) d = Math.min(d, (seam[k] - x) ** 2 + (seam[k + 1] - y) ** 2);
    const free = step(.4, 5, Math.sqrt(d));
    const phi = sleeve ? t * 2 * Math.PI : (t - .5) * Math.PI + (back ? Math.PI : 0), r = sleeve ? w / (2 * Math.PI) : w / Math.PI, n = noise(Math.cos(phi) * 1.3 + salt, y / 9, Math.sin(phi) * 1.3);
    let a = 0, s = 0; // tổng độ nhô, tổng rãnh ngay dưới nếp
    const lay = (list: Crease[], at: number) => list.forEach(([f0, y0, tilt, len, wide, A], q) => {
      const j = salt ? rnd(q, y0, salt) - .5 : 0, turn = phi - f0 - j * .7, u = Math.atan2(Math.sin(turn), Math.cos(turn)) * r; // hai tay không giống hệt nhau
      const v = at - y0 - j * 1.6 - tilt * u + .035 * u * u + (n - .5) * 1.2, along = bell(u, len) * A;
      a += along * bell(v, wide); s += along * bell(v + wide * 1.25, wide * .8);
    });
    if (sleeve) { a += .34 * bell(up - 4.2, 3.4) * (.35 + .65 * n); lay(cuff, up); lay(elbow, y - pit * .55); }
    else { a += .3 * bell(up - 4.4, 3.8) * (.35 + .65 * n); lay(hem, up); }
    h[i] = a * free; deep[i] = Math.min(1, s * 1.7) * free;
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
