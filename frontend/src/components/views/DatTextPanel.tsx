"use client";

/* Ghi chữ vào bản vẽ .DAT của một mẫu .DAT trong Thư viện (P4, UI-008). Chuyển từ Xuất xưởng sang Thư viện 21/12:
   file lấy từ kho (bản gốc hoặc bản đã lưu), kết quả lưu thành bản mới của mẫu, không ghi đè. */
import InfoTip from "../InfoTip";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import Icon from "../Icon";
import SignBox from "../SignBox";
import { useApp } from "../store";
import { datInspect, datSplit, datWriteText, decodeBase64ToBytes, errorText, type DatInspectResult, type DatTextResult, type SignIn } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { datCheckGate, datCheckLabel, sortFindings } from "@/lib/knit/datCheck";
import { mustSign, signOf, type SignText } from "@/lib/knit/sign";
import type { GaugeId } from "@/lib/knit/types";

function parseOptionalInt(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

const MAX_TEXT = 40;

/** `file`: bản vẽ đang chọn trong mẫu; `gauge`: cỡ kim của mẫu, để kiểm file vừa ghi (P5);
    `onSave`: lưu kết quả thành bản mới (trả lỗi thì hiện ở panel). Có lỗi đỏ thì khóa tải và lưu (UI-009). */
export default function DatTextPanel({ file, fileLabel, gauge, project, onSave }: { file: File; fileLabel: string; gauge?: GaugeId; project: string; onSave: (bytes: Uint8Array<ArrayBuffer>, label: string, sign?: SignIn) => Promise<void> }) {
  const app = useApp();
  const { t, lang } = useLang();
  const [inspecting, setInspecting] = useState(true);
  const [inspect, setInspect] = useState<DatInspectResult | null>(null);
  const [text, setText] = useState("");
  const [piece, setPiece] = useState("");
  const [x, setX] = useState("");
  const [y, setY] = useState("");
  const [ink, setInk] = useState("");
  const [strokeX, setStrokeX] = useState("2");
  const [strokeY, setStrokeY] = useState("3");
  const [spacing, setSpacing] = useState("1");
  const [panel, setPanel] = useState(false);
  const [rotate180, setRotate180] = useState(false);
  const [allowStructureChange, setAllowStructureChange] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [result, setResult] = useState<DatTextResult | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [splitting, setSplitting] = useState(false);
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const inspectReqRef = useRef(0);
  const writeReqRef = useRef(0);

  const downloadData = useMemo(() => {
    if (!result?.dat_base64) return null;
    const bytes = decodeBase64ToBytes(result.dat_base64);
    const url = URL.createObjectURL(new Blob([bytes], { type: "application/octet-stream" }));
    return { url, size: bytes.byteLength };
  }, [result]);

  useEffect(() => {
    return () => { if (downloadData?.url) URL.revokeObjectURL(downloadData.url); };
  }, [downloadData]);

  /* Đọc cấu trúc bản vẽ. Đổi bản (gốc hoặc bản đã lưu) thì nơi gọi đổi `key` để panel dựng lại từ đầu. */
  useEffect(() => {
    inspectReqRef.current += 1;
    const reqId = inspectReqRef.current;
    datInspect(file)
      .then((info) => {
        if (inspectReqRef.current !== reqId) return;
        setInspect(info);
        if (info.pieces.length === 1) setPiece(String(info.pieces[0].index));
      })
      .catch((ex) => { if (inspectReqRef.current === reqId) setErr(datText(errorText(ex, t, t("Không đọc được file .DAT")), lang)); })
      .finally(() => { if (inspectReqRef.current === reqId) setInspecting(false); });
  }, [file, t, lang]);

  const resetAll = () => {
    writeReqRef.current += 1;
    setText("");
    setPiece("");
    setX("");
    setY("");
    setInk("");
    setStrokeX("2");
    setStrokeY("3");
    setSpacing("1");
    setPanel(false);
    setRotate180(false);
    setAllowStructureChange(false);
    setBusy(false);
    setErr("");
    setResult(null);
    setSaved(false);
  };

  /* AG-085: hỏi lại trước khi xóa file .DAT vừa ghi xong. */
  const askReset = () => {
    if (busy) return;
    if (result && !window.confirm(t("Bỏ file .DAT vừa ghi và nhập lại từ đầu?"))) return;
    resetAll();
  };

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    writeReqRef.current += 1;
    const reqId = writeReqRef.current;
    setErr("");
    setBusy(true);
    try {
      const res = await datWriteText(file, {
        text,
        piece: parseOptionalInt(piece),
        x: parseOptionalInt(x),
        y: parseOptionalInt(y),
        ink: parseOptionalInt(ink),
        stroke_x: parseOptionalInt(strokeX) ?? undefined,
        stroke_y: parseOptionalInt(strokeY) ?? undefined,
        spacing: parseOptionalInt(spacing) ?? undefined,
        rotate180,
        panel,
        allow_structure_change: allowStructureChange,
        gauge,
        project,
      });
      if (writeReqRef.current !== reqId) return;
      setResult(res);
      setSaved(false);
      app.toast(t("Đã ghi chữ vào .DAT xong"));
    } catch (ex) {
      if (writeReqRef.current !== reqId) return;
      setErr(datText(errorText(ex, t, t("Không ghi được chữ vào file .DAT")), lang));
    } finally {
      if (writeReqRef.current === reqId) setBusy(false);
    }
  };

  /* Máy không đọc file nhiều mảnh: tải mỗi mảnh một file (.zip) của bản đang làm (PR #252). */
  const onSplit = async () => {
    if (splitting) return;
    const reqId = inspectReqRef.current;
    setErr("");
    setSplitting(true);
    try {
      const { blob, name } = await datSplit(file, gauge);
      if (inspectReqRef.current !== reqId) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
      app.toast(t("Đã tách xong, mỗi mảnh một file .DAT"));
    } catch (ex) {
      if (inspectReqRef.current === reqId) setErr(datText(errorText(ex, t, t("Không tách được file .DAT")), lang));
    } finally {
      setSplitting(false);
    }
  };

  const unsigned = mustSign(result?.report.check?.findings, sign);
  const save = async () => {
    if (!result || saving || saved || datCheckGate(result.report.check).blocked || unsigned) return;
    setSaving(true);
    setErr("");
    try {
      await onSave(decodeBase64ToBytes(result.dat_base64), t("Ghi chữ “{text}”", { text: result.report.text }), signOf(result.report.check?.findings, sign));
      setSaved(true);
    } catch (ex) {
      setErr(datText(errorText(ex, t, t("Không lưu được bản mới vào kho")), lang));
    } finally {
      setSaving(false);
    }
  };

  const selectedPieceIdx = parseOptionalInt(piece);
  const activePiece = inspect?.pieces.find((p) => p.index === selectedPieceIdx) ?? (inspect?.pieces.length === 1 ? inspect.pieces[0] : null);
  const partialXY = (x.trim() !== "") !== (y.trim() !== "");
  const offline = app.online === false;
  const textLen = Array.from(text.trim().normalize("NFC")).length;
  const codeEntries = activePiece ? Object.entries(activePiece.codes).slice(0, 6) : [];
  const rep = result?.report;
  const diffEntries = rep ? Object.entries(rep.diff.code_changes) : [];
  const intact = rep ? rep.diff.same_size && rep.diff.header_same && rep.diff.palette_same && rep.diff.wrapper_same : false;
  const check = rep?.check;
  const gate = datCheckGate(check);
  const notRun = check ? Object.entries(check.not_run) : [];

  return (
    <div className="dat-wrap">
      <div className="panel dat-banner">
        <span className="pill warn">{t("Thử nghiệm, chưa dệt kiểm chứng")}</span>
        <InfoTip text={t("Chỉ đổi các ô nét chữ theo mã mũi có sẵn trong bản vẽ; giữ nguyên header, palette và Option Line.")} />
      </div>
      {offline && (
        <div className="block err" role="alert">
          <Icon n="alert" />
          <span>{t("Chưa kết nối máy chủ KnitAI nên chưa đọc và ghi được file .DAT. Mở lại KnitAI Studio trên máy này rồi bấm Thử lại ở thanh trên cùng.")}</span>
        </div>
      )}

      <div className="dat-grid">
        <div className="panel">
          <h2>{t("1. Thông số chữ")}</h2>
          <div className="row" style={{ gap: 6 }}>
            <span className="chip">{t("Bản vẽ: {name}", { name: fileLabel })}</span>
            <span className="chip mono">{Math.max(1, Math.round(file.size / 1024))} KB</span>
          </div>

          {inspecting && (
            <div className="dat-busy" role="status" aria-live="polite" style={{ marginTop: 12 }}>
              <span className="spin" aria-hidden="true" />
              <span>{t("Đang đọc cấu trúc file .DAT…")}</span>
            </div>
          )}

          {inspect && (
            <div className="dat-inspect">
              <div className="row" style={{ gap: 6 }}>
                <span className="chip mono">{t("Kích thước: {w} × {h}", { w: inspect.width, h: inspect.height })}</span>
                <span className="chip">{inspect.compressed ? t("File có nén") : t("Không nén")}</span>
                <span className="chip">{t("Số mảnh: {n}", { n: inspect.pieces.length })}</span>
              </div>
              {inspect.pieces.length === 0 ? (
                <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>{t("Không tìm thấy mảnh nào trong file .DAT.")}</p>
              ) : (
                <ul className="dat-pieces">
                  {inspect.pieces.map((p) => (
                    <li key={p.index}>
                      <div className="row" style={{ gap: 6 }}>
                        <b>{t("Mảnh {index}: {w} × {h} (x={x}, y={y})", { index: p.index, w: p.width, h: p.height, x: p.x, y: p.y })}</b>
                        {p.option_line && <span className="chip">{t("Có cột Option Line")}</span>}
                      </div>
                      <small className="muted mono">{t("Mã trên mảnh: ")}{Object.entries(p.codes).slice(0, 6).map(([c, n]) => `${c} (${n})`).join(", ")}</small>
                    </li>
                  ))}
                </ul>
              )}
              {inspect.pieces.length > 1 && (
                <div style={{ marginTop: 10 }}>
                  <button type="button" className="btn" onClick={onSplit} disabled={splitting}>
                    {splitting ? <><span className="spin" />{t("Đang tách từng mảnh…")}</> : <><Icon n="down" />{t("Tải mỗi mảnh một file (.zip)")}</>}
                  </button>
                  <p className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>{t("Máy không đọc được file chứa nhiều mảnh. File lớn mất khoảng nửa phút đến một phút.")}</p>
                </div>
              )}
            </div>
          )}

          <form noValidate className="dat-form" onSubmit={onSubmit}>
            <div className="field">
              <label htmlFor="datText">{t("Nội dung chữ")}</label>
              <input id="datText" className="input" type="text" autoComplete="off" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("VD: KIM 12G")} aria-describedby="datTextCount" />
              <small id="datTextCount">
                <span className={"mono" + (textLen > MAX_TEXT ? " bad" : "")}>{textLen}/{MAX_TEXT}</span>{" · "}
                {t("Tối đa 40 ký tự theo bộ chữ 12G (dấu tiếng Việt và chữ in hoa/thường theo bảng nét).")}
              </small>
            </div>

            <div className="dat-row2">
              <div className="field">
                <label htmlFor="datPiece">{t("Mảnh")}</label>
                {inspect && inspect.pieces.length > 1 ? (
                  <select id="datPiece" className="input" value={piece} onChange={(e) => setPiece(e.target.value)}>
                    <option value="">{t("Tự chọn theo x, y hoặc chọn mảnh")}</option>
                    {inspect.pieces.map((p) => (
                      <option key={p.index} value={String(p.index)}>
                        {t("Mảnh {index}: {w} × {h} (x={x}, y={y})", { index: p.index, w: p.width, h: p.height, x: p.x, y: p.y })}
                      </option>
                    ))}
                  </select>
                ) : inspect && inspect.pieces.length === 1 ? (
                  <input
                    id="datPiece"
                    className="input"
                    type="text"
                    readOnly
                    value={t("Mảnh {index} ({w}×{h})", { index: inspect.pieces[0].index, w: inspect.pieces[0].width, h: inspect.pieces[0].height })}
                  />
                ) : (
                  <input id="datPiece" className="input" type="number" min={1} value={piece} onChange={(e) => setPiece(e.target.value)} placeholder={t("Tự chọn")} title={t("Tự chọn (nếu chỉ có 1 mảnh)")} />
                )}
                {inspect && inspect.pieces.length > 1 && !piece.trim() && (x.trim() === "" || y.trim() === "") && (
                  <small>{t("File có {n} mảnh: hãy chọn 1 mảnh hoặc nhập đủ cả x và y.", { n: inspect.pieces.length })}</small>
                )}
              </div>

              <div className="field">
                <label htmlFor="datInk">{t("Mã mũi chữ")}</label>
                <input id="datInk" className="input" type="number" value={ink} onChange={(e) => setInk(e.target.value)} placeholder={t("Tự chọn")} />
                <small>{codeEntries.length ? t("Mã trên mảnh: ") + codeEntries.map(([c]) => c).join(", ") : t("Bỏ trống để tự chọn mã mũi trên mảnh.")}</small>
              </div>
            </div>

            <div className="dat-row2">
              <div className="field">
                <label htmlFor="datX">{t("Tọa độ x (kim từ trái)")}</label>
                <input id="datX" className="input" type="number" value={x} onChange={(e) => setX(e.target.value)} placeholder={t("Tự động")} />
              </div>
              <div className="field">
                <label htmlFor="datY">{t("Tọa độ y (hàng từ trên)")}</label>
                <input id="datY" className="input" type="number" value={y} onChange={(e) => setY(e.target.value)} placeholder={t("Tự động")} />
              </div>
            </div>
            <small className="muted" style={{ marginTop: -8 }}>
              {partialXY ? t("Cần nhập đủ cả x và y, hoặc bỏ trống cả hai.") : t("Để trống cả x và y để tự chọn vị trí; nếu nhập thì nhập đủ cả hai.")}
            </small>

            <div className="dat-row3">
              <div className="field">
                <label htmlFor="datStrokeX">{t("Độ rộng nét (kim)")}</label>
                <input id="datStrokeX" className="input" type="number" min={2} max={6} value={strokeX} onChange={(e) => setStrokeX(e.target.value)} />
                <small>2–6</small>
              </div>
              <div className="field">
                <label htmlFor="datStrokeY">{t("Độ cao nét (hàng)")}</label>
                <input id="datStrokeY" className="input" type="number" min={2} max={6} value={strokeY} onChange={(e) => setStrokeY(e.target.value)} />
                <small>2–6</small>
              </div>
              <div className="field">
                <label htmlFor="datSpacing">{t("Khoảng cách chữ (kim)")}</label>
                <input id="datSpacing" className="input" type="number" min={0} max={4} value={spacing} onChange={(e) => setSpacing(e.target.value)} />
                <small>0–4</small>
              </div>
            </div>

            <div className="dat-checks">
              <label className="dat-chk">
                <input type="checkbox" checked={panel} onChange={(e) => setPanel(e.target.checked)} />
                <span>{t("Làm nền phẳng quanh chữ (nền gân mã 1 và 2)")}</span>
              </label>
              <label className="dat-chk">
                <input type="checkbox" checked={rotate180} onChange={(e) => setRotate180(e.target.checked)} />
                <span>{t("Quay ngược chữ 180° (bo cổ gập đôi)")}</span>
              </label>
              <label className="dat-chk">
                <input type="checkbox" checked={allowStructureChange} onChange={(e) => setAllowStructureChange(e.target.checked)} />
                <span>{t("Cho phép đổi cấu trúc mũi (ngoài cặp 1 / 2)")}</span>
              </label>
              <small className="muted">{t("Mặc định tắt để chỉ đổi giữa mũi trước/sau (1 và 2).")}</small>
              {allowStructureChange && (
                <div className="block warn" role="note">
                  <Icon n="alert" />
                  <span>{t("Cảnh báo: bật tùy chọn này cho phép dùng cặp mã khác 1 / 2 làm đổi kiểu dệt ở vùng chữ; thợ máy phải mở kiểm kỹ trong KnitPaint trước khi dệt.")}</span>
                </div>
              )}
            </div>

            {err && (
              <div className="block err" role="alert">
                <Icon n="alert" />
                <span>{err}</span>
              </div>
            )}

            <div className="row">
              <button type="submit" className="btn primary" disabled={busy || offline || inspecting}>
                {busy ? <><span className="spin" aria-hidden="true" />{t("Đang xử lý…")}</> : <><Icon n="pen" />{t("Ghi chữ vào .DAT")}</>}
              </button>
              <button type="button" className="btn" disabled={busy || (!result && !err && !text.trim())} onClick={askReset}>{t("Đặt lại")}</button>
            </div>
          </form>
        </div>

        <div className="panel">
          <h2>{t("2. Xem trước Trước / Sau, lưu vào kho")}</h2>
          {busy ? (
            <div className="dat-busy" role="status" aria-live="polite">
              <span className="spin" aria-hidden="true" />
              <div>
                <b>{t("Đang ghi chữ vào file .DAT…")}</b>
                <small className="muted" style={{ display: "block" }}>{t("Bản vẽ lớn có thể mất khoảng 15–20 giây để tạo xong và dựng ảnh xem trước.")}</small>
              </div>
            </div>
          ) : !result || !rep || !downloadData ? (
            <div className="dat-empty">
              <p className="muted">{t("Nhập chữ bên trái rồi bấm “Ghi chữ vào .DAT” để xem trước. Bản ghi xong lưu thành bản mới của mẫu, file gốc giữ nguyên.")}</p>
            </div>
          ) : (
            <div className="dat-result">
              <div className="dat-dlbar">
                <button type="button" className="btn primary" onClick={save} disabled={saving || saved || offline || gate.blocked || unsigned} aria-describedby={gate.blocked ? "datCheckBlock" : undefined}>
                  {saving ? <><span className="spin" aria-hidden="true" />{t("Đang lưu…")}</> : saved ? <><Icon n="check" />{t("Đã lưu vào kho")}</> : <><Icon n="save" />{t("Lưu thành bản mới trong kho")}</>}
                </button>
                {gate.blocked || unsigned ? (
                  <button type="button" className="btn" disabled aria-describedby={gate.blocked ? "datCheckBlock" : undefined}>
                    <Icon n="down" />
                    {t("Tải {name}", { name: result.filename })}
                  </button>
                ) : (
                  <a className="btn" href={downloadData.url} download={result.filename}>
                    <Icon n="down" />
                    {t("Tải {name}", { name: result.filename })}
                  </a>
                )}
                <span className="chip mono">{Math.max(1, Math.round(downloadData.size / 1024))} KB</span>
                {(result.pieces_left_out ?? 0) > 0 && (
                  <span className="chip">{t("Chỉ chứa mảnh {index}, bỏ {n} mảnh khác", { index: rep.piece.index, n: result.pieces_left_out ?? 0 })}</span>
                )}
                {gate.blocked && check && (
                  <div className="block err" id="datCheckBlock" role="alert">
                    <Icon n="alert" />
                    <span>{t("Còn {n} lỗi đỏ khi kiểm trước khi lên máy, chưa tải và lưu được. Sửa trong KnitPaint hoặc ghi chữ ở chỗ khác.", { n: check.errors })}</span>
                  </div>
                )}
                {rep.diff.outside !== 0 && (
                  <div className="block warn dat-outside-warn" role="alert">
                    <Icon n="alert" />
                    <span>{t("Cảnh báo: có {n} ô đổi ngoài vùng chữ! Hãy kiểm tra kỹ trước khi đưa ra máy.", { n: rep.diff.outside })}</span>
                  </div>
                )}
              </div>

              {check && !gate.blocked && <SignBox groups={[{ findings: check.findings }]} value={sign} onChange={setSign} disabled={saving || saved} />}

              <div className="dat-previews">
                <figure className="dat-fig">
                  <figcaption>{t("Trước (file gốc)")}</figcaption>
                  <div className="dat-imgwrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={result.before_png} alt={t("Ảnh vùng chữ trước khi ghi")} />
                  </div>
                </figure>
                <figure className="dat-fig">
                  <figcaption>{t("Sau (đã ghi chữ)")}</figcaption>
                  <div className="dat-imgwrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={result.after_png} alt={t("Ảnh vùng chữ sau khi ghi")} />
                  </div>
                </figure>
              </div>

              <div className="dat-warns-box" aria-live="polite">
                <h3>{t("Kiểm trước khi lên máy")}</h3>
                {!check ? (
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t("Chưa kiểm: máy chủ chưa trả kết quả kiểm, hãy cập nhật máy chủ KnitAI.")}</p>
                ) : (
                  <>
                    <div className="row" style={{ gap: 6, marginBottom: 8 }}>
                      <span className={"pill " + (check.errors ? "err" : "ok")}>{t("{n} lỗi đỏ", { n: check.errors })}</span>
                      <span className={"pill " + (check.warnings ? "warn" : "ok")}>{t("{n} cảnh báo vàng", { n: check.warnings })}</span>
                    </div>
                    {check.findings.length > 0 ? (
                      <ul className="dat-warns">
                        {sortFindings(check.findings).map((f, idx) => (
                          <li key={idx}>
                            <b>{f.level === "error" ? t("Đỏ") : f.level === "warning" ? t("Vàng") : t("Tin")}</b>
                            {" · "}{t(datCheckLabel(f.check))}{f.piece != null ? " · " + t("mảnh {n}", { n: f.piece }) : ""}: {datText(f.message, lang)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t("Không có lỗi hay cảnh báo nào.")}</p>
                    )}
                    {notRun.map(([c, why]) => (
                      <p key={c} className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>{t("Chưa kiểm: {what} ({why})", { what: t(datCheckLabel(c)), why: datText(why, lang) })}</p>
                    ))}
                  </>
                )}
              </div>

              <div className="dat-warns-box">
                <h3>{t("Cảnh báo từ phần mềm ({n})", { n: rep.warnings.length })}</h3>
                {rep.warnings.length > 0 ? (
                  <ul className="dat-warns">
                    {rep.warnings.map((w, idx) => (
                      <li key={idx}>{datText(w, lang)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t("Không có cảnh báo từ phần mềm.")}</p>
                )}
              </div>

              <div className="dat-report">
                <h3>{t("Báo cáo so ô")}</h3>
                <dl className="dat-metrics">
                  <dt>{t("Số ô đã đổi")}</dt><dd className="mono">{rep.diff.changed}</dd>
                  <dt>{t("Ngoài vùng chữ")}</dt><dd className={"mono " + (rep.diff.outside !== 0 ? "bad" : "good")}>{rep.diff.outside}</dd>
                  <dt>{t("Mảnh")}</dt><dd className="mono">#{rep.piece.index} · {rep.piece.width} × {rep.piece.height}</dd>
                  <dt>{t("Vùng chữ")}</dt><dd className="mono">x={rep.text_box.x}, y={rep.text_box.y} · {rep.text_box.width} × {rep.text_box.height}</dd>
                  <dt>{t("Vùng đã xử lý")}</dt><dd className="mono">x={rep.region.x}, y={rep.region.y} · {rep.region.width} × {rep.region.height}</dd>
                  <dt>{t("Mã chữ / nền")}</dt><dd className="mono">{rep.ink_code} / [{rep.background_codes.join(", ")}]</dd>
                  <dt>{t("Tương phản / số ô nét")}</dt><dd className="mono">{Math.round(rep.contrast * 100)}% · {rep.letter_cells}</dd>
                  <dt>{t("Chi tiết đổi mã")}</dt><dd className="mono">{diffEntries.length ? diffEntries.map(([k, v]) => `${k}: ${v}`).join(", ") : "–"}</dd>
                  <dt>{t("Cấu trúc file gốc")}</dt><dd>{intact ? t("Giữ nguyên kích thước, phần đầu file và bảng màu") : t("Có sai khác cấu trúc ngoài vùng chữ")}</dd>
                </dl>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

