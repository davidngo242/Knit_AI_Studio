"use client";

/* Bảng phối màu theo mùa: mỗi bộ là một chiếc áo nhỏ, bấm là cả áo đổi theo. Dùng ở Từng bước và Chi tiết. */
import { useMemo } from "react";
import { useT } from "@/lib/i18n";
import { PALETTES, SEASONS, wearing, type Palette } from "@/lib/garment/palettes";
import type { Garment } from "@/lib/garment/types";

const DIAMONDS = [19, 26, 33, 40, 47, 54, 61], RIBS = [27, 32, 37, 42, 47, 52];
function Sweater({ p }: { p: Palette }) {
  const [a, b, c] = p.ink;
  return <svg viewBox="0 0 80 72" aria-hidden="true">
    <path className="b" fill={p.ground} d="M30 8L19 12C14 14 12 18 10 25L3 50L13 53L22 32V65H58V32L67 53L77 50L70 25C68 18 66 14 61 12L50 8C47 14 33 14 30 8Z" />
    <path fill="none" stroke={p.neck} strokeWidth="4" d="M31 9C34 15 46 15 49 9" />
    {DIAMONDS.slice(1, -1).map((x) => <path key={x} fill={a} d={`M${x} 28L${x + 3.2} 33L${x} 38L${x - 3.2} 33Z`} />)}
    <path fill="none" stroke={b} strokeWidth="1.8" d="M23 43H57" /><path fill="none" stroke={c} strokeWidth="1.8" d="M23 47H57" />
    <path fill="none" stroke="#000" strokeOpacity=".16" d={"M22 58.5H58" + RIBS.map((x) => `M${x} 59V65`).join("")} />
  </svg>;
}

export default function PalettePicker({ g, onPick }: { g: Garment; onPick: (p: Palette) => void }) {
  const t = useT(), on = useMemo(() => wearing(g), [g]);
  return <div className="a3-pals">{SEASONS.map(([k, n]) => <div key={k} role="group" aria-label={t(n)}>
    <span>{t(n)}</span>
    {PALETTES.filter((p) => p.season === k).map((p) => <button key={p.name} type="button" aria-pressed={on === p} onClick={() => onPick(p)}><Sweater p={p} />{t(p.name)}</button>)}
  </div>)}</div>;
}
