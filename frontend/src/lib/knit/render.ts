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

/** Đường cổ đứt nét: mảnh 12G cắt cổ khi may nên lưới không khoét; viền trắng để thấy trên mọi màu sợi.
 *  `veil` (xem vân sợi): phủ màu nền lên phần sẽ cắt bỏ và kẻ như phấn may, nhìn ra ngay dáng cổ. */
export function neckGuide(x: CanvasRenderingContext2D, P: Project, cw: number, rh: number, px: number, veil?: string) {
  const neck = P.shape?.neck;
  if (!neck?.length) return;
  x.save(); x.lineCap = "round"; x.lineJoin = "round";
  const line = () => { // một nét liền: vai trái xuống đáy cổ rồi lên vai phải
    x.beginPath();
    const low = [...neck].sort((a, b) => a[0] - b[0]);
    low.forEach((n, i) => (i ? x.lineTo(n[1] * cw, (n[0] + 0.5) * rh) : x.moveTo(n[1] * cw, n[0] * rh)));
    low.reverse().forEach((n) => x.lineTo(n[2] * cw, (n[0] + 0.5) * rh));
  };
  if (veil) { const top = neck.reduce((a, b) => (b[0] < a[0] ? b : a)); line(); x.lineTo(top[2] * cw, top[0] * rh); x.closePath(); x.fillStyle = veil; x.globalAlpha = 0.86; x.fill(); x.globalAlpha = 1; }
  for (const [col, w, dash] of (veil ? [["rgba(27,25,23,.55)", 3, []], ["#fff", 1.4, [6, 4]]] : [["#fff", 3.6, []], ["#0b57d0", 1.8, [5, 4]]]) as [string, number, number[]][]) {
    x.strokeStyle = col; x.lineWidth = w * px; x.setLineDash(dash.map((d) => d * px));
    line(); x.stroke();
  }
  x.restore();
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

export function thumbDataUrl(P: Project, g: GridResult, G: GaugeInfo, maxPx = 320) {
  const c = document.createElement("canvas");
  renderGrid(c, P, g, G, maxPx);
  return c.toDataURL("image/png");
}
