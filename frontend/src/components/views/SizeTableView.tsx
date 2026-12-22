"use client";

/* Cài đặt › Bảng size xưởng: rộng khổ phẳng (cm) theo size. Studio › Nhảy size dùng khi một dòng đủ 4 size. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SetTabs from "../SetTabs";
import { useApp } from "../store";
import { errorText, getSizeTable, setSizeTable, type SizeId, type SizeRow, type SizeTable } from "@/lib/api";
import { useLang } from "@/lib/i18n";

export const SIZE_ROWS: [SizeRow, string][] = [["body", "Thân áo len 7G"], ["polo", "Bo cổ polo 12G"], ["cuff", "Bo tay 12G"]];
const SIZES: SizeId[] = ["S", "M", "L", "XL"];
type Text = Record<SizeRow, Record<SizeId, string>>;

export default function SizeTableView() {
  const app = useApp();
  const { t, lang } = useLang();
  const { online } = app;
  const [text, setText] = useState<Text | null>(null);
  const [saved, setSaved] = useState<Text | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const toText = (d: SizeTable): Text => Object.fromEntries(SIZE_ROWS.map(([k]) => [k, Object.fromEntries(SIZES.map((s) => [s, d[k][s] === null ? "" : String(d[k][s])]))])) as Text;
  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    getSizeTable().then((d) => { if (alive) { setText(toText(d)); setSaved(toText(d)); setErr(""); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
  }, [online, t]);

  const num = (v: string) => (v.trim() === "" ? null : Number(v.trim().replace(",", ".")));
  const bad = (v: string) => { const n = num(v); return n !== null && !(n > 0 && n <= 300); };
  const invalid = !!text && SIZE_ROWS.some(([k]) => SIZES.some((s) => bad(text[k][s])));
  const changed = !!text && JSON.stringify(text) !== JSON.stringify(saved);
  const save = async () => {
    if (!text) return;
    setBusy(true); setErr("");
    try {
      const body = Object.fromEntries(SIZE_ROWS.map(([k]) => [k, Object.fromEntries(SIZES.map((s) => [s, num(text[k][s])]))])) as SizeTable;
      const d = toText(await setSizeTable(body));
      setText(d); setSaved(d); app.toast(t("Đã lưu bảng size"));
    } catch (e) { setErr(errorText(e, t, t("Không lưu được"))); }
    finally { setBusy(false); }
  };

  return (
    <section className="view page">
      <SetTabs on="bang-size" />
      <header className="ph"><div><h1 tabIndex={-1}>{t("Bảng size xưởng")}</h1><p>{t("Bắt đầu bằng: nhập rộng khổ phẳng S, M, L, XL cho từng loại mảnh.")}</p></div></header>
      {online === false && <div className="block warn"><Icon n="alert" /><span>{t("Cần máy chủ KnitAI để xem và đổi bảng size.")}</span></div>}
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {online && !text && !err && <p className="muted" role="status" aria-busy="true"><span className="spin" /> {t("Đang tải…")}</p>}
      {text && (
        <div className="panel">
          <h2>{t("Rộng khổ phẳng theo size (cm)")} <InfoTip text={t("Ở Studio › Nhảy size, chọn dòng này để tính khổ các size theo bảng của xưởng; dòng phải đủ 4 size. Không chọn thì dùng tỉ lệ chuẩn ±6% mỗi size (số tạm). Kim làm tròn theo nguyên chu kỳ họa tiết.")} /></h2>
          <div className="tw"><table className="meas">
            <thead><tr><th>{t("Mảnh")}</th>{SIZES.map((s) => <th key={s}>{s}</th>)}<th>{t("Trạng thái")}</th></tr></thead>
            <tbody>{SIZE_ROWS.map(([k, name]) => {
              const full = SIZES.every((s) => num(text[k][s]) !== null && !bad(text[k][s]));
              return (
                <tr key={k}>
                  <td>{t(name)}</td>
                  {SIZES.map((s) => <td key={s}><input className="input mono mcell" inputMode="decimal" aria-label={`${t(name)}, ${s}`} aria-invalid={bad(text[k][s])} value={lang === "vi" ? text[k][s].replace(".", ",") : text[k][s]} onChange={(e) => setText({ ...text, [k]: { ...text[k], [s]: e.target.value } })} /></td>)}
                  <td><span className={"pill " + (full ? "ok" : "info")}>{full ? t("Đủ 4 size") : t("Chưa đủ")}</span></td>
                </tr>
              );
            })}</tbody>
          </table></div>
          {invalid && <p className="field-err">{t("Số đo phải từ trên 0 tới 300 cm.")}</p>}
          <div className="row" style={{ marginTop: 12 }}><button className="btn primary" disabled={busy || invalid || !changed} onClick={save}><Icon n="save" />{busy ? t("Đang lưu…") : t("Lưu bảng size")}</button></div>
        </div>
      )}
    </section>
  );
}
