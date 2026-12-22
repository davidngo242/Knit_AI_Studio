/* Việc chung của màn Áo 3D và Studio khi chuyển mẫu qua lại. */
import type { Doc, GaugeInfo } from "@/lib/knit/types";
import { fromStudio, keyOf, type Import } from "./bridge";
import { pieceDoc } from "./fabric";
import { defaultSpec, loadSet, regauge, specOfShape } from "./pieces";
import type { Garment, GarmentSpec, PieceKey } from "./types";

type T = (s: string) => string;
/** Mẫu Studio đã khớp với áo 3D (vừa mở ra từ áo, hoặc vừa đưa lên áo). */
const synced = new WeakSet<Doc>();
export const isSynced = (d: Doc) => synced.has(d);

export const specOf = async (g: Pick<Garment, "spec" | "gauge">): Promise<GarmentSpec> => (g.spec ? regauge(g.spec, g.gauge) : defaultSpec(g.gauge));

export async function openPiece(g: Garment, key: PieceKey, G: GaugeInfo, prev: Doc | null, t: T): Promise<Doc> {
  const spec = await specOf(g), set = await loadSet(spec, Math.max(0, spec.sizes.indexOf(g.size)), G), d = pieceDoc(g, key, spec, set, G, prev, t);
  synced.add(d);
  return d;
}

/** Đưa mảnh đang mở lên áo. Trả thêm mẫu đã ghi nhớ thuộc áo nào. */
export async function sendPiece(doc: Doc, into: Garment | null, G: GaugeInfo, t: T): Promise<Import & { doc: Doc }> {
  const { P } = doc, spec = specOfShape(P.shape!)!, set = await loadSet(spec, P.shape!.size, G), o = set.out[keyOf(P)!];
  if (o.widest !== P.W || o.total_rows !== P.H) throw new Error(t("Hình mảnh không còn khớp số đo hiện tại. Vào thẻ Mảnh, bấm tính lại rồi thử lại."));
  const res = fromStudio(doc, set, into, t);
  // Số đo vẫn là bảng mặc định thì không ghim vào áo
  if (JSON.stringify(res.garment.spec?.parts) === JSON.stringify((await defaultSpec(P.gauge)).parts)) res.garment.spec = undefined;
  // Mẫu vẽ từ Studio: nhớ áo, chưa có hoa văn nào "đã gửi" để so
  const d: Doc = P.garment ? { ...doc } : { ...doc, P: { ...P, garment: { ...res.garment, items: [], stitch: undefined } } };
  synced.add(d);
  return { ...res, doc: d };
}
