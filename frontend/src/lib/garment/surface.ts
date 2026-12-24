/* Hai phép dựng hình chỉ để nhìn, không đổi mô phỏng: (1) lưới vải mịn hơn lưới mô phỏng, đi qua đúng các điểm mô phỏng;
   (2) người liền khối, tay nối vai trơn, dùng khi cởi áo xem số đo. */
import type { Body } from "./body";
import type { Panel } from "./cloth";

/** Lưới mịn của một mảnh: mỗi điểm = tổng có trọng số của vài điểm mô phỏng. */
export interface Fine {
  n: number; uv: number[]; faces: number[];
  /** Điểm mịn k dùng node[start[k]..start[k+1]) với trọng số cong w, trọng số thẳng l. */
  start: Uint32Array; node: Uint32Array; w: Float32Array; l: Float32Array;
  /** Điểm mịn nằm trên hai điểm lưới mô phỏng kề nhau (kể cả hai đầu); không kề thì null. */
  between: (a: number, b: number) => number[] | null;
}

/** Trọng số Hermite trên đoạn i→i+1 của dãy mốc t; đoạn kề không có vải thì lấy độ dốc một phía. */
function hermite(t: number[], i: number, u: number, before: boolean, after: boolean): [number, number][] {
  const h = t[i + 1] - t[i] || 1, u2 = u * u, u3 = u2 * u, m0 = u3 - 2 * u2 + u, m1 = u3 - u2;
  const w: [number, number][] = [[i, 2 * u3 - 3 * u2 + 1], [i + 1, 3 * u2 - 2 * u3]];
  if (before) { const k = (m0 * h) / (t[i + 1] - t[i - 1]); w[1][1] += k; w.push([i - 1, -k]); } else { w[1][1] += m0; w[0][1] -= m0; }
  if (after) { const k = (m1 * h) / (t[i + 2] - t[i]); w.push([i + 2, k]); w[0][1] -= k; } else { w[1][1] += m1; w[0][1] -= m1; }
  return w;
}

export function refine(p: Panel, K = 3): Fine {
  const has = (i: number, j: number) => i >= 0 && j >= 0 && i < p.nr - 1 && j < p.nc - 1 && p.face(i, j);
  const NR = (p.nr - 1) * K + 1, NC = (p.nc - 1) * K + 1, cols = Array.from({ length: p.nc }, (_, j) => j);
  const start = new Uint32Array(NR * NC + 1), node: number[] = [], w: number[] = [], l: number[] = [], uv: number[] = [], faces: number[] = [];
  for (let r = 0; r < NR; r++) {
    const i = Math.min(p.nr - 2, Math.floor(r / K)), u = r / K - i;
    const down = (k: number, j: number) => has(k, j) || has(k, j - 1); // đoạn dọc k→k+1 ở cột j có vải
    const flat = (j: number): [number, number][] => (down(i, j) ? hermite(p.rows, i, u, down(i - 1, j), down(i + 1, j)) : [[i, 1 - u], [i + 1, u]]);
    const across = (j: number) => has(i, j) || (u === 0 && has(i - 1, j));
    for (let c = 0; c < NC; c++) {
      const j = Math.min(p.nc - 2, Math.floor(c / K)), v = c / K - j, sum = new Map<number, [number, number]>();
      const put = (k: number, a: number, b: number) => { const s = sum.get(k); if (s) { s[0] += a; s[1] += b; } else sum.set(k, [a, b]); };
      for (const [q, b] of across(j) ? hermite(cols, j, v, across(j - 1), across(j + 1)) : ([[j, 1 - v], [j + 1, v]] as [number, number][])) if (b) for (const [k, a] of flat(q)) if (a) put(k * p.nc + q, a * b, 0);
      let U = 0, V = 0;
      for (const [k, a] of [[i, 1 - u], [i + 1, u]]) for (const [q, b] of [[j, 1 - v], [j + 1, v]]) if (a * b) { const o = k * p.nc + q; put(o, 0, a * b); U += p.uv[o * 2] * a * b; V += p.uv[o * 2 + 1] * a * b; }
      uv.push(U, V);
      for (const [k, [a, b]] of sum) { node.push(p.base + k); w.push(a); l.push(b); }
      start[r * NC + c + 1] = node.length;
      if (r < NR - 1 && c < NC - 1 && has(i, j)) { const o = r * NC + c; if (p.fold && i >= p.fold) faces.push(o, o + NC + 1, o + 1, o, o + NC, o + NC + 1); else faces.push(o, o + 1, o + NC + 1, o, o + NC + 1, o + NC); }
    }
  }
  const between = (a: number, b: number) => {
    const A = a - p.base, B = b - p.base, n = p.nr * p.nc;
    if (A < 0 || B < 0 || A >= n || B >= n) return null;
    const ia = Math.floor(A / p.nc), ja = A % p.nc, ib = Math.floor(B / p.nc), jb = B % p.nc;
    if (Math.abs(ia - ib) + Math.abs(ja - jb) > 1) return null;
    return Array.from({ length: K + 1 }, (_, k) => (ia * K + (ib - ia) * k) * NC + ja * K + (jb - ja) * k);
  };
  return { n: NR * NC, uv, faces, start, node: Uint32Array.from(node), w: Float32Array.from(w), l: Float32Array.from(l), between };
}

/** Mặt người liền khối từ cổ tới mông và tới cổ tay: hợp trơn của thân và hai tay, dựng bằng lưới ô vuông `step` cm. */
export function wholeBody(m: Body, step = .9): { pos: Float32Array; nrm: Float32Array; faces: number[] } {
  const F = (x: number, y: number, z: number) => { // thân: chia cho độ dốc để gần đúng khoảng cách thật
    const e = .4, f = m.F(x, y, z);
    if (f > 9 || f < -7) return f;
    return f / Math.max(1, Math.hypot(m.F(x + e, y, z) - f, m.F(x, y + e, z) - f, m.F(x, y, z + e) - f) / e);
  };
  const smin = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - (h * h * k) / 4; };
  const arm = (A: Body["arms"][number], x: number, y: number, z: number) => { // cổ tay hơi dẹt để khớp bàn tay
    const a = x - A.a[0], b = y - A.a[1], c = z - A.a[2], s = a * A.d[0] + b * A.d[1] + c * A.d[2], t = Math.min(A.wrist, Math.max(0, s)), k = Math.max(0, (t / A.wrist - 2 / 3) * 3);
    const p = a - A.d[0] * t, q = b - A.d[1] * t, r = c - A.d[2] * t, n = Math.hypot(A.d[0], A.d[1]), o = (p * -A.d[1] + q * A.d[0]) / n, e = Math.max(0, p * p + q * q + r * r - o * o);
    return Math.hypot(o / (1 - .14 * k), Math.sqrt(e) / (1 + .1 * k)) - m.rad(A, t);
  };
  const f = (x: number, y: number, z: number) => smin(F(x, y, z), arm(m.arms[x > 0 ? 0 : 1], x, y, z), y < m.chestY ? 1.5 : 5);
  const A = m.arms[0], w = Math.abs(A.a[0] + A.d[0] * A.wrist) + 6, lo = Math.min(m.bottom, A.a[1] + A.d[1] * A.wrist - 5), D = 20;
  const nx = Math.ceil((2 * w) / step), ny = Math.ceil((m.top - lo) / step) + 3, nz = Math.ceil((2 * D) / step), at = (i: number, j: number, k: number) => (j * nz + k) * nx + i;
  const X = (i: number) => (i - (nx - 1) / 2) * step, Y = (j: number) => lo + j * step, Z = (k: number) => -D + k * step;
  const val = new Float32Array(nx * ny * nz);
  for (let j = 0; j < ny; j++) for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) val[at(i, j, k)] = Y(j) < m.bottom ? arm(m.arms[X(i) > 0 ? 0 : 1], X(i), Y(j), Z(k)) : f(X(i), Y(j), Z(k));
  const id = new Int32Array(val.length).fill(-1), pos: number[] = [], nrm: number[] = [], faces: number[] = [];
  for (let j = 0; j + 1 < ny; j++) for (let k = 0; k + 1 < nz; k++) for (let i = 0; i + 1 < nx; i++) {
    let sx = 0, sy = 0, sz = 0, n = 0;
    for (let e = 0; e < 12; e++) { // điểm cắt trên 12 cạnh của ô
      const ax = e >> 2, u = e & 1, v = (e >> 1) & 1, a = ax === 0 ? [0, u, v] : ax === 1 ? [u, 0, v] : [u, v, 0], b = [...a]; b[ax] = 1;
      const p = val[at(i + a[0], j + a[1], k + a[2])], q = val[at(i + b[0], j + b[1], k + b[2])];
      if (p < 0 === q < 0) continue;
      const t = p / (p - q);
      sx += a[0] + (b[0] - a[0]) * t; sy += a[1] + (b[1] - a[1]) * t; sz += a[2] + (b[2] - a[2]) * t; n++;
    }
    if (!n) continue;
    let x = X(i + sx / n), y = Y(j + sy / n), z = Z(k + sz / n), g = [0, 1, 0];
    for (let s = 0; s < 3; s++) { // kéo điểm về đúng mặt cong
      const e = .3, c = f(x, y, z); g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)].map((q) => q / (2 * e));
      const L = Math.max(.2, g[0] ** 2 + g[1] ** 2 + g[2] ** 2), d = Math.max(-step, Math.min(step, c)) / L;
      if (s < 2 && y > m.bottom + step) { x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; }
    }
    const L = Math.hypot(g[0], g[1], g[2]) || 1;
    id[at(i, j, k)] = pos.length / 3; pos.push(x, Math.min(m.top, y), z); nrm.push(g[0] / L, g[1] / L, g[2] / L);
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (Math.min(a, b, c, d) >= 0) faces.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])); };
  for (let j = 1; j + 1 < ny; j++) for (let k = 1; k + 1 < nz; k++) for (let i = 1; i + 1 < nx; i++) {
    const p = val[at(i, j, k)] < 0;
    if (p !== val[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !p);
    if (p !== val[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !p);
    if (p !== val[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !p);
  }
  return { pos: Float32Array.from(pos), nrm: Float32Array.from(nrm), faces };
}
