"use client";

/* Cài đặt › Thư mục và máy: nơi lưu thư viện mẫu và máy dệt mặc định (thẻ máy chuyển từ chân rail vào đây, 21/12). */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SetTabs from "../SetTabs";
import { useApp } from "../store";
import { errorText, getStorage, reindexStorage, setStorage, shapeDensity, type StorageInfo } from "@/lib/api";
import type { GaugeId } from "@/lib/knit/types";
import { useT } from "@/lib/i18n";
import { oldWay, setOldWay } from "@/lib/knit/keep";

function StoragePanel() {
  const app = useApp();
  const t = useT();
  const { online } = app;
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const [dir, setDir] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    getStorage().then((d) => { if (alive) { setInfo(d); setDir(d.library_dir); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
  }, [online, t]);

  const run = async (fn: () => Promise<StorageInfo>, ok: string) => {
    setBusy(true); setErr("");
    try { const d = await fn(); setInfo(d); setDir(d.library_dir); app.toast(ok); }
    catch (e) { setErr(errorText(e, t, t("Không lưu được"))); }
    finally { setBusy(false); }
  };

  if (online !== true) return null;
  return (
    <div className="panel">
      <h2>{t("Thư mục thư viện mẫu")} <InfoTip text={t("Mỗi mẫu là một thư mục (lưới, ảnh thu nhỏ, file xuất, phiếu). Có thể chọn ổ máy, ổ mạng hoặc thư mục Google Drive trên máy để các máy dùng chung. Chỉ mục tìm kiếm và khóa AI vẫn nằm riêng trên từng máy.")} /></h2>
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {info && (
        <>
          <div className="field">
            <label htmlFor="libdir">{t("Đường dẫn thư mục")}</label>
            <input className="input" id="libdir" value={dir} onChange={(e) => setDir(e.target.value)} disabled={busy || info.env_override} spellCheck={false} />
            <small>{info.env_override ? t("Đang bị biến môi trường KNITAI_LIBRARY_DIR ghi đè.") : t("Đang có {n} mẫu. Ví dụ: G:\\My Drive\\KnitAI Library", { n: info.count })}</small>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <button className="btn primary" disabled={busy || info.env_override || !dir.trim() || dir.trim() === info.library_dir} onClick={() => run(() => setStorage(dir.trim()), t("Đã đổi thư mục thư viện"))}>{t("Lưu thư mục")}</button>
            <button className="btn" disabled={busy} onClick={() => run(reindexStorage, t("Đã quét lại thư viện"))}>{t("Quét lại thư viện")}</button>
          </div>
        </>
      )}
    </div>
  );
}


/** Mật độ đo từ miếng thử đã giặt (thay cho ô "miếng thử" của màn Dáng & nhảy size cũ). Chỉ tính và so với số đang dùng; chưa tự ghi vào preset. */
function SwatchPanel() {
  const app = useApp();
  const t = useT();
  const [g, setG] = useState<GaugeId>("12G");
  const [v, setV] = useState({ stitches: "", rows: "", width_cm: "", height_cm: "" });
  const [res, setRes] = useState<{ wales: number; courses: number } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const cur = app.gauges[g];
  const n = (x: string) => Number(x.replace(",", "."));
  const calc = async () => {
    setBusy(true); setErr(""); setRes(null);
    try { setRes(await shapeDensity({ stitches: n(v.stitches), rows: n(v.rows), width_cm: n(v.width_cm), height_cm: n(v.height_cm) })); }
    catch (e) { setErr(errorText(e, t, t("Không tính được mật độ"))); } finally { setBusy(false); }
  };
  const f = (k: keyof typeof v, label: string) => (
    <div className="field" key={k}>
      <label htmlFor={"sw-" + k}>{t(label)}</label>
      <input id={"sw-" + k} className="input mono" inputMode="decimal" value={v[k]} onChange={(e) => { setV({ ...v, [k]: e.target.value }); setRes(null); }} />
    </div>
  );
  const pct = (a: number, b: number) => { const d = Math.round(((a - b) / b) * 100); return (d > 0 ? "+" : "") + d + "%"; };
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2>{t("Mật độ từ miếng thử đã giặt")} <InfoTip text={t("Nhập số kim, số hàng đếm được và số cm đo được trên miếng thử sau khi giặt, ủi. App tính kim và hàng trên 10 cm để thay số tạm của máy. Kết quả chưa tự ghi vào preset: dán số vào presets/machines.json sau buổi xưởng (docs/g0/mieng-do-mat-do-12g.md).")} /></h2>
      <div className="field" style={{ maxWidth: 220 }}>
        <label htmlFor="sw-g">{t("Cỡ kim")}</label>
        <select id="sw-g" className="input" value={g} onChange={(e) => { setG(e.target.value as GaugeId); setRes(null); }}><option>12G</option><option>7G</option></select>
      </div>
      <div className="dims" style={{ marginTop: 10 }}>
        {f("stitches", "Số kim đếm được")}{f("rows", "Số hàng đếm được")}{f("width_cm", "Rộng đo được (cm)")}{f("height_cm", "Cao đo được (cm)")}
      </div>
      <div className="row" style={{ marginTop: 10 }}><button className="btn primary" onClick={calc} disabled={busy || !v.stitches || !v.rows || !v.width_cm || !v.height_cm}>{t("Tính mật độ")}</button></div>
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
      {res && (
        <ul className="cfg" style={{ marginTop: 12 }} aria-live="polite">
          <li><span className="k">{t("Kim / 10 cm")}</span><span className="v mono">{res.wales} · {t("đang dùng")} {Math.round(cur.npc * 10)} ({pct(res.wales, cur.npc * 10)})</span></li>
          <li><span className="k">{t("Hàng / 10 cm")}</span><span className="v mono">{res.courses} · {t("đang dùng")} {Math.round(cur.rpc * 10)} ({pct(res.courses, cur.rpc * 10)})</span></li>
        </ul>
      )}
    </div>
  );
}

/** Đường lưu, xuất cũ: để lùi lại khi đường theo hồ sơ bài dệt có lỗi. */
function OldWayPanel() {
  const app = useApp();
  const t = useT();
  const [on, setOn] = useState(oldWay);
  const flip = (v: boolean) => { try { setOldWay(v); setOn(v); } catch { app.toast(t("Trình duyệt không cho ghi lựa chọn này")); } };
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2>{t("Đường lưu và xuất cũ")} <InfoTip text={t("App lưu và xuất theo hồ sơ bài dệt: một bảng sợi cho cả mẫu, đủ 5 mảnh áo, giữ chữ ký. Chỉ bật đường cũ khi đường này báo lỗi mà cần file gấp.")} /></h2>
      <label className="a3-ck"><input type="checkbox" checked={on} onChange={(e) => flip(e.target.checked)} />{t("Dùng đường cũ trên trình duyệt này")}</label>
      {on && <div className="block warn" style={{ marginTop: 10 }}><Icon n="alert" /><span>{t("Đang dùng đường cũ: cò trong file .DAT là thứ tự màu cộng 1, không theo bảng sợi. Hai tay áo chung một file. Chữ ký không được lưu.")}</span></div>}
    </div>
  );
}

export default function PlacesView() {
  const app = useApp();
  const t = useT();
  return (
    <section className="view page">
      <SetTabs on="thu-muc" />
      <header className="ph"><div><h1 tabIndex={-1}>{t("Thư mục và máy")}</h1><p>{t("Nơi lưu thư viện mẫu và máy dệt mặc định.")}</p></div></header>
      {app.online === false && <div className="block warn" style={{ marginBottom: 20 }}><Icon n="alert" /><span>{t("Cần máy chủ KnitAI để xem và đổi thư mục thư viện.")}</span></div>}
      <StoragePanel />
      <div className="panel" style={{ marginTop: app.online === true ? 20 : 0 }}>
        <h2>{t("Máy mặc định")} <InfoTip text={t("Số liệu máy là tạm, chờ xưởng")} /></h2>
        <ul className="cfg">
          <li><span className="k">{t("Máy")}</span><span className="v">Weihuan WSG122SV · Jinhao GD-H122S</span></li>
          <li><span className="k">{t("Cỡ kim")}</span><span className="v">7G · 12G</span></li>
          <li><span className="k">{t("Nạp file")}</span><span className="v">{t("Nạp qua KnitPaint: .DAT → .000")}</span></li>
          <li><span className="k">{t("Khổ máy")}</span><span className="v">{t("Khổ 48 inch: 7G = 336 kim, 12G = 576 kim")}</span></li>
        </ul>
      </div>
      <SwatchPanel />
      <OldWayPanel />
    </section>
  );
}
