/* Gom các chỗ cần xem trên lưới thành từng vùng: 300 mũi cùng một lỗi thì người dùng chỉ phải xem vài vùng. */
import type { Issue } from "./checks";
import type { GridResult, Project } from "./types";

/** [hàng, kim đầu, kim cuối], hàng 0 trên cùng. */
export type Spot = [number, number, number];
export interface Region { r0: number; c0: number; r1: number; c1: number; n: number }

/** Mọi chỗ của một mục kiểm. Mục chỉ máy chủ thấy thì có nhiều nhất một chỗ (chỗ đầu tiên ghi trong câu báo). */
export function spotsOf(it: Issue, g: GridResult, P: Project): Spot[] {
  if (it.l === "ok") return [];
  if (it.rule === "float" && g.list.length) return g.list.map((f): Spot => [f[0], f[1], f[2]]);
  if (it.rule === "tuck_adjacent" && g.adj.length) return g.adj.map((a): Spot => [a[0], a[1], a[1] + 1]);
  if (it.at?.length) return it.at.map(([r, c]): Spot => [r, c, c]);
  const { row, needle } = it.params ?? {};
  return row && needle && row <= P.H && needle <= P.W ? [[P.H - row, needle - 1, needle - 1]] : [];
}

const BR = 4, BC = 8;  // hai chỗ cách nhau dưới khoảng này coi là cùng vùng

export function regionsOf(spots: Spot[]): Region[] {
  const cell = new Map<string, Spot[]>();
  for (const s of spots) for (let b = Math.floor(s[1] / BC); b <= Math.floor(s[2] / BC); b++) {
    const k = Math.floor(s[0] / BR) + "." + b;
    const l = cell.get(k); if (l) l.push(s); else cell.set(k, [s]);
  }
  const seen = new Set<string>(), out: Region[] = [];
  for (const start of cell.keys()) {
    if (seen.has(start)) continue;
    seen.add(start);
    const todo = [start], own = new Set<Spot>();
    while (todo.length) {
      const k = todo.pop()!, [r, c] = k.split(".").map(Number);
      cell.get(k)!.forEach((s) => own.add(s));
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const q = r + dr + "." + (c + dc);
        if (cell.has(q) && !seen.has(q)) { seen.add(q); todo.push(q); }
      }
    }
    const R: Region = { r0: Infinity, c0: Infinity, r1: -1, c1: -1, n: own.size };
    for (const [r, a, b] of own) { R.r0 = Math.min(R.r0, r); R.r1 = Math.max(R.r1, r); R.c0 = Math.min(R.c0, a); R.c1 = Math.max(R.c1, b); }
    out.push(R);
  }
  return out.sort((a, b) => a.r0 - b.r0 || a.c0 - b.c0);
}
