/* Chỗ sửa tay của một mảnh, ghi vào `edits` của hồ sơ bài dệt: ai sửa, sửa gì, bám vào đâu (hoa văn, bo gấu, cổ, mép, tâm). Bước đổi size
   sau này dùng chỗ bám để đặt lại mũi. Mũi bắt sợi máy chèn không tính. */
import type { ProgramEdit } from "@/lib/api";
import { isTuck } from "./engine";
import { handCells } from "./handwork";
import { hitPlace, placements } from "./motif";
import type { Edit, Project } from "./types";

const MOST = 80; // nhiều nhóm hơn (hoa văn rải kín, sửa khắp nơi) thì gộp, không ghi chỗ bám: máy chủ nhận tối đa 500 mục mỗi lần lưu
const EDGE = 3; // kim: gần mép chừng này thì coi là bám mép
export interface HandMap { color: Map<string, string>; stitch: Map<string, number> }
export const NO_HAND: HandMap = { color: new Map(), stitch: new Map() };

/** Ô sửa tay cuối cùng còn hiệu lực: màu ghi bằng mã màu, vì số thứ tự màu có thể đổi. */
export function handOf(edits: Edit[], sedits: Edit[], pal: string[]): HandMap {
  const color = new Map<string, string>(), stitch = new Map<string, number>(), live = handCells([], sedits);
  for (const [r, c, v] of edits) if (pal[v]) color.set(`${r},${c}`, pal[v].toLowerCase());
  for (const [r, c, v, own] of sedits) if (live.has(r * 1e4 + c) && (!isTuck(v) || own)) stitch.set(`${r},${c}`, v);
  return { color, stitch };
}

function anchorOf(P: Project, r: number, c: number): Record<string, unknown> {
  const hit = hitPlace(P, r, c), mo = hit && P.motifs![hit.i];
  if (mo) return { to: "motif", id: mo.id, at: placements(mo, P.W, P.H)[hit.k] };
  if (P.rib === "hem" && r >= P.H - P.ribN) return { to: "hem", at: [P.H - P.ribN, P.W >> 1] };
  if (P.shape?.neck?.some(([y, a, b]) => y === r && c >= a - EDGE && c <= b + EDGE)) return { to: "neck" };
  const row = P.mask[r] ?? [], from = row.indexOf(true), to = row.lastIndexOf(true);
  if (c - from <= EDGE) return { to: "edge", side: "left" };
  if (to - c <= EDGE) return { to: "edge", side: "right" };
  return { to: "center", at: [0, P.W >> 1] };
}

/** Phần sửa tay khác nhau giữa lần lưu trước (`was`) và bây giờ. Mỗi mục: một lớp, một chỗ bám; `runs` = [hàng, kim, số kim, giá trị]. */
export function handEdits(P: Project, now: HandMap, was: HandMap, piece: string, size: string): ProgramEdit[] {
  const list = collect(P, now, was, true), groups = list.length > MOST ? collect(P, now, was, false) : list;
  return groups.map(({ op, layer, anchor, cells }) => {
    const runs: (string | number)[][] = [];
    let last: { r: number; end: number; v: unknown; run: (string | number)[] } | null = null;
    for (const [r, c, v] of cells.sort((x, y) => x[0] - y[0] || x[1] - y[1])) {
      if (last && last.r === r && last.end === c && last.v === v) { last.end++; last.run[2] = last.end - (last.run[1] as number); continue; }
      const run: (string | number)[] = v === null ? [r, c, 1] : [r, c, 1, v];
      runs.push(run); last = { r, end: c + 1, v, run };
    }
    return { piece, size: size || null, by: "user", anchor, step: { op, layer, runs } };
  });
}

interface Group { op: string; layer: string; anchor: Record<string, unknown> | null; cells: [number, number, string | number | null][] }
function collect(P: Project, now: HandMap, was: HandMap, anchored: boolean): Group[] {
  const groups = new Map<string, Group>();
  const put = (op: string, layer: string, key: string, v: string | number | null) => {
    const [r, c] = key.split(",").map(Number), anchor = anchored ? anchorOf(P, r, c) : null, k = JSON.stringify([op, layer, anchor]);
    const g = groups.get(k) ?? { op, layer, anchor, cells: [] };
    g.cells.push([r, c, v]); groups.set(k, g);
  };
  for (const layer of ["color", "stitch"] as const) {
    const a: Map<string, string | number> = was[layer], b: Map<string, string | number> = now[layer];
    for (const [k, v] of b) if (a.get(k) !== v) put("set", layer, k, v);
    for (const k of a.keys()) if (!b.has(k)) put("unset", layer, k, null);
  }
  return [...groups.values()];
}
