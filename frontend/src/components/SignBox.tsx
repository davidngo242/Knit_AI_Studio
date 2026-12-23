"use client";

/* Ô ký nhận mục Vàng, dùng chung cho Xuất xưởng, Áo 3D, ghi chữ và sửa mũi .DAT. */
import { useId } from "react";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { datCheckLabel } from "@/lib/knit/datCheck";
import { SIGN_REASON, yellowOf, type SignText } from "@/lib/knit/sign";
import type { DatCheckFinding } from "@/lib/api";

export interface SignGroup { /** Tên mảnh, khi có nhiều mảnh. */ name?: string; findings: DatCheckFinding[] }

export default function SignBox({ groups, value, onChange, disabled }: { groups: SignGroup[]; value: SignText; onChange: (v: SignText) => void; disabled?: boolean }) {
  const { t, lang } = useLang(), id = useId();
  const items = groups.flatMap((g) => yellowOf(g.findings).map((f) => ({ f, name: g.name })));
  if (!items.length) return null;
  return (
    <fieldset className="signbox" disabled={disabled}>
      <legend>{t("{n} mục Vàng cần ký nhận", { n: items.length })}</legend>
      <ul className="dat-warns">
        {items.map(({ f, name }, i) => <li key={i}><b>{name ? `${t(name)} · ` : ""}{t(datCheckLabel(f.check))}</b>: {datText(f.message, lang)}</li>)}
      </ul>
      <p className="muted">{t("Sửa mẫu cho hết mục Vàng, hoặc ghi tên người chấp nhận và lý do. Phần ký in lên phiếu; mẫu đổi thì phải ký lại.")}</p>
      <div className="field"><label htmlFor={id + "n"}>{t("Người chấp nhận")}</label>
        <input id={id + "n"} className="input" maxLength={80} autoComplete="name" value={value.name} onChange={(e) => onChange({ ...value, name: e.target.value })} /></div>
      <div className="field"><label htmlFor={id + "r"}>{t("Lý do")}</label>
        <input id={id + "r"} className="input" maxLength={300} autoComplete="off" value={value.reason} onChange={(e) => onChange({ ...value, reason: e.target.value })} /></div>
      {value.reason !== SIGN_REASON && <button type="button" className="btn sm" onClick={() => onChange({ ...value, reason: SIGN_REASON })}>{t("Điền: Thợ dựng mặt sau trong KnitPaint")}</button>}
    </fieldset>
  );
}
