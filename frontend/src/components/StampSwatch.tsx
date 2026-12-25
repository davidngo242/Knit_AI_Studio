"use client";
/* Miếng len nhỏ minh họa một mẫu dệt con (bo, vặn thừng, thoi, sọc) theo màu sợi của mẫu đang mở. */
import { useEffect, useRef } from "react";
import { woolTo } from "@/lib/knit/wool";
import type { GridResult, Project } from "@/lib/knit/types";

const W = 14, H = 16;
type Cell = (r: number, c: number) => [color: number, stitch: number];
const LOOK: Record<string, Cell> = {
  rib1: (_, c) => [0, c % 2 ? 2 : 1],
  rib2: (_, c) => [0, (c + 1) % 4 < 2 ? 1 : 2],
  cable: (_, c) => [0, c < 3 || c > 10 ? 2 : 1],
  diamond: (r, c) => { const d = Math.abs(((r + 8) % 16) - 8) * 0.8 + Math.abs(c - 6.5); return [d < 6.4 && d > 2.6 ? 1 : 0, 1]; },
  stripe: (r) => [r % 8 > 3 && r % 8 < 6 ? 1 : 0, 1],
};

/** Hai bó sợi bắt chéo: vẽ chồng từng khúc của cột mũi lên nền, bó đi trên vẽ sau và có bóng. */
function twist(x: CanvasRenderingContext2D, w: number, h: number) {
  const src = document.createElement("canvas"); src.width = w; src.height = h;
  src.getContext("2d")!.drawImage(x.canvas, 0, 0);
  const cw = w / W, band = 4 * cw, mid = w / 2, step = 2;
  const at = (y: number, k: number) => mid + k * Math.cos((y / h) * 2 * Math.PI) * 2 * cw;
  for (let half = 0; half < 2; half++) for (const k of half ? [-1, 1] : [1, -1]) for (let y = (half * h) / 2; y < ((half + 1) * h) / 2; y += step) {
    x.save(); x.shadowColor = "rgba(0,0,0,.55)"; x.shadowBlur = 5; x.drawImage(src, 5 * cw, y, band, step + 1, at(y, k) - band / 2, y, band, step + 1); x.restore();
  }
}

export default function StampSwatch({ id, pal }: { id: string; pal: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null), a = pal[0], b = pal[1] ?? "#f2ead9";
  useEffect(() => {
    const cv = ref.current, look = LOOK[id]; if (!cv || !look) return;
    const all = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => look(r, c)));
    const mask = Array.from({ length: H + 8 }, () => Array<boolean>(W + 8).fill(true));
    woolTo(cv, { W, H, pal: [a, b], mask } as unknown as Project, { m: all.map((r) => r.map((v) => v[0])), S: all.map((r) => r.map((v) => v[1])) } as unknown as GridResult, 10, 80);
    if (id === "cable") twist(cv.getContext("2d")!, cv.width, cv.height);
  }, [id, a, b]);
  return <canvas ref={ref} className="swatch" aria-hidden="true" />;
}
