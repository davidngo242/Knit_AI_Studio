/* Việc chung của màn Áo 3D và Studio khi chuyển mẫu qua lại. `G` ở đây luôn là hồ sơ máy hiện tại; mật độ, ngưỡng lấy theo mẫu (pins.ts). */
import type { TFn } from "@/lib/i18n";
import { say } from "@/lib/knit/handwork";
import { pinDiff, pinned } from "@/lib/knit/pins";
import type { Doc, GaugeInfo } from "@/lib/knit/types";
import { fromStudio, keyOf, type Import } from "./bridge";
import { pieceDoc } from "./fabric";
import { gridKey, paintMotifs, strayHand } from "./garment";
import { defaultSpec, loadSet, neckOf, regauge, specOfShape, withNeck } from "./pieces";
import type { Garment, GarmentSpec, PieceKey } from "./types";

type T = (s: string) => string;
/** Mẫu Studio đã khớp với áo 3D (vừa mở ra từ áo, hoặc vừa đưa lên áo), kèm số mũi ở bo gấu mà áo không giữ. */
const synced = new WeakMap<Doc, number>();
export const isSynced = (d: Doc) => synced.has(d);
export const hemOnly = (d: Doc) => synced.get(d) ?? 0;

export const specOf = async (g: Pick<Garment, "spec" | "gauge" | "neck">): Promise<GarmentSpec> => withNeck(g.spec ? regauge(g.spec, g.gauge) : await defaultSpec(g.gauge), g.neck?.kind);

/** Mở một mảnh của áo thành mẫu Studio. stray = số mũi sửa tay cất trong áo không khớp lưới nên không mở theo. */
export async function openPiece(g: Garment, key: PieceKey, G: GaugeInfo, prev: Doc | null, t: T): Promise<{ doc: Doc; stray: number }> {
  const spec = await specOf(g), neck = neckOf(g), set = await loadSet(spec, Math.max(0, spec.sizes.indexOf(g.size)), pinned(G, g.pins), neck.cm, neck.kind), doc = pieceDoc(g, key, spec, set, G, prev, t);
  synced.set(doc, 0);
  return { doc, stray: strayHand(g, key, gridKey(paintMotifs(set.out[key], doc.P.motifs!), doc.P.W)) };
}

/** Mảnh đang mở tính theo mật độ khác với chính áo đó đang mở: câu hỏi trước khi đưa lên. null = không khác. */
export function densityAsk({ P }: Doc, into: Garment | null, G: GaugeInfo, t: TFn): string | null {
  const d = into && into.id === P.garment?.id ? pinDiff(pinned(G, P.pins), pinned(G, into.pins), t) : null;
  return d && t("Mảnh này tính theo {own}, áo đang mở theo {now}. Đưa lên thì cả áo đổi theo mảnh này. Tiếp tục?", d);
}

const plainNeck = (g: Garment) => { if (g.neck?.kind) g.neck = { ...g.neck, kind: undefined }; };
/** Đưa mảnh đang mở lên áo. Trả thêm mẫu đã ghi nhớ thuộc áo nào. */
export async function sendPiece(doc: Doc, into: Garment | null, G: GaugeInfo, t: T): Promise<Import & { doc: Doc }> {
  const { P } = doc, spec = specOfShape(P.shape!)!, set = await loadSet(spec, P.shape!.size, pinned(G, P.pins)), o = set.out[keyOf(P)!];
  if (o.widest !== P.W || o.total_rows !== P.H) throw new Error(t("Hình mảnh không còn khớp số đo hiện tại. Vào thẻ Mảnh, bấm tính lại rồi thử lại."));
  const res = fromStudio(doc, set, into, t);
  // Số đo vẫn như lúc áo gửi sang (bảng mặc định hoặc số riêng, cộng kiểu cổ) thì áo giữ nguyên cách ghi cũ
  const was = P.garment, now = JSON.stringify(spec.parts), same = async (g: Pick<Garment, "spec" | "neck">) => JSON.stringify((await specOf({ ...g, gauge: P.gauge })).parts) === now;
  if (was?.neck?.kind && await same(was)) Object.assign(res.garment, { spec: was.spec, neck: { ...res.garment.neck, kind: was.neck.kind } });
  else if (await same({})) { res.garment.spec = undefined; plainNeck(res.garment); }
  else plainNeck(res.garment); // số đo đã sửa ở Studio: kiểu cổ theo số đo đó
  // Mẫu vẽ từ Studio: nhớ áo, chưa có hoa văn nào "đã gửi" để so
  const d: Doc = P.garment ? { ...doc } : { ...doc, P: { ...P, garment: { ...res.garment, items: [], stitch: undefined } } };
  synced.set(d, res.lost);
  return { ...res, doc: d };
}

/** Mũi sửa tay cất trong áo mà không mở theo sang Studio; "" = không có. */
export const strayNote = (n: number, t: TFn): string => (n ? t("{n} mũi sửa tay cũ của mảnh không khớp lưới hiện tại nên không mở theo", { n }) : "");
/** Phần của mảnh không lên áo được, viết ra cho người dùng; "" = lên đủ. */
export const sentNote = (r: Import, t: TFn): string => say(
  r.lost ? t("Hoa văn ở bo gấu ({n} mũi) không hiện trên áo 3D, vẫn còn ở Studio.", { n: r.lost }) : "",
  r.replaced ? t("{n} mũi sửa tay cũ của mảnh này đã bị thay bằng bản vừa đưa lên", { n: r.replaced }) : "",
);
