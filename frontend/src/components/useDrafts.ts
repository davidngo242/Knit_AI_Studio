"use client";

/* Tự lưu nháp và khôi phục khi mở lại trình duyệt. Dùng trong AppProvider. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getProject, lockProject } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { packWizard, readDraft, removeDraft, unpackWizard, wizardStarted, writeDraft, type DraftKey, type GarmentDraft, type StudioDraft, type WizardDraft } from "@/lib/knit/drafts";
import { oldGarment } from "@/lib/garment/kho";
import type { Garment } from "@/lib/garment/types";
import { oldProject } from "@/lib/knit/pins";
import type { Doc } from "@/lib/knit/types";
import type { Wizard } from "./store";

const DELAY = 250, SERVER_WAIT = 2000, LOAD_WAIT = 3000;
const within = <T,>(p: Promise<T>, ms: number, other: T) => Promise.race([p, new Promise<T>((ok) => setTimeout(() => ok(other), ms))]);

/** Bản trong thư viện có còn an toàn để nút Lưu ghi đè không. Trả về lý do nếu không. */
async function blocked(id: string, at: number): Promise<"gone" | "newer" | "locked" | null> {
  try {
    const rec = await getProject(id);
    if (rec.updated * 1000 > at) return "newer";
    const lock = await lockProject(id);
    return lock.ok ? null : "locked";
  } catch (e) {
    return (e as { status?: number }).status === 404 ? "gone" : null; // mất kết nối: giữ nguyên
  }
}

/** Ghi trễ một nhịp; rời trang thì ghi ngay. `value` = null: xóa nháp do tab này đang giữ. */
function useAutosave(key: DraftKey, ready: boolean, owned: boolean, value: (() => StudioDraft | WizardDraft | GarmentDraft) | null, onFail: () => void) {
  const held = useRef(owned);
  const pending = useRef<(() => void) | null>(null);
  useEffect(() => { if (owned) held.current = true; }, [owned]);
  useEffect(() => {
    if (!ready) return;
    const flush = () => {
      pending.current = null;
      if (value) {
        held.current = true;
        new Promise((ok) => ok(writeDraft(key, value()))).catch(onFail);
      } else if (held.current) {
        held.current = false;
        void removeDraft(key);
      }
    };
    pending.current = flush;
    const timer = setTimeout(flush, value ? DELAY : 0);
    return () => clearTimeout(timer);
  }, [key, ready, value, onFail]);
  useEffect(() => {
    const h = () => pending.current?.();
    window.addEventListener("beforeunload", h); // trang còn sống khi trình duyệt hỏi "rời trang?"
    window.addEventListener("pagehide", h);
    document.addEventListener("visibilitychange", h);
    return () => { window.removeEventListener("beforeunload", h); window.removeEventListener("pagehide", h); document.removeEventListener("visibilitychange", h); };
  }, []);
}

interface Args {
  doc: Doc | null;
  dirty: boolean;
  garment: Garment | null;
  wz: Wizard;
  fresh: () => Wizard;
  restoreDoc: (d: Doc, dirty: boolean) => void;
  restoreWizard: (w: Wizard) => void;
  restoreGarment: (g: Garment) => void;
  toast: (m: string) => void;
}

/** Trả về true khi đã đọc xong nháp; trước đó chưa dựng màn hình để không chuyển trang nhầm. */
export function useDrafts({ doc, dirty, garment, wz, fresh, restoreDoc, restoreWizard, restoreGarment, toast }: Args): boolean {
  const { t } = useLang();
  const [ready, setReady] = useState(false);
  const [had, setHad] = useState({ wizard: false, studio: false });
  /* Mẫu vừa khôi phục giữ mốc sửa cũ, để lần mở sau vẫn so được với bản trong thư viện. */
  const restored = useRef<{ doc: Doc; at: number } | null>(null);
  const once = useRef(false);

  useEffect(() => {
    if (once.current) return;
    once.current = true;
    void (async () => {
      const [w, s, a] = await within(Promise.all([readDraft<WizardDraft>("wizard"), readDraft<StudioDraft>("studio"), readDraft<GarmentDraft>("garment")]), LOAD_WAIT, [null, null, null]);
      if (a) restoreGarment(oldGarment(a.garment));
      let msg = "";
      if (w) restoreWizard(await within(unpackWizard(w, fresh()), LOAD_WAIT, fresh()));
      if (s) {
        let d: Doc = { ...s.doc, P: oldProject(s.doc.P) };
        const why = d.serverId ? await within(blocked(d.serverId, s.at), SERVER_WAIT, null) : null;
        if (why) d = { ...d, serverId: null, status: "Nháp" };
        restored.current = { doc: d, at: s.at };
        restoreDoc(d, s.dirty || !d.serverId);
        msg = why
          ? t("Đã khôi phục nháp “{name}” thành mẫu riêng: bản trong thư viện đã đổi, bị xóa hoặc đang mở ở máy khác.", { name: d.P.name })
          : t("Đã khôi phục nháp “{name}”. Bấm Lưu để ghi vào thư viện.", { name: d.P.name });
      } else if (w) msg = t("Đã khôi phục bài Tạo mẫu mới đang làm dở.");
      setHad({ wizard: !!w, studio: !!s });
      setReady(true);
      if (msg) toast(msg);
    })();
  }, [fresh, restoreDoc, restoreWizard, restoreGarment, toast, t]);

  const [failed, setFailed] = useState(false);
  const onFail = useCallback(() => setFailed(true), []);
  useEffect(() => { if (failed) toast(t("Không giữ được nháp trên máy này. Nhớ bấm Lưu.")); }, [failed, toast, t]);

  const keepDoc = doc && (dirty || !doc.serverId) ? doc : null;
  const studioValue = useMemo(() => keepDoc && ((): StudioDraft => ({
    v: 1, doc: keepDoc, dirty,
    at: restored.current?.doc === keepDoc ? restored.current.at : Date.now(),
  })), [keepDoc, dirty]);
  const wizardValue = useMemo(() => (wizardStarted(wz, fresh()) ? () => packWizard(wz) : null), [wz, fresh]);

  const garmentValue = useMemo(() => (garment ? (): GarmentDraft => ({ v: 1, garment }) : null), [garment]);

  useAutosave("garment", ready, false, garmentValue, onFail);
  useAutosave("studio", ready, had.studio, studioValue, onFail);
  useAutosave("wizard", ready, had.wizard, wizardValue, onFail);
  return ready;
}
