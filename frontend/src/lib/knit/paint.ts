/* Công cụ vẽ trên lưới Studio: nối nét bút khi rê nhanh và tô loang có giới hạn (Đánh giá tổng thể 22/12). */
import type { Edit } from "./types";

/** Các ô trên đoạn thẳng từ a tới b (Bresenham), gồm cả hai đầu. Ô là [hàng, kim]. */
export function lineCells(a: [number, number], b: [number, number]): [number, number][] {
  const out: [number, number][] = [];
  let [r, c] = a;
  const [r1, c1] = b, dr = Math.abs(r1 - r), dc = Math.abs(c1 - c), sr = r < r1 ? 1 : -1, sc = c < c1 ? 1 : -1;
  let err = dc - dr;
  for (;;) {
    out.push([r, c]);
    if (r === r1 && c === c1) return out;
    const e2 = 2 * err;
    if (e2 > -dr) { err -= dr; c += sc; }
    if (e2 < dc) { err += dc; r += sr; }
  }
}

/** Số ô tối đa một lần tô loang. Đủ cho cả lưới 576 kim × 1000 hàng; chạm giới hạn thì báo, không dừng im lặng. */
export const FILL_MAX = 600_000;

/** Tô loang từ ô p: mọi ô liền cạnh có cùng giá trị `at(ô)` với ô p và nằm trong mảnh (`inside`) đổi thành `value`.
 *  `capped` = dừng vì chạm `max` ô, vùng còn ô chưa tô. */
export function floodFill(
  p: [number, number], H: number, W: number,
  at: (r: number, c: number) => number, inside: (r: number, c: number) => boolean,
  value: number, max: number = FILL_MAX,
): { edits: Edit[]; capped: boolean } {
  const edits: Edit[] = [];
  if (!inside(p[0], p[1])) return { edits, capped: false };
  const target = at(p[0], p[1]);
  if (target === value) return { edits, capped: false };
  const seen = new Uint8Array(H * W), stack: [number, number][] = [p];
  while (stack.length) {
    const [r, c] = stack.pop()!;
    if (r < 0 || c < 0 || r >= H || c >= W) continue;
    const key = r * W + c;
    if (seen[key]) continue;
    seen[key] = 1;
    if (!inside(r, c) || at(r, c) !== target) continue;
    if (edits.length >= max) return { edits, capped: true };
    edits.push([r, c, value]);
    stack.push([r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]);
  }
  return { edits, capped: false };
}
