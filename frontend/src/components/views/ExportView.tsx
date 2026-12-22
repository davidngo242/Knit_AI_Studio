"use client";

import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import Icon from "../Icon";
import { freshWz, go, hhmm, useApp, vn } from "../store";
import { datInspect, datSplit, datWriteText, decodeBase64ToBytes, errorText, exportPackage, type DatInspectResult, type DatTextResult } from "@/lib/api";
import { AUTO_TUCK_LABEL, BMP_INDEX_OFFSET, MACHINES, pieceOf } from "@/lib/knit/constants";
import { autoTuck, computeGrid, hex2 } from "@/lib/knit/engine";
import { simTo } from "@/lib/knit/render";
import { saveDoc } from "@/lib/knit/docio";
import { checkGrid } from "@/lib/knit/checks";
import { originText, useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";

const LBL = { ok: "Đạt", warn: "Xem lại", err: "Lỗi chặn xuất", info: "Cần xác minh" } as const; // dịch khi hiển thị
const clean = (s: string, n: number) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, n);
/** Tên file theo quy ước xưởng: <cỡ kim>-<mã bài>-<Tên bài>, ví dụ 12G-A1-TAYTREN (khớp backend export_basename). */
const baseName = (gauge: string, code: string, name: string) => [clean(gauge, 4), clean(code, 20), clean(name, 40)].filter(Boolean).join("-") || "KNITAI";
/** Cho phép xuống dòng tại dấu gạch ngang/gạch dưới thay vì gãy giữa chữ. */
const breakFileName = (s: string) => s.split(/([-_])/).map((p, i) => (p === "-" || p === "_" ? <span key={i}>{p}<wbr /></span> : p));

type ExportDoc = NonNullable<ReturnType<typeof useApp>["doc"]>;
type ExportGrid = NonNullable<ReturnType<typeof computeGrid>>;

export default function ExportView() {
  const app = useApp();
  const { t } = useLang();
  const [tab, setTab] = useState<"pack" | "collar">("pack");
  const doc = app.doc;
  const g = useMemo(() => (doc ? computeGrid(doc.P, doc.set, doc.edits, doc.sedits) : null), [doc]);

  const subtitle = tab === "collar"
    ? t("Ghi chữ trực tiếp vào file .DAT có sẵn trên máy 12G.")
    : doc && g
      ? <>{doc.P.name} · {doc.P.gauge} · {t("{w} kim × {h} hàng", { w: doc.P.W, h: doc.P.H })}{app.dirty ? " · " + t("có thay đổi chưa lưu (sẽ lưu khi tạo gói)") : ""}</>
      : t("Kiểm tra mẫu Studio trước khi xuất hoặc ghi chữ trực tiếp vào file .DAT có sẵn.");

  return (
    <section className="view page">
      <header className="ph">
        <div>
          <h1 tabIndex={-1}>{t("Xuất xưởng")}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="ph-act">
          <div className="seg" role="tablist" aria-label={t("Chế độ xuất xưởng")}>
            <button type="button" role="tab" aria-selected={tab === "pack"} onClick={() => setTab("pack")}>{t("Gói xuất từ Studio")}</button>
            <button type="button" role="tab" aria-selected={tab === "collar"} onClick={() => setTab("collar")}>{t("Ghi chữ vào bo cổ")}</button>
          </div>
          {doc && <a className="btn" href="#studio"><Icon n="back" />{t("Về Studio")}</a>}
        </div>
      </header>
      {tab === "collar" ? (
        <CollarTextPanel />
      ) : !doc || !g ? (
        <div className="empty">
          <span className="ring"><Icon n="down" /></span>
          <h2 tabIndex={-1} style={{ fontSize: 19 }}>{t("Chưa có mẫu để xuất")}</h2>
          <p>{t("Mở một mẫu trong Studio trước, rồi quay lại đây để kiểm tra và tải gói cho thợ máy.")}</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <a className="btn" href="#thu-vien">{t("Mở từ thư viện")}</a>
            <button className="btn primary" onClick={() => { app.setWz(() => freshWz()); go("tao-moi/1"); }}>{t("Tạo mẫu mới")}</button>
            <button type="button" className="btn" onClick={() => setTab("collar")}>{t("Ghi chữ vào bo cổ")}</button>
          </div>
        </div>
      ) : (
        <StudioExportPanel doc={doc} g={g} />
      )}
    </section>
  );
}

function StudioExportPanel({ doc, g }: { doc: ExportDoc; g: ExportGrid }) {
  const app = useApp();
  const { t, lang } = useLang();
  const num = (n: number | string) => (lang === "en" ? String(n) : vn(n)); // dấu thập phân theo ngôn ngữ (AG-088)
  const [machine, setMachine] = useState<string>(MACHINES[0].id);
  const [yarnType, setYarnType] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ name: string; size: number; url: string } | null>(null);
  const [err, setErr] = useState("");
  const P = doc.P, G = app.gauges[P.gauge];
  // Bản tiếng Việt gửi kèm phiếu cho thợ máy; bản theo ngôn ngữ đang chọn để hiển thị
  const rawVi = checkGrid(P, g, doc.set, G, false, 0);
  const keep = rawVi.map((c) => c.t !== "Hình mảnh");
  const L = checkGrid(P, g, doc.set, G, false, 0, t).filter((_, i) => keep[i]);
  const warnsVi = rawVi.filter((_, i) => keep[i]).filter((c) => c.l === "warn" || c.l === "info");
  const blockN = L.filter((c) => c.l === "err").length;
  const block = blockN > 0;
  const warns = L.filter((c) => c.l === "warn" || c.l === "info");
  const nm = baseName(P.gauge, code, P.name);

  const fixTuck = () => {
    const add = autoTuck(P, doc.set, doc.edits, doc.sedits);
    app.updateDoc({ ...doc, sedits: [...doc.sedits, ...add] });
    app.toast(add.length ? t("Engine đã chèn {n} mũi bắt sợi, danh sách đã cập nhật", { n: add.length }) : t("Không chèn được thêm mũi bắt sợi"));
  };
  const setYarn = (i: number, v: string) => {
    const y = doc.yarn.slice(); y[i] = v.slice(0, 40);
    app.updateDoc({ ...doc, yarn: y });
  };

  const build = async () => {
    setErr(""); setBusy(true);
    try {
      if (!app.online) throw new Error(t("Chưa kết nối máy chủ KnitAI. Gói cần máy chủ để ghi BMP và kiểm lại giới hạn máy."));
      const id = await saveDoc(doc, G); // lưu trước để thư viện có bản mới nhất
      const sim = document.createElement("canvas");
      simTo(sim, P, g, Math.min(1400, P.W * 6), doc.set.ratio);
      const k = g.k;
      const { blob, name } = await exportPackage({
        project_id: id, name: P.name, customer: P.customer, yarn_type: yarnType.trim(), code: code.trim(), piece: pieceOf(P.piece).n, gauge: P.gauge, machine,
        wcm: P.wcm, hcm: P.hcm, grid: g.m, palette: P.pal.slice(0, k), color_names: P.names.slice(0, k),
        yarn_codes: Array.from({ length: k }, (_, i) => doc.yarn[i] ?? ""), float_limit: doc.set.fl, float_count: g.list.length,
        warnings: warnsVi.map((w) => `${w.t}: ${w.d}`).slice(0, 20), origin: P.origin.slice(0, 300), mockup_png: sim.toDataURL("image/png"),
      });
      if (done) URL.revokeObjectURL(done.url);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      app.updateDoc({ ...doc, serverId: id, status: "Đã xuất" }, false);
      app.setDirty(false);
      const hm = hhmm(); app.setSavedAt(hm); app.setExportedAt(hm);
      setDone({ name, size: blob.size, url });
      app.toast(t("Gói đã sẵn sàng, đang tải về"));
    } catch (e) {
      setErr(errorText(e, t, t("Không tạo được gói")));
    } finally { setBusy(false); }
  };

  return (
    <div className="xgrid">
        <div className="panel"><h2>{t("Kiểm tra trước khi gửi thợ máy")}</h2>
          <p className="muted" style={{ margin: "-6px 0 12px", fontSize: 13 }}>{t("Xanh: đạt. Vàng: nên xem lại. Đỏ: phải sửa mới tải được. Danh sách do engine tính lại từ lưới.")}</p>
          <div className="chk">
            {L.map((c) => (
              <div key={c.t}>
                <span className={"pill " + c.l}>{t(LBL[c.l])}</span>
                <span><b>{c.t}</b><p>{c.d}</p></span>
                {(c.act === "apply" || c.act === "adj" || c.l === "err") && (
                  <span className="acts">
                    {c.act === "apply" && <button className="btn sm" onClick={fixTuck}>{t(AUTO_TUCK_LABEL)}</button>}
                    <a className="btn sm" href="#studio">{t("Mở trong Studio để sửa")}</a>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "grid", gap: 20 }}>
          <div className="panel">
            <h2>{t("Gói tải về")}</h2>
            <div className="dims" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div className="field"><label htmlFor="xMachine">{t("Máy / phần mềm nạp")}</label>
                <select className="input" id="xMachine" value={machine} onChange={(e) => setMachine(e.target.value)}>{MACHINES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}</select></div>
              <div className="field"><label htmlFor="xFmt">{t("Định dạng BMP")}</label><select className="input" id="xFmt" defaultValue="8"><option value="8">{t("8-bit (bảng màu)")}</option><option value="24" disabled>{t("24-bit · Đang phát triển")}</option></select></div>
            </div>
            <div className="field" style={{ marginTop: 14 }}><label htmlFor="xCode">{t("Mã bài (không bắt buộc, ghép vào tên file: 12G-A1-TAYTREN)")}</label>
              <input className="input" id="xCode" autoComplete="off" maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} /></div>
            <div className="field" style={{ marginTop: 10 }}><label htmlFor="xYarn">{t("Loại sợi (không bắt buộc, ghi lên phiếu)")}</label>
              <input className="input" id="xYarn" autoComplete="off" maxLength={80} value={yarnType} onChange={(e) => setYarnType(e.target.value)} /></div>
            <ul className="files" style={{ marginTop: 14 }}>
              <li><span title={`${nm}.bmp`}>{breakFileName(`${nm}.bmp`)}</span><span className="muted">{t("BMP 8-bit · {w}×{h} · ô ngoài mảnh = mã {k} (trắng)", { w: P.W, h: P.H, k: g.k + BMP_INDEX_OFFSET })}</span></li>
              <li><span title={`${nm}-mockup.png`}>{breakFileName(`${nm}-mockup.png`)}</span><span className="muted">{t("ảnh mô phỏng gửi khách")}</span></li>
              <li><span title={`${nm}-phieu-thong-so.pdf`}>{breakFileName(`${nm}-phieu-thong-so.pdf`)}</span><span className="muted">{t("phiếu thông số, in được")}</span></li>
              <li><span title={`${nm}-luoi.json`}>{breakFileName(`${nm}-luoi.json`)}</span><span className="muted">{t("lưới + bảng màu để nạp lại")}</span></li>
              <li className="off"><span title={`${nm}.dat`}>{breakFileName(`${nm}.dat`)}</span><span className="muted">{t("gói này chưa xuất .DAT thân áo; ghi chữ bo cổ vào .DAT có sẵn ở tab “Ghi chữ vào bo cổ”")}</span></li>
            </ul>
            <div style={{ marginTop: 12 }}>
              {block ? <div className="block err" id="xBlockMsg"><Icon n="alert" /><span>{t("Còn {n} lỗi chặn, sửa xong mới tải được", { n: blockN })}</span></div>
                : warns.length ? <div className="block warn"><Icon n="alert" /><span>{t("Tải được, nhưng còn mục vàng nên xem lại trước khi gửi thợ máy.")}</span></div>
                : <div className="block ok"><Icon n="check" /><span>{t("Mọi mục đạt. Sẵn sàng gửi thợ máy.")}</span></div>}
            </div>
            {err && <div className="block err" style={{ marginTop: 10 }} role="alert"><Icon n="alert" /><span>{err}</span></div>}
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn primary" onClick={build} disabled={block || busy} aria-describedby={block ? "xBlockMsg" : undefined}>{busy ? <><span className="spin" />{t("Đang tạo gói…")}</> : <><Icon n="down" />{done ? t("Tạo lại gói") : t("Tạo gói .zip")}</>}</button>
            </div>
            {done && (
              <div>
                <div className="block ok" style={{ marginTop: 14 }}><Icon n="check" /><span><b>{t("Đã tạo gói lúc {time}", { time: app.exportedAt ?? "" })}</b> {t("và lưu “{name}” vào thư viện (trạng thái Đã xuất).", { name: P.name })}</span></div>
                <ul className="files" style={{ marginTop: 10 }}>
                  <li><span title={done.name}>{breakFileName(done.name)}</span><a className="btn sm primary" href={done.url} download={done.name}>{t("Tải lại")} · {Math.max(1, Math.round(done.size / 1024))} KB</a></li>
                </ul>
                <div className="row" style={{ marginTop: 12 }}><a className="btn" href="#thu-vien">{t("Về thư viện")}</a><a className="btn" href="#studio">{t("Sửa tiếp")}</a></div>
              </div>
            )}
          </div>
          <div className="panel"><h2>{t("Phiếu thông số")}</h2>
            <div className="tw"><table><tbody>
              {([["Mẫu", P.name], ["Khách hàng", P.customer || "–"], ["Hình mảnh", `${t(pieceOf(P.piece).n)} · ${num(P.wcm)}×${num(P.hcm)} cm`], ["Máy / cỡ kim", `${t(MACHINES.find((m) => m.id === machine)?.label ?? "")} · ${P.gauge}`],
                ["Mật độ", t("~{a} kim/cm × {b} hàng/cm", { a: num(G.npc.toFixed(2)), b: num(G.rpc.toFixed(2)) }) + (G.pending ? " " + t("(tạm)") : "")], ["Lưới", t("{w} kim × {h} hàng", { w: P.W, h: P.H })], ["Float còn lại", t("{n} đoạn > {m} mũi", { n: g.list.length, m: doc.set.fl })], ["Nguồn", originText(P.origin, t)]] as [string, string][])
                .map(([k, v]) => <tr key={k}><th>{t(k)}</th><td>{v}</td></tr>)}
            </tbody></table></div>
            <div className="sec" style={{ marginTop: 16 }}>{t("Bảng màu sợi (gõ mã sợi của kho)")}</div>
            <div className="tw"><table><tbody>
              <tr><th>{t("Mã")}</th><th>{t("Màu")}</th><th>{t("Cò")}</th><th>{t("Mã sợi")}</th></tr>
              {P.pal.slice(0, g.k).map((c, i) => {
                const fg = hex2(c).reduce((a, b) => a + b, 0) > 400 ? "#14213a" : "#fff";
                return (
                  <tr key={i}><td className="mono">{i + BMP_INDEX_OFFSET}</td><td><span className="chip" style={{ background: c, color: fg, borderColor: "transparent" }}>{t(P.names[i])}</span></td><td className="mono">{i + 1}</td>
                    <td><input className="input yarn" value={doc.yarn[i] ?? ""} placeholder={t("VD: NV-10{i}", { i })} aria-label={t("Mã sợi cho màu {i}", { i: i + BMP_INDEX_OFFSET })} onChange={(e) => setYarn(i, e.target.value)} /></td></tr>
                );
              })}
            </tbody></table></div>
          </div>
        </div>
    </div>
  );
}

function parseOptionalInt(raw: string): number | null {
  const s = raw.trim();
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

const MAX_TEXT = 40;

function CollarTextPanel() {
  const app = useApp();
  const { t, lang } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [inspecting, setInspecting] = useState(false);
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
  const [splitting, setSplitting] = useState(false);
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

  const pickFile = async (f: File | null) => {
    inspectReqRef.current += 1;
    writeReqRef.current += 1;
    const reqId = inspectReqRef.current;
    setFile(f);
    setInspect(null);
    setResult(null);
    setErr("");
    setPiece("");
    setX("");
    setY("");
    setInk("");
    setBusy(false);
    if (!f) {
      setInspecting(false);
      return;
    }
    setInspecting(true);
    try {
      const info = await datInspect(f);
      if (inspectReqRef.current !== reqId) return;
      setInspect(info);
      if (info.pieces.length === 1) setPiece(String(info.pieces[0].index));
    } catch (ex) {
      if (inspectReqRef.current !== reqId) return;
      setErr(datText(errorText(ex, t, t("Không đọc được file .DAT")), lang));
    } finally {
      if (inspectReqRef.current === reqId) setInspecting(false);
    }
  };

  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files?.[0] ?? null;
    if (dropped) void pickFile(dropped);
  };

  const resetAll = () => {
    inspectReqRef.current += 1;
    writeReqRef.current += 1;
    setFile(null);
    setInspect(null);
    setInspecting(false);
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
  };

  /* AG-085: hỏi lại trước khi xóa file .DAT vừa ghi xong. */
  const askReset = () => {
    if (busy) return;
    if (result && !window.confirm(t("Bỏ file .DAT vừa ghi và nhập lại từ đầu?"))) return;
    resetAll();
  };

  const onSplit = async () => {
    if (!file || splitting) return;
    const reqId = inspectReqRef.current;
    setErr("");
    setSplitting(true);
    try {
      const { blob, name } = await datSplit(file);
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

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!file || busy) return;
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
      });
      if (writeReqRef.current !== reqId) return;
      setResult(res);
      app.toast(t("Đã ghi chữ vào .DAT xong"));
    } catch (ex) {
      if (writeReqRef.current !== reqId) return;
      setErr(datText(errorText(ex, t, t("Không ghi được chữ vào file .DAT")), lang));
    } finally {
      if (writeReqRef.current === reqId) setBusy(false);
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

  return (
    <div className="dat-wrap">
      <div className="panel dat-banner">
        <span className="pill warn">{t("Thử nghiệm, chưa dệt kiểm chứng")}</span>
        <span className="muted">{t("Chỉ đổi các ô nét chữ theo mã mũi có sẵn trong bản vẽ; giữ nguyên header, palette và Option Line.")}</span>
      </div>
      {offline && (
        <div className="block err" role="alert">
          <Icon n="alert" />
          <span>{t("Chưa kết nối máy chủ KnitAI nên chưa đọc và ghi được file .DAT. Bật backend rồi bấm Thử lại ở thanh trên cùng.")}</span>
        </div>
      )}

      <div className="dat-grid">
        <div className="panel">
          <h2>{t("1. Chọn file .DAT và thông số")}</h2>
          <label
            className={"drop dat-drop" + (dragOver ? " over" : "")}
            onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
          >
            <input
              type="file"
              accept=".dat,.DAT"
              onClick={(e) => { e.currentTarget.value = ""; }}
              onChange={(e) => void pickFile(e.currentTarget.files?.[0] ?? null)}
            />
            <Icon n="upload" />
            <b>{file ? t("Đã chọn: {name} ({kb} KB)", { name: file.name, kb: Math.max(1, Math.round(file.size / 1024)) }) : t("Chọn hoặc kéo thả file .DAT vào đây")}</b>
            <span>{t("Chấp nhận file KnitPaint .DAT (tối đa 8 MB).")}</span>
          </label>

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
              <button type="submit" className="btn primary" disabled={busy || !file || offline}>
                {busy ? <><span className="spin" aria-hidden="true" />{t("Đang xử lý…")}</> : <><Icon n="pen" />{t("Ghi chữ vào .DAT")}</>}
              </button>
              <button type="button" className="btn" disabled={busy || (!file && !result && !err && !text.trim())} onClick={askReset}>{t("Đặt lại")}</button>
            </div>
          </form>
        </div>

        <div className="panel">
          <h2>{t("2. Xem trước Trước / Sau & tải .DAT")}</h2>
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
              <p className="muted">{t("Chọn một file .DAT bo cổ bên trái, nhập chữ rồi bấm “Ghi chữ vào .DAT” để xem trước và tải về.")}</p>
            </div>
          ) : (
            <div className="dat-result">
              <div className="dat-dlbar">
                <a className="btn primary" href={downloadData.url} download={result.filename}>
                  <Icon n="down" />
                  {t("Tải {name}", { name: result.filename })}
                </a>
                <span className="chip mono">{Math.max(1, Math.round(downloadData.size / 1024))} KB</span>
                {(result.pieces_left_out ?? 0) > 0 && (
                  <span className="chip">{t("Chỉ chứa mảnh {index}, bỏ {n} mảnh khác", { index: rep.piece.index, n: result.pieces_left_out ?? 0 })}</span>
                )}
                {rep.diff.outside !== 0 && (
                  <div className="block warn dat-outside-warn" role="alert">
                    <Icon n="alert" />
                    <span>{t("Cảnh báo: có {n} ô đổi ngoài vùng chữ! Hãy kiểm tra kỹ trước khi đưa ra máy.", { n: rep.diff.outside })}</span>
                  </div>
                )}
              </div>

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

              <div className="dat-warns-box">
                <h3>{t("Cảnh báo từ engine ({n})", { n: rep.warnings.length })}</h3>
                {rep.warnings.length > 0 ? (
                  <ul className="dat-warns">
                    {rep.warnings.map((w, idx) => (
                      <li key={idx}>{datText(w, lang)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t("Không có cảnh báo từ engine.")}</p>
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

