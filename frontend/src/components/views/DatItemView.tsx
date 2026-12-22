"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../Icon";
import { go, useApp, vn } from "../store";
import { addDatVersion, errorText, getProject, isDatRecord, libDatFile, motifImportDat, type DatItemRecord } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import DatTextPanel from "./DatTextPanel";

const fmtDate = (ts: number, loc = "vi-VN") =>
  new Date(ts * 1000).toLocaleString(loc, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/** Sửa .DAT có sẵn (một mẫu .DAT trong Thư viện): ghi chữ bo cổ, chỉnh kích thước, nhảy size, cắt họa tiết. Mỗi kết quả là bản mới, bản gốc giữ nguyên. */
export default function DatItemView({ id }: { id: string }) {
  const app = useApp();
  const { t, lang } = useLang();
  const loc = lang === "en" ? "en-GB" : "vi-VN";
  const num = (n: number) => (lang === "en" ? String(n) : vn(n));
  const [rec, setRec] = useState<DatItemRecord | null>(null);
  const [err, setErr] = useState("");
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; file: File | null; err: string } | null>(null);
  const [tab, setTab] = useState<"text" | "resize" | "grade" | "cut">("text");
  const [cutting, setCutting] = useState(false);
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

  /* File của bản đang làm; khóa theo mẫu, bản và số bản đã lưu để không dùng nhầm file cũ. */
  const fileKey = rec && info ? `${rec.id}:${version}:${info.versions.length}` : "";
  useEffect(() => {
    if (!rec || !fileKey) return;
    let alive = true;
    libDatFile(rec.id, version, versionName(version))
      .then((f) => { if (alive) setLoaded({ key: fileKey, file: f, err: "" }); })
      .catch((e) => { if (alive) setLoaded({ key: fileKey, file: null, err: datText(errorText(e, t, t("Không đọc được file .DAT")), lang) }); });
    return () => { alive = false; };
  }, [rec, fileKey, version, versionName, t, lang]);
  const file = loaded?.key === fileKey ? loaded.file : null;
  const fileErr = loaded?.key === fileKey ? loaded.err : "";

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

  const cutMotifs = async () => {
    if (!rec || !file || cutting) return;
    setCutting(true);
    try {
      const r = await motifImportDat(file, rec.gauge, !!rec.data.dat.verified);
      toast(t("Đã cắt {n} khối từ {f}, chờ đặt tên", { n: r.blocks, f: file.name }));
    } catch (e) {
      toast(datText(errorText(e, t, t("Không nhập được file .DAT")), lang));
    } finally {
      setCutting(false);
    }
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
          <h1 tabIndex={-1}>{t("Sửa .DAT có sẵn")}{rec ? ": " + rec.name : ""}</h1>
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
            {([["text", "Ghi chữ bo cổ"], ["resize", "Chỉnh kích thước"], ["grade", "Nhảy size"], ["cut", "Cắt họa tiết"]] as const).map(([k, label]) => (
              <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t(label)}</button>
            ))}
          </div>

          {tab === "text" && (
            fileErr ? <div className="block err" role="alert"><Icon n="alert" /><span>{fileErr}</span></div>
              : file ? <DatTextPanel key={fileKey} file={file} fileLabel={version === 0 ? t("bản gốc") : t("bản {n}", { n: version })} gauge={rec?.gauge} onSave={saveVersion} />
                : <p className="muted" role="status"><span className="spin" /> {t("Đang lấy file .DAT trong kho…")}</p>
          )}

          {tab === "resize" && (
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
                <span>{t("Chỉnh kích thước thẳng trên .DAT đang phát triển, đang chờ chốt cách làm (ví dụ lặp lại họa tiết khi nới khổ).")}</span>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn" disabled title={t("Đang phát triển")}><Icon n="sel" />{t("Chỉnh kích thước · Đang phát triển")}</button>
              </div>
            </div>
          )}

          {tab === "grade" && (
            <div className="panel">
              <h2>{t("Nhảy size")}</h2>
              <div className="block warn" role="note">
                <Icon n="alert" />
                <span>{t("Nhảy size thẳng trên bản vẽ .DAT đang phát triển: cần bảng size của xưởng, và dựng lại dáng thành chương trình máy là việc v1.5 theo spec. Hiện tính kế hoạch kim, hàng, tăng giảm cho từng size ở màn Dáng & nhảy size, rồi thợ sửa trong KnitPaint.")}</span>
              </div>
              <div className="row" style={{ marginTop: 12 }}>
                <button type="button" className="btn" disabled title={t("Đang phát triển")}><Icon n="sel" />{t("Nhảy size · Đang phát triển")}</button>
                <a className="btn primary" href="#tinh-dang"><Icon n="sel" />{t("Mở Dáng & nhảy size")}</a>
              </div>
            </div>
          )}

          {tab === "cut" && (
            <div className="panel">
              <h2>{t("Cắt họa tiết")}</h2>
              <p className="muted" style={{ fontSize: 13 }}>{t("Cắt các khối hoa văn trong bản đang làm vào Kho họa tiết. Khối mới phải đặt tên ở Thư viện › Kho họa tiết mới dùng được; bỏ khối là logo hay chữ của khách.")}</p>
              <div className="row" style={{ gap: 8 }}>
                <button type="button" className="btn primary" onClick={cutMotifs} disabled={!file || cutting || online !== true}>
                  {cutting ? <><span className="spin" aria-hidden="true" />{t("Đang cắt…")}</> : <><Icon n="upload" />{t("Cắt họa tiết từ bản đang làm")}</>}
                </button>
                <a className="btn" href="#thu-vien/kho"><Icon n="lib" />{t("Mở Kho họa tiết")}</a>
              </div>
              <small className="muted" style={{ display: "block", marginTop: 6 }}>{rec.data.dat.verified ? t("Mẫu này đánh dấu đã dệt đạt ở xưởng.") : t("Mẫu này chưa đánh dấu đã dệt đạt.")}</small>
            </div>
          )}
        </>
      )}
    </section>
  );
}
