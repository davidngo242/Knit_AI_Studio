/* Ảnh áo mặc trên người cho Thư viện và thẻ giới thiệu mẫu. Chỉ đọc mẫu trong thư viện, không ghi lại gì.
   Dựng bằng đúng khung 3D của màn Áo 3D (gọi từ ngoài: dress, paint, shot), lần lượt từng áo, rồi cất ảnh trên máy này. */
import { getProject, type ProjectSummary } from "@/lib/api";
import { tvi } from "@/lib/i18n";
import { docFromRecord } from "@/lib/knit/docio";
import { kitOf } from "@/lib/knit/kitSet";
import { pinned } from "@/lib/knit/pins";
import type { Doc, GaugeId, GaugeInfo } from "@/lib/knit/types";
import { BODIES, BODY_SIZES, makeBody } from "./body";
import { fromStudio, keyOf } from "./bridge";
import { compose, newItem, wornGrid, type Grid } from "./garment";
import { garmentFromRecord, motifFromDoc } from "./kho";
import { specOf } from "./link";
import { KEYS, loadSet, neckOf, specOfShape, type PieceSet } from "./pieces";
import { freshQuick } from "./quick";
import type { GarmentScene } from "./scene";
import type { Garment, NeckKind, PieceKey } from "./types";

/** Tăng số này khi hình 3D của áo đổi để ảnh đã cất được dựng lại. */
export const LOOK_V = 4;

export interface Look {
  g: Garment;
  /** false = mẫu vẽ không kèm số đo áo: hoa văn được đặt lên áo mặc định, chỉ để xem. */
  own: boolean;
}
type Gauges = Record<GaugeId, GaugeInfo>;
const FAR = 212;

const plain = (gauge: GaugeId, ground: string, neck?: NeckKind): Garment => ({ ...freshQuick().g, gauge, ground, ...(neck && { neck: { kind: neck } }) });
const BODY_PIECES: Partial<Record<string, NeckKind>> = { body: "round", vneck: "v", uneck: "u", front: "round" };

/** Mẫu vẽ không có hình mảnh: hoa văn của thân đặt lên áo mặc định. Mảnh khác (khăn, mũ, bo cổ...) thì không dựng. */
export function onPlainShirt(doc: Doc, G: GaugeInfo): Garment | null {
  const kind = BODY_PIECES[doc.P.piece];
  if (!kind) return null;
  const taken = motifFromDoc(doc, G), neck = kind === "round" ? undefined : kind;
  if (!taken) return plain(doc.P.gauge, doc.P.pal[0].toLowerCase(), neck);
  const m = taken.motif, item = newItem(m.id, { mode: "one", piece: "front", x: taken.x, y: taken.y, scale: 1, colors: m.layers.map((l) => l.color) });
  return { ...plain(doc.P.gauge, taken.ground, neck), lib: { [m.id]: m }, items: [item] };
}

/** Áo của một ô thư viện (một mẫu, hoặc các mảnh của cùng một áo); null = không dựng được áo, giữ ảnh lưới. */
export async function lookOf(rows: ProjectSummary[], gauges: Gauges): Promise<Look | null> {
  if (rows[0].kind === "dat") return null;
  if (rows[0].kind === "garment") return { g: garmentFromRecord(await getProject(rows[0].id)), own: true };
  const first = docFromRecord(await getProject(rows[0].id)), sh = first.P.shape, key = keyOf(first.P);
  if (!sh || !key) { const g = onPlainShirt(first, gauges[first.P.gauge]); return g && { g, own: false }; }
  // Các mảnh cùng size của áo có mặt ở ảnh trước: nhận hình từ từng mảnh
  const ref = kitOf(rows[0].tags);
  const rest = await Promise.all(rows.slice(1).filter((r) => { const k = kitOf(r.tags); return k?.size === ref?.size && (k?.part === "front" || k?.part === "sleeve" || k?.part === "body"); }).map((r) => getProject(r.id).then(docFromRecord)));
  let g: Garment | null = null;
  for (const doc of [first, ...rest]) {
    const shape = doc.P.shape;
    if (!shape || !keyOf(doc.P)) continue;
    const linked = doc.P.garment, spec = specOfShape(shape)!;
    if (g && linked?.id !== g.id) continue;
    const neck = linked && neckOf(linked), set = await loadSet(spec, shape.size, pinned(gauges[doc.P.gauge], doc.P.pins), neck?.cm, neck?.kind);
    g = fromStudio(doc, set, g, tvi).garment;
  }
  if (!g) return null;
  const size = (BODY_SIZES as readonly string[]).includes(g.size) ? (g.size as Garment["body"]) : "M";
  return { g: first.P.garment ? g : { ...g, body: size }, own: true };
}

/** Các mảnh của áo ở đúng size và cỡ kim, theo mật độ ghi trong áo. */
export async function setOf(g: Garment, gauges: Gauges): Promise<PieceSet> {
  const spec = await specOf(g), neck = neckOf(g);
  return loadSet(spec, Math.max(0, spec.sizes.indexOf(g.size)), pinned(gauges[g.gauge], g.pins), neck.cm, neck.kind);
}

/* ---------- dựng ảnh, lần lượt từng áo trên một khung 3D ---------- */
let scene: GarmentScene | null = null, ready: ((ok: boolean) => void) | null = null, idle: ReturnType<typeof setTimeout> | undefined;
let queue: Promise<unknown> = Promise.resolve();
const drop = () => { scene?.dispose(); scene = null; };

/** Ảnh PNG nền trong của áo nhìn từ trước. Lỗi (máy không có 3D, chờ quá lâu) thì ném ra, người gọi giữ ảnh cũ. */
export function renderLook(g: Garment, set: PieceSet, w = 690, h = 600, stop?: () => boolean): Promise<string> {
  const job = queue.then(async () => {
    if (stop?.()) throw new Error("stopped");
    clearTimeout(idle);
    const { GarmentScene: S } = await import("./scene");
    scene ??= new S(document.createElement("canvas"), (ok) => { if (ok) ready?.(true); });
    const sc = scene, neck = neckOf(g), { w: cw, h: ch } = set.collar;
    const grids = Object.fromEntries(KEYS.map((k) => [k, wornGrid(compose(g, k, set), set, k)])) as Record<PieceKey, Grid>;
    sc.paint({ ...grids, collar: { W: cw, H: neck.kind === "turtle" ? ch : Math.max(1, Math.round(ch / 2)), hem: ch, pal: [neck.color], g: new Uint8Array(cw * ch) } }, g.ground);
    await new Promise<void>((done, fail) => {
      const tm = setTimeout(() => { ready = null; drop(); fail(new Error("timeout")); }, 60000);
      ready = () => { ready = null; clearTimeout(tm); done(); };
      sc.dress(set, makeBody(g.sex, g.body), true);
    });
    await new Promise<void>((go) => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => go(), { timeout: 1500 }) : setTimeout(go, 60))); // chụp lúc rảnh, không chen vào lúc đang chuyển màn
    if (stop?.()) throw new Error("stopped"); // đã rời màn cần ảnh: lần sau dựng lại
    const url = sc.shot(w, h, "rgba(0,0,0,0)", FAR); // lùi xa hơn khung lưu áo để đủ hai bàn tay và chân giá
    idle = setTimeout(drop, 15000);
    return url;
  });
  queue = job.catch(() => undefined);
  return job;
}

/* ---------- ảnh đã cất trên máy này ---------- */
export interface Kept { stamp: string; /** null = mẫu này không dựng được áo. */ url: string | null; own: boolean }
const mem = new Map<string, Kept>();
let db: Promise<IDBDatabase> | null = null;
async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  db ??= new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open("knitai-looks", 1);
    req.onupgradeneeded = () => { req.result.createObjectStore("looks"); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  }).catch((e) => { db = null; throw e; });
  const tx = (await db).transaction("looks", mode), req = op(tx.objectStore("looks"));
  return new Promise<T>((ok, fail) => { tx.oncomplete = () => ok(req.result); tx.onerror = tx.onabort = () => fail(tx.error); });
}

export const lookKey = (rows: ProjectSummary[]) => (rows.length > 1 ? "kit:" + kitOf(rows[0].tags)!.kit : rows[0].id);
export const lookStamp = (rows: ProjectSummary[]) => [LOOK_V, rows.length, Math.max(...rows.map((r) => r.updated)), JSON.stringify(BODIES)].join(":");

async function keptAt(key: string, stamp: string): Promise<Kept | null> {
  const had = mem.get(key) ?? ((await run("readonly", (s) => s.get(key)).catch(() => undefined)) as Kept | undefined);
  if (had?.stamp !== stamp) return null;
  mem.set(key, had);
  return had;
}
function keepAt(key: string, stamp: string, url: string | null, own: boolean): Kept {
  const kept = { stamp, url, own };
  mem.set(key, kept);
  void run("readwrite", (s) => s.put(kept, key)).catch(() => undefined);
  return kept;
}
export const keptLook = (rows: ProjectSummary[]) => keptAt(lookKey(rows), lookStamp(rows));
export const keepLook = (rows: ProjectSummary[], url: string | null, own: boolean) => keepAt(lookKey(rows), lookStamp(rows), url, own);
