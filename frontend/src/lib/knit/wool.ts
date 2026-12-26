/* Vẽ lưới mũi thành mặt vải len: mỗi mũi hai chân sợi chữ V có khối sáng tối, mặt trái là gờ ngang, sợi đậm nhạt không đều.
   Chỉ là hình để nhìn; lưới, kiểm lỗi và file xuất không đọc gì ở đây. */
import { hex2 } from "./engine";
import { tileRows } from "./tiles";
import type { GridResult, Project } from "./types";

type Kind = 0 | 1; // 0 mặt phải (chữ V), 1 mặt trái (gờ ngang)
const LEVELS = 16, LO = 0.74, HI = 1.12;

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hash = (r: number, c: number) => { let h = (r * 374761393 + c * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
/** Nhiễu mượt 0..1, ô lưới `s` mũi: chỗ sợi dày, chỗ sợi mảnh. */
const soft = (r: number, c: number, s: number) => {
  const y = r / s, x = c / s, r0 = Math.floor(y), c0 = Math.floor(x), f = (t: number) => t * t * (3 - 2 * t), fy = f(y - r0), fx = f(x - c0);
  const a = hash(r0, c0), b = hash(r0, c0 + 1), d = hash(r0 + 1, c0), e = hash(r0 + 1, c0 + 1);
  return (a + (b - a) * fx) * (1 - fy) + (d + (e - d) * fx) * fy;
};

/** Độ nổi của một điểm trong mũi: 0 = khe giữa hai sợi, 1 = đỉnh sợi; `tw` = vân xoắn. */
function relief(kind: Kind, u: number, v: number, w: number, h: number): { z: number; side: number; tw: number } {
  let z = 0, side = 0, tw = 0;
  if (kind === 0) {
    const left = u < 0.5, x = left ? u : 1 - u; // hai chân đối xứng qua trục giữa
    for (let k = -1; k <= 1; k++) {
      const dx = (x - 0.27) * w, dy = (v - 0.5 - k) * h, th = 0.46;
      const a = dx * Math.cos(th) - dy * Math.sin(th), b = dx * Math.sin(th) + dy * Math.cos(th);
      const q = 1 - (a / (0.235 * w)) ** 2 - (b / (0.74 * h)) ** 2;
      if (q > z * z) { z = Math.sqrt(q); side = (a / (0.235 * w)) * (left ? 1 : -1); tw = Math.sin((b / h) * 15 + (a / w) * 9); }
    }
  } else {
    for (let k = -1; k <= 1; k++) {
      const arc = 0.2 * Math.cos((u - 0.5) * 2 * Math.PI), b = v - 0.5 - k + arc * 0.7;
      const q = 1 - (b / 0.4) ** 2;
      if (q > z * z) { z = Math.sqrt(q) * (0.86 + 0.14 * Math.cos((u - 0.5) * 2 * Math.PI)); side = b / 0.4; tw = Math.sin(u * 14 + b * 6); }
    }
  }
  return { z, side, tw };
}

/** Bảng mũi vẽ sẵn: hàng = màu × mặt vải, cột = mức sáng. */
export interface WoolSheet { cv: HTMLCanvasElement; w: number; h: number }
/** `px`: bề rộng một mũi trên màn hình (pixel thật). Mũi nhỏ hơn 4 px thì giảm dần nét chữ V, để nguyên sẽ sinh vệt sọc giả; chỉ còn thớ len và gân bo. */
export const woolDetail = (px: number) => (px >= 4 ? 1 : px >= 3 ? 0.6 : px >= 2.3 ? 0.3 : 0.08);
export function woolSheet(pal: string[], w: number, h: number, detail = 1): WoolSheet {
  const cv = document.createElement("canvas"); cv.width = w * LEVELS; cv.height = h * 2 * pal.length;
  const x = cv.getContext("2d")!, img = x.createImageData(cv.width, cv.height), d = img.data;
  const big = w >= 12 ? 1 : 0.45; // mũi nhỏ thì vân xoắn chỉ thành nhiễu
  pal.forEach((hex, i) => {
    const rgb = hex2(hex), lum = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255;
    for (const kind of [0, 1] as Kind[]) for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      // lấy 4 điểm trong một pixel cho nét không răng cưa
      let z = 0, side = 0, tw = 0;
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) { const q = relief(kind, (px + ox) / w, (py + oy) / h, w, h); z += q.z / 4; side += q.side / 4; tw += (q.tw * q.z) / 4; }
      const body = 0.92 + 0.07 * lum + (0.5 * z - 0.37 - 0.07 * side + 0.05 * big * tw) * detail;
      const shine = (0.12 + (Math.max(0, z - 0.55) - 0.12) * detail) * (0.1 + 0.16 * (1 - lum)); // sợi sẫm cần viền sáng mới thấy khối
      for (let l = 0; l < LEVELS; l++) {
        const f = body * (LO + ((HI - LO) * l) / (LEVELS - 1)) * (kind ? 0.8 + 0.13 * detail : 1), o = ((py + (i * 2 + kind) * h) * cv.width + px + l * w) * 4;
        for (let k = 0; k < 3; k++) { const v = rgb[k] * f; d[o + k] = v + (255 - v) * shine; }
        d[o + 3] = 255;
      }
    }
  });
  x.putImageData(img, 0, 0);
  return { cv, w, h };
}

const purl = (st: number) => st === 2 || st === 12 || st === 52;
/** Mức sáng của một mũi: sợi không đều, vải gợn nhẹ, mép cuộn vào trong. */
function shadeAt(P: Project, r: number, c: number) {
  const on = (y: number, x: number) => !!P.mask[y]?.[x];
  let v = 0.97 + (hash(r, c) - 0.5) * 0.09 + (soft(r, c, 5) - 0.5) * 0.05 + (soft(r + 90, c * 1.4, 60) - 0.5) * 0.07;
  for (let k = 1; k <= 4; k++) if (!on(r, c - k) || !on(r, c + k)) { v -= 0.045 * (5 - k); break; }
  if (!on(r + 1, c) || !on(r - 1, c)) v -= 0.08;
  return Math.round(clamp((v - LO) / (HI - LO), 0, 1) * (LEVELS - 1));
}
/** Mức sáng chỉ theo hình mảnh, không theo màu: tính một lần cho mỗi hình (0 = chưa tính). */
const levels = new WeakMap<Project["mask"], Uint8Array>();
function level(P: Project, r: number, c: number) {
  let a = levels.get(P.mask);
  if (!a) levels.set(P.mask, (a = new Uint8Array(P.W * P.H)));
  const i = r * P.W + c;
  return (a[i] ||= shadeAt(P, r, c) + 1) - 1;
}

/** Ô trong bảng mũi của mũi (r, c): cột mức sáng và hàng màu × mặt vải; -1 = ngoài hình mảnh. */
function slot(P: Project, g: GridResult, r: number, c: number) {
  const v = g.m[r][c];
  return v < 0 ? -1 : (v * 2 + (purl(g.S[r][c]) ? 1 : 0)) * LEVELS + level(P, r, c);
}
const put = (x: CanvasRenderingContext2D, s: WoolSheet, k: number, dx: number, dy: number) =>
  x.drawImage(s.cv, (k % LEVELS) * s.w, Math.floor(k / LEVELS) * s.h, s.w, s.h, dx, dy, s.w, s.h);

/** Vẽ một mũi vào ô (c, r); ngoài hình mảnh thì để trống. Dùng khi chỉ vài mũi đổi. */
export function woolCell(x: CanvasRenderingContext2D, s: WoolSheet, P: Project, g: GridResult, r: number, c: number) {
  const k = slot(P, g, r, c);
  if (k >= 0) put(x, s, k, c * s.w, r * s.h);
}

/** Vẽ lại cả mảnh trên canvas đã đặt đúng cỡ. */
export function woolAll(x: CanvasRenderingContext2D, s: WoolSheet, P: Project, g: GridResult) { for (const row of woolRows(x, s, P, g)) void row; }
/** Như woolAll, từng hàng một. */
export const woolRows = (x: CanvasRenderingContext2D, s: WoolSheet, P: Project, g: GridResult) =>
  tileRows(x, P.W, P.H, s.w, s.h, (r, c) => slot(P, g, r, c), (t, r, c) => put(t, s, slot(P, g, r, c), 0, 0));

/** Cả mảnh thành vải; `w` px cho một mũi, `px` như woolDetail. */
export function woolTo(cv: HTMLCanvasElement, P: Project, g: GridResult, w: number, ratio: number, px = w) {
  const s = woolSheet(P.pal, w, Math.max(2, Math.round((w * ratio) / 100)), woolDetail(px));
  cv.width = P.W * s.w; cv.height = P.H * s.h;
  woolAll(cv.getContext("2d")!, s, P, g);
}
