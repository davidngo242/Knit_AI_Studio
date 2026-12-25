"use client";

/* Ô ký nhận mục Vàng, dùng chung cho Xuất xưởng, Áo 3D, ghi chữ và sửa mũi .DAT. */
import { useId } from "react";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { datCheckLabel } from "@/lib/knit/datCheck";
import { PLAIN_AWAY } from "@/lib/knit/plain";
import { SIGN_REASON, yellowCauses, type SignText } from "@/lib/knit/sign";
import type { DatCheckFinding } from "@/lib/api";

export interface SignGroup { /** Tên mảnh, khi có nhiều mảnh. */ name?: string; findings: DatCheckFinding[] }

export default function SignBox({ groups, value, onChange, disabled }: { groups: SignGroup[]; value: SignText; onChange: (v: SignText) => void; disabled?: boolean }) {
  const { t, lang } = useLang(), id = useId();
  const items = yellowCauses(groups);
  if (!items.length) return null;
  return (
    <fieldset className="signbox" disabled={disabled}>
      <legend>{t("{n} mục Vàng cần ký nhận", { n: items.length })}</legend>
      <ul className="dat-warns">
        {items.map(({ check, at }, i) => {
          const plain = at[0].name && PLAIN_AWAY[check], label = <b>{t(datCheckLabel(check))}{at[0].name ? ` · ${at.map((x) => x.name).join(", ")}` : ""}</b>;
          if (!plain) return <li key={i}>{label}: {at.map((x) => (at.length > 1 ? `${x.name}: ` : "") + datText(x.f.message, lang)).join(" ")}</li>;
          return <li key={i}>{label}: {t(plain)}
            <details><summary>{t("Xem số đo")}</summary><ul>{at.map((x, k) => <li key={k}>{x.name}: {datText(x.f.message, lang)}</li>)}</ul></details></li>;
        })}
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
