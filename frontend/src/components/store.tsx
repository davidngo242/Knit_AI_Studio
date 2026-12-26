"use client";

/* Trạng thái dùng chung của app: hồ sơ máy, kết nối máy chủ, mẫu đang mở, wizard, điều hướng. */
import { setBodies, type BodyTable } from "@/lib/garment/body";
import { getBodyTable } from "@/lib/api";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { aiStatus, fetchMachines, toGauge, unlockProject, type AiStatus, type SegResult } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import type { BuildInput } from "@/lib/knit/engine";
import type { Variant } from "@/lib/knit/variants";
import type { Kit } from "@/lib/knit/kit";
import { fillPins } from "@/lib/knit/pins";
import { wizardStarted } from "@/lib/knit/drafts";
import type { TFn } from "@/lib/i18n";
import type { Doc, GaugeId, GaugeInfo, Motif, PieceId, Project } from "@/lib/knit/types";
import type { Garment } from "@/lib/garment/types";
import { useDrafts } from "./useDrafts";

export const ROUTES = ["thu-vien", "tao-moi", "dang-tao", "phuong-an", "studio", "ao-3d", "xuat", "cai-dat", "bang-size", "ma-no-canh", "thu-muc"] as const;
export type Route = (typeof ROUTES)[number];

function readHash(): string {
  return typeof window === "undefined" ? "" : window.location.hash.slice(1);
}
function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
export function useHashRoute(): { route: Route; parts: string[] } {
  const raw = useSyncExternalStore(subscribeHash, readHash, () => "");
  const parts = raw.split("/");
  const route = (ROUTES as readonly string[]).includes(parts[0]) ? (parts[0] as Route) : "thu-vien";
  return { route, parts };
}
export const go = (hash: string, replace = false) => {
  if (replace) window.location.replace("#" + hash);
  else window.location.hash = hash;
};

export type WzSrc = "image" | "lib" | "ai" | "plain";
/** Việc chọn ở bước 1 "Hôm nay làm gì?" (prototype 22/12): sửa mẫu đã dệt đạt, bo cổ polo 12G, áo cổ tròn 12G, sản phẩm khác. */
export type WzTask = "fix" | "collar" | "round" | "other";
export interface Wizard {
  step: number;
  src: WzSrc | null;
  img: HTMLImageElement | HTMLCanvasElement | null;
  imgLabel: string;
  imgMeta: string;
  /** File gốc để tách vùng trang phục; seg = kết quả tách, segPick = vùng đang chọn (null = cả ảnh) */
  imgFile: File | null;
  seg: SegResult | null;
  segPick: string | null;
  segImg: HTMLImageElement | null;
  sample: string | null;
  libId: string | null;
  libName: string;
  libMotif: Motif | null;
  libP: Project | null;
  libPrompt: string;
  aiPrompt: string;
  aiImg: HTMLImageElement | null;
  aiImgLabel: string;
  /** Khối kho người dùng tự chọn: undefined = theo AI, null = không dùng khối */
  blockPick?: string | null;
  product: string;
  part: string;
  piece: PieceId;
  gauge: GaugeId;
  wcm: number;
  hcm: number;
  name: string;
  customer: string;
  nameTouched: boolean;
  aiFilled: string[];
  /** Bộ mảnh và số đo theo size (bước 2); null = theo gợi ý của sản phẩm đang chọn. */
  kit: Kit | null;
  /** Việc đã chọn ở bước 1; null = chưa chọn. */
  task?: WzTask | null;
  err: Record<string, string>;
}
export const freshWz = (): Wizard => ({
  step: 1, src: null, img: null, imgLabel: "", imgMeta: "", imgFile: null, seg: null, segPick: null, segImg: null, sample: null, libId: null, libName: "", libMotif: null, libP: null,
  // Mặc định bo cổ polo 12G (prototype 22/12): việc hay làm nhất ở xưởng
  libPrompt: "", aiPrompt: "", aiImg: null, aiImgLabel: "", product: "collar", part: "neck", piece: "polo", gauge: "12G", wcm: 40, hcm: 8, name: "", customer: "", nameTouched: false,
  aiFilled: [], kit: null, task: null, err: {},
});

/** AG-110: bấm Tạo mẫu mới hay Biến tấu khi bài Tạo mẫu mới còn dở thì hỏi trước, không xóa ngay.
 *  "continue" = làm tiếp bài dở, "fresh" = làm lại từ đầu, "stay" = ở lại màn đang mở. */
export function askNewWizard(wz: Wizard, confirm: (m: string) => boolean, t: TFn): "continue" | "fresh" | "stay" {
  if (!wizardStarted(wz, freshWz())) return "fresh";
  const name = wz.name.trim() ? " · “" + wz.name.trim() + "”" : "";
  if (confirm(t("Mẫu mới đang làm dở (bước {n}/4{name}). Làm tiếp mẫu này?", { n: wz.step, name }))) return "continue";
  return confirm(t("Bỏ mẫu mới đang làm dở và làm lại từ đầu? Số đo, tên và mô tả đã nhập sẽ mất.")) ? "fresh" : "stay";
}

/** Nút Tạo mẫu mới: hỏi theo askNewWizard rồi mở bước phù hợp. */
export function startNewWizard(app: { wz: Wizard; setWz: (fn: (w: Wizard) => Wizard) => void }, t: TFn): void {
  const a = askNewWizard(app.wz, (m) => window.confirm(m), t);
  if (a === "stay") return;
  if (a === "continue") { go("tao-moi/" + app.wz.step); return; }
  app.setWz(() => freshWz());
  go("tao-moi/1");
}

export type { Variant };
/** Việc dựng lưới: đầu vào cho engine, kết quả và 3 phương án. */
export interface Job { o: BuildInput; P: Project | null; variants: Variant[]; regen: number; aiNote: string | null; done: boolean }

interface Ctx {
  /** Đã đọc xong nháp tự lưu. */
  ready: boolean;
  gauges: Record<GaugeId, GaugeInfo>;
  online: boolean | null;
  /** Tăng mỗi khi bảng số đo ma nơ canh đổi: hình người phải dựng lại. */
  bodyRev: number; applyBodies: (t: BodyTable) => void;
  ai: AiStatus | null;
  refreshAi: () => void;
  recheck: () => void;
  doc: Doc | null;
  setDoc: (d: Doc | null) => void;
  /** Cập nhật mẫu đang mở (sửa lưới, đổi thiết lập) và đánh dấu chưa lưu. */
  updateDoc: (d: Doc, dirty?: boolean) => void;
  /** Áo 3D đang mở; null = chưa mở lần nào. */
  garment: Garment | null;
  setGarment: (g: Garment) => void;
  dirty: boolean;
  setDirty: (v: boolean) => void;
  savedAt: string | null;
  setSavedAt: (v: string | null) => void;
  exportedAt: string | null;
  setExportedAt: (v: string | null) => void;
  wz: Wizard;
  setWz: (fn: (w: Wizard) => Wizard) => void;
  job: Job | null;
  setJob: (j: Job | null) => void;
  toast: (m: string) => void;
  toastMsg: string;
  /** Lưu mẫu đang mở (Studio đăng ký hàm lưu thật). */
  saveRef: React.RefObject<(() => Promise<boolean>) | null>;
  setSaver: (fn: (() => Promise<boolean>) | null) => void;
}

/** Xác định mã mẫu cần nhả khóa khi đổi sang mẫu khác hoặc đóng mẫu (chỉ nhả khi có mẫu trước đó và khác mẫu mới). */
export function unlockTargetOnDocChange(prevId: string | null, nextId: string | null): string | null {
  return prevId && prevId !== nextId ? prevId : null;
}

const C = createContext<Ctx | null>(null);
export const useApp = () => {
  const c = useContext(C);
  if (!c) throw new Error("useApp ngoài AppProvider");
  return c;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [gauges, setGauges] = useState<Record<GaugeId, GaugeInfo>>(FALLBACK_GAUGES);
  const [online, setOnline] = useState<boolean | null>(null);
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [doc, setDocState] = useState<Doc | null>(null);
  const [rawGarment, setGarment] = useState<Garment | null>(null);
  // Áo chưa ghi đủ mật độ cho cả hai cỡ kim thì mang số hiện tại; chờ có hồ sơ máy của máy chủ mới ghi
  const garment = useMemo(() => (rawGarment && online ? fillPins(rawGarment, gauges) : rawGarment), [rawGarment, online, gauges]);
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [exportedAt, setExportedAt] = useState<string | null>(null);
  const [wz, setWzState] = useState<Wizard>(freshWz);
  const [job, setJob] = useState<Job | null>(null);
  const [toastMsg, setToastMsg] = useState("");
  const toastT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const saveRef = useRef<(() => Promise<boolean>) | null>(null);
  const docIdRef = useRef<string | null>(null);

  const toast = useCallback((m: string) => {
    setToastMsg(m);
    if (toastT.current) clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToastMsg(""), 2800);
  }, []);
  const [bodyRev, setBodyRev] = useState(0);
  const applyBodies = useCallback((t: BodyTable) => { setBodies(t); setBodyRev((n) => n + 1); }, []);
  useEffect(() => { if (online) getBodyTable().then(applyBodies).catch(() => undefined); }, [online, applyBodies]); // không tải được thì dùng bảng chuẩn
  const refreshAi = useCallback(() => { aiStatus().then(setAi).catch(() => setAi(null)); }, []);
  const recheck = useCallback(() => {
    fetchMachines()
      .then((ms) => {
        const next = { ...FALLBACK_GAUGES };
        for (const m of ms) if (m.id === "7G" || m.id === "12G") next[m.id] = toGauge(m);
        setGauges(next);
        setOnline(true);
        refreshAi();
      })
      .catch(() => setOnline(false));
  }, [refreshAi]);
  useEffect(() => { recheck(); }, [recheck]);

  // Rời trang khi còn thay đổi chưa lưu: trình duyệt hỏi lại (AC4.4)
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  // Rời trang / đóng tab: nhả khóa mẫu đang mở trên máy này (AG-048)
  useEffect(() => {
    const h = () => {
      const id = docIdRef.current;
      if (id) void unlockProject(id, { keepalive: true });
    };
    window.addEventListener("pagehide", h);
    return () => window.removeEventListener("pagehide", h);
  }, []);

  const setDoc = useCallback((d: Doc | null) => {
    const prevId = docIdRef.current;
    const nextId = d?.serverId ?? null;
    docIdRef.current = nextId;
    const toUnlock = unlockTargetOnDocChange(prevId, nextId);
    if (toUnlock) void unlockProject(toUnlock);
    setDocState(d);
    setDirty(false);
    setExportedAt(null);
  }, []);

  const updateDoc = useCallback((d: Doc, dd = true) => {
    docIdRef.current = d.serverId ?? null;
    setDocState(d);
    if (dd) setDirty(true);
  }, []);

  const restoreDoc = useCallback((d: Doc, dd: boolean) => { setDoc(d); setDirty(dd); }, [setDoc]);
  const ready = useDrafts({ doc, dirty, garment, wz, fresh: freshWz, restoreDoc, restoreWizard: setWzState, restoreGarment: setGarment, toast });

  const value = useMemo<Ctx>(() => ({
    ready, gauges, online, bodyRev, applyBodies, ai, refreshAi, recheck,
    doc, setDoc, updateDoc, garment, setGarment,
    dirty, setDirty, savedAt, setSavedAt, exportedAt, setExportedAt,
    wz, setWz: (fn) => setWzState((w) => fn(w)), job, setJob, toast, toastMsg, saveRef,
    setSaver: (fn) => { saveRef.current = fn; },
  }), [ready, gauges, online, bodyRev, applyBodies, ai, refreshAi, recheck, doc, setDoc, updateDoc, garment, dirty, savedAt, exportedAt, wz, job, toast, toastMsg]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export const hhmm = () => new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
export const vn = (n: number | string) => String(n).replace(".", ",");
