/* Hoa văn đặt trên mảnh: vật thể còn chỉnh được (dời, phóng thu, lật, lặp, đổi màu), không nướng vào lưới nền.
   computeGrid vẽ các vật thể này lên nền trước các ô sửa tay, nên kiểm float và xuất luôn thấy lưới cuối. */
import type { Edit, GridResult, PlacedMotif, Project } from "./types";

export const MOTIF_MIN = 3, MOTIF_MAX = 400;

let seq = 0;
export const newMotifId = () => `m${Date.now().toString(36)}${(seq++).toString(36)}`;

const cache = new WeakMap<PlacedMotif, number[][]>();

/** Lưới của một lần đặt ở đúng cỡ đang chọn: chỉ số màu sợi, -1 = trong suốt. */
export function renderMotif(mo: PlacedMotif): number[][] {
  const hit = cache.get(mo);
  if (hit) return hit;
  const sh = mo.cells.length, sw = mo.cells[0]?.length ?? 0, out: number[][] = [];
  for (let r = 0; r < mo.h; r++) {
    const row: number[] = [];
    for (let c = 0; c < mo.w; c++) {
      const y = mo.flipY ? mo.h - 1 - r : r, x = mo.flipX ? mo.w - 1 - c : c;
      const v = sample(mo.cells, sw, sh, (x * sw) / mo.w, ((x + 1) * sw) / mo.w, (y * sh) / mo.h, ((y + 1) * sh) / mo.h);
      row.push(v > 0 ? mo.colors[v] ?? 0 : -1);
    }
    out.push(row);
  }
  cache.set(mo, out);
  return out;
}

/** Màu chiếm nhiều diện tích nhất trong ô nguồn [x0,x1)×[y0,y1); hòa thì lấy nét vẽ thay vì nền. */
function sample(cells: number[][], sw: number, sh: number, x0: number, x1: number, y0: number, y1: number): number {
  const area = new Map<number, number>();
  for (let y = Math.floor(y0); y < Math.min(sh, Math.ceil(y1 - 1e-9)); y++) for (let x = Math.floor(x0); x < Math.min(sw, Math.ceil(x1 - 1e-9)); x++) {
    const a = (Math.min(y1, y + 1) - Math.max(y0, y)) * (Math.min(x1, x + 1) - Math.max(x0, x));
    area.set(cells[y][x], (area.get(cells[y][x]) ?? 0) + a);
  }
  let best = 0, n = -1;
  for (const [v, a] of area) if (a > n + 1e-9 || (Math.abs(a - n) <= 1e-9 && v > best)) { best = v; n = a; }
  return best;
}

/** Góc trên trái của mọi lần lặp có thể chạm lưới W×H. */
export function placements(mo: PlacedMotif, W: number, H: number): [number, number][] {
  if (mo.rep === "one") return [[mo.r, mo.c]];
  if (mo.rep === "orig") return mo.inst?.length ? mo.inst.map(([r, c]) => [r, c] as [number, number]) : [[mo.r, mo.c]];
  if (mo.rep === "col") {
    const py = Math.max(1, mo.h + mo.gy), out: [number, number][] = [];
    for (let i = -Math.ceil((mo.r + mo.h) / py); i <= Math.ceil((H - mo.r) / py); i++) out.push([mo.r + i * py, mo.c]);
    return out;
  }
  const px = Math.max(1, mo.w + mo.gx), py = Math.max(1, mo.h + mo.gy), out: [number, number][] = [];
  const i0 = mo.rep === "fill" ? -Math.ceil((mo.r + mo.h) / py) : 0, i1 = mo.rep === "fill" ? Math.ceil((H - mo.r) / py) : 0;
  for (let i = i0; i <= i1; i++) {
    const shift = mo.stagger && i % 2 !== 0 ? Math.floor(px / 2) : 0, c0 = mo.c + shift;
    for (let j = -Math.ceil((c0 + mo.w) / px); j <= Math.ceil((W - c0) / px); j++) out.push([mo.r + i * py, c0 + j * px]);
  }
  return out;
}

type Piece = Pick<Project, "W" | "H" | "mask" | "rib" | "ribN">;

/** Gọi `fn(hàng, kim, màu)` cho mọi mũi vật thể phủ lên mảnh. Bo gấu để trơn; ngoài hình mảnh bị cắt. */
export function eachCell(mo: PlacedMotif, P: Piece, fn: (r: number, c: number, v: number) => void) {
  if (mo.hidden) return;
  const g = renderMotif(mo), bottom = P.rib === "hem" ? P.H - P.ribN : P.H;
  for (const [r0, c0] of placements(mo, P.W, P.H)) {
    for (let y = Math.max(0, -r0); y < mo.h && r0 + y < bottom; y++) {
      for (let x = Math.max(0, -c0); x < mo.w && c0 + x < P.W; x++) {
        if (g[y][x] >= 0 && P.mask[r0 + y][c0 + x]) fn(r0 + y, c0 + x, g[y][x]);
      }
    }
  }
}

/** Các hàng vật thể chạm tới (để chỉ tính lại mũi bắt sợi ở đó). */
export function rowsOf(mo: PlacedMotif, P: Piece): Set<number> {
  const s = new Set<number>();
  eachCell(mo, P, (r) => s.add(r));
  return s;
}

/** Khối trong kho (0 = nền) thành vật thể, màu lấy theo thứ tự bảng màu của mẫu (0 là màu nền). */
export function fromBlock(b: { id?: string; name: string; cells: number[][] }, nColors: number, at: { r: number; c: number }, rep: PlacedMotif["rep"] = "one"): PlacedMotif {
  const top = Math.max(1, ...b.cells.flat()), k = Math.max(1, nColors - 1);
  return {
    id: newMotifId(), name: b.name, cells: b.cells, colors: Array.from({ length: top + 1 }, (_, i) => (i === 0 ? 0 : Math.min(i, k))),
    w: b.cells[0].length, h: b.cells.length, r: at.r, c: at.c, rep, gx: 0, gy: 0,
  };
}

/** Khối kho rải kín mảnh, căn giữa theo chiều ngang, bắt đầu từ hàng trên cùng. */
export const fillFromBlock = (b: { id?: string; name: string; cells: number[][] }, W: number, nColors: number): PlacedMotif =>
  fromBlock(b, nColors, { r: 0, c: Math.floor((W - b.cells[0].length) / 2) }, "fill");

/** Khối đặt một lần (chữ): giữa phần trên bo; mảnh cao như thân áo thì đặt cao hơn giữa một chút, ngang ngực. */
export function onceFromBlock(b: { name: string; cells: number[][] }, P: Piece, nColors: number): PlacedMotif {
  const w = b.cells[0].length, h = b.cells.length, usable = P.rib === "hem" ? P.H - P.ribN : P.H;
  const mid = Math.round((usable - h) * (P.rib === "hem" ? 0.42 : 0.5));
  return fromBlock(b, nColors, { r: Math.max(0, mid), c: Math.floor((P.W - w) / 2) });
}

/** Màu nền: màu nhiều mũi nhất đang thấy trên lưới. */
export function groundOf(g: GridResult): number {
  const n: number[] = [];
  for (const row of g.m) for (const v of row) if (v >= 0) n[v] = (n[v] ?? 0) + 1;
  let b = 0;
  n.forEach((x, i) => { if (x > (n[b] ?? 0)) b = i; });
  return b;
}

const NEAR = 2; // nét cách nhau tối đa 1 mũi trống vẫn là cùng một hoa văn

/** Các ô của hoa văn (khác màu nền) liền với ô đang bấm. */
export function pickFigure(g: GridResult, r: number, c: number, ground: number): [number, number][] {
  const H = g.m.length, W = g.m[0].length, seen = new Set<number>(), out: [number, number][] = [], stack = [[r, c]];
  const on = (y: number, x: number) => y >= 0 && x >= 0 && y < H && x < W && g.m[y][x] >= 0 && g.m[y][x] !== ground;
  if (!on(r, c)) return out;
  seen.add(r * W + c);
  while (stack.length) {
    const [y, x] = stack.pop()!;
    out.push([y, x]);
    for (let dy = -NEAR; dy <= NEAR; dy++) for (let dx = -NEAR; dx <= NEAR; dx++) {
      const k = (y + dy) * W + x + dx;
      if (on(y + dy, x + dx) && !seen.has(k)) { seen.add(k); stack.push([y + dy, x + dx]); }
    }
  }
  return out;
}

/** Các ô khác màu nền trong khung chọn. */
export function figureIn(g: GridResult, a: [number, number, number, number], ground: number): [number, number][] {
  const out: [number, number][] = [];
  for (let r = a[0]; r <= a[2]; r++) for (let c = a[1]; c <= a[3]; c++) if (g.m[r][c] >= 0 && g.m[r][c] !== ground) out.push([r, c]);
  return out;
}

/** Nhấc các ô đã vẽ thành vật thể: nền chỗ cũ trả về màu nền, ô sửa tay ở đó nhập vào vật thể. */
export function lift(P: Project, g: GridResult, edits: Edit[], cells: [number, number][], ground: number, name: string): { P: Project; edits: Edit[]; mo: PlacedMotif } {
  const rs = cells.map((x) => x[0]), cs = cells.map((x) => x[1]);
  const min = (a: number[]) => a.reduce((x, y) => Math.min(x, y)), max = (a: number[]) => a.reduce((x, y) => Math.max(x, y));
  const r0 = min(rs), c0 = min(cs), h = max(rs) - r0 + 1, w = max(cs) - c0 + 1;
  const used = [...new Set(cells.map(([r, c]) => g.m[r][c]))].sort((a, b) => a - b);
  const grid = Array.from({ length: h }, () => new Array<number>(w).fill(0)), taken = new Set<number>();
  for (const [r, c] of cells) { grid[r - r0][c - c0] = used.indexOf(g.m[r][c]) + 1; taken.add(r * P.W + c); }
  const base = P.base.map((row, r) => row.map((v, c) => (taken.has(r * P.W + c) ? ground : v)));
  const mo: PlacedMotif = { id: newMotifId(), name, cells: grid, colors: [0, ...used], w, h, r: r0, c: c0, rep: "one", gx: 0, gy: 0 };
  return { P: { ...P, base, motifs: [...(P.motifs ?? []), mo] }, edits: edits.filter((e) => !taken.has(e[0] * P.W + e[1])), mo };
}

/** Ô sửa tay nằm trong khung của vật thể đặt một lần: nhập vào vật thể để đi theo khi dời, phóng. */
export function absorbEdits(mo: PlacedMotif, edits: Edit[], ground: number): { mo: PlacedMotif; edits: Edit[] } {
  const inside = (e: Edit) => e[0] >= mo.r && e[0] < mo.r + mo.h && e[1] >= mo.c && e[1] < mo.c + mo.w;
  if (mo.rep !== "one" || !edits.some(inside)) return { mo, edits };
  const px = renderMotif(mo).map((row) => row.slice());
  for (const e of edits) if (inside(e)) px[e[0] - mo.r][e[1] - mo.c] = e[2] === ground ? -1 : e[2];
  const used = [...new Set(px.flat().filter((v) => v >= 0))].sort((a, b) => a - b);
  if (!used.length) return { mo, edits };
  return {
    mo: { ...mo, cells: px.map((row) => row.map((v) => (v < 0 ? 0 : used.indexOf(v) + 1))), colors: [0, ...used], flipX: false, flipY: false },
    edits: edits.filter((e) => !inside(e)),
  };
}

/** Vật thể trên cùng đang phủ ô (r, c); -1 nếu không có. */
export function hitMotif(P: Project, r: number, c: number): number {
  return hitPlace(P, r, c)?.i ?? -1;
}

/** Vật thể trên cùng đang phủ ô (r, c) và lần đặt nào (k = chỉ số trong `placements`; với Giữ chỗ cũ là chỉ số bản). */
export function hitPlace(P: Project, r: number, c: number): { i: number; k: number } | null {
  const list = P.motifs ?? [];
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].hidden) continue;
    const g = renderMotif(list[i]), at = placements(list[i], P.W, P.H);
    for (let k = 0; k < at.length; k++) if ((g[r - at[k][0]]?.[c - at[k][1]] ?? -1) >= 0) return { i, k };
  }
  return null;
}

/** Dời góc neo (r, c); Giữ chỗ cũ thì mọi bản dời theo cùng khoảng. */
export function withAnchor(mo: PlacedMotif, r: number, c: number): PlacedMotif {
  const dr = r - mo.r, dc = c - mo.c;
  return mo.inst ? { ...mo, r, c, inst: mo.inst.map(([y, x]) => [y + dr, x + dc] as [number, number]) } : { ...mo, r, c };
}

/** Dời riêng bản thứ k của Giữ chỗ cũ; bản đầu là góc neo nên (r, c) đi theo. */
export function moveInst(mo: PlacedMotif, k: number, dr: number, dc: number): PlacedMotif {
  if (mo.rep !== "orig" || !mo.inst?.length) return withAnchor(mo, mo.r + dr, mo.c + dc);
  const inst = mo.inst.map(([y, x], i) => (i === k ? [y + dr, x + dc] : [y, x]) as [number, number]);
  return { ...mo, inst, r: inst[0][0], c: inst[0][1] };
}

/** Đổi cỡ trong giới hạn, giữ tâm nếu `center`, giữ tỷ lệ gốc nếu `keep`. */
export function resize(mo: PlacedMotif, w: number, h: number, o: { center?: boolean; keep?: boolean } = {}): PlacedMotif {
  const lim = (v: number) => Math.max(MOTIF_MIN, Math.min(MOTIF_MAX, Math.round(v)));
  let nw = lim(w), nh = lim(h);
  if (o.keep) { if (nw / mo.w > nh / mo.h) nh = lim((mo.h * nw) / mo.w); else nw = lim((mo.w * nh) / mo.h); }
  const sized = { ...mo, w: nw, h: nh };
  return o.center ? withAnchor(sized, mo.r + Math.round((mo.h - nh) / 2), mo.c + Math.round((mo.w - nw) / 2)) : sized;
}
