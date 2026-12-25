"use client";

/* Cài đặt › Số đo ma nơ canh: chọn chuẩn của một nước cho "Phổ thông" ở Áo 3D, sửa được từng số. Ô trống = số chuẩn; ≈ = app suy ra. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SetTabs from "../SetTabs";
import { useApp } from "../store";
import { errorText, getBodyTable, setBodyTable } from "@/lib/api";
import { BODY_SIZES, LIMITS, standardSize, type BodyEdits, type BodyTable } from "@/lib/garment/body";
import { STANDARDS, STD_IDS, type StdId } from "@/lib/garment/standards";
import type { BodySize, Sex } from "@/lib/garment/types";
import { useLang } from "@/lib/i18n";

const SEXES: [Sex, string][] = [["nu", "Nữ"], ["nam", "Nam"]];
const ROWS: [keyof BodySize, string][] = [["height", "Cao"], ["chest", "Ngực"], ["waist", "Eo"], ["hip", "Mông"], ["neck", "Chân cổ"], ["shoulder", "Rộng vai"], ["arm", "Bắp tay"], ["armLen", "Dài tay"], ["wrist", "Cổ tay"], ["back", "Dài lưng"]];
/** Chữ đang gõ, khóa "chuẩn.giới.size.số đo". */
type Text = Record<string, string>;

export default function BodyTableView() {
  const app = useApp();
  const { t, lang } = useLang();
  const { online, applyBodies } = app;
  const [sex, setSex] = useState<Sex>("nu");
  const [std, setStd] = useState<StdId>("vn");
  const [text, setText] = useState<Text | null>(null);
  const [saved, setSaved] = useState<{ text: Text; std: StdId } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const show = (v: string) => (lang === "vi" ? v.replace(".", ",") : v);

  const toText = (d: BodyTable): Text => Object.fromEntries(STD_IDS.flatMap((c) => SEXES.flatMap(([x]) => BODY_SIZES.flatMap((z) => ROWS.map(([k]) => [`${c}.${x}.${z}.${k}`, String(d[c]?.[x]?.[z]?.[k] ?? "")])))));
  const take = (d: BodyTable) => { setText(toText(d)); setStd(d.std); setSaved({ text: toText(d), std: d.std }); };
  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    getBodyTable().then((d) => { if (alive) { take(d); setErr(""); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- take chỉ gọi các hàm set
  }, [online, t]);

  const num = (v: string) => (v.trim() === "" ? null : Math.round(Number(v.trim().replace(",", ".")) * 10) / 10);
  const bad = (k: keyof BodySize, v: string) => { const n = num(v); return n !== null && !(n >= LIMITS[k][0] && n <= LIMITS[k][1]); };
  const key = (x: Sex, z: string, k: string) => `${std}.${x}.${z}.${k}`;
  const wrong = text ? ROWS.filter(([k]) => STD_IDS.some((c) => SEXES.some(([x]) => BODY_SIZES.some((z) => bad(k, text[`${c}.${x}.${z}.${k}`]))))) : [];
  const changed = !!text && !!saved && (std !== saved.std || JSON.stringify(text) !== JSON.stringify(saved.text));
  const own = !!text && BODY_SIZES.some((z) => ROWS.some(([k]) => text[key(sex, z, k)] !== ""));
  const clear = () => setText({ ...text!, ...Object.fromEntries(BODY_SIZES.flatMap((z) => ROWS.map(([k]) => [key(sex, z, k), ""]))) });
  const save = async () => {
    if (!text) return;
    setBusy(true); setErr("");
    try {
      const edits = (c: StdId) => Object.fromEntries(SEXES.map(([x]) => [x, Object.fromEntries(BODY_SIZES.map((z) => [z, Object.fromEntries(ROWS.flatMap(([k]) => { const n = num(text[`${c}.${x}.${z}.${k}`]); return n === null ? [] : [[k, n]]; }))]))])) as BodyEdits;
      const d = await setBodyTable({ std, ...(Object.fromEntries(STD_IDS.map((c) => [c, edits(c)])) as Record<StdId, BodyEdits>) });
      applyBodies(d); take(d); app.toast(t("Đã lưu số đo ma nơ canh"));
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
          <h2>{t("Số đo người theo size (cm)")} <InfoTip text={t("Dùng cho người mặc Phổ thông ở Áo 3D. Ô để trống thì lấy số chuẩn đang mờ trong ô, dấu ≈ là số app suy ra. Size S–XL của mỗi nước khác nhau.")} /></h2>
          <p className="a3-s">{t("Chỉ đổi dáng ma nơ canh, không đổi mảnh dệt.")}</p>
          <div className="seg" role="group" aria-label={t("Chuẩn ma nơ canh")} style={{ marginBottom: 8 }}>{STD_IDS.map((c) => <button key={c} type="button" aria-pressed={c === std} onClick={() => setStd(c)}>{t(STANDARDS[c].name)}</button>)}</div>
          <p className="a3-s" style={{ marginBottom: 12 }}>{t("Nguồn")}: {STANDARDS[std].sources.map(([label, url], i) => <span key={label}>{i > 0 && " · "}{url ? <a href={url} target="_blank" rel="noreferrer">{t(label)}</a> : t(label)}</span>)}</p>
          <div className="seg" role="group" aria-label={t("Người mặc")} style={{ marginBottom: 12 }}>{SEXES.map(([x, n]) => <button key={x} type="button" aria-pressed={x === sex} onClick={() => setSex(x)}>{t(n)}</button>)}</div>
          <div className="tw"><table className="meas">
            <thead><tr><th>{t("Số đo")}</th>{BODY_SIZES.map((s) => <th key={s}>{s}</th>)}</tr></thead>
            <tbody>{ROWS.map(([k, name]) => (
              <tr key={k}>
                <td>{t(name)}</td>
                {BODY_SIZES.map((s) => { const id = key(sex, s, k), { size, from } = standardSize(std, sex, s); return <td key={s}><input className="input mono mcell" inputMode="decimal" autoComplete="off" aria-label={`${t(name)}, ${s}`} aria-invalid={bad(k, text[id])} placeholder={(from.has(k) ? "" : "≈") + show(String(size[k]))} value={show(text[id])} onChange={(e) => setText({ ...text, [id]: e.target.value })} /></td>; })}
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
