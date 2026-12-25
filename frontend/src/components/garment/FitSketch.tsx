/* Hình áo trải phẳng vẽ đúng tỷ lệ số đo, ghi bốn số chính (cm). */
import type { Fit } from "@/lib/garment/types";

export default function FitSketch({ m, num, t }: { m: Fit["m"]; num: (v: number) => string; t: (s: string) => string }) {
  const c = m.chest_width / 2, s = m.shoulder_width / 2, n = s * .43, L = m.body_length, a = m.armhole_depth, long = m.sleeve_length + m.cap_height;
  // Tay buông chếch 35 độ so với phương dọc
  const dx = Math.sin(.61), dy = Math.cos(.61), ex = s + long * dx, ey = 3 + long * dy, w = m.cuff_width, ix = ex - w * dy, iy = ey + w * dx;
  const side = (k: 1 | -1) => `M${k * s} 3L${k * ex} ${ey}L${k * ix} ${iy}L${k * c} ${a}`;
  const W = 2 * ex + 14, text = (x: number, y: number, label: string, v: number) => <text x={x} y={y}><tspan className="n">{t(label)} </tspan>{num(v)}</text>;
  return (
    <svg className="a3-sketch" viewBox={`${-W / 2} -9 ${W} ${L + 19}`} role="img" aria-label={`${t("Số đo áo")}: ${t("Ngang ngực")} ${num(m.chest_width)}, ${t("Dài áo")} ${num(L)}, ${t("Rộng vai")} ${num(m.shoulder_width)}, ${t("Dài tay")} ${num(long)} cm`}>
      <path className="b" d={`${side(1)}${side(-1)}`} />
      <path className="b" d={`M${-n} 0L${-s} 3Q${-s + 1} ${a * .7} ${-c} ${a}V${L}H${c}V${a}Q${s - 1} ${a * .7} ${s} 3L${n} 0Q0 ${a * .7} ${-n} 0Z`} />
      <path className="d" d={`M${-c} ${a + 5}H${c}M${-s} -3H${s}M0 ${a + 13}V${L}M${s + 3} 2L${ex + 3} ${ey - 1}`} />
      {text(0, a + 3.5, "Ngang ngực", m.chest_width)}{text(0, -4.5, "Rộng vai", m.shoulder_width)}{text(0, a + 11.5, "Dài áo", L)}
      <g className="e">{text(W / 2 - 2, -4.5, "Dài tay", long)}</g>
    </svg>
  );
}
