"use client";
/* Nút mở một bảng nhỏ; bấm ra ngoài hoặc Esc thì đóng và trả con trỏ về nút. */
import { useEffect, useRef, useState } from "react";

export default function Pop({ face, label, cls = "btn sm", box = "", up, side, children }: {
  face: React.ReactNode; label: string; cls?: string; box?: string;
  /** Mở lên trên, đặt theo cửa sổ: dùng khi nút nằm trong khung cuộn (bảng thường sẽ bị khung cắt mất). */
  up?: boolean;
  /** Mở sang phải nút và luôn nằm trọn trong cửa sổ: dùng cho bảng cao. Màn hẹp thì theo CSS. */
  side?: boolean;
  children: (close: () => void) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState<React.CSSProperties>();
  const root = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    window.addEventListener("pointerdown", out);
    window.addEventListener("keydown", esc);
    return () => { window.removeEventListener("pointerdown", out); window.removeEventListener("keydown", esc); };
  }, [open]);
  return (
    <div className="pop" ref={root}>
      <button type="button" ref={btn} className={cls} title={label} aria-label={label} aria-expanded={open} onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect(), mid = r.left + r.width / 2;
        if (up) setAt({ position: "fixed", bottom: window.innerHeight - r.top + 12, left: Math.max(142, Math.min(window.innerWidth - 142, mid)), translate: "-50% 0" });
        else if (side && window.innerWidth > 900) {
          const h = Math.min(600, window.innerHeight - 76 - 24);
          setAt({ position: "fixed", left: r.right + 16, bottom: Math.max(16, Math.min(window.innerHeight - r.bottom - 6, window.innerHeight - 76 - h)), maxHeight: h });
        } else setAt(undefined);
        setOpen((v) => !v);
      }}>{face}</button>
      {open && <div className={"pop-box " + box} style={at} role="group" aria-label={label}>{children(() => setOpen(false))}</div>}
    </div>
  );
}
