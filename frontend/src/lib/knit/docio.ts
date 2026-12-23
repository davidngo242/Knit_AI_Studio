/* Chuyển mẫu đang mở <-> bản ghi thư viện trên máy chủ. */
import { ApiError, getProgram, getProject, type ProgramPieceIn, type ProjectIn, type ProjectRecord } from "@/lib/api";
import type { TFn } from "@/lib/i18n";
import { buildProject, computeGrid, autoTuck, deserialize, serialize } from "./engine";
import { thumbDataUrl } from "./render";
import { LIB_SEEDS, PALS, MOTN, pieceOf } from "./constants";
import { handEdits, handOf, NO_HAND } from "./handEdits";
import { keptOf, oldWay, putPattern, sameFabric } from "./keep";
import { oldProject, pinned } from "./pins";
import { programOfDoc, sizeOfDoc } from "./program";
import type { Doc, GaugeId, GaugeInfo, Kept } from "./types";

export function docToInput(doc: Doc, G: GaugeInfo): ProjectIn {
  const g = computeGrid(doc.P, doc.set, doc.edits, doc.sedits);
  const P = doc.P;
  return {
    name: P.name.slice(0, 120), customer: P.customer.slice(0, 120), gauge: P.gauge, piece: P.piece,
    wcm: P.wcm, hcm: P.hcm, needles: P.W, rows: P.H, status: doc.status, tags: doc.tags.slice(0, 12),
    origin: P.origin.slice(0, 300), thumb: thumbDataUrl(P, g, G), data: serialize(doc),
  };
}

/** Lưu mẫu kèm hồ sơ bài dệt: tạo mới nếu chưa có trên máy chủ, ngược lại cập nhật. Trả về phần ghép lại vào mẫu đang mở.
 *  `now` = hồ sơ máy hiện tại. Mẫu đã bị lưu ở nơi khác thì báo StaleError, không ghi gì. */
export async function saveDoc(doc: Doc, now: GaugeInfo): Promise<{ serverId: string } & Kept> {
  const { id, ...kept } = await putPattern(doc.serverId, doc, docToInput(doc, pinned(now, doc.P.pins)), programOfDoc(doc, now), (was) => docEdits(doc, was));
  return { serverId: id, ...kept };
}

/** Chỗ sửa tay thêm, đổi hay bỏ so với thiết kế đã lưu. Đổi hình hoặc size thì so như mẫu chưa sửa gì. */
export function docEdits(doc: Doc, was: unknown) {
  const { P } = doc, size = sizeOfDoc(P);
  let old: ReturnType<typeof deserialize> | null = null;
  try { old = was ? deserialize(was) : null; } catch { /* thiết kế cũ không đọc được: ghi mọi chỗ sửa */ }
  const same = old && old.P.W === P.W && old.P.H === P.H && sizeOfDoc(old.P) === size;
  return handEdits(P, handOf(doc.edits, doc.sedits, P.pal), same ? handOf(old!.edits, old!.sedits, old!.P.pal) : NO_HAND, "p1", size);
}

export function docFromRecord(rec: ProjectRecord): Doc {
  const d = deserialize(rec.data);
  return { ...d, P: oldProject(d.P), serverId: rec.id, status: rec.status, tags: rec.tags };
}

export interface Opened<T> {
  item: T;
  /** Mẫu vừa bị bản app cũ lưu đè pattern.json: đây là thiết kế của lần lưu hồ sơ trước đó. */
  before: T | null;
  /** Hồ sơ hỏng hoặc do app mới hơn ghi: mẫu mở từ pattern.json, chưa lưu đè được cho tới khi xử lý. */
  trouble: ApiError | null;
}
/** Đọc mẫu và hồ sơ của nó, không ghi gì. `make`: dựng mẫu từ dữ liệu; `pieces`: tính lại các mảnh để so với bản dệt đã lưu. */
export async function openKept<T extends Kept>(id: string, make: (rec: ProjectRecord) => T, pieces: (item: T) => ProgramPieceIn[] | Promise<ProgramPieceIn[]>): Promise<Opened<T>> {
  let trouble: ApiError | null = null;
  const view = oldWay() ? null : getProgram(id).catch((e) => { if (!(e instanceof ApiError && e.status === 422)) throw e; trouble = e; return null; });
  const [rec, v] = await Promise.all([getProject(id), view]), item = make(rec);
  if (!v) return { item, before: null, trouble };
  Object.assign(item, keptOf(v));
  if (v.pattern_changed) return { item, before: v.program?.design ? Object.assign(make({ ...rec, data: v.program.design }), keptOf(v)) : null, trouble };
  if (v.saved && !sameFabric(v.program!, await pieces(item))) item.differs = true;
  return { item, before: null, trouble };
}
export const openDoc = (id: string, gauges: Record<GaugeId, GaugeInfo>) => openKept(id, docFromRecord, (d) => programOfDoc(d, gauges[d.P.gauge]).pieces);

/** Hỏi lấy bản nào khi mẫu vừa bị bản app cũ lưu, và báo điều người dùng phải biết lúc mở. `mark` = mẫu phải lưu lại để hai file khớp nhau. */
export function settle<T>(o: Opened<T>, confirm: (m: string) => boolean, t: TFn, name: string): { item: T; mark: boolean; note: string } {
  if (o.trouble) return { item: o.item, mark: false, note: t("Mở được mẫu nhưng không đọc được bản dệt của nó: {why}. Chưa lưu đè được.", { why: t(o.trouble.key, o.trouble.vars) }) };
  if (!o.before) return { item: o.item, mark: false, note: (o.item as Kept).differs ? t("Lưới app tính lại khác bản dệt đã lưu. Gói xuất vẫn theo bản đã lưu tới khi bấm Lưu.") : "" };
  const newer = confirm(t("“{name}” vừa được lưu bằng bản app cũ hoặc đường lưu cũ, sau lần lưu bản dệt gần nhất.\n\nOK: lấy bản lưu sau cùng.\nHủy: lấy bản của lần lưu bản dệt.\n\nChưa ghi gì cho tới khi bấm Lưu.", { name }));
  return { item: newer ? o.item : o.before, mark: true, note: t("Bấm Lưu để ghi lại bản dệt theo bản vừa chọn.") };
}

/** Nạp 6 mẫu ví dụ khi thư viện còn trống (AC1.3). */
export async function seedLibrary(gauges: Record<GaugeId, GaugeInfo>) {
  for (const s of LIB_SEEDS) {
    const pc = pieceOf(s.piece), G = gauges[s.g];
    const P = buildProject({
      name: s.n, customer: s.k, gauge: G, piece: s.piece, wcm: pc.w, hcm: pc.h, maxColors: G.maxColors,
      src: { kind: "design", label: "Kho mẫu: " + MOTN[s.motif], spec: { motif: s.motif, pal: PALS[s.pal], text: s.text } },
    });
    const set = { colors: Math.min(G.colorsDefault + 1, P.pal.length, G.maxColors), clean: 3, fl: G.fl, ratio: Math.round((G.npc / G.rpc) * 100) };
    const sedits = s.exported ? autoTuck(P, set, [], []) : [];
    const doc: Doc = { P, set, edits: [], sedits, yarn: [], serverId: null, status: s.exported ? "Đã xuất" : "Nháp", tags: s.t };
    await saveDoc(doc, G);
  }
}

export const defaultRatio = (G: GaugeInfo) => Math.round((G.npc / G.rpc) * 100);
