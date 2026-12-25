"use client";

/* Cài đặt › Số đo ma nơ canh: số đo người theo size S–XL của "Phổ thông" ở Áo 3D. Ô trống = số chuẩn. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SetTabs from "../SetTabs";
import { useApp } from "../store";
import { errorText, getBodyTable, setBodyTable } from "@/lib/api";
import { BODY_SIZES, LIMITS, STD_BODIES, type BodyTable } from "@/lib/garment/body";
import type { BodySize, Sex } from "@/lib/garment/types";
import { useLang } from "@/lib/i18n";

const SEXES: [Sex, string][] = [["nu", "Nữ"], ["nam", "Nam"]];
const ROWS: [keyof BodySize, string][] = [["height", "Cao"], ["chest", "Ngực"], ["waist", "Eo"], ["hip", "Mông"], ["neck", "Chân cổ"], ["shoulder", "Rộng vai"], ["arm", "Bắp tay"], ["armLen", "Dài tay"], ["wrist", "Cổ tay"], ["back", "Dài lưng"]];
/** Chữ đang gõ, khóa "giới.size.số đo". */
type Text = Record<string, string>;

export default function BodyTableView() {
  const app = useApp();
  const { t, lang } = useLang();
  const { online, applyBodies } = app;
  const [sex, setSex] = useState<Sex>("nu");
  const [text, setText] = useState<Text | null>(null);
  const [saved, setSaved] = useState<Text | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const show = (v: string) => (lang === "vi" ? v.replace(".", ",") : v);

  const toText = (d: BodyTable): Text => Object.fromEntries(SEXES.flatMap(([x]) => BODY_SIZES.flatMap((s) => ROWS.map(([k]) => [`${x}.${s}.${k}`, String(d[x]?.[s]?.[k] ?? "")]))));
  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    getBodyTable().then((d) => { if (alive) { setText(toText(d)); setSaved(toText(d)); setErr(""); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
  }, [online, t]);

  const num = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.trim().replace(",", ".")) * 10) / 10);
  const bad = (k: keyof BodySize, v: string) => { const n = num(v); return n !== null && !(n >= LIMITS[k][0] && n <= LIMITS[k][1]); };
  const wrong = text ? ROWS.filter(([k]) => SEXES.some(([x]) => BODY_SIZES.some((s) => bad(k, text[`${x}.${s}.${k}`])))) : [];
  const changed = !!text && JSON.stringify(text) !== JSON.stringify(saved);
  const own = !!text && BODY_SIZES.some((s) => ROWS.some(([k]) => text[`${sex}.${s}.${k}`] !== ""));
  const clear = () => setText({ ...text!, ...Object.fromEntries(BODY_SIZES.flatMap((s) => ROWS.map(([k]) => [`${sex}.${s}.${k}`, ""]))) });
  const save = async () => {
    if (!text) return;
    setBusy(true); setErr("");
    try {
      const body = Object.fromEntries(SEXES.map(([x]) => [x, Object.fromEntries(BODY_SIZES.map((s) => [s, Object.fromEntries(ROWS.flatMap(([k]) => { const n = num(text[`${x}.${s}.${k}`]); return n === null ? [] : [[k, n]]; }))]))])) as BodyTable;
      const d = await setBodyTable(body);
      applyBodies(d); setText(toText(d)); setSaved(toText(d)); app.toast(t("Đã lưu số đo ma nơ canh"));
    } catch (e) { setErr(errorText(e, t, t("Không lưu được"))); }
    finally { setBusy(false); }
  };

  return (
    <section className="view page">
      <SetTabs on="ma-no-canh" />
      <header className="ph"><div><h1 tabIndex={-1}>{t("Số đo ma nơ canh")}</h1></div></header>
      {online === false && <div className="block warn"><Icon n="alert" /><span>{t("Cần máy chủ KnitAI để xem và đổi số đo.")}</span></div>}
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {online && !text && !err && <p className="muted" role="status" aria-busy="true"><span className="spin" /> {t("Đang tải…")}</p>}
      {text && (
        <div className="panel">
          <h2>{t("Số đo người theo size (cm)")} <InfoTip text={t("Dùng cho người mặc Phổ thông ở Áo 3D. Ô để trống thì lấy số chuẩn đang mờ trong ô. Chỉ đổi hình ma nơ canh, không đổi mảnh dệt.")} /></h2>
          <div className="seg" role="group" aria-label={t("Người mặc")} style={{ marginBottom: 12 }}>{SEXES.map(([x, n]) => <button key={x} type="button" aria-pressed={x === sex} onClick={() => setSex(x)}>{t(n)}</button>)}</div>
          <div className="tw"><table className="meas">
            <thead><tr><th>{t("Số đo")}</th>{BODY_SIZES.map((s) => <th key={s}>{s}</th>)}</tr></thead>
            <tbody>{ROWS.map(([k, name]) => (
              <tr key={k}>
                <td>{t(name)}</td>
                {BODY_SIZES.map((s) => { const id = `${sex}.${s}.${k}`; return <td key={s}><input className="input mono mcell" inputMode="decimal" autoComplete="off" aria-label={`${t(name)}, ${s}`} aria-invalid={bad(k, text[id])} placeholder={show(String(STD_BODIES[sex][s][k]))} value={show(text[id])} onChange={(e) => setText({ ...text, [id]: e.target.value })} /></td>; })}
              </tr>
            ))}</tbody>
          </table></div>
          {wrong.map(([k, name]) => <p key={k} className="field-err">{t("{name}: từ {a} đến {b} cm", { name: t(name), a: LIMITS[k][0], b: LIMITS[k][1] })}</p>)}
          <div className="row" style={{ marginTop: 12, gap: 8 }}>
            <button className="btn primary" disabled={busy || wrong.length > 0 || !changed} onClick={save}><Icon n="save" />{busy ? t("Đang lưu…") : t("Lưu số đo")}</button>
            <button className="btn" disabled={busy || !own} onClick={clear}>{t("Về số chuẩn")}</button>
          </div>
        </div>
      )}
    </section>
  );
}
