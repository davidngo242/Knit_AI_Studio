/* Bộ phối màu theo mùa: một lần bấm đổi màu áo, bo cổ và mọi hoa văn. Chỉ đổi màu sợi, không đổi vị trí mũi. */
import { motifOf, YARNS } from "./garment";
import type { Garment } from "./types";

export interface Palette { name: string; season: "warm" | "cold"; ground: string; neck: string; /** Màu hoa văn, màu chính trước. */ ink: [string, string, string] }
export const SEASONS: [Palette["season"], string][] = [["cold", "Thu đông"], ["warm", "Xuân hè"]];
export const PALETTES: Palette[] = [
  { name: "Đỏ mận", season: "cold", ground: "#7d2334", neck: "#7d2334", ink: ["#f1e6d3", "#d9a3a6", "#d9a441"] },
  { name: "Tuyết đêm", season: "cold", ground: "#1f3357", neck: "#1f3357", ink: ["#f4f1ea", "#9db7d6", "#c4372f"] },
  { name: "Rừng thông", season: "cold", ground: "#25493a", neck: "#25493a", ink: ["#efe6d2", "#c4372f", "#d9a441"] },
  { name: "Lá phong", season: "cold", ground: "#b5562c", neck: "#5a2a1c", ink: ["#f3e2c4", "#5a2a1c", "#e6ad45"] },
  { name: "Nâu sữa", season: "cold", ground: "#d8c6ac", neck: "#5b3e2e", ink: ["#5b3e2e", "#fbf4ec", "#a8573a"] },
  { name: "Hoa đào", season: "warm", ground: "#f0d3cf", neck: "#b8475a", ink: ["#b8475a", "#fbf4ec", "#7f9a86"] },
  { name: "Bạc hà", season: "warm", ground: "#b9d3c5", neck: "#2f5d46", ink: ["#2f5d46", "#fbf4ec", "#dd8f72"] },
  { name: "Nắng sớm", season: "warm", ground: "#f0d78c", neck: "#fbf4ec", ink: ["#a8573a", "#fbf4ec", "#5f7f9e"] },
  { name: "Biển xanh", season: "warm", ground: "#f7f3ea", neck: "#27406b", ink: ["#27406b", "#c4372f", "#7ba0c4"] },
  { name: "Oải hương", season: "warm", ground: "#cbc1de", neck: "#5b4a80", ink: ["#5b4a80", "#fbf4ec", "#d78fa6"] },
];

/** Áp bộ màu lên cả áo. Hoa văn cùng màu nhau thì vẫn cùng màu, khác nhau thì vẫn khác, nên lưới mũi giữ nguyên. */
export function applyPalette(g: Garment, p: Palette): Garment {
  const spare = [...p.ink, ...YARNS.map(([h]) => h)].filter((c, i, l) => c !== p.ground && l.indexOf(c) === i), to = new Map([["", ""], [g.ground, p.ground]]);
  const dye = (c: string) => { if (!to.has(c)) to.set(c, spare[to.size - 2] ?? c); return to.get(c)!; };
  return {
    ...g, ground: p.ground, neck: { ...g.neck, color: p.neck === p.ground ? undefined : p.neck },
    items: g.items.map((it) => { const m = motifOf(g, it.src); return m ? { ...it, colors: m.layers.map((l, k) => dye(it.colors[k] ?? l.color)) } : it; }),
  };
}
/** Màu của áo, để biết áo đang mặc bộ nào. */
const looks = (g: Garment) => [g.ground, g.neck?.color ?? g.ground, ...g.items.flatMap((it) => motifOf(g, it.src)?.layers.map((l, k) => it.colors[k] ?? l.color) ?? [])].join();
export const wearing = (g: Garment): Palette | undefined => PALETTES.find((p) => p.ground === g.ground && looks(g) === looks(applyPalette(g, p)));
