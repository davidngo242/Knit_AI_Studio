/* Chèn/xóa dòng ở Studio: hoa văn và mũi sửa tay dời theo dòng, hoa văn vẫn là vật thể chỉnh được.
   Máy chủ (engine/commands.py) trả lưới cuối; ở đây dựng lại dự án sao cho vẽ ra đúng lưới đó. */
import { baseStitches, computeGrid, isTuck, stitchBase } from "./engine";
import { eachCell, newMotifId, renderMotif } from "./motif";
import type { CanvasJson, Report, Step } from "./commands";
import type { Edit, GridResult, PlacedMotif, Project, Settings } from "./types";

/** Dòng mới → dòng cũ mà nó chép; null = dòng chèn trống. */
type Src = (number | null)[];

function lineMap(n: number, axis: "row" | "col", steps: Step[], reports: Report[]): Src {
  const src: Src = Array.from({ length: n }, (_, i) => i);
  steps.forEach((s, i) => {
    if (s.axis !== axis || !reports[i]?.changed) return;
    const at = s.at as number, count = s.count as number;
    if (s.op === "delete") src.splice(at, count);
    else if (s.op === "insert") {
      const from = s.repeat === false ? null : src[Math.min(Math.max(at - 1, 0), src.length - 1)];
      src.splice(at, 0, ...new Array<number | null>(count).fill(from));
    }
  });
  return src;
}

/** Các vị trí mới của dòng cũ i; dòng ngoài lưới thì dời theo mép. */
function positions(src: Src, n: number, i: number): number[] {
  if (i < 0) return [i];
  if (i >= n) return [i - n + src.length];
  const out: number[] = [];
  src.forEach((v, j) => { if (v === i) out.push(j); });
  return out;
}

/** Góc neo của hoa văn lặp: dòng còn lại đầu tiên tính từ dòng neo cũ. */
function anchor(src: Src, n: number, i: number): number {
  if (i < 0) return i;
  if (i >= n) return i - n + src.length;
  const j = src.findIndex((v) => v !== null && v >= i);
  return j < 0 ? src.length : j;
}

/** Một chiều của hoa văn không lặp: vị trí mới và dòng cũ (tính trong vật thể, null = trống) cho từng dòng. */
function span(src: Src, n: number, at: number, len: number): { at: number; take: (number | null)[] } | null {
  const all: number[] = [];
  for (let i = at; i < at + len; i++) all.push(...positions(src, n, i));
  if (!all.length) return null;
  const lo = Math.min(...all), hi = Math.max(...all), take: (number | null)[] = [];
  for (let j = lo; j <= hi; j++) {
    const old = j < 0 ? j : j >= src.length ? j - src.length + n : src[j];
    take.push(old !== null && old >= at && old < at + len ? old - at : null);
  }
  return { at: lo, take };
}

const same = (take: (number | null)[], len: number) => take.length === len && take.every((v, i) => v === i);
const whole = (len: number) => Array.from({ length: len }, (_, i) => i);
const periodicY = (mo: PlacedMotif) => mo.rep === "col" || mo.rep === "fill";
const periodicX = (mo: PlacedMotif) => mo.rep === "row" || mo.rep === "fill";

/** Một hoa văn (đã bỏ danh sách bản) sau khi chèn/xóa; null = mọi dòng của nó đã bị xóa. */
function moveOne(mo: PlacedMotif, rows: Src, H: number, cols: Src, W: number): { mo: PlacedMotif; reshaped: boolean } | null {
  const y = periodicY(mo) ? { at: anchor(rows, H, mo.r), take: whole(mo.h) } : span(rows, H, mo.r, mo.h);
  const x = periodicX(mo) ? { at: anchor(cols, W, mo.c), take: whole(mo.w) } : span(cols, W, mo.c, mo.w);
  if (!y || !x) return null;
  if (same(y.take, mo.h) && same(x.take, mo.w)) return { mo: { ...mo, r: y.at, c: x.at }, reshaped: false };
  const g = renderMotif(mo), px = y.take.map((r) => x.take.map((c) => (r === null || c === null ? -1 : g[r][c])));
  const used = [...new Set(px.flat().filter((v) => v >= 0))].sort((a, b) => a - b);
  return {
    mo: { ...mo, cells: px.map((row) => row.map((v) => (v < 0 ? 0 : used.indexOf(v) + 1))), colors: [0, ...used], w: x.take.length, h: y.take.length, r: y.at, c: x.at, flipX: false, flipY: false },
    reshaped: true,
  };
}

function moveMotif(mo: PlacedMotif, rows: Src, H: number, cols: Src, W: number): PlacedMotif[] {
  if (mo.rep !== "orig" || !mo.inst?.length) {
    const m = moveOne(mo, rows, H, cols, W);
    return m ? [m.mo] : [];
  }
  const parts = mo.inst.flatMap(([r, c]) => moveOne({ ...mo, rep: "one", inst: undefined, r, c }, rows, H, cols, W) ?? []);
  if (!parts.length) return [];
  if (parts.every((p) => !p.reshaped)) {
    const inst = parts.map((p) => [p.mo.r, p.mo.c] as [number, number]);
    return [{ ...mo, inst, r: inst[0][0], c: inst[0][1] }];
  }
  // các bản không còn giống nhau: tách thành từng hoa văn riêng, vẫn chỉnh được
  return parts.map((p, i) => (i ? { ...p.mo, id: newMotifId() } : p.mo));
}

export function shiftLines(
  P: Project, set: Settings, g: GridResult, edits: Edit[], sedits: Edit[], steps: Step[], reports: Report[], out: CanvasJson,
): { P: Project; set: Settings; edits: Edit[]; sedits: Edit[]; lost: number } {
  const H = out.m.length, W = out.m[0].length;
  const rows = lineMap(P.H, "row", steps, reports), cols = lineMap(P.W, "col", steps, reports);
  const mask = out.valid.map((r) => r.slice());
  const move = (list: Edit[]) => list.flatMap((e) => positions(rows, P.H, e[0]).flatMap((r) => positions(cols, P.W, e[1]).map((c) => [r, c, ...e.slice(2)] as Edit)))
    .filter((e) => mask[e[0]]?.[e[1]]);

  const before = P.motifs ?? [];
  const moved = before.map((mo) => moveMotif(mo, rows, P.H, cols, P.W));
  const ground = computeGrid({ ...P, motifs: [] }, set, [], []).m;
  const foot = rows.findIndex((v) => v !== null && v >= P.H - P.ribN); // bo gấu dài ngắn theo hàng chèn, xóa trong bo
  const rowsSame = rows.length === P.H && rows.every((v, i) => v === i);
  const P2: Project = {
    ...P, H, W, mask, ribN: P.rib === "full" ? H : P.rib === "hem" && foot >= 0 ? H - foot : P.ribN, motifs: moved.flat(), layers: rowsSame ? P.layers : undefined, shape: P.shape && { ...P.shape, neck: [] }, sbase: [],
    base: Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => {
      const y = rows[r], x = cols[c];
      return y === null || x === null ? 0 : set.clean ? Math.max(0, ground[y][x]) : P.base[y][x]; // giữ màu gốc để đổi số sợi vẫn đúng
    })),
    hcm: Math.round((P.hcm * H) / P.H * 10) / 10, wcm: Math.round((P.wcm * W) / P.W * 10) / 10,
    inside: mask.flat().filter(Boolean).length,
  };
  P2.sbase = stitchBase(P2);
  const set2 = { ...set, clean: 0 };

  /* Chỗ hoa văn lặp phủ (trước và sau): để hoa văn lặp chạy tiếp, không đóng cứng thành ô sửa tay. */
  const repeating = new Set<number>();
  for (const mo of P2.motifs ?? []) if (periodicX(mo) || periodicY(mo)) eachCell(mo, P2, (r, c) => repeating.add(r * W + c));
  for (const mo of before) if (periodicX(mo) || periodicY(mo)) eachCell(mo, P, (r, c) => {
    for (const y of positions(rows, P.H, r)) for (const x of positions(cols, P.W, c)) repeating.add(y * W + x);
  });

  const e2 = move(edits), s2 = move(sedits);
  const drawn = computeGrid(P2, set2, e2, []).m;
  const under = baseStitches(P2, out.m).S;
  const oldS = new Map(s2.map((e) => [e[0] * W + e[1], e]));
  const sedits2: Edit[] = [];
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    if (!mask[r][c]) continue;
    const y = rows[r], x = cols[c], blank = y === null || x === null;
    const m = out.m[r][c];
    if (drawn[r][c] !== m && (blank || m !== g.m[y!][x!] || !repeating.has(r * W + c))) e2.push([r, c, m]);
    const v = out.S[r][c];
    if (v === under[r][c]) continue;
    const old = oldS.get(r * W + c), changed = blank || g.S[y!][x!] !== v;
    if (!changed && old?.[2] === v) sedits2.push(old);
    else sedits2.push(changed && isTuck(v) ? [r, c, v, 1] : [r, c, v]);
  }
  return { P: P2, set: set2, edits: e2, sedits: sedits2, lost: moved.filter((m) => !m.length).length };
}
