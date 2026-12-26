/* Nối hai chiều áo 3D <-> Studio. Gửi sang: mỗi hoa văn là một vật thể còn chỉnh được. Nhận về: vật thể nào không đổi thì giữ bản
   vector, đổi chỗ hoặc đổi màu thì cập nhật, vẽ khác đi thì chép từng mũi; ô sửa tay gom thành một lớp "Sửa tay ở Studio". */
import { computeGrid, mergeMap } from "@/lib/knit/engine";
import { defaultRatio } from "@/lib/knit/docio";
import { kitOf } from "@/lib/knit/kitSet";
import { placements, renderMotif } from "@/lib/knit/motif";
import { blankProject } from "@/lib/knit/pieceShape";
import { pinned } from "@/lib/knit/pins";
import type { Doc, GaugeInfo, KitPart, PieceId, PlacedMotif, Project } from "@/lib/knit/types";
import { gridKey, motifsOf, newId, packRows, paintMotifs, ratios, strayHand, wales } from "./garment";
import { PIECE_NAME, partOf, specOfShape, topOf, type PieceSet } from "./pieces";
import type { Garment, GarmentSpec, Item, PieceKey, Pt, VecMotif } from "./types";

/** Mảnh của mẫu ở Studio ứng với mảnh nào của áo; null = không đưa lên áo được (bo cổ, khăn, nửa thân...). */
export function keyOf(P: Pick<Project, "shape">): PieceKey | null {
  const q = P.shape?.parts.find((p) => p.id === P.shape!.part)?.reqs[P.shape!.size];
  return q && !q.half && (q.kind === "front" || q.kind === "back" || q.kind === "sleeve") && specOfShape(P.shape!) ? q.kind : null;
}

const spare = (ground: string) => (parseInt(ground.slice(3, 5), 16) > 128 ? "#1f2f4a" : "#f4f1ea");
export const lean = (g: Garment): Garment => { const { stitch, saved, ...rest } = g; void stitch; void saved; return rest; };

const FRONT: Partial<Record<string, PieceId>> = { v: "vneck", u: "uneck" };
/** Loại mảnh ghi trên mẫu: thân của áo mặc định gọi đúng thân trước theo kiểu cổ, hay thân sau. */
const pieceId = (key: PieceKey, part: KitPart, size: number): PieceId => (part.piece !== "body" ? part.piece : key === "back" ? "back" : FRONT[part.reqs[size].neck ?? ""] ?? "body");

/** Mở một mảnh của áo ở Studio, theo mật độ và ngưỡng của áo. `prev`: mẫu đang mở, để giữ tên, khách, mã lưu trong thư viện nếu vẫn là mảnh đó. */
export function toStudio(g: Garment, key: PieceKey, spec: GarmentSpec, set: PieceSet, now: GaugeInfo, prev: Doc | null, t: (s: string) => string): Doc {
  const G = pinned(now, g.pins);
  const { pal, motifs } = motifsOf(g, key, set), part = partOf(spec, key)!, out = set.out[key], size = Math.max(0, spec.sizes.indexOf(g.size));
  const colors = pal.length < 2 ? [...pal, spare(pal[0])] : pal;
  const same = prev?.P.garment?.id === g.id && prev.P.gauge === g.gauge && keyOf(prev.P) === key && prev.P.shape?.sizes[prev.P.shape.size] === g.size ? prev : null;
  const P = blankProject({
    name: same?.P.name ?? `${g.name} · ${t(PIECE_NAME[key])} · ${g.size}`.slice(0, 120), customer: same?.P.customer ?? "", gauge: G, piece: pieceId(key, part, size), rib: "hem", pal: colors, out,
    shape: { part: part.id, size, sizes: spec.sizes, parts: spec.parts }, origin: "Áo 3D",
  });
  P.motifs = motifs;
  if (g.pins?.[G.id]) P.pins = g.pins;
  P.garment = { ...lean(g), pins: P.pins };
  const kept = g.stitch?.[key], sedits = kept && kept.key === gridKey(paintMotifs(out, motifs), out.widest) ? kept.sedits : [];
  return {
    P, set: { colors: colors.length, clean: 0, fl: G.fl, ratio: defaultRatio(G), ...(g.back && { back: g.back }) }, edits: [], sedits, yarn: same && same.P.pal.join() === colors.join() ? same.yarn : [],
    serverId: same?.serverId ?? null, ...(same && { rev: same.rev, hash: same.hash, carriers: same.carriers }), status: same?.status ?? "Nháp", tags: same?.tags ?? [PIECE_NAME[key], "Áo 3D"],
  };
}

const sameCells = (a: number[][], b: number[][]) => a.length === b.length && a.every((r, y) => r.length === b[y].length && r.every((v, x) => v === b[y][x]));
/** Lưới lớp (0 = trong suốt) sau khi lật, đổi cỡ. */
const layersOf = (mo: PlacedMotif) => renderMotif({ ...mo, colors: mo.colors.map((_, i) => i) }).map((r) => r.map((v) => Math.max(0, v)));

export interface Import {
  garment: Garment; key: PieceKey; patched: number;
  /** Mũi khác màu nền ở phần bo gấu: áo 3D để bo trơn. */
  lost: number;
  /** Mũi sửa tay cũ của mảnh không khớp lưới lúc mở nên không có trong mẫu này: bị thay. */
  replaced: number;
}

/** Đưa mảnh đang mở ở Studio lên áo. `set` là hình mảnh ở đúng size và cỡ kim của mẫu; `into` = áo đang mở (nếu cùng áo thì nhập vào). */
export function fromStudio(doc: Doc, set: PieceSet, into: Garment | null, t: (s: string) => string): Import {
  const { P } = doc, key = keyOf(P)!, shape = P.shape!, spec = specOfShape(shape)!, linked = P.garment;
  const calc = computeGrid(P, doc.set, doc.edits, doc.sedits), mm = mergeMap(P.rgb, calc.k), W = P.W, H = P.H;
  const count: number[] = [];
  for (let r = 0; r < H - P.ribN; r++) for (const v of calc.m[r]) if (v >= 0) count[v] = (count[v] ?? 0) + 1;
  const sentGround = linked ? P.pal.indexOf(linked.ground) : -1;
  // Màu nền: màu nền lúc gửi nếu còn thấy trên mảnh, không thì màu nhiều mũi nhất
  const ground = sentGround >= 0 && count[sentGround] ? sentGround : count.reduce((b, n, i) => (n > (count[b] ?? 0) ? i : b), 0);
  const hex = (v: number) => (mm[v] === ground ? "" : P.pal[mm[v]].toLowerCase());

  const cur: Garment = linked && into?.id === linked.id ? into : linked ? { ...linked } : { v: 1, id: kitOf(doc.tags)?.kit ?? newId("ao"), name: P.name.split(" · ")[0], size: "", sex: "nu", body: "M", gauge: P.gauge, ground: "", items: [], lib: {} };
  const at: Garment = { ...(linked ?? cur), gauge: P.gauge, size: shape.sizes[shape.size] };
  const sent = new Map(linked ? motifsOf(at, key, set).motifs.map((m) => [m.id, m]) : []), replaced = strayHand(cur, key, gridKey(paintMotifs(set.out[key], [...sent.values()]), W)), sentPal = linked ? motifsOf(at, key, set).pal : [];
  const lib = { ...cur.lib }, half = wales(set.out[key], set) / 2;
  const place = (mo: PlacedMotif, grow: boolean): Pick<Item, "x" | "y" | "inst"> => {
    const y = ratios(set, key, grow), ps = placements(mo, W, H).filter(([r, c]) => r < H && r + mo.h > 0 && c < W && c + mo.w > 0), [r0, c0] = ps[0] ?? [mo.r, mo.c];
    const inst = ps.map(([r, c]): Pt => [(c - c0) / set.npc / y.x, (r - r0) / set.rpc / y.y]);
    return { x: ((c0 + mo.w / 2) / set.npc - half) / y.x, y: ((r0 + mo.h / 2) / set.rpc - topOf(set, key)) / y.y, inst: inst.length > 1 ? inst : undefined };
  };
  const store = (name: string, cells: number[][], colors: string[], kind: VecMotif["kind"]) => {
    const id = newId("v");
    lib[id] = { id, name, w: cells[0].length / set.npc, h: cells.length / set.rpc, layers: colors.map((color) => ({ color, loops: [] })), rows: packRows(cells), kind };
    return id;
  };

  const mine: Item[] = [], kept = new Set<string>(), detached = new Set<string>();
  const byId = new Map(cur.items.map((i) => [i.id, i])), drawnAs: PlacedMotif[] = [];
  const isPatch = (id: string) => { const i = byId.get(id); return !!i && cur.lib[i.src]?.kind === "patch"; };
  for (const mo of P.motifs ?? []) {
    if (mo.hidden || isPatch(mo.id)) continue; // phần sửa tay cũ được gom lại ở dưới
    drawnAs.push(mo);
    const was = sent.get(mo.id), it = byId.get(mo.id), cells = layersOf(mo), cols = mo.colors.slice(1).map(hex);
    const unshaped = !!was && !!it && sameCells(cells, layersOf(was));
    const recol = !was || cols.some((c, i) => c !== (was.colors[i + 1] === 0 ? "" : sentPal[was.colors[i + 1]])), pos = JSON.stringify(placements(mo, W, H));
    const moved = !was || pos !== JSON.stringify(placements(was, W, H));
    if (unshaped && !recol && !moved) { mine.push(it); kept.add(mo.id); continue; }
    if (unshaped && it.mode === "one") { mine.push({ ...it, piece: key, colors: recol ? cols : it.colors, ...(moved ? place(mo, it.grow) : {}) }); kept.add(mo.id); continue; }
    if (unshaped && !moved) { mine.push({ ...it, colors: cols }); kept.add(mo.id); continue; } // vòng lặp đổi màu sợi: đổi cả vòng
    if (it?.mode === "band") detached.add(mo.id);
    mine.push({ id: it?.mode === "one" ? mo.id : newId("i"), src: store(mo.name, cells, cols, "studio"), mode: "one", piece: key, scale: 1, gap: 1, grow: false, colors: [], ...place(mo, false) });
    if (it && it.mode !== "band") kept.add(mo.id); // vòng lặp vẫn còn trên các mảnh khác, chỉ tắt ở mảnh này
  }
  // Vòng lặp hoặc hoa văn đã bỏ ở Studio
  for (const id of sent.keys()) if (!kept.has(id) && !isPatch(id)) detached.add(id);

  // Phần còn khác: nền vẽ sẵn và ô sửa tay
  const seen = paintMotifs(set.out[key], drawnAs.map((mo) => ({ ...mo, colors: mo.colors.map((v) => (mm[v] === ground ? 0 : mm[v] + 1)) })));
  const diff: [number, number, number][] = [], used: number[] = [];
  let lost = 0;
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) {
    const v = calc.m[r][c];
    if (v < 0) continue;
    if (r >= H - P.ribN) { if (v !== ground) lost++; continue; }
    if ((v === ground ? 0 : v + 1) !== (seen[r * W + c] === 255 ? 0 : seen[r * W + c])) { diff.push([r, c, v]); if (!used.includes(v)) used.push(v); }
  }
  if (diff.length) {
    let r0 = H, r1 = 0, c0 = W, c1 = 0;
    for (const [r, c] of diff) { r0 = Math.min(r0, r); r1 = Math.max(r1, r); c0 = Math.min(c0, c); c1 = Math.max(c1, c); }
    const cells = Array.from({ length: r1 - r0 + 1 }, () => new Array<number>(c1 - c0 + 1).fill(0));
    for (const [r, c, v] of diff) cells[r - r0][c - c0] = used.indexOf(v) + 1;
    const mo: PlacedMotif = { id: "", name: "", cells, colors: [], w: cells[0].length, h: cells.length, r: r0, c: c0, rep: "one", gx: 0, gy: 0 };
    mine.push({ id: newId("i"), src: store(linked ? t("Sửa tay ở Studio") : P.name.split(" · ")[0], cells, used.map(hex), linked ? "patch" : "studio"), mode: "one", piece: key, scale: 1, gap: 1, grow: false, colors: [], ...place(mo, false) });
  }

  // Ghép lại danh sách: hoa văn của mảnh khác giữ chỗ, của mảnh này theo thứ tự ở Studio
  const rest = cur.items.filter((i) => !kept.has(i.id) && !(i.mode === "one" && i.piece === key)).map((i) => (i.mode === "band" && detached.has(i.id) ? { ...i, off: [...new Set([...(i.off ?? []), key])] } : i)).filter((i) => (i.off?.length ?? 0) < 3);
  const order = (l: Item[]) => l.filter((i) => byId.has(i.id)).map((i) => i.id).join(), was = cur.items.filter((i) => kept.has(i.id)).map((i) => i.id).join();
  let items: Item[];
  if (order(mine) === was) {
    const now = new Map([...mine, ...rest].map((i) => [i.id, i]));
    items = [...cur.items.flatMap((i) => now.get(i.id) ?? []), ...mine.filter((i) => !byId.has(i.id))];
  } else items = [...rest, ...mine];

  const live = new Set(items.map((i) => i.src));
  for (const id of Object.keys(lib)) if (!live.has(id) && lib[id].kind !== "photo") delete lib[id];
  const hexGround = P.pal[ground].toLowerCase(); // nền không đổi ở Studio thì giữ màu áo đang mở, có thể vừa đổi ở màn 3D
  const garment: Garment = { ...cur, gauge: P.gauge, size: at.size, spec, ground: hexGround === linked?.ground.toLowerCase() ? cur.ground : hexGround, items, lib, pins: { ...cur.pins, ...(P.pins && { [P.gauge]: P.pins[P.gauge] }) }, stitch: { ...cur.stitch } };
  const face = doc.set.back ?? "float"; // kiểu mặt sau là của cả áo: đổi ở Studio thì cả áo đổi theo
  if (face !== (linked?.back ?? "float")) garment.back = face;
  if (doc.sedits.length) garment.stitch![key] = { key: gridKey(paintMotifs(set.out[key], motifsOf(garment, key, set).motifs), W), sedits: doc.sedits }; else delete garment.stitch![key];
  return { garment, key, lost, replaced, patched: diff.length };
}
