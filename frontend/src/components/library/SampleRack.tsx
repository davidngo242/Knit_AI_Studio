"use client";

/* Màn mở đầu của đường làm áo: vài áo mẫu mặc trên người, bấm là sửa ngay. */
import { useEffect, useState, type ReactNode } from "react";
import Icon from "../Icon";
import { useApp } from "../store";
import { LOOK_V, keepAt, keptAt, renderLook, setOf } from "@/lib/garment/look";
import type { Quick } from "@/lib/garment/quick";
import { SAMPLES, sampleQuick } from "@/lib/garment/samples";
import { useT } from "@/lib/i18n";
import "./library.css";

export default function SampleRack({ way, onPick, onScratch }: { way: ReactNode; onPick: (q: Quick) => void; onScratch: () => void }) {
  const t = useT(), { gauges, online } = useApp();
  const [looks, setLooks] = useState<Record<string, string>>({});
  useEffect(() => {
    let off = false;
    (async () => {
      for (const s of SAMPLES) {
        const key = "sample:" + s.key, stamp = String(LOOK_V);
        let url = (await keptAt(key, stamp))?.url;
        if (!url && online === true) {
          const { g } = sampleQuick(s);
          url = await renderLook(g, await setOf(g, gauges), 600, 600, () => off).then((u) => keepAt(key, stamp, u, true).url).catch(() => null);
        }
        if (off) return;
        if (url) setLooks((o) => ({ ...o, [s.key]: url }));
      }
    })().catch(() => undefined);
    return () => { off = true; };
  }, [gauges, online]);
  return (
    <section className="view page">
      <header className="ph">
        <div className="ao-head"><h1 tabIndex={-1}>{t("Chọn một áo để bắt đầu")}</h1>{way}</div>
        <div className="ph-act"><button type="button" className="btn" onClick={onScratch}><Icon n="plus" />{t("Tự chọn từ đầu")}</button></div>
      </header>
      <div className="lk-rack">
        {SAMPLES.map((s) => <button key={s.key} type="button" onClick={() => onPick(sampleQuick(s))}>
          <span className="lk-frame-s">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {looks[s.key] ? <img className="lk-worn" src={looks[s.key]} alt="" /> : online === true && <span className="spin" aria-hidden="true" />}
          </span>
          <b>{t(s.name)}</b>
        </button>)}
      </div>
    </section>
  );
}
