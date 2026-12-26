/* Ma nơ canh nam, nữ size S–XL. Đơn vị cm, y hướng lên, y = 0 ở chân cổ (điểm vai trong).
   Nguồn số đo và phần nào còn ước lượng: docs/ky-thuat/17-ao-3d.md mục 2. */
import { STANDARDS, type StdId } from "./standards";
import type { BodySize, Person, Sex } from "./types";

export const BODY_SIZES = ["S", "M", "L", "XL"] as const;

const row = (height: number, chest: number, waist: number, hip: number, back: number, shoulder: number, neck: number, arm: number, wrist: number, armLen: number): BodySize => ({ height, chest, waist, hip, back, shoulder, neck, arm, wrist, armLen });
/* Cao, ngực, mông: giữa khoảng của bảng size Canifa. Eo, dài lưng, vai, cổ, bắp tay, dài tay: tính từ bảng kích thước cơ thể của
   TCVN 5782:2009 (phụ lục 4, 5) theo chiều cao và vòng ngực đó; ngực trên 90 (nữ), 94 (nam) là kéo dài ra ngoài bảng. Cổ tay: ước lượng. */
export const STD_BODIES: Record<Sex, Record<string, BodySize>> = {
  nu: {
    S: row(153, 80.5, 66, 89, 38.7, 38.3, 33.5, 24, 14.8, 50.3), M: row(159, 84.5, 69, 92, 40, 39.2, 35.3, 25.4, 15.2, 52.3),
    L: row(162.5, 91, 73, 96, 41, 40.3, 36.7, 27, 15.7, 53.5), XL: row(164, 96.5, 76.5, 100, 41.7, 41.1, 37.5, 28.1, 16.2, 54),
  },
  nam: {
    S: row(165, 86, 75, 87, 42.2, 42.9, 38.6, 26, 16.4, 55.6), M: row(171, 91, 80.5, 92, 43.2, 44.1, 40.7, 27.3, 17, 57.7),
    L: row(173, 96, 86.5, 97, 43.5, 45.5, 42.3, 28.6, 17.5, 58.3), XL: row(175, 101, 93, 102, 43.8, 46.8, 43.8, 30, 18, 59),
  },
};

/** Khoảng nhận số đo riêng (cm): người lớn. Ngoài khoảng này hình dựng ra không còn ra dáng người. */
export const LIMITS: Record<keyof BodySize, [min: number, max: number]> = { height: [140, 205], chest: [70, 140], waist: [52, 140], hip: [72, 150], back: [32, 52], shoulder: [32, 58], neck: [28, 54], arm: [18, 48], wrist: [12, 24], armLen: [42, 72] };
const inside = (k: keyof BodySize, v: number) => Math.min(LIMITS[k][1], Math.max(LIMITS[k][0], v));
/** Đủ bộ số đo của một người: số nào chưa nhập thì suy từ bảng size, dài theo chiều cao, vòng theo vòng ngực (kéo dài ở hai đầu). */
export function personSize(sex: Sex, p: Person["size"]): BodySize {
  const T = BODY_SIZES.map((s) => STD_BODIES[sex][s]), M = STD_BODIES[sex].M, out = { height: p.height ?? M.height, chest: p.chest ?? M.chest } as BodySize;
  const along = (by: "height" | "chest", k: keyof BodySize) => {
    let i = 0;
    while (i + 2 < T.length && T[i + 1][by] < out[by]) i++;
    return T[i][k] + ((out[by] - T[i][by]) / (T[i + 1][by] - T[i][by])) * (T[i + 1][k] - T[i][k]);
  };
  for (const k of Object.keys(LIMITS) as (keyof BodySize)[]) {
    const v = k === "height" || k === "chest" ? out[k] : p[k] ?? (k === "back" || k === "armLen" ? (M[k] * out.height) / M.height : along("chest", k));
    out[k] = Math.round(inside(k, v) * 10) / 10;
  }
  return out;
}
/** Chuẩn đang chọn và số xưởng tự sửa (chỉ các ô đã nhập), lưu riêng cho từng chuẩn. */
export type BodyEdits = Record<Sex, Record<string, Partial<BodySize>>>;
export type BodyTable = { std: StdId } & Record<StdId, BodyEdits>;
/** Số của một chuẩn: đủ 10 số; `from` là các số nguồn có (số còn lại do app suy ra). */
export function standardSize(std: StdId, sex: Sex, s: string): { size: BodySize; from: Set<keyof BodySize> } {
  const rows = STANDARDS[std].rows, i = BODY_SIZES.indexOf(s as (typeof BODY_SIZES)[number]), vn = STD_BODIES[sex][s];
  if (!rows) return { size: vn, from: new Set((Object.keys(LIMITS) as (keyof BodySize)[]).filter((k) => k !== "wrist")) };
  const got = rows[sex][i], from = new Set(Object.keys(got) as (keyof BodySize)[]);
  // Nguồn Nhật không có nam XL: ngoại suy một bước 8 cm ngực như từ S tới L
  const basis = from.size ? got : { chest: rows[sex][i - 1].chest! + 8, waist: rows[sex][i - 1].waist! + 9, height: rows[sex][i - 1].height };
  return { size: { ...personSize(sex, { height: vn.height, ...basis }), ...basis } as BodySize, from };
}
const withTable = (t?: BodyTable) => Object.fromEntries((["nu", "nam"] as const).map((x) => [x, Object.fromEntries(BODY_SIZES.map((s) => [s, { ...standardSize(t?.std ?? "vn", x, s).size, ...t?.[t.std]?.[x]?.[s] }]))])) as Record<Sex, Record<string, BodySize>>;
/** Số "Phổ thông" đang dùng cho dáng ma nơ canh. Dáng gốc, số đo "Tùy chỉnh" và cách chọn size áo vẫn theo bảng Việt Nam. */
export let BODIES = withTable();
export let BODY_STD: StdId = "vn";
export function setBodies(t: BodyTable) { BODIES = withTable(t); BODY_STD = t.std; }

/** Số đo của người mặc áo này. */
export const sizeOf = (g: { sex: Sex; body: string; person?: Person }): BodySize => (g.person ? personSize(g.sex, g.person.size) : BODIES[g.sex][g.body] ?? BODIES[g.sex].M);
/** Size phổ thông gần người này nhất, theo số lớn hơn giữa vòng ngực và vòng mông. */
export function nearSize(sex: Sex, b: BodySize): string {
  const at = (k: "chest" | "hip") => { const i = BODY_SIZES.findIndex((s, j) => j + 1 === BODY_SIZES.length || b[k] <= (STD_BODIES[sex][s][k] + STD_BODIES[sex][BODY_SIZES[j + 1]][k]) / 2); return i; };
  return BODY_SIZES[Math.max(at("chest"), at("hip"))];
}

/** Khối nổi trên thân: hướng (độ, 0 = trước ngực, đối xứng hai bên), độ cao, bề rộng theo hướng và theo y, nổi bao nhiêu cm. */
type Bump = [deg: number, y: number, sd: number, sy: number, h: number];
/** Vòng thân: nửa rộng, sâu trước, sâu sau, tâm z, độ vuông (2 = elip). */
type Ring = [y: number, a: number, f: number, b: number, z: number, n: number];
/* Dáng size M. Các vòng cổ, ngực, eo, mông được phóng cho đúng số đo ở trên; eo dời theo số dài lưng. */
const SHAPE: Record<Sex, { ref: number; chest: number; waist: number; hip: number; rings: Ring[]; bumps: Bump[] }> = {
  nu: {
    ref: 159, chest: -25, waist: -39.5, hip: -59,
    rings: [
      [10, 4.5, 4.7, 4.9, 2.6, 2], [6, 4.5, 4.7, 5, 1.9, 2], [3, 5.2, 5.2, 5.6, .9, 2], [1, 6.2, 5.6, 6.2, 0, 2], [0, 7.4, 5.8, 6.6, -.4, 2], [-1.4, 10.6, 6.1, 7.2, -.9, 2.1], [-2.8, 13.8, 6.5, 7.9, -1.2, 2.2],
      [-4.4, 16.2, 7, 8.6, -1.3, 2.3], [-7, 17.2, 7.8, 9.4, -1.2, 2.4], [-12, 16.2, 8.9, 9.8, -.7, 2.4], [-18, 14.6, 9.7, 9.5, -.2, 2.3], [-25, 13.7, 9.8, 8.8, .1, 2.25], [-32, 12.6, 9.3, 7.9, .3, 2.2],
      [-39.5, 11.8, 8.8, 7.4, .2, 2.15], [-48, 14.3, 9.7, 8.9, -.2, 2.2], [-59, 16.6, 9.4, 10.2, -.6, 2.3], [-67, 16.4, 9, 9.9, -.6, 2.3], [-76, 15.4, 8.8, 9, -.3, 2.3],
    ],
    bumps: [[37, -25.5, 17, 4.6, 3.3], [30, -58, 24, 7, 0], [152, -58, 22, 7, 1.7], [146, -14, 20, 6, .7], [180, -34, 14, 12, -.6]],
  },
  nam: {
    ref: 171, chest: -23.5, waist: -42.5, hip: -62,
    rings: [
      [10, 5.5, 5.7, 5.7, 2.4, 2], [6, 5.5, 5.6, 5.9, 1.8, 2], [3, 6.3, 6.1, 6.6, .8, 2], [1, 7.4, 6.5, 7.2, 0, 2], [0, 8.8, 6.7, 7.6, -.4, 2], [-1.4, 12, 7, 8.2, -.9, 2.1], [-2.8, 15.4, 7.4, 8.9, -1.2, 2.2],
      [-4.6, 18.3, 8, 9.6, -1.3, 2.35], [-7.5, 19.4, 8.9, 10.4, -1.2, 2.45], [-13, 18.4, 10, 10.7, -.8, 2.5], [-23.5, 16.4, 10.4, 10.2, -.2, 2.45], [-33, 14.8, 10, 9.2, .1, 2.35],
      [-42.5, 13.9, 9.9, 8.6, .2, 2.25], [-51, 14.9, 10.2, 9.2, 0, 2.3], [-62, 16.2, 9.8, 10.2, -.4, 2.4], [-70, 16.2, 9.4, 10, -.4, 2.4], [-79, 15.4, 9.2, 9.2, -.2, 2.35],
    ],
    bumps: [[34, -20, 22, 5.5, 1.2], [152, -61, 22, 7, 1.4], [142, -15, 20, 7, .9], [180, -34, 14, 13, -.8]],
  },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t, clamp = (v: number) => Math.min(1, Math.max(0, v)), TAU = Math.PI * 2;
const NA = 96, STEP = .5; // bảng bán kính: 96 hướng, mỗi nửa cm một vòng

export interface Arm { s: number; a: number[]; d: number[]; r: [number, number][]; len: number; /** Từ vai tới cổ tay. */ wrist: number }
export interface Body {
  sex: Sex; size: BodySize; arms: Arm[]; top: number; bottom: number; chestY: number; waistY: number; hipY: number;
  /** Khung chữ nhật của vòng thân: [y, nửa rộng, nửa sâu, tâm z]. */
  at: (y: number) => [number, number, number, number]; rad: (m: Arm, t: number) => number;
  /** Điểm trên mặt thân ở độ cao y, hướng a (rad, 0 = trước ngực); `out` = nhô ra thêm bao nhiêu cm. */
  skin: (y: number, a: number, out?: number) => [number, number, number];
  /** Khoảng cách có dấu gần đúng tới mặt thân (âm = nằm trong người). */
  F: (x: number, y: number, z: number) => number;
  /** Số đo vòng như thước dây: căng qua chỗ lõm. */
  girth: (y: number) => number;
}

/** Chu vi bao lồi của một vòng bán kính. */
function tape(r: ArrayLike<number>, o = 0): number {
  const p = Array.from({ length: NA }, (_, i) => [Math.sin((i / NA) * TAU) * r[o + i], Math.cos((i / NA) * TAU) * r[o + i]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (l: number[][]) => { const h: number[][] = []; for (const q of l) { while (h.length > 1 && (h[h.length - 1][0] - h[h.length - 2][0]) * (q[1] - h[h.length - 2][1]) - (h[h.length - 1][1] - h[h.length - 2][1]) * (q[0] - h[h.length - 2][0]) <= 0) h.pop(); h.push(q); } return h; };
  const h = [...half(p).slice(0, -1), ...half(p.reverse()).slice(0, -1)];
  return h.reduce((s, q, i) => { const n = h[(i + 1) % h.length]; return s + Math.hypot(q[0] - n[0], q[1] - n[1]); }, 0);
}

const made = new Map<string, Body>();
/** Người theo số đo; vài người gần nhất được nhớ lại để vào màn Áo 3D khỏi dựng lại. */
export function makeBody(sex: Sex, of: string | BodySize): Body {
  const size = { ...(typeof of === "string" ? BODIES[sex][of] ?? BODIES[sex].M : of) }, key = sex + JSON.stringify([size, STD_BODIES[sex].M]);
  const b = made.get(key) ?? shapeBody(sex, size);
  made.delete(key); made.set(key, b);
  if (made.size > 6) made.delete(made.keys().next().value!);
  return b;
}
function shapeBody(sex: Sex, size: BodySize): Body {
  const S = SHAPE[sex], l = size.height / S.ref;
  const top = S.rings[0][0] * l, bottom = S.rings[S.rings.length - 1][0] * l, chestY = S.chest * l, hipY = S.hip * l, waistY = Math.min(chestY - 7 * l, Math.max(hipY + 10 * l, S.waist * (size.back / STD_BODIES[sex].M.back)));
  const real = (y: number) => (y === S.waist ? waistY : y > S.waist ? (y > S.chest ? y * l : lerp(chestY, waistY, (y - S.chest) / (S.waist - S.chest))) : y > S.hip ? lerp(waistY, hipY, (y - S.waist) / (S.hip - S.waist)) : y * l);
  const st = S.rings.map((r): Ring => [real(r[0]), r[1], r[2], r[3], r[4], r[5]]), bumps = S.bumps.map(([d, y, sd, sy, h]) => [(d * Math.PI) / 180, real(y), (sd * Math.PI) / 180, sy * l, h]);
  const smooth = (y: number): Ring => {
    if (y >= top) return st[0];
    if (y <= bottom) return st[st.length - 1];
    let i = 0;
    while (st[i + 1][0] > y) i++;
    const p = st[Math.max(0, i - 1)], a = st[i], b = st[i + 1], q = st[Math.min(st.length - 1, i + 2)], h = b[0] - a[0], t = (y - a[0]) / h;
    const cr = (j: number) => { // Hermite, độ dốc theo khoảng cách thật giữa các vòng
      const ma = ((b[j] - p[j]) / (b[0] - p[0])) * h, mb = ((q[j] - a[j]) / (q[0] - a[0])) * h, t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * a[j] + (t3 - 2 * t2 + t) * ma + (3 * t2 - 2 * t3) * b[j] + (t3 - t2) * mb;
    };
    return [y, cr(1), cr(2), cr(3), cr(4), cr(5)];
  };
  const radii = (y: number) => {
    const [, a, f, b, , n] = smooth(y);
    return Float64Array.from({ length: NA }, (_, i) => {
      const w = (i / NA) * TAU, s = Math.abs(Math.sin(w)), c = Math.cos(w), u = Math.min(w, TAU - w);
      let r = ((s / a) ** n + (Math.abs(c) / (c > 0 ? f : b)) ** n) ** (-1 / n);
      for (const [d, by, sd, sy, h] of bumps) r += h * Math.exp(-(((u - d) / sd) ** 2 + ((y - by) / sy) ** 2) / 2);
      return r;
    });
  };
  const fit = (y: number, girth: number) => girth / tape(radii(y));
  const kn = fit(2 * l, size.neck), kc = fit(chestY, size.chest), kw = fit(waistY, size.waist), kh = fit(hipY, size.hip), ks = size.shoulder / STD_BODIES[sex].M.shoulder;
  const marks: [number, number, number][] = [[top, kn, kn], [.5 * l, kn, kn], [-4 * l, ks, (kn + kc) / 2], [-9 * l, ks, kc], [chestY, kc, kc], [waistY, kw, kw], [hipY, kh, kh], [bottom, kh, kh]];
  const k = (y: number, j: 1 | 2) => { let i = 0; while (i + 2 < marks.length && marks[i + 1][0] > y) i++; const p = marks[i], q = marks[i + 1], t = clamp((p[0] - y) / (p[0] - q[0])); return lerp(p[j], q[j], t * t * (3 - 2 * t)); };

  // bảng bán kính, để va chạm với vải chạy nhanh
  const NY = Math.ceil((top - bottom) / STEP) + 1, R = new Float32Array(NY * NA), zc = new Float32Array(NY), box: [number, number][] = [];
  for (let i = 0; i < NY; i++) {
    const y = Math.min(top, bottom + i * STEP), r = radii(y), kx = k(y, 1), kz = k(y, 2);
    zc[i] = smooth(y)[4];
    let mx = 0, mz = 0;
    for (let j = 0; j < NA; j++) { // phóng ngang và sâu khác nhau thì hướng cũng lệch: lấy bán kính của elip đã phóng
      const w = (j / NA) * TAU, s = Math.sin(w), c = Math.cos(w), v = Math.atan2(s / kx, c / kz), q = (((v + TAU) % TAU) / TAU) * NA, a = Math.floor(q) % NA;
      const rr = lerp(r[a], r[(a + 1) % NA], q - Math.floor(q)) / Math.hypot(s / kx, c / kz);
      R[i * NA + j] = rr; mx = Math.max(mx, Math.abs(s) * rr); mz = Math.max(mz, Math.abs(c) * rr);
    }
    box.push([mx, mz]);
  }
  const line = (y: number) => { const q = Math.min(NY - 1.001, Math.max(0, (y - bottom) / STEP)), i = Math.floor(q); return [i, q - i]; };
  const radius = (y: number, a: number) => {
    const [i, t] = line(y), q = (((a % TAU) + TAU) % TAU) / TAU * NA, j = Math.floor(q) % NA, e = (j + 1) % NA, u = q - Math.floor(q), o = i * NA;
    return lerp(lerp(R[o + j], R[o + e], u), lerp(R[o + NA + j], R[o + NA + e], u), t);
  };
  const mid = (y: number) => { const [i, t] = line(y); return lerp(zc[i], zc[i + 1], t); };

  const tilt = (24 * Math.PI) / 180, ua = size.arm / TAU, wr = size.wrist / TAU, L = size.armLen, r0 = ua * (sex === "nam" ? 1.26 : 1.18), x0 = size.shoulder / 2 - r0 + .9;
  const arms = [1, -1].map((s): Arm => {
    const d = [Math.sin(tilt) * s, -Math.cos(tilt), .07], n = Math.hypot(...d);
    return { s, a: [x0 * s, -3.6 * l - r0, -1], d: d.map((v) => v / n), len: L + 8, wrist: L, r: [[0, r0], [L * .1, ua * 1.17], [L * .22, ua * 1.04], [L * .34, ua], [L * .46, ua * .88], [L * .53, ua * .86], [L * .62, ua * .9], [L * .76, ua * .76], [L * .9, wr * 1.06], [L, wr], [L + 8, wr]] };
  });
  const rad = (m: Arm, t: number) => {
    const r = m.r;
    if (t <= 0) return r[0][1];
    for (let i = 0; i + 1 < r.length; i++) if (t <= r[i + 1][0]) { const u = (t - r[i][0]) / (r[i + 1][0] - r[i][0]); return lerp(r[i][1], r[i + 1][1], u * u * (3 - 2 * u)); }
    return r[r.length - 1][1];
  };
  return {
    sex, size, arms, top, bottom, chestY, waistY, hipY, rad,
    at: (y) => { const [i, t] = line(y); return [y, lerp(box[i][0], box[i + 1][0], t), lerp(box[i][1], box[i + 1][1], t), mid(y)]; },
    skin: (y, a, out = 0) => { const r = radius(y, a) + out; return [Math.sin(a) * r, y, Math.cos(a) * r + mid(y)]; },
    F: (x, y, z) => { const c = z - mid(y); return Math.hypot(x, c) - radius(y, Math.atan2(x, c)); },
    girth: (y) => { const [i, t] = line(y); return tape(R, (t > .5 ? i + 1 : i) * NA); },
  };
}
