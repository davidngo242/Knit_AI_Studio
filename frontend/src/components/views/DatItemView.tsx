"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../Icon";
import { go, useApp, vn } from "../store";
import { addDatVersion, errorText, getProject, isDatRecord, libDatFile, type DatItemRecord } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import DatTextPanel from "./DatTextPanel";

const fmtDate = (ts: number, loc = "vi-VN") =>
  new Date(ts * 1000).toLocaleString(loc, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Một mẫu .DAT có sẵn trong Thư viện: xem bản vẽ, các bản đã lưu, cỡ từng mảnh, ghi chữ rồi lưu bản mới. */
export default function DatItemView({ id }: { id: string }) {
  const app = useApp();
  const { t, lang } = useLang();
  const loc = lang === "en" ? "en-GB" : "vi-VN";
  const num = (n: number) => (lang === "en" ? String(n) : vn(n));
  const [rec, setRec] = useState<DatItemRecord | null>(null);
  const [err, setErr] = useState("");
  const [version, setVersion] = useState(0);
  const [file, setFile] = useState<File | null>(null);
  const [fileErr, setFileErr] = useState("");
  const [tab, setTab] = useState<"text" | "size">("text");
  const { online, toast } = app;

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    getProject(id)
      .then((r) => {
        if (!alive) return;
        if (!isDatRecord(r)) { setErr(t("Mẫu này không phải mẫu .DAT tải lên.")); return; }
        setRec(r);
        setErr("");
      })
      .catch((e) => { if (alive) setErr(errorText(e, t, t("Không mở được mẫu"))); });
    return () => { alive = false; };
  }, [id, online, t]);

  const info = rec?.data.dat;
  const versionName = useCallback((v: number) => {
    if (!info) return "";
    return v === 0 ? info.filename || "source.DAT" : info.versions[v - 1]?.file.split("/").pop() ?? "";
  }, [info]);

  useEffect(() => {
    if (!rec) return;
    let alive = true;
    setFile(null);
    setFileErr("");
    libDatFile(rec.id, version, versionName(version))
      .then((f) => { if (alive) setFile(f); })
      .catch((e) => { if (alive) setFileErr(datText(errorText(e, t, t("Không đọc được file .DAT")), lang)); });
    return () => { alive = false; };
  }, [rec, version, versionName, t, lang]);

  const download = async (v: number) => {
    if (!rec) return;
    try {
      const f = await libDatFile(rec.id, v, versionName(v));
      const url = URL.createObjectURL(f);
      const a = document.createElement("a");
      a.href = url;
      a.download = f.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast(errorText(e, t, t("Không tải được file .DAT")));
    }
  };

  const saveVersion = async (bytes: Uint8Array<ArrayBuffer>, label: string) => {
    if (!rec) return;
    const next = await addDatVersion(rec.id, bytes, label);
    setRec(next);
    setVersion(next.data.dat.versions.length);
    toast(t("Đã lưu bản {n} vào kho", { n: next.data.dat.versions.length }));
  };

  const G = rec ? app.gauges[rec.gauge] : null;
  const sizes = useMemo(() => (info && G ? info.pieces.map((p) => ({ ...p, wcm: p.width / G.npc, hcm: p.height / G.rpc })) : []), [info, G]);

  if (online === false) {
    return (
      <section className="view page">
        <div className="empty"><span className="ring"><Icon n="alert" /></span><h2>{t("Thư viện cần máy chủ KnitAI")}</h2>
          <div className="row" style={{ justifyContent: "center" }}><button className="btn" onClick={app.recheck}>{t("Thử kết nối lại")}</button></div></div>
      </section>
    );
  }

  return (
    <section className="view page">
      <header className="ph">
        <div>
          <h1 tabIndex={-1}>{rec ? rec.name : t("Mẫu .DAT")}</h1>
          <p>{rec && info ? <>{rec.customer || t("Chưa có khách")} · {rec.gauge} · <span className="mono">{info.width}×{info.height}</span> · {t("{n} mảnh", { n: info.pieces.length })} · {info.filename}</> : t("Bản vẽ .DAT có sẵn trong kho.")}</p>
        </div>
        <div className="ph-act"><button className="btn" onClick={() => go("thu-vien")}><Icon n="back" />{t("Về Thư viện")}</button></div>
      </header>

      {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
      {!rec && !err && <p className="muted" aria-busy="true" role="status"><span className="spin" /> {t("Đang mở mẫu…")}</p>}

      {rec && info && (
        <>
          <div className="dat-grid" style={{ marginBottom: 16 }}>
            <div className="panel">
              <h2>{t("Bản vẽ")}</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {rec.thumb && <img src={rec.thumb} alt={t("Ảnh bản vẽ {name}", { name: rec.name })} style={{ maxWidth: "100%", imageRendering: "pixelated", border: "1px solid var(--line)" }} />}
              <small className="muted" style={{ display: "block" }}>{t("Ảnh dựng từ mã mũi của bản đang mới nhất.")}</small>
            </div>
            <div className="panel">
              <h2>{t("Các bản trong kho")}</h2>
              <div className="field">
                <label htmlFor="datVer">{t("Bản đang làm")}</label>
                <select id="datVer" className="input" value={version} onChange={(e) => setVersion(Number(e.target.value))}>
                  <option value={0}>{t("Bản gốc: {name}", { name: info.filename || "source.DAT" })}</option>
                  {info.versions.map((v, i) => (
                    <option key={v.file} value={i + 1}>{t("Bản {n}: {label}", { n: i + 1, label: v.label || v.file.split("/").pop() || "" })}</option>
                  ))}
                </select>
                <small>{t("Ghi chữ dựa trên bản đang làm; kết quả lưu thành bản mới, không ghi đè bản nào.")}</small>
              </div>
              <ul className="dat-pieces">
                <li className="row" style={{ justifyContent: "space-between", gap: 6 }}>
                  <span>{t("Bản gốc")} · {fmtDate(rec.created, loc)}</span>
                  <button className="btn sm" onClick={() => download(0)}><Icon n="down" />{t("Tải")}</button>
                </li>
                {info.versions.map((v, i) => (
                  <li className="row" key={v.file} style={{ justifyContent: "space-between", gap: 6 }}>
                    <span>{t("Bản {n}", { n: i + 1 })}{v.label ? ` · ${v.label}` : ""} · {fmtDate(v.created, loc)}</span>
                    <button className="btn sm" onClick={() => download(i + 1)}><Icon n="down" />{t("Tải")}</button>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="seg" role="tablist" aria-label={t("Việc trên mẫu .DAT")} style={{ marginBottom: 12 }}>
            <button type="button" role="tab" aria-selected={tab === "text"} onClick={() => setTab("text")}>{t("Ghi chữ vào bo cổ")}</button>
            <button type="button" role="tab" aria-selected={tab === "size"} onClick={() => setTab("size")}>{t("Cỡ & nhảy size")}</button>
          </div>

          {tab === "text" ? (
            fileErr ? <div className="block err" role="alert"><Icon n="alert" /><span>{fileErr}</span></div>
              : file ? <DatTextPanel file={file} fileLabel={version === 0 ? t("bản gốc") : t("bản {n}", { n: version })} onSave={saveVersion} />
                : <p className="muted" role="status"><span className="spin" /> {t("Đang lấy file .DAT trong kho…")}</p>
          ) : (
            <div className="panel">
              <h2>{t("Cỡ từng mảnh")}</h2>
              {sizes.length === 0 ? (
                <p className="muted">{t("Không tách được mảnh nào trong bản vẽ này.")}</p>
              ) : (
                <div className="tw"><table>
                  <thead><tr><th>{t("Mảnh")}</th><th>{t("Kim × hàng")}</th><th>{t("Ước cm (rộng × cao)")}</th></tr></thead>
                  <tbody>
                    {sizes.map((p) => (
                      <tr key={p.index}><td className="mono">{p.index}</td><td className="mono">{p.width}×{p.height}</td><td className="mono">{num(Math.round(p.wcm * 10) / 10)} × {num(Math.round(p.hcm * 10) / 10)}</td></tr>
                    ))}
                  </tbody>
                </table></div>
              )}
              <small className="muted" style={{ display: "block", marginTop: 6 }}>{t("Cm ước theo mật độ của hồ sơ máy {g} (số tạm, chờ đo miếng thử).", { g: rec.gauge })}</small>
              <div className="block warn" role="note" style={{ marginTop: 12 }}>
                <Icon n="alert" />
                <span>{t("Sửa cỡ và nhảy size thẳng trên bản vẽ .DAT đang phát triển: dựng lại dáng thành chương trình máy là việc v1.5 theo spec. Hiện tính kế hoạch kim, hàng, tăng giảm cho từng size ở màn Dáng & nhảy size, rồi thợ sửa trong KnitPaint.")}</span>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn" disabled title={t("Đang phát triển")}><Icon n="sel" />{t("Áp cỡ mới vào .DAT · Đang phát triển")}</button>
                <a className="btn primary" href="#tinh-dang"><Icon n="sel" />{t("Mở Dáng & nhảy size")}</a>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
