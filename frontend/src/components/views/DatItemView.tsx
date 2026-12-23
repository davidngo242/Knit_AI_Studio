"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../Icon";
import DatCheckList from "../DatCheckList";
import { go, useApp, vn } from "../store";
import { addDatVersion, datPieces, datSplit, errorText, getProject, isDatRecord, libDatFile, motifImportDat, type DatItemRecord, type SignIn } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { hasDraft } from "@/lib/knit/datStitch";
import DatTextPanel from "./DatTextPanel";
import DatResizePanel from "./DatResizePanel";
import DatStitchPanel from "./DatStitchPanel";

const fmtDate = (ts: number, loc = "vi-VN") =>
  new Date(ts * 1000).toLocaleString(loc, { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

/* Studio 5 bước cho mẫu .DAT đã dệt (bản vẽ 22/12, David chốt: đường chính là sửa .DAT đã dệt đạt).
   Trang "Sửa .DAT có sẵn" cũ gộp vào đây: bước 1 Sửa .DAT (chữ, cắt họa tiết), bước 2 Khổ và nhảy size.
   Mỗi kết quả lưu thành bản mới của mẫu, bản gốc giữ nguyên. */
const STEPS: { n: 1 | 2 | 3 | 4 | 5; t: string; sub: string }[] = [
  { n: 1, t: "Họa tiết", sub: "Sửa .DAT: đổi chữ, cắt họa tiết" },
  { n: 2, t: "Bố trí", sub: "Khổ và nhảy size" },
  { n: 3, t: "Cách dệt", sub: "Cách dệt từng vùng, sửa từng mũi" },
  { n: 4, t: "Kiểm tra", sub: "Cỡ từng mảnh, soát trước khi lên máy" },
  { n: 5, t: "Xuất", sub: "File .DAT cho xưởng" },
];

/** Studio của một mẫu .DAT trong Thư viện: 5 bước như Studio mẫu vẽ, mỗi kết quả là bản mới, bản gốc giữ nguyên. */
export default function DatItemView({ id }: { id: string }) {
  const app = useApp();
  const { t, lang } = useLang();
  const loc = lang === "en" ? "en-GB" : "vi-VN";
  const num = (n: number) => (lang === "en" ? String(n) : vn(n));
  const [rec, setRec] = useState<DatItemRecord | null>(null);
  const [err, setErr] = useState("");
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; file: File | null; err: string } | null>(null);
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [tab, setTab] = useState<"text" | "cut">("text");
  const [sizeTab, setSizeTab] = useState<"resize" | "grade">("resize");
  const [splitting, setSplitting] = useState(false);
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

  const saveVersion = async (bytes: Uint8Array<ArrayBuffer>, label: string, sign?: SignIn) => {
    if (!rec) return;
    const next = await addDatVersion(rec.id, bytes, label, sign);
    setRec(next);
    setVersion(next.data.dat.versions.length);
    toast(t("Đã lưu bản {n} vào kho", { n: next.data.dat.versions.length }));
  };

  /* Đổi khổ, nhảy size đã ghi bản mới ở máy chủ: cập nhật mẫu và chọn bản mới nhất làm bản đang làm. */
  const afterResize = (next: DatItemRecord, msg: string) => {
    setRec(next);
    setVersion(next.data.dat.versions.length);
    toast(msg);
  };
  /* Nhảy size ra nhiều bản: giữ bản đang làm là bản gốc của size. */
  const afterGrade = (next: DatItemRecord, msg: string) => { setRec(next); toast(msg); };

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
  const sizes = useMemo(() => (info && G ? datPieces(info, version).map((p) => ({ ...p, wcm: p.width / G.npc, hcm: p.height / G.rpc })) : []), [info, version, G]);

  /* Mỗi mảnh một file .DAT: máy không đọc file chứa nhiều mảnh. */
  const splitPieces = async () => {
    if (!file || splitting) return;
    setSplitting(true);
    try {
      const { blob, name } = await datSplit(file);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast(datText(errorText(e, t, t("Không tách được từng mảnh")), lang));
    } finally {
      setSplitting(false);
    }
  };

  if (online === false) {
    return (
      <section className="view page">
        <div className="empty"><span className="ring"><Icon n="alert" /></span><h2>{t("Thư viện cần máy chủ KnitAI")}</h2>
          <div className="row" style={{ justifyContent: "center" }}><button className="btn" onClick={app.recheck}>{t("Thử kết nối lại")}</button></div></div>
      </section>
    );
  }

  const cur = STEPS[step - 1];
  const next = STEPS[step] ?? null;
  const prev = step > 1 ? STEPS[step - 2] : null;
  const fileWait = fileErr ? <div className="block err" role="alert"><Icon n="alert" /><span>{fileErr}</span></div>
    : <p className="muted" role="status"><span className="spin" /> {t("Đang lấy file .DAT trong kho…")}</p>;

  return (
    <section className="view page dat-studio">
      <header className="ph">
        <div>
          <h1 tabIndex={-1}>{t("Studio .DAT")}{rec ? ": " + rec.name : ""}</h1>
          <p>{rec && info ? <>{rec.customer || t("Chưa có khách")} · {rec.gauge} · <span className="mono">{info.width}×{info.height}</span> · {t("{n} mảnh", { n: info.pieces.length })} · {info.filename}</> : t("Bản vẽ .DAT có sẵn trong kho.")}</p>
        </div>
        <div className="ph-act"><button className="btn" onClick={() => go("thu-vien")}><Icon n="back" />{t("Về Thư viện")}</button></div>
      </header>

      {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
      {!rec && !err && <p className="muted" aria-busy="true" role="status"><span className="spin" /> {t("Đang mở mẫu…")}</p>}

      {rec && info && (
        <>
          <ol className="stepper" aria-label={t("Các bước sửa mẫu .DAT")}>
            {STEPS.map((s) => (
              <li key={s.n} className={s.n < step ? "done" : undefined} aria-current={s.n === step ? "step" : undefined}>
                <button type="button" onClick={() => setStep(s.n)} title={t(s.sub)} style={{ all: "unset", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                  <span className="n">{s.n < step ? "✓" : s.n}</span>{t(s.t)}
                </button>
              </li>
            ))}
          </ol>

          <div className={"dat-grid" + (step === 3 ? " dat-wide" : "")} style={{ marginBottom: 16 }}>
            <div className="panel dat-ver">
              <h2>{t("Bản vẽ")}</h2>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {rec.thumb && <img src={rec.thumb} alt={t("Ảnh bản vẽ {name}", { name: rec.name })} style={{ maxWidth: "100%", imageRendering: "pixelated", border: "1px solid var(--line)" }} />}
              <small className="muted" style={{ display: "block" }}>{t("Ảnh dựng từ mã mũi của bản đang mới nhất.")}</small>
              <div className="field" style={{ marginTop: 12 }}>
                <label htmlFor="datVer">{t("Bản đang làm")}</label>
                <select id="datVer" className="input" value={version} onChange={(e) => setVersion(Number(e.target.value))}>
                  <option value={0}>{t("Bản gốc: {name}", { name: info.filename || "source.DAT" })}</option>
                  {info.versions.map((v, i) => (
                    <option key={v.file} value={i + 1}>{t("Bản {n}: {label}", { n: i + 1, label: datText(v.label, lang) || v.file.split("/").pop() || "" })}</option>
                  ))}
                </select>
                <small>{t("Mọi việc dựa trên bản đang làm; kết quả lưu thành bản mới, không ghi đè bản nào.")}</small>
              </div>
            </div>

            <div className="panel">
              <h2>{t(cur.t)} <small className="muted" style={{ fontWeight: 400 }}>· {t(cur.sub)}</small></h2>

              {step === 1 && <>
                <div className="seg" role="tablist" aria-label={t("Sửa .DAT")} style={{ marginBottom: 12 }}>
                  {([["text", "Ghi chữ bo cổ"], ["cut", "Cắt họa tiết"]] as const).map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{t(label)}</button>
                  ))}
                </div>
                {tab === "text" && (file ? <DatTextPanel key={fileKey} file={file} fileLabel={version === 0 ? t("bản gốc") : t("bản {n}", { n: version })} gauge={rec.gauge} project={rec.id} onSave={saveVersion} /> : fileWait)}
                {tab === "cut" && (
                  <div>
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
                <div className="block warn" role="note" style={{ marginTop: 12 }}>
                  <Icon n="alert" />
                  <span>{t("Đổi màu theo cò chưa làm: file .DAT chỉ ghi mã mũi và số cò, không ghi màu sợi, nên cần chốt màu sợi lưu ở đâu (phiếu thông số hay bảng màu của file).")}</span>
                </div>
              </>}

              {step === 2 && <>
                <div className="seg" role="tablist" aria-label={t("Khổ và nhảy size")} style={{ marginBottom: 12 }}>
                  {([["resize", "Chỉnh kích thước"], ["grade", "Nhảy size"]] as const).map(([k, label]) => (
                    <button key={k} type="button" role="tab" aria-selected={sizeTab === k} onClick={() => setSizeTab(k)}>{t(label)}</button>
                  ))}
                </div>
                {sizeTab === "resize" && <DatResizePanel rec={rec} version={version} mode="resize" onSaved={afterResize} />}
                {sizeTab === "grade" && <DatResizePanel rec={rec} version={version} mode="grade" onSaved={afterGrade} />}
              </>}

              {step === 3 && <DatStitchPanel rec={rec} version={version} onSaved={afterResize} />}

              {step > 3 && hasDraft(rec.id, version) && (
                <div className="block warn" role="note" style={{ marginBottom: 12 }}>
                  <Icon n="alert" /><span>{t("Bước Cách dệt còn mũi sửa chưa lưu: chưa có trong bản đang làm.")}</span>
                  <button type="button" className="btn sm" onClick={() => setStep(3)}>{t("Mở Cách dệt")}</button>
                </div>
              )}

              {step === 4 && <>
                <h3 style={{ marginTop: 0 }}>{t("Cỡ từng mảnh")}</h3>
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
                {file ? <DatCheckList file={file} gauge={rec.gauge} project={rec.id} /> : fileWait}
              </>}

              {step === 5 && <>
                <ul className="dat-pieces">
                  <li className="row" style={{ justifyContent: "space-between", gap: 6 }}>
                    <span>{t("Bản gốc")} · {fmtDate(rec.created, loc)}</span>
                    <button className="btn sm" onClick={() => download(0)}><Icon n="down" />{t("Tải")}</button>
                  </li>
                  {info.versions.map((v, i) => (
                    <li className="row" key={v.file} style={{ justifyContent: "space-between", gap: 6 }}>
                      <span>{t("Bản {n}", { n: i + 1 })}{v.label ? ` · ${datText(v.label, lang)}` : ""} · {fmtDate(v.created, loc)}</span>
                      <button className="btn sm" onClick={() => download(i + 1)}><Icon n="down" />{t("Tải")}</button>
                    </li>
                  ))}
                </ul>
                <div className="row" style={{ gap: 8, marginTop: 12 }}>
                  <button type="button" className="btn primary" onClick={splitPieces} disabled={!file || splitting}>
                    {splitting ? <><span className="spin" aria-hidden="true" />{t("Đang tách từng mảnh…")}</> : <><Icon n="down" />{t("Tải bản đang làm, mỗi mảnh một file (.zip)")}</>}
                  </button>
                </div>
                <small className="muted" style={{ display: "block", marginTop: 6 }}>{t("Máy không đọc file chứa nhiều mảnh. File .zip kèm ảnh tổng và bảng kê từng mảnh.")}</small>
                <div className="block warn" role="note" style={{ marginTop: 12 }}>
                  <Icon n="alert" />
                  <span>{t("Bản mới chưa dệt kiểm chứng: dệt thử một mảnh trước khi chạy hàng.")}</span>
                </div>
              </>}
            </div>
          </div>

          <div className="row dat-stepnav" style={{ justifyContent: "space-between", gap: 8 }}>
            {prev ? <button type="button" className="btn" onClick={() => setStep(prev.n)}>← {t(prev.t)}</button> : <span />}
            {next && <button type="button" className="btn primary" onClick={() => setStep(next.n)}>{t("Tiếp: {s}", { s: t(next.t) })} →</button>}
          </div>
        </>
      )}
    </section>
  );
}
