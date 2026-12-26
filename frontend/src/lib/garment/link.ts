/* Việc chung của màn Áo 3D và Studio khi chuyển mẫu qua lại. `G` ở đây luôn là hồ sơ máy hiện tại; mật độ, ngưỡng lấy theo mẫu (pins.ts). */
import type { TFn } from "@/lib/i18n";
import { listProjects, type ProjectSummary } from "@/lib/api";
import { openDoc, settle } from "@/lib/knit/docio";
import { computeGrid, isTuck } from "@/lib/knit/engine";
import { say } from "@/lib/knit/handwork";
import { kitOf, kitQuery, kitTags, savedParts } from "@/lib/knit/kitSet";
import { pinDiff, pinned } from "@/lib/knit/pins";
import type { Doc, GaugeId, GaugeInfo, KitPart, Project } from "@/lib/knit/types";
import { fromStudio, keyOf, lean, type Import } from "./bridge";
import { collarDoc, pieceDoc, type PartKey as AnyPart } from "./fabric";
import { backNeck, withFit } from "./fit";
import { gridKey, paintMotifs, strayHand } from "./garment";
import { COLLAR, defaultSpec, loadSet, neckOf, partOf, regauge, specOfShape, withCollar, withNeck, withRibs } from "./pieces";
import { syncAround } from "@/lib/knit/pieceShape";
import { seamParts, type Trim } from "@/lib/knit/seam";
import type { Garment, GarmentSpec } from "./types";

/** Mảnh nối được hai chiều với Studio. Bo gấu, bo tay rời thì áo tự tính ra; ở Studio chúng là mẫu riêng. */
export type PartKey = Exclude<AnyPart, Trim>;

type T = (s: string) => string;
/** Mẫu Studio đã khớp với áo 3D (vừa mở ra từ áo, hoặc vừa đưa lên áo), kèm số mũi ở bo gấu mà áo không giữ. */
const synced = new WeakMap<Doc, number>();
export const isSynced = (d: Doc) => synced.has(d);
export const hemOnly = (d: Doc) => synced.get(d) ?? 0;

export const specOf = async (g: Pick<Garment, "spec" | "gauge" | "neck" | "fit" | "seam" | "ribs">): Promise<GarmentSpec> => {
  const spec = await withRibs(backNeck(await withNeck(withFit(g.spec ? regauge(g.spec, g.gauge) : await defaultSpec(g.gauge), g.fit), g.neck?.kind), g.fit), g.ribs, g.seam);
  return { ...spec, parts: syncAround(g.seam ? seamParts(spec.parts, g.seam) : spec.parts) };
};

/** Mảnh này của bộ là mảnh nào của áo 3D; null = áo không giữ (bo tay, nẹp, nửa thân...). */
export function wornPart(part: KitPart, size: number): PartKey | null {
  const q = part.reqs[size];
  return part.id === COLLAR ? "collar" : q.kind === "band" || q.half ? null : q.kind;
}
/** Mẫu đang mở là mảnh nào của áo 3D, kể cả bo cổ. */
export const wornKey = (P: Pick<Project, "shape">): PartKey | null => keyOf(P) ?? (P.shape?.part === COLLAR ? "collar" : null);

/** Mở một mảnh của áo thành mẫu Studio. stray = số mũi sửa tay cất trong áo không khớp lưới nên không mở theo. */
export async function openPiece(g: Garment, key: PartKey, now: GaugeInfo, prev: Doc | null, t: T): Promise<{ doc: Doc; stray: number }> {
  const own = await specOf(g), size = Math.max(0, own.sizes.indexOf(g.size)), neck = neckOf(g), G = pinned(now, g.pins);
  const set = await loadSet(own, size, G, neck.cm, neck.kind), spec = await withCollar(own, set, G, neck);
  if (key === "collar") {
    const doc = collarDoc(g, set, now, t);
    if (!doc) throw new Error(t("Không tính được hình mảnh"));
    doc.P.shape = { part: COLLAR, size, sizes: spec.sizes, parts: spec.parts, neck: [] };
    if (g.pins?.[G.id]) doc.P.pins = g.pins;
    doc.P.garment = { ...lean(g), pins: doc.P.pins };
    doc.tags = ["Bo cổ", "Áo 3D"];
    synced.set(doc, 0);
    return { doc, stray: 0 };
  }
  const doc = pieceDoc(g, key, spec, set, now, prev, t);
  synced.set(doc, 0);
  return { doc, stray: strayHand(g, key, gridKey(paintMotifs(set.out[key], doc.P.motifs!), doc.P.W)) };
}

/* ---------- mảnh của áo đã lưu riêng trong thư viện ---------- */
/** Mã chung của các mảnh cùng áo: nhãn sẵn có của mẫu đang mở, không thì mã áo. */
export const kitId = (g: Pick<Garment, "id">, doc?: Doc | null): string => (doc?.P.garment?.id === g.id && kitOf(doc.tags)?.kit) || g.id;
const hex = (d: Doc, v: number) => d.P.pal[v]?.toLowerCase();
/** Hai mẫu cùng một mảnh ra cùng lưới. Bỏ qua phần áo không giữ (hoa văn ở bo gấu, trên bo cổ), trừ khi so `whole`. */
export function sameFace(a: Doc, b: Doc, whole = false): boolean {
  if (a.P.W !== b.P.W || a.P.H !== b.P.H || a.P.gauge !== b.P.gauge || (a.set.back ?? "float") !== (b.set.back ?? "float")) return false;
  if (wornKey(b.P) === "collar" && !whole) return hex(a, bandCount(a).ground) === hex(b, bandCount(b).ground);
  const x = computeGrid(a.P, a.set, a.edits, a.sedits), y = computeGrid(b.P, b.set, b.edits, b.sedits);
  for (let r = 0; r < a.P.H - (whole ? 0 : a.P.ribN); r++) for (let c = 0; c < a.P.W; c++) {
    const p = x.m[r][c], q = y.m[r][c];
    if (p < 0 !== q < 0 || (p >= 0 && (hex(a, p) !== hex(b, q) || x.S[r][c] !== y.S[r][c]))) return false;
  }
  return true;
}
/** Bỏ mũi bắt sợi máy tự chèn: dựng lại từ áo thì máy chèn thêm ở sợi dài của nét vẽ tay, không phải bản vẽ khác đi. */
const noAutoTuck = (d: Doc): Doc => ({ ...d, sedits: d.sedits.filter((e) => !isTuck(e[2]) || e[3]) });
/** Mảnh chưa sửa gì kể từ lúc mở từ áo. */
const plainPiece = (d: Doc, now: GaugeInfo, t: T, whole = false): Promise<boolean> => openPiece(d.P.garment!, wornKey(d.P)!, now, null, t).then((o) => sameFace(d, o.doc, whole), () => false);
/** Màu nhiều mũi nhất của dải bo, và số mũi khác màu đó. */
function bandCount({ P, set, edits, sedits }: Doc): { ground: number; other: number } {
  const count: number[] = [];
  for (const row of computeGrid(P, set, edits, sedits).m) for (const v of row) if (v >= 0) count[v] = (count[v] ?? 0) + 1;
  const ground = count.reduce((b, n, i) => (n > (count[b] ?? 0) ? i : b), 0);
  return { ground, other: count.reduce((s, n, i) => (i === ground ? s : s + n), 0) };
}

export interface Worn { doc: Doc; garment: Garment; stray: number; /** Mẫu đã lưu phải giành quyền sửa trước khi mở. */ row: ProjectSummary | null; /** Khác bản đã lưu, hoặc chưa lưu lần nào. */ dirty: boolean; note: string }
/** Mở một mảnh của áo ở Studio. Đã lưu riêng thì mở tiếp bản đó, không tạo thêm mẫu; áo đổi sau khi lưu thì tính lại theo áo.
 *  `live`: áo đang mở ở màn Áo 3D; false = áo lấy từ bản chép trong một mảnh nên mảnh đã lưu có sửa riêng thì tin mảnh đó. */
export async function openWorn(g: Garment, key: PartKey, gauges: Record<GaugeId, GaugeInfo>, from: Doc | null, live: boolean, t: TFn, confirm: (m: string) => boolean): Promise<Worn> {
  const now = gauges[g.gauge], made = await openPiece(g, key, now, from, t), sh = made.doc.P.shape!, ref = { kit: kitId(g, from), part: sh.part, size: sh.size };
  const row = savedParts((await listProjects(kitQuery(ref.kit))).filter((r) => r.gauge === g.gauge), ref.kit, ref.size).get(ref.part) ?? null;
  if (!row) return { ...made, doc: tag(made.doc, { ...made.doc, tags: kitTags(made.doc.tags, ref) }), garment: g, row, dirty: true, note: "" };
  const { item: was, mark, note } = settle(await openDoc(row.id, gauges), confirm, t, row.name);
  const kept: Worn = { doc: was, garment: g, stray: 0, row, dirty: mark, note };
  if (sameFace(was, made.doc) || sameFace(noAutoTuck(was), noAutoTuck(made.doc))) return kept;
  const plain = !!was.P.garment && await plainPiece(was, now, t);
  if (!plain && !live) { // áo chưa có phần sửa riêng của mảnh này: đưa lên luôn
    const sent = await sendWorn(was, g, now, t).catch(() => null);
    return sent ? { ...kept, doc: sent.doc, garment: sent.garment, note: say(note, sent.note) } : kept;
  }
  if (!plain && !confirm(t("“{name}” đã lưu ở Studio khác với áo đang mở.\n\nOK: lấy theo áo.\nHủy: mở bản đã lưu.", { name: row.name }))) return kept;
  const { P } = made.doc, yarn = was.P.pal.join() === P.pal.join() ? was.yarn : [];
  return { doc: tag(made.doc, { ...was, ...made.doc, P: { ...P, name: was.P.name, customer: was.P.customer }, yarn, carriers: was.carriers, serverId: was.serverId, rev: was.rev, hash: was.hash, status: was.status, tags: was.tags }), garment: g, stray: made.stray, row, dirty: true, note };
}
/** Giữ dấu "đã khớp với áo" khi chép sang mẫu mới. */
function tag(from: Doc, to: Doc): Doc { if (from !== to && synced.has(from)) synced.set(to, synced.get(from)!); return to; }

/** Mảnh đang mở tính theo mật độ khác với chính áo đó đang mở: câu hỏi trước khi đưa lên. null = không khác. */
export function densityAsk({ P }: Doc, into: Garment | null, G: GaugeInfo, t: TFn): string | null {
  // Bo cổ chỉ đưa màu lên áo, mật độ riêng của nó không đổi gì trên áo
  const d = into && into.id === P.garment?.id && wornKey(P) !== "collar" ? pinDiff(pinned(G, P.pins), pinned(G, into.pins), t) : null;
  return d && t("Mảnh này tính theo {own}, áo đang mở theo {now}. Đưa lên thì cả áo đổi theo mảnh này. Tiếp tục?", d);
}

const plainNeck = (g: Garment) => { if (g.neck?.kind) g.neck = { ...g.neck, kind: undefined }; };
/** Đưa mảnh đang mở lên áo. Trả thêm mẫu đã ghi nhớ thuộc áo nào. */
export async function sendPiece(doc: Doc, into: Garment | null, G: GaugeInfo, t: T): Promise<Import & { doc: Doc }> {
  const { P } = doc, spec = specOfShape(P.shape!)!, set = await loadSet(spec, P.shape!.size, pinned(G, P.pins)), o = set.out[keyOf(P)!];
  if (o.widest !== P.W || o.total_rows !== P.H) throw new Error(t("Hình mảnh không còn khớp số đo hiện tại. Vào thẻ Mảnh, bấm tính lại rồi thử lại."));
  const res = fromStudio(doc, set, into, t);
  // Số đo vẫn như lúc áo gửi sang (bảng mặc định hoặc số riêng, cộng kiểu cổ) thì áo giữ nguyên cách ghi cũ
  const seam = partOf(spec, "front")!.reqs[P.shape!.size].seam; // phần chừa là mục riêng của áo, sửa nó không phải là sửa số đo
  if (seam) res.garment.seam = seam; else delete res.garment.seam;
  const was = P.garment && { ...P.garment, seam }, now = JSON.stringify(spec.parts), same = async (g: Pick<Garment, "spec" | "neck" | "fit" | "seam" | "ribs">) => JSON.stringify((await specOf({ ...g, gauge: P.gauge })).parts) === now;
  if ((was?.neck?.kind || was?.fit || was?.ribs) && await same(was)) Object.assign(res.garment, { spec: was.spec, fit: was.fit, ribs: was.ribs, ...(was.neck?.kind ? { neck: { ...res.garment.neck, kind: was.neck.kind } } : {}) });
  else if (await same({ seam })) { res.garment.fit = undefined; res.garment.ribs = undefined; res.garment.spec = undefined; plainNeck(res.garment); }
  else { res.garment.fit = undefined; res.garment.ribs = undefined; plainNeck(res.garment); } // số đo đã sửa ở Studio: kiểu cổ, cách làm bo theo số đo đó
  // Mẫu vẽ từ Studio: nhớ áo, chưa có hoa văn nào "đã gửi" để so
  const d: Doc = P.garment ? { ...doc } : { ...doc, P: { ...P, garment: { ...res.garment, items: [], stitch: undefined } } };
  synced.set(d, res.lost);
  return { ...res, doc: d };
}

/** Đưa phần đang sửa của một mảnh (kể cả bo cổ) về áo. `note` = phần áo không giữ. */
export async function sendWorn(doc: Doc, into: Garment | null, G: GaugeInfo, t: TFn): Promise<{ garment: Garment; doc: Doc; note: string }> {
  if (into?.id === doc.P.garment?.id && into && await plainPiece(doc, G, t, true)) { const d = { ...doc }; synced.set(d, 0); return { garment: into, doc: d, note: "" }; }
  if (wornKey(doc.P) !== "collar") { const res = await sendPiece(doc, into, G, t); return { garment: res.garment, doc: res.doc, note: sentNote(res, t) }; }
  const own = doc.P.garment!, g = into?.id === own.id ? into : own, { ground, other } = bandCount(doc), color = hex(doc, ground), d = { ...doc };
  synced.set(d, other);
  return { garment: color === neckOf(own).color.toLowerCase() ? g : { ...g, neck: { ...g.neck, color } }, doc: d, note: other ? t("Hoa văn ở bo cổ ({n} mũi) không hiện trên áo 3D, vẫn còn ở Studio.", { n: other }) : "" };
}

/** Mũi sửa tay cất trong áo mà không mở theo sang Studio; "" = không có. */
export const strayNote = (n: number, t: TFn): string => (n ? t("{n} mũi sửa tay cũ của mảnh không khớp lưới hiện tại nên không mở theo", { n }) : "");
/** Phần của mảnh không lên áo được, viết ra cho người dùng; "" = lên đủ. */
export const sentNote = (r: Import, t: TFn): string => say(
  r.lost ? t("Hoa văn ở bo gấu ({n} mũi) không hiện trên áo 3D, vẫn còn ở Studio.", { n: r.lost }) : "",
  r.replaced ? t("{n} mũi sửa tay cũ của mảnh này đã bị thay bằng bản vừa đưa lên", { n: r.replaced }) : "",
);
