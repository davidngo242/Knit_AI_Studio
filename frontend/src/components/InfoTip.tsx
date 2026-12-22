"use client";

/* Nút ⓘ: lời giải thích dài nằm trong ô nổi, hiện khi rê chuột, Tab tới hoặc bấm; Esc hoặc rời đi thì ẩn. */
import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "@/lib/i18n";

export default function InfoTip({ text, id }: { text: React.ReactNode; id?: string }) {
  const { t } = useLang();
  const auto = useId();
  const tipId = id ?? auto;
  const [at, setAt] = useState<DOMRect | null>(null);
  const show = (e: React.SyntheticEvent<HTMLElement>) => setAt(e.currentTarget.getBoundingClientRect());
  const hide = () => setAt(null);
  useEffect(() => {
    if (!at) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") hide(); };
    window.addEventListener("keydown", esc);
    window.addEventListener("scroll", hide, true);
    return () => { window.removeEventListener("keydown", esc); window.removeEventListener("scroll", hide, true); };
  }, [at]);
  // Đặt phía dưới nút, hết chỗ thì lên trên; không tràn mép ngang.
  const up = !!at && at.bottom > window.innerHeight - 160;
  return (
    <>
      <button type="button" className="tipi" aria-label={t("Giải thích")} aria-describedby={tipId}
        onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide} onClick={show}>i</button>
      <span id={tipId} hidden>{text}</span>
      {at && createPortal(
        <span className="tipbox" role="tooltip" style={{
          left: Math.max(8, Math.min(window.innerWidth - 288, at.left + at.width / 2 - 140)),
          ...(up ? { bottom: window.innerHeight - at.top + 8 } : { top: at.bottom + 8 }),
        }}>{text}</span>, document.body)}
    </>
  );
}
