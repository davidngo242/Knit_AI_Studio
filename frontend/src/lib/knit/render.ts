import { isTuck } from "./engine";
import type { GaugeInfo, GridResult, Project } from "./types";

/** Vẽ lưới màu thu nhỏ (thẻ thư viện, phương án). Ô mũi chữ nhật theo tỷ lệ kim/hàng. */
export function renderGrid(cv: HTMLCanvasElement, P: Project, g: GridResult, G: GaugeInfo, maxPx = 480) {
  const s = Math.max(1, Math.floor(maxPx / P.W)), rh = s * (G.npc / G.rpc);
  cv.width = P.W * s;
  cv.height = Math.max(1, Math.round(P.H * rh));
  const x = cv.getContext("2d")!;
  x.clearRect(0, 0, cv.width, cv.height);
  for (let r = 0; r < P.H; r++) for (let c = 0; c < P.W; c++) {
    const v = g.m[r][c];
    if (v < 0) continue;
    x.fillStyle = P.pal[v];
    x.fillRect(c * s, Math.floor(r * rh), s, Math.ceil(rh));
  }
}

/** Mô phỏng vân vải giản lược: mặt phải chữ V, mặt trái gạch ngang, bắt sợi chấm sáng. */
export function simTo(cv: HTMLCanvasElement, P: Project, g: GridResult, wpx: number, ratio: number) {
  const z = Math.max(2, wpx / P.W), rh = ((z * ratio) / 100) * 1.1;
  cv.width = Math.round(P.W * z);
  cv.height = Math.round(P.H * rh);
  const x = cv.getContext("2d")!;
  x.clearRect(0, 0, cv.width, cv.height);
  for (let r = 0; r < P.H; r++) for (let c = 0; c < P.W; c++) {
    const v = g.m[r][c];
    if (v < 0) continue;
    const px = c * z, py = r * rh, st = g.S[r][c];
    x.fillStyle = P.pal[v]; x.fillRect(px, py, z + 0.5, rh + 0.5);
    if (st === 2) { x.fillStyle = "rgba(0,0,0,.35)"; x.fillRect(px, py + rh * 0.35, z, rh * 0.3); }
    else if (isTuck(st)) { x.fillStyle = "rgba(255,255,255,.4)"; x.beginPath(); x.arc(px + z / 2, py + rh / 2, z * 0.35, 0, 6.3); x.fill(); }
    else {
      x.fillStyle = "rgba(0,0,0,.25)"; x.beginPath();
      x.moveTo(px + z / 2, py + rh); x.lineTo(px, py + rh * 0.15); x.lineTo(px + z * 0.22, py);
      x.lineTo(px + z / 2, py + rh * 0.62); x.lineTo(px + z * 0.78, py); x.lineTo(px + z, py + rh * 0.15);
      x.closePath(); x.fill();
    }
  }
}

export function thumbDataUrl(P: Project, g: GridResult, G: GaugeInfo) {
  const c = document.createElement("canvas");
  renderGrid(c, P, g, G, 320);
  return c.toDataURL("image/png");
}
