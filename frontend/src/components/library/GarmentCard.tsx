"use client";

/* Xem trước và tải thẻ giới thiệu của một mẫu. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import { vn } from "../store";
import { errorText, type ProjectSummary } from "@/lib/api";
import { CARD, SHIRT, drawCard } from "@/lib/garment/card";
import { lookOf, renderLook, setOf } from "@/lib/garment/look";
import { useLang } from "@/lib/i18n";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";
import "./library.css";

export default function GarmentCard({ rows, name, gauges, onClose }: { rows: ProjectSummary[]; name: string; gauges: Record<GaugeId, GaugeInfo>; onClose: () => void }) {
  const { t, lang } = useLang();
  const [url, setUrl] = useState("");
  const [err, setErr] = useState("");
  useEffect(() => {
    let off = false;
    (async () => {
      const l = await lookOf(rows, gauges);
      if (!l?.own) throw new Error("no shirt");
      const set = await setOf(l.g, gauges), shirt = await renderLook(l.g, set, SHIRT.w, SHIRT.h);
      const num = (v: number) => (lang === "vi" ? vn(v.toFixed(1).replace(/\.0$/, "")) : String(+v.toFixed(1)));
      const out = await drawCard(name, l.g, set, shirt, t, num);
      if (!off) setUrl(out);
    })().catch((e) => { if (!off) setErr(errorText(e, t, t("Không làm được thẻ trên máy này."))); });
    return () => { off = true; };
  }, [rows, name, gauges, t, lang]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);
  return (
    <div className="modal-back" role="presentation" onClick={onClose}>
      <div className="modal lk-cardbox" role="dialog" aria-modal="true" aria-labelledby="gcT" onClick={(e) => e.stopPropagation()}>
        <h2 id="gcT">{t("Thẻ giới thiệu")}</h2>
        {err ? <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>
          // eslint-disable-next-line @next/next/no-img-element
          : url ? <img src={url} width={CARD.w} height={CARD.h} alt={t("Thẻ giới thiệu {name}", { name })} />
            : <div className="lk-hold" role="status"><span><span className="spin" /> {t("Đang dựng thẻ…")}</span></div>}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button className="btn" onClick={onClose} autoFocus>{t("Đóng")}</button>
          {url && <a className="btn primary" href={url} download={(name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "knitai") + ".png"}><Icon n="down" />{t("Tải ảnh")}</a>}
        </div>
      </div>
    </div>
  );
}
