"use client";

/* Hình nhỏ cho phần chỉnh hoa văn: cách đặt, vị trí trên mảnh, cỡ và khoảng cách. */
import type { MotifRep } from "@/lib/knit/types";

const AT: Record<MotifRep, [number, number][]> = {
  orig: [[12, 14], [27, 22], [15, 32]], one: [[20, 22]], row: [[8, 22], [20, 22], [32, 22]], col: [[20, 11], [20, 22], [20, 33]],
  fill: [[8, 11], [20, 11], [32, 11], [8, 22], [20, 22], [32, 22], [8, 33], [20, 33], [32, 33]],
};

export const RepIcon = ({ rep }: { rep: MotifRep }) => (
  <svg className="repi" viewBox="0 0 40 44" aria-hidden="true">
    <rect x="1" y="1" width="38" height="42" rx="3" />
    {AT[rep].map(([x, y]) => <path key={x + "." + y} d={`M${x} ${y - 4} L${x + 4} ${y} L${x} ${y + 4} L${x - 4} ${y} Z`} />)}
  </svg>
);

/** Chỗ đặt nhanh: khung mảnh nhỏ với chấm ở đúng chỗ. */
export const SpotIcon = ({ cx, cy, flat }: { cx: number; cy: number; flat: boolean }) => (
  <svg className="repi" viewBox="0 0 40 44" aria-hidden="true">
    {flat ? <rect x="1" y="13" width="38" height="18" rx="2" /> : <path className="b" d="M6 42 V16 L9 13 V4 L15 2 C16 8 24 8 25 2 L31 4 V13 L34 16 V42 Z" />}
    <circle cx={flat ? 2 + cx * 36 : 6 + cx * 28} cy={flat ? 22 : 2 + cy * 40} r="3.6" />
  </svg>
);

export type Gap = "w" | "h" | "gx" | "gy";

/** Bốn hoa văn cạnh nhau: rộng, cao, cách ngang, cách dọc. Đang chỉnh số nào thì đoạn đó sáng lên. */
export function GapFigure({ on, row, col, stagger, label }: { on: Gap | null; row: boolean; col: boolean; stagger: boolean; label: string }) {
  const dx = stagger ? 40 : 0;
  const at: [number, number][] = [[30, 22], ...(row ? [[110, 22] as [number, number]] : []), ...(col ? [[30 + dx, 86] as [number, number]] : []), ...(row && col ? [[110 + dx, 86] as [number, number]] : [])];
  const seg = (k: Gap, x1: number, y1: number, x2: number, y2: number) => (
    <g className={"gfig-d" + (on === k ? " on" : "")}>
      <path d={y1 === y2 ? `M${x1} ${y1} H${x2} M${x1} ${y1 - 4} V${y1 + 4} M${x2} ${y1 - 4} V${y1 + 4}` : `M${x1} ${y1} V${y2} M${x1 - 4} ${y1} H${x1 + 4} M${x1 - 4} ${y2} H${x1 + 4}`} />
    </g>
  );
  return (
    <svg className="gfig" viewBox={`0 0 200 ${col ? 134 : 74}`} role="img" aria-label={label}>
      {at.map(([x, y]) => <g key={x + "." + y}><rect x={x} y={y} width="44" height="40" rx="2" /><path className="m" d={`M${x + 22} ${y + 6} L${x + 36} ${y + 20} L${x + 22} ${y + 34} L${x + 8} ${y + 20} Z`} /></g>)}
      {seg("w", 30, 11, 74, 11)}
      {seg("h", 18, 22, 18, 62)}
      {row && seg("gx", 74, 42, 110, 42)}
      {col && seg("gy", 52, 62, 52, 86)}
    </svg>
  );
}
