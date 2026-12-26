"use client";
/* Lớp thước vẽ trên vải ở Studio. Tọa độ vào là mép mũi, chữ và nét giữ nguyên cỡ ở mọi mức phóng. */
import type { Box, Seg } from "@/lib/knit/ruler";

export interface Mark extends Seg { text: string; /** Đoạn phụ: khoảng cách tới mép. */ soft?: boolean; /** Hai đầu kéo được. */ grip?: boolean }

export default function RulerLayer({ marks, box, z, rowH, w, h }: { marks: Mark[]; box: Box | null; z: number; rowH: number; w: number; h: number }) {
  return (
    <svg className="ruler" width={w} height={h} aria-hidden="true">
      {box && <rect className="box" x={box.x0 * z} y={box.y0 * rowH} width={(box.x1 - box.x0) * z} height={(box.y1 - box.y0) * rowH} />}
      {marks.map((m, i) => <Line key={i} m={m} z={z} rowH={rowH} w={w} h={h} />)}
    </svg>
  );
}

function Line({ m, z, rowH, w, h }: { m: Mark; z: number; rowH: number; w: number; h: number }) {
  const x0 = m.a[0] * z, y0 = m.a[1] * rowH, x1 = m.b[0] * z, y1 = m.b[1] * rowH, len = Math.hypot(x1 - x0, y1 - y0);
  if (len < 1) return null;
  const nx = (-(y1 - y0) / len) * 6, ny = ((x1 - x0) / len) * 6; // vạch chặn hai đầu, vuông góc với đoạn đo
  const tw = m.text.length * 6.9 + 16, flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0), fits = flat ? len > tw + 16 : len > 40;
  // Đoạn ngắn hơn chữ thì chữ đứng cạnh, không che đoạn; không để chữ tràn khỏi vải
  const cx = (x0 + x1) / 2 + (fits || flat ? 0 : tw / 2 + 10), cy = (y0 + y1) / 2 - (fits || !flat ? 0 : 20);
  const tx = w > tw ? Math.max(tw / 2, Math.min(w - tw / 2, cx)) : w / 2, ty = h > 26 ? Math.max(13, Math.min(h - 13, cy)) : h / 2;
  const d = `M${x0} ${y0}L${x1} ${y1}M${x0 - nx} ${y0 - ny}L${x0 + nx} ${y0 + ny}M${x1 - nx} ${y1 - ny}L${x1 + nx} ${y1 + ny}`;
  return (
    <g className={m.soft ? "soft" : undefined}>
      <path className="halo" d={d} /><path d={d} />
      {m.grip && <><circle cx={x0} cy={y0} r={6} /><circle cx={x1} cy={y1} r={6} /></>}
      <rect x={tx - tw / 2} y={ty - 12} width={tw} height={24} rx={12} /><text x={tx} y={ty} dy=".35em">{m.text}</text>
    </g>
  );
}
