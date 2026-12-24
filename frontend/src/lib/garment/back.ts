/* Mặt trong của vải nhiều màu theo kiểu mặt sau: sợi nào chạy ngang, sợi nào dệt thành mũi ở giường sau. Chỉ để nhìn.
   Thang và ống theo bảng mã Package (docs/ky-thuat/07 mục 4-1 đến 4-4): 51 dệt trước, 52 dệt sau, 16 bỏ kim. */
import type { BackStyle } from "@/lib/knit/types";
import type { Swatch } from "./draw";

export interface BackFace {
  /** Mỗi ô 4 số: [sợi chạy ngang 1, sợi chạy ngang 2, sợi dệt ở giường sau, 1 = có mũi bắt giữ sợi]. Ba số đầu là số màu + 1, 0 = không có. */
  d: Uint8Array;
  /** Hàng nhiều màu nhất có mấy màu. */
  most: number;
}
const isTuck = (v: number | undefined) => v === 11 || v === 12;

export function backOf(gr: Swatch, style: BackStyle = "float"): BackFace {
  const { W, H, g, hem } = gr, d = new Uint8Array(W * H * 4), used: number[][] = [];
  let most = 0;
  for (let r = 0; r < H; r++) {
    const n: number[] = [];
    for (let c = 0; c < W; c++) { const v = g[r * W + c]; if (v !== 255) n[v] = (n[v] ?? 0) + 1; }
    const l = Object.keys(n).map(Number).sort((a, b) => a - b);
    used.push(l); most = Math.max(most, l.length);
  }
  const body = H - hem, pair = used.map((l, r) => { // ống dệt hai sợi cả thân: hàng một màu mượn màu thứ hai của hàng gần nhất
    if (style !== "bag" || l.length !== 1 || r >= body) return l;
    for (let k = 1; k < H; k++) for (const q of [r - k, r + k]) if (q >= 0 && q < body && used[q].length > 1) { const o = used[q].find((v) => v !== l[0]); if (o !== undefined) return [l[0], o]; }
    return l;
  });
  for (let r = 0; r < body; r++) {
    const l = pair[r];
    if (l.length < 2) continue;
    const first = new Map<number, number>(), last = new Map<number, number>();
    for (let c = 0; c < W; c++) { const v = g[r * W + c]; if (v !== 255) { if (!first.has(v)) first.set(v, c); last.set(v, c); } }
    for (let c = 0; c < W; c++) {
      const v = g[r * W + c], o = (r * W + c) * 4;
      if (v === 255) continue;
      const rest = l.filter((q) => q !== v);
      if (style === "bag") { d[o + 2] = rest[(c + r) % rest.length] + 1; continue; }
      if (style === "birdseye") { d[o + 2] = l[(c + r) % l.length] + 1; continue; }
      const run = style === "ladder" ? rest : rest.filter((q) => first.get(q)! < c && last.get(q)! > c);
      if (style === "ladder") { // một mũi giường sau mỗi 4 kim; ba màu thì hai sợi lệch nhau và đổi chỗ theo hàng
        const k = run.findIndex((_, i) => (c + (i + r * (run.length > 1 ? 1 : 0)) * 2) % 4 === 3);
        if (k >= 0) d[o + 2] = run[k] + 1;
      }
      d[o] = (run[0] ?? -1) + 1; d[o + 1] = (run[1] ?? -1) + 1;
      if (style === "float" && run.length && isTuck(gr.st?.[r]?.[c])) d[o + 3] = 1;
    }
  }
  return { d, most };
}
