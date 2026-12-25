/* Vẽ hoa văn nguồn từ thông số AI hiểu được (thay cho ảnh khi người dùng mô tả bằng lời). */
import type { DesignSpec } from "./types";

export function drawDesign(cv: HTMLCanvasElement, spec: DesignSpec) {
  const x = cv.getContext("2d")!, w = cv.width, h = cv.height, u = w / (spec.wcm || 40);
  // ít hơn 4 màu (người dùng chỉ nêu 2, 3 màu): chi tiết phụ dùng lại màu hình, không chêm màu khác
  const P = [0, 1, 2, 3].map((i) => spec.pal[i] ?? spec.pal[spec.pal.length - 1]);
  x.fillStyle = P[0]; x.fillRect(0, 0, w, h);
  if (spec.block?.once) { drawOnce(x, w, h, spec.block.cells, P); return; }
  if (spec.block) { drawBlock(x, w, h, spec.block.cells, P); return; }
  const grid = (step: number, fn: (cx: number, cy: number, row: number) => void) => {
    for (let yy = step / 2, row = 0; yy < h + step; yy += step, row++)
      for (let xx = row % 2 ? step : step / 2; xx < w + step; xx += step) fn(xx, yy, row);
  };
  const dia = (cx: number, cy: number, r: number, col: string) => {
    x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy - r); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r); x.lineTo(cx - r, cy); x.closePath(); x.fill();
  };
  switch (spec.motif) {
    case "text": {
      const bh = Math.max(h * 0.1, u * 0.8);
      x.fillStyle = P[1]; x.fillRect(0, 0, w, bh); x.fillRect(0, h - bh, w, bh);
      x.fillStyle = P[3]; x.fillRect(0, bh + u * 0.5, w, u * 0.45); x.fillRect(0, h - bh - u * 0.95, w, u * 0.45);
      const t = (spec.text || "KNIT").toUpperCase();
      const fs = Math.min(h * 0.42, w / (t.length * 0.78));
      x.font = "700 " + fs + "px Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillStyle = P[2]; x.fillText(t, w / 2, h / 2 + fs * 0.04);
      const r = Math.min(h * 0.22, u * 3);
      if (w / h > 2.2) { dia(w * 0.11, h / 2, r, P[3]); dia(w * 0.89, h / 2, r, P[3]); dia(w * 0.11, h / 2, r * 0.45, P[1]); dia(w * 0.89, h / 2, r * 0.45, P[1]); }
      break;
    }
    case "snow": {
      const s = u * 7;
      x.strokeStyle = P[1]; x.lineWidth = u * 0.55; x.lineCap = "round";
      grid(s, (cx, cy) => {
        const R = u * 2.3;
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + R * Math.cos(a), cy + R * Math.sin(a)); x.stroke();
          const mx = cx + R * 0.6 * Math.cos(a), my = cy + R * 0.6 * Math.sin(a);
          x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + R * 0.32 * Math.cos(a + 0.8), my + R * 0.32 * Math.sin(a + 0.8));
          x.moveTo(mx, my); x.lineTo(mx + R * 0.32 * Math.cos(a - 0.8), my + R * 0.32 * Math.sin(a - 0.8)); x.stroke();
        }
      });
      const bh = Math.max(u * 3, h * 0.08);
      x.fillStyle = P[2]; x.fillRect(0, h - bh, w, bh);
      x.fillStyle = P[3]; for (let xx = u; xx < w; xx += u * 2.2) x.fillRect(xx, h - bh - u * 0.9, u * 0.8, u * 0.8);
      break;
    }
    case "diamond": {
      const s = u * 5.5;
      grid(s, (cx, cy) => { dia(cx, cy, u * 2.2, P[1]); dia(cx, cy, u * 1.1, P[2]); dia(cx, cy, u * 0.4, P[3]); });
      break;
    }
    case "stripe": {
      const b = u * 1.6;
      for (let yy = 0, i = 0; yy < h; yy += b, i++) { x.fillStyle = P[[0, 1, 0, 2, 0, 3][i % 6]]; x.fillRect(0, yy, w, b + 1); }
      break;
    }
    case "check": {
      const s = u * 3;
      for (let yy = 0; yy < h; yy += s) for (let xx = 0; xx < w; xx += s) { x.fillStyle = (xx / s + yy / s) % 2 ? P[1] : P[0]; x.fillRect(xx, yy, s + 1, s + 1); }
      x.fillStyle = P[2];
      for (let yy = 0; yy < h; yy += s * 2) x.fillRect(0, yy, w, u * 0.45);
      for (let xx = 0; xx < w; xx += s * 2) x.fillRect(xx, 0, u * 0.45, h);
      break;
    }
    case "heart": {
      const s = u * 6;
      grid(s, (cx, cy) => {
        const r = u * 1.1;
        x.fillStyle = P[1]; x.beginPath(); x.arc(cx - r * 0.9, cy - r * 0.3, r, 0, Math.PI * 2); x.arc(cx + r * 0.9, cy - r * 0.3, r, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.moveTo(cx - r * 1.9, cy - r * 0.1); x.lineTo(cx, cy + r * 2); x.lineTo(cx + r * 1.9, cy - r * 0.1); x.closePath(); x.fill();
        x.fillStyle = P[2]; x.fillRect(cx + s / 2 - u * 0.5, cy - u * 0.5, u, u);
      });
      break;
    }
    case "flower": {
      const s = u * 6.5;
      grid(s, (cx, cy) => {
        const r = u * 0.95;
        x.fillStyle = P[3]; x.beginPath(); x.ellipse(cx + r * 1.6, cy + r * 1.9, r * 0.9, r * 0.45, 0.6, 0, Math.PI * 2); x.fill();
        x.fillStyle = P[1];
        for (let k = 0; k < 5; k++) { const a = (k * Math.PI * 2) / 5; x.beginPath(); x.arc(cx + r * 1.1 * Math.cos(a), cy + r * 1.1 * Math.sin(a), r * 0.75, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = P[2]; x.beginPath(); x.arc(cx, cy, r * 0.6, 0, Math.PI * 2); x.fill();
      });
      break;
    }
  }
  if (spec.photo) {
    // làm giống ảnh chụp: đổ bóng + nhiễu (ảnh mẫu thử tách màu)
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, "rgba(255,255,255,.10)"); g.addColorStop(1, "rgba(0,0,0,.14)");
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    const id = x.getImageData(0, 0, w, h), d = id.data;
    let s = spec.seed || 9;
    const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 30; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    x.putImageData(id, 0, 0);
  }
}

/** Chữ đặt một lần giữa khung, mỗi mũi rộng 10 cao 7 như trên vải. */
function drawOnce(x: CanvasRenderingContext2D, w: number, h: number, cells: number[][], pal: string[]) {
  const bw = cells[0]?.length ?? 1, bh = cells.length || 1, s = Math.min((w * 0.86) / bw, (h * 0.8) / (bh * 0.7)), sy = s * 0.7;
  const x0 = (w - bw * s) / 2, y0 = (h - bh * sy) / 2;
  cells.forEach((row, r) => row.forEach((v, c) => {
    if (!v) return;
    x.fillStyle = pal[Math.min(v, pal.length - 1)];
    x.fillRect(Math.floor(x0 + c * s), Math.floor(y0 + r * sy), Math.ceil(s) + 1, Math.ceil(sy) + 1);
  }));
}

/** Khối kho lặp kín khung, mỗi mũi một ô vuông (xem trước; lưới thật do engine lặp theo kim, hàng). */
export function drawBlock(x: CanvasRenderingContext2D, w: number, h: number, cells: number[][], pal: string[], cell?: number) {
  const bw = cells[0]?.length ?? 1, bh = cells.length || 1;
  const s = cell ?? Math.max(2, Math.floor(Math.min(w / (bw * 4), h / (bh * 2.5))));
  const at = (r: number, c: number) => cells[(r + bh) % bh][(c + bw) % bw], col = (v: number) => pal[Math.min(v, pal.length - 1)] ?? pal[0];
  for (let y = 0; y * s < h; y++) for (let c = 0; c * s < w; c++) {
    const v = at(y % bh, c % bw), r = y % bh, k = c % bw, around = at(r - 1, k);
    x.fillStyle = col(v);
    x.fillRect(c * s, y * s, s, s);
    // mũi đứng riêng giữa một mảng cùng màu (mũi đỡ sợi): vẽ nhạt đi cho rõ dáng hình, lưới dệt không đổi
    if (v !== around && at(r + 1, k) === around && at(r, k - 1) === around && at(r, k + 1) === around) {
      x.globalAlpha = 0.7; x.fillStyle = col(around); x.fillRect(c * s, y * s, s, s); x.globalAlpha = 1;
    }
  }
}
