"use client";

/* Cài đặt › Thư mục và máy: nơi lưu thư viện mẫu và máy dệt mặc định (thẻ máy chuyển từ chân rail vào đây, 21/12). */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SetTabs from "../SetTabs";
import { useApp } from "../store";
import { errorText, getStorage, reindexStorage, setStorage, type StorageInfo } from "@/lib/api";
import { useT } from "@/lib/i18n";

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
    </section>
  );
}
