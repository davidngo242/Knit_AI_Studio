/* Nháp tự lưu trên trình duyệt của máy này (IndexedDB): bài ở Tạo mẫu mới, mẫu Studio chưa vào thư viện và áo 3D đang mở.
   Không thay nút Lưu: thư viện trên máy chủ chỉ đổi khi người dùng bấm Lưu. */
import type { Wizard } from "@/components/store";
import type { Quick } from "@/lib/garment/quick";
import type { Garment } from "@/lib/garment/types";
import type { Doc } from "./types";

export type DraftKey = "wizard" | "studio" | "garment" | "quick";
export interface StudioDraft { v: 1; at: number; doc: Doc; dirty: boolean }
export interface GarmentDraft { v: 1; garment: Garment }
type ImageKey = "img" | "segImg" | "aiImg";
type Pic = HTMLImageElement | HTMLCanvasElement;
export interface WizardDraft { v: 1; wz: Omit<Wizard, ImageKey>; pics: Partial<Record<ImageKey, string | Blob>> }

/** Đáng giữ: đã chọn hay nhập gì đó ở luồng Tạo mẫu mới. */
export function wizardStarted(w: Wizard, fresh: Wizard): boolean {
  return w.src !== null || w.step > 1 || (w.task ?? null) !== (fresh.task ?? null) || w.product !== fresh.product || w.gauge !== fresh.gauge || !!(w.name.trim() || w.customer.trim() || w.aiPrompt.trim() || w.libPrompt.trim());
}

const urls = new WeakMap<Pic, string>(); // mã hóa canvas/ảnh một lần
function encode(p: Pic): string {
  let u = urls.get(p);
  if (!u) {
    u = "toDataURL" in p ? p.toDataURL("image/png") : p.src;
    urls.set(p, u);
  }
  return u;
}

export function packWizard(w: Wizard): WizardDraft {
  const { img, segImg, aiImg, ...wz } = w;
  const pics: WizardDraft["pics"] = {};
  // Ảnh tải lên giữ nguyên file gốc (blob: URL hết hiệu lực khi đóng trình duyệt)
  if (img && !w.imgFile) pics.img = encode(img);
  if (segImg) pics.segImg = encode(segImg);
  if (aiImg) pics.aiImg = encode(aiImg);
  return { v: 1, wz, pics };
}

export function loadImage(src: string | Blob): Promise<HTMLImageElement | null> {
  return new Promise((done) => {
    const im = new Image();
    im.onload = () => done(im);
    im.onerror = () => done(null);
    im.src = typeof src === "string" ? src : URL.createObjectURL(src);
  });
}

export async function unpackWizard(d: WizardDraft, fresh: Wizard, load = loadImage): Promise<Wizard> {
  const get = async (s: string | Blob | null | undefined) => (s ? load(s) : null);
  const [img, segImg, aiImg] = await Promise.all([get(d.wz.imgFile ?? d.pics.img), get(d.pics.segImg), get(d.pics.aiImg)]);
  return { ...fresh, ...d.wz, img, segImg, aiImg, err: {} };
}

/* ---------- IndexedDB ---------- */
const DB = "knitai", STORE = "drafts";
let db: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  db ??= new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  }).catch((e) => { db = null; throw e; });
  return db;
}

async function run<T>(mode: IDBTransactionMode, op: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await open();
  return new Promise<T>((ok, fail) => {
    const tx = d.transaction(STORE, mode), req = op(tx.objectStore(STORE));
    tx.oncomplete = () => ok(req.result);
    tx.onerror = tx.onabort = () => fail(tx.error);
  });
}

export const readDraft = <T extends { v: 1 }>(key: DraftKey): Promise<T | null> =>
  run("readonly", (s) => s.get(key)).then((d) => ((d as T | undefined)?.v === 1 ? (d as T) : null)).catch(() => null);
export const writeDraft = (key: DraftKey, value: StudioDraft | WizardDraft | GarmentDraft | Quick) => run("readwrite", (s) => s.put(value, key));
export const removeDraft = (key: DraftKey) => run("readwrite", (s) => s.delete(key)).catch(() => undefined);
