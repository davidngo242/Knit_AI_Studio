/* Đường làm áo nhanh cho người mới (#ao-3d/nhanh): chọn áo, chọn hình, đổi màu, xem trên người mẫu.
   Kết quả là một áo 3D bình thường, nên mở tiếp được ở Áo 3D và Studio. Ở đây chỉ có phần tính, không có giao diện. */
import { aiParse, drawMotif, getMotif, textCells, type DesignIntent, type DrawResult } from "@/lib/api";
import { denoise } from "@/lib/knit/engine";
import type { Motif } from "@/lib/knit/types";
import { BUILTIN, GAP, motifOf, newId, newItem } from "./garment";
import { motifFromBlock } from "./kho";
import { kindOf, type PieceSet } from "./pieces";
import type { Garment, Item, NeckKind, VecMotif } from "./types";

export type QuickStep = 1 | 2 | 3 | 4;
/** Bản vẽ của Bộ não chưa có trong kho: bấm Lưu áo là duyệt, lúc đó mới ghi vào kho. */
export interface Unsaved { name: string; aliases: string[]; cells: number[][]; colors: string[]; via: string }
export interface Quick {
  v: 1; step: QuickStep; g: Garment;
  /** Ô hình đang chọn: "" = chưa chọn, "plain" = áo trơn, mã hình có sẵn, "draw:<tên>", "say", "photo". */
  src: string;
  /** Màu từng lớp của hình, giữ lại khi đổi hình khác. */
  ink: string[];
  unsaved?: Unsaved;
}

/** Bảng màu: màu áo, rồi màu các lớp của hình. */
export const PALETTES: [name: string, ground: string, ink: string[]][] = [
  ["Chàm, kem", "#27406b", ["#efe6d2", "#c4372f", "#d98a2b"]],
  ["Đỏ mận, hồng", "#8e2430", ["#d9a3a6", "#efe6d2", "#d98a2b"]],
  ["Kem, đỏ", "#efe6d2", ["#c4372f", "#2f5d46", "#d98a2b"]],
  ["Xanh thông, kem", "#2f5d46", ["#efe6d2", "#c4372f", "#d98a2b"]],
  ["Hồng phấn, đỏ mận", "#d9a3a6", ["#8e2430", "#efe6d2", "#6d4a36"]],
  ["Đen, vàng nghệ", "#2b2523", ["#d98a2b", "#efe6d2", "#c4372f"]],
  ["Xanh trời, kem", "#7ba0c4", ["#efe6d2", "#27406b", "#8e2430"]],
  ["Be, nâu", "#b9ab95", ["#6d4a36", "#efe6d2", "#8e2430"]],
  ["Đỏ tươi, kem", "#c4372f", ["#efe6d2", "#2f5d46", "#d98a2b"]],
  ["Ghi, chàm", "#8b8d92", ["#27406b", "#efe6d2", "#8e2430"]],
  ["Xanh xám, kem", "#7f9a86", ["#efe6d2", "#2f5d46", "#6d4a36"]],
  ["Vàng nghệ, đen", "#d98a2b", ["#2b2523", "#efe6d2", "#8e2430"]],
];
/** Hình Bộ não vẽ được không cần model, bày sẵn ở bước 2 cạnh các hình có sẵn. */
export const DRAWN = ["mèo", "gấu", "thỏ", "khủng long", "cá heo", "bướm", "vịt"];

export const freshQuick = (): Quick => ({
  v: 1, step: 1, src: "", ink: [...PALETTES[0][2]],
  g: { v: 1, id: newId("ao"), name: "", size: "M", sex: "nu", body: "M", gauge: "12G", ground: PALETTES[0][1], lib: {}, items: [] },
});
/** Đã làm gì đó đáng giữ. */
export const quickStarted = (q: Quick) => q.step > 1 || !!q.src || !!q.g.sid;
/** Bước xa nhất được mở: chưa chọn hình thì chưa đổi màu, chưa mặc thử. */
export const reach = (q: Quick, want: number): QuickStep => Math.max(1, Math.min(q.src ? 4 : 2, Math.floor(want) || 1)) as QuickStep;

const RING = 5.5, WIDE = 16, TALL = 17; // cm: cao của hình khi chạy vòng, khổ lớn nhất khi đặt giữa ngực
/** Cỡ đặt ban đầu. Hình vẽ từng mũi thì phóng chẵn lần để nét không bị lệch. */
function sizeOf(m: VecMotif, mode: Item["mode"]): number {
  if (m.id in GAP) return 1;
  const fit = mode === "band" ? RING / m.h : Math.min(WIDE / m.w, TALL / m.h);
  return +(m.kind === "kho" && fit >= 1 ? Math.floor(fit) : fit).toFixed(2);
}
/** Tâm hình giữa ngực (cm từ vai): dưới chỗ khoét của từng kiểu cổ. */
const chest = (kind: NeckKind, h: number) => +({ round: 12, v: 20, u: 17, mock: 10, turtle: 12 }[kind] + h / 2).toFixed(1);
export const pictureOf = (g: Garment) => { const it = g.items[0], m = it && motifOf(g, it.src); return m ? { it, m } : null; };

/** Đặt hình lên áo, thay hình đang có. Mỗi áo ở đường này chỉ có một hình. */
export function place(g: Garment, m: VecMotif, ink: string[], way?: Item["mode"]): Garment {
  const mode = way ?? (m.id in GAP ? "band" : "one"), scale = sizeOf(m, mode), h = m.h * scale, colors = m.layers.map((l, k) => ink[k] ?? l.color);
  const it = newItem(m.id, { mode, scale, colors, y: mode === "band" ? +(3 + h / 2).toFixed(1) : chest(kindOf(g), h) });
  return { ...g, lib: BUILTIN.some((b) => b.id === m.id) ? {} : { [m.id]: m }, items: [it] };
}
/** Đổi kiểu cổ; hình đang ở đúng chỗ máy đặt thì dời theo cho khỏi đè vào cổ. */
export function withNeckKind(g: Garment, kind: NeckKind): Garment {
  const next: Garment = { ...g, neck: { ...g.neck, cm: undefined, kind: kind === "round" ? undefined : kind } }, p = pictureOf(g);
  if (!p || p.it.mode !== "one") return next;
  const h = p.m.h * p.it.scale;
  return p.it.y === chest(kindOf(g), h) ? { ...next, items: [{ ...p.it, y: chest(kind, h) }] } : next;
}

/* ---------- màu ---------- */
/** Đổi màu áo hoặc màu một lớp (k). Trùng màu bên kia thì hai màu đổi chỗ, để hình không biến mất vào nền. */
export function recolor(q: Quick, k: number | "ground", c: string): Quick {
  const { g } = q, ink = q.ink.slice(), n = pictureOf(g)?.m.layers.length ?? 0;
  let ground = g.ground;
  if (k === "ground") { for (let i = 0; i < n; i++) if (ink[i] === c) ink[i] = ground; ground = c; } else {
    if (c === ground) ground = ink[k];
    ink[k] = c;
  }
  return dye(q, ground, ink);
}
/** Áp một bộ màu lên áo. */
export function dye(q: Quick, ground: string, ink: string[]): Quick {
  const { g } = q, p = pictureOf(g);
  return { ...q, ink, g: { ...g, ground, items: p ? [{ ...p.it, colors: p.m.layers.map((l, i) => ink[i] ?? l.color) }] : [] } };
}

/* ---------- câu mô tả ---------- */
const grid = (id: string, name: string, cm: number, rows: string[]): VecMotif => ({ id, name, w: rows[0].length * cm, h: rows.length * cm, rows, layers: [{ color: "#efe6d2", loops: [] }] });
const KNOWN: Record<Exclude<Motif, "text">, VecMotif> = {
  snow: BUILTIN.find((m) => m.id === "tuyet")!, diamond: BUILTIN.find((m) => m.id === "tram")!, stripe: BUILTIN.find((m) => m.id === "soc")!, heart: BUILTIN.find((m) => m.id === "tim")!,
  check: grid("caro", "Caro", 1.6, ["1010", "0101", "1010", "0101"]), flower: grid("hoanhi", "Hoa nhí", .45, ["0011100", "0111110", "1110111", "1100011", "1110111", "0111110", "0011100"]),
};
/** Màu người dùng nói tới. Câu chỉ nói màu hình ("mèo đen") thì giữ màu áo, trừ khi trùng nhau. */
export function saidColors(d: Pick<DesignIntent, "colors" | "color_names" | "understood">, text: string, ground: string): { ground?: string; ink?: string[]; neck?: string } {
  const n = d.color_names.length, c = d.colors.map((x) => x.toLowerCase());
  if (!n) return {};
  if (n === 1 && d.understood.some((u) => u.field === "colors" && u.label.includes("(tự chọn)"))) return { ink: [c[1]], ...(c[1] === ground ? { ground: c[0] } : {}) };
  if (n === 1) return { ground: c[0] };
  return n > 2 && /viền|vien\b/i.test(text) ? { ground: c[0], ink: [c[1]], neck: c[2] } : { ground: c[0], ink: c.slice(1, n) };
}
export const unsavedOf = (r: DrawResult): Unsaved | undefined => (r.block && r.via !== "kho" ? { name: r.subject, aliases: r.aliases ?? [], cells: r.block.cells, colors: r.block.colors, via: r.via ?? "" } : undefined);

export interface Said { m?: VecMotif; unsaved?: Unsaved; colors: ReturnType<typeof saidColors>; /** Từ máy chưa hiểu hoặc chưa vẽ được. */ missed: string[] }
type Dens = Pick<PieceSet, "npc" | "rpc">;
const toMotif = (name: string, b: { cells: number[][]; colors: string[] }, set: Dens) => motifFromBlock({ name, cells: b.cells, colors: b.colors }, set);
/** Hình Bộ não vẽ có rải mũi lẻ để đỡ sợi. Trên áo máy đã tự chèn mũi bắt sợi, nên bỏ mũi lẻ và lề trống cho hình sạch nét. */
export function tidy(cells: number[][]): number[][] {
  const a = cells.map((row) => row.slice());
  denoise(a, a[0].length, a.length, 3);
  const rows = a.flatMap((row, i) => (row.some(Boolean) ? [i] : [])), cols = a[0].flatMap((_, c) => (a.some((row) => row[c]) ? [c] : []));
  return rows.length ? a.slice(rows[0], rows.at(-1)! + 1).map((row) => row.slice(cols[0], cols.at(-1)! + 1)) : cells;
}
/** Nhờ Bộ não vẽ một hình (không gọi model). null = chưa vẽ được. */
export async function drawn(name: string, g: Garment, set: Dens): Promise<{ m: VecMotif; unsaved?: Unsaved } | null> {
  const r = await drawMotif({ text: name, gauge: g.gauge, colors: [g.ground, "#efe6d2"], use_model: false, large: true });
  return r.block && (r.via === "kho" || r.ok) ? { m: toMotif(r.subject, r.label === "verified_workshop" ? r.block : { ...r.block, cells: tidy(r.block.cells) }, set), unsaved: unsavedOf(r) } : null;
}
/** Đọc câu mô tả thành hình và màu. Không đoán: từ nào chưa vẽ được thì trả lại trong `missed`. */
export async function readSaid(text: string, g: Garment, set: Dens): Promise<Said> {
  const d = await aiParse(text), colors = saidColors(d, text, g.ground), missing = d.missing ?? [], rest = d.unknown.filter((w) => !missing.includes(w));
  if (d.text) {
    const b = await textCells({ text: d.text, gauge: g.gauge, max_needles: Math.round(WIDE * 1.5 * set.npc), max_rows: Math.round(TALL * set.rpc) });
    return { m: toMotif(`“${d.text}”`, { cells: b.cells, colors: [] }, set), colors, missed: [...rest, ...missing, ...(b.dropped ? [b.dropped] : [])] };
  }
  if (d.block_id) {
    const b = await getMotif(d.block_id);
    if (b.cells?.length) return { m: toMotif(b.name, { cells: b.cells, colors: b.colors }, set), colors, missed: [...rest, ...missing] };
  }
  if (missing.length) {
    const got = await drawn(missing[0], g, set);
    return { ...got, colors, missed: [...rest, ...missing.slice(got ? 1 : 0)] };
  }
  if (d.motif_found && d.motif !== "text") return { m: KNOWN[d.motif], colors, missed: rest };
  return { colors, missed: rest };
}
