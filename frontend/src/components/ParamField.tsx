"use client";

import { useState } from "react";
import Icon from "./Icon";
import InfoTip from "./InfoTip";
import { useLang } from "@/lib/i18n";

/** Một thông số chỉnh được: nhãn, ô nhập số kèm đơn vị, thanh trượt, nút về mặc định và lời giải thích.
 *  Giá trị lưu dạng số nguyên (vd tỷ lệ 86 = 0,86); `scale` đổi sang số hiển thị. */
export default function ParamField({ id, label, value, min, max, step = 1, scale = 1, unit, def, help, onChange, extra }: {
  id: string; label: string; value: number; min: number; max: number; step?: number; scale?: number; unit?: string;
  def?: number; help?: React.ReactNode; onChange: (v: number) => void; extra?: React.ReactNode;
}) {
  const { t, lang } = useLang();
  const decimals = scale > 1 ? Math.round(Math.log10(scale)) : 0;
  const show = (v: number) => {
    const s = (v / scale).toFixed(decimals);
    return lang === "vi" ? s.replace(".", ",") : s;
  };
  // bản nháp đang gõ; tự bỏ khi giá trị đổi từ nơi khác (thanh trượt, nút mặc định)
  const [d, setD] = useState<{ v: number; s: string } | null>(null);
  const draft = d && d.v === value ? d.s : null;
  const setDraft = (s: string | null) => setD(s === null ? null : { v: value, s });
  const clamp = (v: number) => Math.min(max, Math.max(min, v));
  const commitDraft = () => {
    if (draft === null) return;
    const n = parseFloat(draft.replace(",", "."));
    if (Number.isFinite(n)) onChange(clamp(Math.round((n * scale) / step) * step));
    setDraft(null);
  };
  const changed = def !== undefined && value !== def;
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className="pfield">
      <div className="pfield-head">
        <label htmlFor={id}>{label}</label>
        {help && <InfoTip id={id + "-h"} text={help} />}
        {extra}
        <span className="pgap" />
        {changed && (
          <button type="button" className="preset" onClick={() => onChange(def!)} title={t("Về mặc định {v}", { v: show(def!) })} aria-label={t("Đưa {name} về mặc định {v}", { name: label, v: show(def!) })}>
            <Icon n="undo" />
          </button>
        )}
        <span className="pnum">
          <input id={id} type="text" inputMode="decimal" value={draft ?? show(value)} aria-describedby={help ? id + "-h" : undefined}
            onChange={(e) => setDraft(e.target.value)} onBlur={commitDraft}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); commitDraft(); }
              else if (e.key === "Escape") setDraft(null);
              else if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); onChange(clamp(value + (e.key === "ArrowUp" ? step : -step))); }
            }} />
          {unit && <span className="unit">{unit}</span>}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label} tabIndex={-1}
        style={{ "--p": pct + "%" } as React.CSSProperties} onChange={(e) => onChange(+e.target.value)} />
      <div className="pscale" aria-hidden="true"><span>{show(min)}</span>{def !== undefined && <span className="pdef" style={{ left: ((def - min) / (max - min)) * 100 + "%" }}>{t("mặc định")}</span>}<span>{show(max)}</span></div>
    </div>
  );
}
