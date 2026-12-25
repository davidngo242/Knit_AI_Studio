"use client";
/* Chọn cách xem vải bằng hình: cùng một trái tim nhỏ theo màu của mẫu, vẽ theo từng cách xem. */
import { useEffect, useRef } from "react";
import Icon from "./Icon";
import Pop from "./Pop";
import { useLang } from "@/lib/i18n";
import { woolTo } from "@/lib/knit/wool";
import type { GridResult, Project } from "@/lib/knit/types";

export type View = "grid" | "wool" | "stitch" | "float" | "split";
export const VIEWS: [View, string][] = [["wool", "Vân sợi"], ["grid", "Lưới màu"], ["stitch", "Lớp mũi"], ["float", "Sợi dài"], ["split", "Song song"]];

const ART = ["..............", "...###..###...", "..##########..", "..##########..", "...########...", "....######....", ".....####.....", "......##......", "..............", ".............."];
const W = ART[0].length, H = ART.length, RIB = H - 2, CW = 8, CH = 7;
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return ((n >> 16) * 3 + ((n >> 8) & 255) * 6 + (n & 255)) / 10; };

function Sample({ view, ground, art }: { view: View; ground: string; art: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const m = ART.map((s) => [...s].map((c) => (c === "#" ? 1 : 0))), S = m.map((row, r) => row.map((_, c) => (r >= RIB && c % 2 ? 2 : 1)));
    const mask = Array.from({ length: H + 8 }, () => Array<boolean>(W + 8).fill(true));
    woolTo(cv, { W, H, pal: [ground, art], mask } as unknown as Project, { m, S } as unknown as GridResult, CW, (CH / CW) * 100);
    const x = cv.getContext("2d")!;
    const each = (to: number, f: (X: number, Y: number, v: number, s: number) => void) => m.forEach((row, r) => row.forEach((v, c) => { if (c < to) f(c * CW, r * CH, v, S[r][c]); }));
    const cells = (to: number) => each(to, (X, Y, v) => { x.fillStyle = v ? art : ground; x.fillRect(X, Y, CW, CH); x.strokeStyle = "rgba(0,0,0,.28)"; x.lineWidth = 1; x.strokeRect(X + 0.5, Y + 0.5, CW, CH); });
    if (view === "grid") cells(W);
    if (view === "stitch") {
      cells(W); x.fillStyle = "rgba(255,255,255,.62)"; x.fillRect(0, 0, cv.width, cv.height);
      x.strokeStyle = "#111"; x.lineWidth = 1.3; x.beginPath();
      each(W, (X, Y, _, s) => { if (s === 2) { x.moveTo(X + 1.5, Y + 3.5); x.lineTo(X + 6.5, Y + 3.5); } else { x.moveTo(X + 1.5, Y + 1.5); x.lineTo(X + 4, Y + 5.5); x.lineTo(X + 6.5, Y + 1.5); } });
      x.stroke();
    }
    if (view === "float") {
      x.fillStyle = "rgba(0,0,0,.45)"; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = "#eb281e";
      for (const r of [2, 3]) x.fillRect(2 * CW, r * CH + 1, 10 * CW, CH - 2);
    }
    if (view === "split") { cells(W / 2); x.fillStyle = "#fff"; x.fillRect((W / 2) * CW - 1.5, 0, 3, cv.height); }
  }, [view, ground, art]);
  return <canvas ref={ref} aria-hidden="true" />;
}

export default function ViewPicker({ view, setView, pal, ground }: { view: View; setView: (v: View) => void; pal: string[]; ground: number }) {
  const { t } = useLang();
  const a = pal[ground] ?? pal[0], b = pal.find((c) => Math.abs(lum(c) - lum(a)) > 40) ?? (lum(a) > 140 ? "#7d2540" : "#f2ead9");
  const name = t(VIEWS.find(([v]) => v === view)![1]);
  return (
    <Pop face={<><Sample view={view} ground={a} art={b} /><span>{name}</span><Icon n="caret" /></>} label={t("Chế độ xem")} cls="vpick" box="views right">{(close) => VIEWS.map(([v, lb]) => (
      <button key={v} type="button" aria-pressed={view === v} onClick={() => { setView(v); close(); }}><Sample view={v} ground={a} art={b} /><span>{t(lb)}</span></button>
    ))}</Pop>
  );
}
