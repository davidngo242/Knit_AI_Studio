"use client";

/* Hướng dẫn kỹ thuật dạng popup (nguồn: docs/huong-dan/ky-thuat.md, dựng bằng scripts/build-guide.mjs). */
import { useEffect, useRef, useState } from "react";
import guide from "@/lib/guide/guide.generated.json";
import { useLang } from "@/lib/i18n";

type GSection = { id: string; title: string; subs: { id: string; title: string }[]; html: string };
const SECTIONS = guide.sections as GSection[];
const EVENT = "knitai:guide";

/** Mở popup, tùy chọn nhảy tới mục (id mục hoặc id mục con). */
export function openGuide(id?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: id ?? "" }));
}

function locate(id: string): { sec: string; sub: string } {
  const top = SECTIONS.find((s) => s.id === id);
  if (top) return { sec: top.id, sub: "" };
  const host = SECTIONS.find((s) => s.subs.some((x) => x.id === id));
  return host ? { sec: host.id, sub: id } : { sec: SECTIONS[0]?.id ?? "", sub: "" };
}

export default function Guide() {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [sec, setSec] = useState(SECTIONS[0]?.id ?? "");
  const [sub, setSub] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => {
      const id = String((e as CustomEvent).detail ?? "");
      const l = locate(id);
      setSec(l.sec); setSub(l.sub); setOpen(true);
    };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener(EVENT, on);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener(EVENT, on); window.removeEventListener("keydown", esc); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const el = sub ? bodyRef.current?.querySelector<HTMLElement>("#g-" + sub) : null;
    if (el) el.scrollIntoView({ block: "start" }); else bodyRef.current?.scrollTo(0, 0);
  }, [open, sec, sub]);

  if (!open) return null;
  const cur = SECTIONS.find((s) => s.id === sec) ?? SECTIONS[0];
  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="modal guide" role="dialog" aria-modal="true" aria-label={t("Tài liệu kỹ thuật")}>
        <div className="guide-head">
          <h2>{t("Tài liệu kỹ thuật")}</h2>
          <button className="btn sm" onClick={() => setOpen(false)} autoFocus>{t("Đóng")}</button>
        </div>
        <p className="guide-note">{t("Cho người mới và kỹ thuật viên xem lại. Nội dung hiện chỉ có tiếng Việt.")}</p>
        <div className="guide-grid">
          <nav className="guide-toc" aria-label={t("Mục lục")}>
            {SECTIONS.map((s) => (
              <button key={s.id} aria-current={s.id === cur.id ? "true" : undefined} onClick={() => { setSec(s.id); setSub(""); }}>{s.title.replace(/\s*\{#.*$/, "")}</button>
            ))}
          </nav>
          <div className="guide-body" ref={bodyRef}>
            <h3 className="guide-title">{cur.title}</h3>
            <div dangerouslySetInnerHTML={{ __html: cur.html }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Nút "?" nhỏ mở đúng mục hướng dẫn. */
export function GuideHint({ id, label }: { id: string; label?: string }) {
  const { t } = useLang();
  const text = label ?? t("Xem hướng dẫn kỹ thuật");
  return <button type="button" className="guide-hint" onClick={() => openGuide(id)} aria-label={text} title={text}>?</button>;
}
