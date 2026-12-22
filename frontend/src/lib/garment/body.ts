/* Ma nơ canh nam, nữ size S–XL. Đơn vị cm, y hướng lên, y = 0 ở đỉnh vai.
   Nguồn số đo và phần nào còn ước lượng: docs/ky-thuat/17-ao-3d.md mục 2. */
import type { Sex } from "./types";

export const BODY_SIZES = ["S", "M", "L", "XL"] as const;
export interface BodySize { height: number; chest: number; waist: number; hip: number; shoulder: number; neck: number; arm: number; wrist: number; armLen: number }

const row = (height: number, chest: number, waist: number, hip: number, shoulder: number, neck: number, arm: number, wrist: number, armLen: number): BodySize => ({ height, chest, waist, hip, shoulder, neck, arm, wrist, armLen });
/* Cao, ngực, mông: giữa khoảng của bảng size Canifa. Eo: ngực trừ 18 (nữ) hoặc 12 (nam) như bảng MUJI Việt Nam và Shopee.
   Vai: bảng áo thun nữ Canifa, bảng áo nam Shopee. Cổ, bắp tay, cổ tay, dài tay: ước lượng, chờ đo người thật. */
export const BODIES: Record<Sex, Record<string, BodySize>> = {
  nu: {
    S: row(153, 80.5, 62.5, 89, 35, 32, 26, 14.8, 49), M: row(159, 84.5, 66.5, 92, 36, 33.5, 27.5, 15.2, 50.5),
    L: row(162.5, 91, 73, 96, 37, 35, 29, 15.7, 51.5), XL: row(164, 96.5, 78.5, 100, 39, 36.5, 31, 16.2, 52),
  },
  nam: {
    S: row(165, 86, 74, 87, 41, 36, 28.5, 16.4, 54), M: row(171, 91, 79, 92, 43.5, 37.5, 30, 17, 55.5),
    L: row(173, 96, 84, 97, 45.5, 39, 31.5, 17.5, 56.5), XL: row(175, 101, 89, 102, 47.5, 40.5, 33.5, 18, 57),
  },
};

type Ring = [y: number, a: number, b: number, z: number];
/* Dáng của size M: [y, nửa rộng, nửa sâu, tâm z]; cỡ từng vòng được chỉnh lại cho khớp số đo ở trên. */
const SHAPE: Record<Sex, { ref: number; rings: Ring[]; chest: number; waist: number; hip: number }> = {
  nu: { ref: 159, chest: -19, waist: -38, hip: -57, rings: [[13, 5.2, 5.9, .9], [8, 5.3, 5.7, .6], [4, 5.8, 5.9, .2], [1, 7, 6.4, -.2], [-1.5, 10.5, 7, -.5], [-4, 14.4, 7.8, -.6], [-7, 16.6, 8.7, -.4], [-12, 16.8, 10.2, .1], [-19, 16, 11.9, .7], [-28, 14.6, 10.6, .4], [-38, 13.2, 9.3, 0], [-47, 14.8, 10.2, -.3], [-57, 17, 11.6, -.6], [-66, 16.9, 11.5, -.4], [-74, 15.6, 11, 0]] },
  nam: { ref: 171, chest: -20, waist: -42, hip: -61, rings: [[13, 6, 6.6, 1], [8, 6.2, 6.4, .6], [4, 7.4, 6.8, .1], [1, 9.8, 7.4, -.3], [-1.5, 14, 8.1, -.6], [-4, 17.4, 9, -.6], [-7, 18.9, 10, -.4], [-12, 18.6, 11, 0], [-20, 17.4, 11.3, .3], [-30, 16, 10.8, .3], [-42, 14.8, 10.2, .1], [-51, 15.2, 10.4, -.2], [-61, 16.1, 11, -.5], [-70, 16, 11, -.3], [-78, 15, 10.4, 0]] },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Chu vi elip (Ramanujan). */
export function ellipse(a: number, b: number) {
  const h = ((a - b) / (a + b)) ** 2;
  return Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h)));
}

export interface Arm { s: number; a: number[]; d: number[]; r: [number, number][]; len: number }
export interface Body {
  sex: Sex; size: BodySize; arms: Arm[]; top: number; bottom: number; chestY: number;
  at: (y: number) => Ring; rad: (m: Arm, t: number) => number;
  /** Khoảng cách có dấu gần đúng tới mặt thân (âm = nằm trong người). */
  F: (x: number, y: number, z: number) => number;
  girth: (y: number) => number;
}

export function makeBody(sex: Sex, sizeName: string): Body {
  const S = SHAPE[sex], size = BODIES[sex][sizeName] ?? BODIES[sex].M, l = size.height / S.ref, tilt = (27 * Math.PI) / 180;
  const ringAt = (y: number) => S.rings.find((r) => r[0] === y)!, fit = (y: number, girth: number) => girth / ellipse(ringAt(y)[1], ringAt(y)[2]);
  const fn = fit(8, size.neck), fc = fit(S.chest, size.chest), fw = fit(S.waist, size.waist), fh = fit(S.hip, size.hip);
  const fs = size.shoulder / BODIES[sex].M.shoulder; // vai: chỉ bề ngang
  const marks: [number, number, number][] = [[13, fn, fn], [4, fn, fn], [-4, fs, (fn + fc) / 2], [-7, fs, (fn + fc) / 2], [S.chest, fc, fc], [S.waist, fw, fw], [S.hip, fh, fh], [-90, fh, fh]];
  const k = (y: number, j: 1 | 2) => { let i = 0; while (i + 2 < marks.length && marks[i + 1][0] > y) i++; const p = marks[i], q = marks[i + 1]; return lerp(p[j], q[j], Math.min(1, Math.max(0, (p[0] - y) / (p[0] - q[0])))); };
  const st = S.rings.map(([y, a, b, z]): Ring => [y * l, a * k(y, 1), b * k(y, 2), z]);
  const top = st[0][0], bottom = st[st.length - 1][0];
  const at = (y: number): Ring => {
    if (y >= top) return st[0];
    if (y <= bottom) return st[st.length - 1];
    let i = 0;
    while (st[i + 1][0] > y) i++;
    const p = st[Math.max(0, i - 1)], a = st[i], b = st[i + 1], q = st[Math.min(st.length - 1, i + 2)], t = (y - a[0]) / (b[0] - a[0]);
    const cr = (j: number) => 0.5 * (2 * a[j] + (b[j] - p[j]) * t + (2 * p[j] - 5 * a[j] + 4 * b[j] - q[j]) * t * t + (3 * a[j] - p[j] - 3 * b[j] + q[j]) * t ** 3);
    return [y, cr(1), cr(2), cr(3)];
  };
  const ua = size.arm / 6.2832, wr = size.wrist / 6.2832, L = size.armLen, x0 = size.shoulder / 2 - (sex === "nam" ? 3 : 2);
  const arms = [1, -1].map((s): Arm => {
    const d = [Math.sin(tilt) * s, -Math.cos(tilt), 0.06], n = Math.hypot(...d);
    return { s, a: [x0 * s, -7 * l, -0.4], d: d.map((v) => v / n), len: L + 14, r: [[0, ua * 1.2], [L * .25, ua], [L * .5, ua * .84], [L * .75, ua * .74], [L, wr], [L + 4, wr * 1.12], [L + 9, wr * 1.18], [L + 14, wr * .8]] };
  });
  const rad = (m: Arm, t: number) => {
    const r = m.r;
    if (t <= 0) return r[0][1];
    for (let i = 0; i + 1 < r.length; i++) if (t <= r[i + 1][0]) return lerp(r[i][1], r[i + 1][1], (t - r[i][0]) / (r[i + 1][0] - r[i][0]));
    return r[r.length - 1][1];
  };
  const F = (x: number, y: number, z: number) => { const s = at(y); return (Math.hypot(x / s[1], (z - s[3]) / s[2]) - 1) * Math.min(s[1], s[2]); };
  return { sex, size, arms, top, bottom, chestY: S.chest * l, at, rad, F, girth: (y) => { const [, a, b] = at(y); return ellipse(a, b); } };
}
