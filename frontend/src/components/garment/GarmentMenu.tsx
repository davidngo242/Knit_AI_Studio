"use client";

/* Tên áo ở đầu màn; bấm vào thì mở bảng việc của cả áo: đổi tên, áo mới, lưu thành mẫu khác, mở áo đã lưu, nhật ký dệt. */
import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import KnitLog from "../KnitLog";
import KhoPanel from "./KhoPanel";
import { useT } from "@/lib/i18n";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";
import type { Garment } from "@/lib/garment/types";

export default function GarmentMenu({ g, online, gauges, saved, busy, onName, onSaveAs, onNew, onOpen, onNote }: {
  g: Garment; online: boolean | null; gauges: Record<GaugeId, GaugeInfo>; saved: boolean; busy: boolean;
  onName: (name: string) => void; onSaveAs: () => void; onNew: () => void; onOpen: (g: Garment) => void; onNote: (m: string) => void;
}) {
  const t = useT(), [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btn.current?.focus(); } };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, [open]);
  const run = (fn: () => void) => () => { setOpen(false); fn(); };
  return (
    <div className="a3-menu" ref={box}>
      <button ref={btn} type="button" className="btn" aria-expanded={open} aria-haspopup="dialog" title={g.name} onClick={() => setOpen(!open)}><Icon n="shirt" /><span>{g.name && g.name !== "Áo 3D" ? g.name : t("Áo 3D")}</span><Icon n="next" size={14} /></button>
      {open && <div className="a3-pop" role="dialog" aria-label={t("Áo đang làm")}>
        <div className="field"><label htmlFor="a3n0">{t("Tên áo")}</label><input id="a3n0" className="input" maxLength={120} value={g.name} onChange={(e) => onName(e.target.value)} /></div>
        <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
          <button type="button" className="btn sm" disabled={busy} onClick={run(onNew)}><Icon n="plus" />{t("Áo mới")}</button>
          {g.sid && <button type="button" className="btn sm" disabled={busy || online !== true} onClick={run(onSaveAs)}>{t("Lưu thành mẫu mới")}</button>}
        </div>
        {g.sid && online && <KnitLog key={g.sid} id={g.sid} size={g.size} />}
        <b className="a3-h">{t("Mở áo đã lưu")}</b>
        <KhoPanel src="garment" g={g} online={online} gauges={gauges} saved={saved} onOpen={(a) => run(() => onOpen(a))()} onNote={onNote} />
      </div>}
    </div>
  );
}
