"use client";

/* Popup Hướng dẫn: "Cách dùng" và "Kỹ thuật" (nguồn: docs/huong-dan/*.md, dựng bằng scripts/build-guide.mjs). */
import { useEffect, useRef, useState } from "react";
import "./guide.css";
import guide from "@/lib/guide/guide.generated.json";
import { useLang } from "@/lib/i18n";

type GSection = { id: string; title: string; subs: { id: string; title: string }[]; html: string };
type GBook = { id: string; title: string; sections: GSection[] };
const BOOKS = guide.books as GBook[];
const EVENT = "knitai:guide";

/** Mở popup, tùy chọn nhảy tới mục (id mục hoặc id mục con, ở bất cứ tab nào). */
export function openGuide(id?: string) {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(EVENT, { detail: id ?? "" }));
}

function locate(id: string): { book: string; sec: string; sub: string } {
  for (const b of BOOKS) {
    const top = b.sections.find((s) => s.id === id);
    if (top) return { book: b.id, sec: top.id, sub: "" };
    const host = b.sections.find((s) => s.subs.some((x) => x.id === id));
    if (host) return { book: b.id, sec: host.id, sub: id };
  }
  return { book: BOOKS[0].id, sec: BOOKS[0].sections[0].id, sub: "" };
}

export default function Guide() {
  const { t, lang } = useLang();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(() => locate(""));
  const [zoom, setZoom] = useState<{ src: string; alt: string } | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const on = (e: Event) => { setAt(locate(String((e as CustomEvent).detail ?? ""))); setZoom(null); setOpen(true); };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  // Esc đóng hình đang phóng trước, rồi mới đóng popup
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key !== "Escape") return; if (zoom) setZoom(null); else setOpen(false); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [open, zoom]);

  useEffect(() => {
    if (!open) return;
    const el = at.sub ? bodyRef.current?.querySelector<HTMLElement>("#g-" + at.sub) : null;
    if (el) el.scrollIntoView({ block: "start" }); else bodyRef.current?.scrollTo(0, 0);
  }, [open, at]);

  if (!open) return null;
  const book = BOOKS.find((b) => b.id === at.book) ?? BOOKS[0];
  const cur = book.sections.find((s) => s.id === at.sec) ?? book.sections[0];
  const shot = (e: React.MouseEvent) => {
    const img = (e.target as HTMLElement).closest(".guide-shot")?.querySelector("img");
    if (img) setZoom({ src: img.getAttribute("src")!, alt: img.alt });
  };
  return (
    <div className="modal-back" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
      <div className="modal guide" role="dialog" aria-modal="true" aria-label={t("Hướng dẫn")}>
        <div className="guide-head">
          <h2>{t("Hướng dẫn")}</h2>
          <div className="seg" role="group" aria-label={t("Hướng dẫn")}>
            {BOOKS.map((b) => <button key={b.id} type="button" aria-pressed={b.id === book.id} onClick={() => setAt({ book: b.id, sec: b.sections[0].id, sub: "" })}>{t(b.title)}</button>)}
          </div>
          <button className="btn sm" onClick={() => setOpen(false)} autoFocus>{t("Đóng")}</button>
        </div>
        {lang === "en" && <p className="guide-note">{t("Nội dung hiện chỉ có tiếng Việt.")}</p>}
        <div className="guide-grid">
          <nav className="guide-toc" aria-label={t("Mục lục")}>
            {book.sections.map((s) => (
              <div key={s.id}>
                <button aria-current={s.id === cur.id ? "true" : undefined} onClick={() => setAt({ book: book.id, sec: s.id, sub: "" })}>{s.title}</button>
                {s.id === cur.id && s.subs.map((x) => <button key={x.id || x.title} className="sub" onClick={() => setAt({ book: book.id, sec: s.id, sub: x.id })}>{x.title}</button>)}
              </div>
            ))}
          </nav>
          <div className="guide-body" ref={bodyRef} onClick={shot}>
            <h3 className="guide-title">{cur.title}</h3>
            <div lang="vi" dangerouslySetInnerHTML={{ __html: cur.html }} />
          </div>
        </div>
        {zoom && (
          <button type="button" className="guide-zoom" onClick={() => setZoom(null)} aria-label={t("Đóng hình")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={zoom.src} alt={zoom.alt} />
          </button>
        )}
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
