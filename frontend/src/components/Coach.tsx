"use client";

/* Hướng dẫn lần đầu trong Studio (prototype 21/12): 4 bước, Bỏ qua được, xem lại trong bảng phím tắt (?). */
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLang } from "@/lib/i18n";

const KEY = "knitai.coach";
const STEPS: [string, string, string][] = [
  [".ssteps", "Làm lần lượt 5 bước", "Bước đang làm được tô đậm. Bước sau mở khi bấm Tiếp."],
  [".toolcard", "Vẽ ngay trên vải", "Chỉ có nút cần cho bước đang làm. Bấm Thêm để lấy hoa văn và mẫu dệt."],
  [".cad-dock", "Mảnh áo và cuộn len", "Bấm một mảnh để mở, bấm cuộn len để đổi màu đang vẽ. Bảng chỉnh hiện ra khi chọn một hình."],
  [".ssteps-next", "Xong thì bấm Tiếp", "Có thể quay lại bước trước bất cứ lúc nào. Nét vẽ và sửa mũi hoàn tác được (Ctrl+Z)."],
];

let seenMem: boolean | null = null;
const subs = new Set<() => void>();
function seen(): boolean {
  if (seenMem !== null) return seenMem;
  try { return window.localStorage.getItem(KEY) === "done"; } catch { return true; }
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
function setSeen(v: boolean) {
  seenMem = v;
  try { if (v) window.localStorage.setItem(KEY, "done"); else window.localStorage.removeItem(KEY); } catch { /* bỏ qua */ }
  subs.forEach((f) => f());
}
export const replayCoach = () => setSeen(false);

export default function Coach() {
  const done = useSyncExternalStore(subscribe, seen, () => true);
  return done ? null : <Tour />;
}

function Tour() {
  const { t } = useLang();
  const [i, setI] = useState(0);
  const ring = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [sel, title, text] = STEPS[i];

  // Đặt khung sáng quanh vùng đang nói và thẻ chữ ở phía còn chỗ; vùng đang ẩn thì thẻ ra giữa màn.
  useLayoutEffect(() => {
    const place = () => {
      const c = card.current, rg = ring.current;
      if (!c || !rg) return;
      const el = document.querySelector<HTMLElement>(sel), r = el?.getClientRects().length ? el.getBoundingClientRect() : null;
      const vw = window.innerWidth, vh = window.innerHeight, cw = c.offsetWidth, ch = c.offsetHeight, pad = 6;
      rg.hidden = !r;
      if (r) Object.assign(rg.style, { left: r.left - pad + "px", top: r.top - pad + "px", width: r.width + pad * 2 + "px", height: r.height + pad * 2 + "px" });
      let x = (vw - cw) / 2, y = (vh - ch) / 2;
      if (r) {
        if (r.bottom + ch + 16 < vh) { x = r.left; y = r.bottom + 14; }
        else if (r.left - cw - 16 > 0) { x = r.left - cw - 16; y = r.top; }
        else if (r.right + cw + 16 < vw) { x = r.right + 16; y = r.top; }
        else { x = r.right - cw; y = r.top - ch - 14; }
      }
      c.style.left = Math.max(8, Math.min(vw - cw - 8, x)) + "px";
      c.style.top = Math.max(8, Math.min(vh - ch - 8, y)) + "px";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  }, [sel, t]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setSeen(true); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  const last = i === STEPS.length - 1;
  return (
    <div className="coach">
      <div className="coach-ring" ref={ring} />
      <div className="coach-card" ref={card} role="dialog" aria-modal="false" aria-labelledby="coachT">
        <small>{i + 1} / {STEPS.length}</small>
        <b id="coachT">{t(title)}</b>
        <p>{t(text)}</p>
        <div className="row">
          <button type="button" className="btn sm" onClick={() => setSeen(true)}>{t("Bỏ qua")}</button>
          <span className="sp" />
          <button type="button" className="btn sm primary" onClick={() => (last ? setSeen(true) : setI(i + 1))}>{last ? t("Bắt đầu") : t("Tiếp")}</button>
        </div>
      </div>
    </div>
  );
}
