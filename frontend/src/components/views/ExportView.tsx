"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import "./export.css";
import { openGuide } from "../Guide";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import KnitLog from "../KnitLog";
import SignBox from "../SignBox";
import SizeExport from "../SizeExport";
import { pickOf, planOfDoc, useServerCheck } from "../useServerCheck";
import { hhmm, startNewWizard, useApp, vn } from "../store";
import { errorText, exportPackage, exportProgram } from "@/lib/api";
import { AUTO_TUCK_LABEL, BMP_INDEX_OFFSET, MACHINES, pieceOf } from "@/lib/knit/constants";
import { autoTuck, computeGrid, fixTucks, hex2 } from "@/lib/knit/engine";
import { overNote, say } from "@/lib/knit/handwork";
import { packageOfDoc } from "@/lib/knit/package";
import { pinDiff, pinned } from "@/lib/knit/pins";
import { renderGrid, simTo } from "@/lib/knit/render";
import { saveDoc } from "@/lib/knit/docio";
import { oldWay } from "@/lib/knit/keep";
import { checkGrid } from "@/lib/knit/checks";
import { baselineIssue } from "@/lib/knit/serverIssues";
import { originText, useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { mustSign, redOf, signOf, signsOf, toSign, yellowOf, type SignText } from "@/lib/knit/sign";

const LBL = { ok: "Đạt", warn: "Vàng", err: "Đỏ", info: "Tin" } as const; // dịch khi hiển thị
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
  const doc = app.doc, P = doc?.P, set = doc?.set, edits = doc?.edits, sedits = doc?.sedits; // gõ mã sợi không tính lại lưới
  const g = useMemo(() => (P && set && edits && sedits ? computeGrid(P, set, edits, sedits) : null), [P, set, edits, sedits]);

  return (
    <section className="view page">
      <header className="ph">
        <div>
          <h1 tabIndex={-1}>{t("Xuất xưởng")}{doc && app.dirty && <span className="pill warn" title={t("Sẽ lưu khi tạo gói")}>{t("Chưa lưu")}</span>}</h1>
          <p>{doc && g ? <>{doc.P.name} · {doc.P.gauge} · {t("{w} kim × {h} hàng", { w: doc.P.W, h: doc.P.H })}</> : t("Kiểm tra mẫu Studio trước khi xuất gói cho thợ máy.")}</p>
        </div>
        <div className="ph-act">
          {doc && <a className="btn" href="#studio"><Icon n="back" />{t("Về Studio")}</a>}
          <button type="button" className="btn" onClick={() => openGuide("xuat-xuong")}><Icon n="book" />{t("Hướng dẫn")}</button>
        </div>
      </header>
      {!doc || !g ? (
        <div className="empty">
          <span className="ring"><Icon n="down" /></span>
          <h2 tabIndex={-1} style={{ fontSize: 19 }}>{t("Chưa có mẫu để xuất")}</h2>
          <p>{t("Mở một mẫu trong Studio trước, rồi quay lại đây để kiểm tra và tải gói cho thợ máy.")}</p>
          <div className="row" style={{ justifyContent: "center" }}>
            <a className="btn" href="#thu-vien">{t("Mở từ thư viện")}</a>
            <button className="btn primary" onClick={() => startNewWizard(app, t)}>{t("Tạo mẫu mới")}</button>
          </div>
        </div>
      ) : (
        <StudioExportPanel doc={doc} g={g} />
      )}
    </section>
  );
}

/** Xem trước mảnh sẽ xuất: vải mô phỏng (đúng ảnh gửi khách) hoặc lưới màu, kèm kích thước thật. */
function Preview({ doc, g, width, height }: { doc: ExportDoc; g: ExportGrid; width: string; height: string }) {
  const app = useApp();
  const { t } = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  const [mode, setMode] = useState<"fabric" | "grid">("fabric");
  const { P, set } = doc, G = pinned(app.gauges[P.gauge], P.pins);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    if (mode === "fabric") simTo(cv, P, g, Math.min(900, P.W * 4), set.ratio);
    else renderGrid(cv, P, g, G, 900);
  }, [mode, P, g, set.ratio, G]);
  return (
    <div className="xp-view">
      <div className="seg" role="group" aria-label={t("Kiểu xem trước")}>
        {([["fabric", "Vải dệt"], ["grid", "Lưới màu"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}>{t(l)}</button>)}
      </div>
      <figure>
        <span className="xp-h">{height}</span>
        <canvas ref={ref} role="img" aria-label={t("Xem trước mảnh {name}", { name: P.name })} />
        <span className="xp-w">{width}</span>
      </figure>
    </div>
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
  const { P, set } = doc, now = app.gauges[P.gauge], G = pinned(now, P.pins), older = pinDiff(G, now, t); // kiểm theo hồ sơ máy hiện tại, mật độ theo mẫu
  // Bản theo ngôn ngữ đang chọn để hiển thị; bản tiếng Việt cho phiếu do packageOfDoc soạn
  const keep = checkGrid(P, g, doc.set, now, false, 0).map((c) => c.t !== "Hình mảnh");
  const L = checkGrid(P, g, doc.set, now, false, 0, t).filter((_, i) => keep[i]);
  const blockN = L.filter((c) => c.l === "err").length;
  /* Máy chủ kiểm trên đúng bản vẽ sẽ xuất: mục Vàng phải ký nhận mới tạo được gói. */
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const { edits, sedits, serverId, rev, carriers } = doc, clean = !app.dirty && !!rev;
  const plan = useMemo(() => planOfDoc({ P, set, edits, sedits, serverId, carriers }, g, now, clean), [P, set, edits, sedits, g, now, clean, serverId, carriers]);
  const server = useServerCheck(plan, app.online), checked = server.out?.[0], found = checked?.findings;
  const reds = redOf(found), yellows = yellowOf(found), open = toSign(server.out), unsigned = open.length > 0 && mustSign(found, sign);
  const [wasOld] = useState(carriers === "old"); // mẫu cũ: cho đổi sang bảng sợi, và đổi lại khi chưa lưu
  const block = blockN > 0 || reds.length > 0;
  const okL = L.filter((c) => c.l === "ok"), badL = L.filter((c) => c.l === "err" || c.l === "warn"), infoL = [...baselineIssue(found, t, lang), ...L.filter((c) => c.l === "info")];
  const infoN = infoL.length;
  const badge: [string, string] = blockN || reds.length ? ["err", t("{n} lỗi phải sửa", { n: Math.max(blockN, reds.length) })]
    : yellows.length && !checked?.signed ? ["warn", t("{n} mục Vàng cần ký", { n: yellows.length })]
    : infoN ? ["info", t("{n} đạt · {m} nên đọc", { n: okL.length, m: infoN })] : ["ok", t("{n} đạt", { n: okL.length })];
  const wcm = `${num(P.wcm)} cm`, hcm = `${num(P.hcm)} cm`;
  const nm = baseName(P.gauge, code, P.name);

  const fixTuck = () => {
    const add = autoTuck(P, doc.set, doc.edits, doc.sedits), sedits = [...doc.sedits, ...add];
    app.updateDoc({ ...doc, sedits });
    app.toast(add.length ? say(t("Phần mềm đã chèn {n} mũi bắt sợi, danh sách đã cập nhật", { n: add.length }), overNote(doc.sedits, sedits, t)) : t("Không chèn được thêm mũi bắt sợi"));
  };
  const fixBed = () => {
    const add = fixTucks(g, doc.sedits);
    app.updateDoc({ ...doc, sedits: [...doc.sedits, ...add] });
    app.toast(t("Đã đặt lại {n} mũi bắt sợi", { n: add.length }));
  };
  const setYarn = (i: number, v: string) => {
    const y = doc.yarn.slice(); y[i] = v.slice(0, 40);
    app.updateDoc({ ...doc, yarn: y });
  };

  const build = async () => {
    setErr(""); setBusy(true);
    try {
      if (!app.online) throw new Error(t("Chưa kết nối máy chủ KnitAI. Gói cần máy chủ để ghi BMP và kiểm lại giới hạn máy."));
      // Bản đang mở đúng là bản đã lưu thì xuất thẳng bản đó; không thì lưu trước
      const kept = plan.stored && !oldWay() ? { serverId: plan.stored } : await saveDoc(doc, now), id = kept.serverId;
      const sim = document.createElement("canvas");
      simTo(sim, P, g, Math.min(1400, P.W * 6), doc.set.ratio);
      const o = { yarn_type: yarnType.trim(), code: code.trim(), machine, mockup_png: sim.toDataURL("image/png") };
      const { blob, name } = oldWay() ? await exportPackage({ ...packageOfDoc(doc, g, now, { project_id: id, ...o }), sign: signOf(found, sign) })
        : await exportProgram(id, { ...pickOf(plan), ...o, signs: signsOf(server.out, sign) });
      if (done) URL.revokeObjectURL(done.url);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      app.updateDoc({ ...doc, ...kept, status: "Đã xuất" }, false);
      app.setDirty(false);
      const hm = hhmm(); app.setSavedAt(hm); app.setExportedAt(hm);
      setDone({ name, size: blob.size, url });
      app.toast(t("Gói đã sẵn sàng, đang tải về"));
    } catch (e) {
      setErr(datText(errorText(e, t, t("Không tạo được gói")), lang));
    } finally { setBusy(false); }
  };

  return (
    <div className="xgrid">
      <div className="xcol">
        <div className="panel">
          <div className="xp-head">
            <h2>{t("Kiểm tra")} <InfoTip text={t("Đỏ: phải sửa. Vàng: sửa hoặc ký nhận. Tin: để biết. Danh sách này tính từ lưới, máy chủ kiểm lại trên file .DAT sẽ xuất.")} /></h2>
            <span className={"pill " + badge[0]}>{badge[1]}</span>
          </div>
          <div className="xp-checks">
            {badL.map((c) => (
              <div key={c.t} className={"xp-bad " + c.l}>
                <span className={"pill " + c.l}>{t(LBL[c.l])}</span>
                <span><b>{c.t}</b><p>{c.d}</p></span>
                <span className="acts">
                  {c.act === "apply" && <button className="btn sm" onClick={fixTuck}>{t(AUTO_TUCK_LABEL)}</button>}
                  {c.act === "bed" && <button className="btn sm" onClick={fixBed}>{t("Đặt lại đúng giường")}</button>}
                  <a className="btn sm" href="#studio">{t("Mở trong Studio để sửa")}</a>
                </span>
              </div>
            ))}
            {okL.length > 0 && (
              <details className="xp-row ok">
                <summary><Icon n="check" /><span>{okL.map((c) => c.t).join(" · ")}</span></summary>
                <ul>{okL.map((c) => <li key={c.t}><b>{c.t}.</b> {c.d}</li>)}</ul>
              </details>
            )}
            {infoL.map((c) => (
              <details className="xp-row" key={c.t}>
                <summary><Icon n="info" /><span>{c.t}</span></summary>
                <p>{c.d}</p>
                {c.act && <p className="acts">
                  {c.act === "apply" && <button className="btn sm" onClick={fixTuck}>{t(AUTO_TUCK_LABEL)}</button>}
                  {c.act === "bed" && <button className="btn sm" onClick={fixBed}>{t("Đặt lại đúng giường")}</button>}
                  <a className="btn sm" href="#studio">{t("Mở trong Studio để sửa")}</a>
                </p>}
              </details>
            ))}
          </div>
        </div>
        <div className="panel">
          <h2>{t("Phiếu thông số")}</h2>
          <dl className="xp-tiles">
            <div><dt>{t("Kích thước")}</dt><dd>{num(P.wcm)} × {num(P.hcm)} cm</dd><small>{t(pieceOf(P.piece).n)}</small></div>
            <div><dt>{t("Kim × hàng")}</dt><dd>{P.W} × {P.H}</dd><small>{t("lưới dệt")}</small></div>
            <div><dt>{t("Mật độ / cm")}</dt><dd>{num(G.npc.toFixed(2))} × {num(G.rpc.toFixed(2))}</dd><small>{t("kim × hàng")}{G.pending ? " " + t("(tạm)") : ""}</small></div>
            <div><dt>{t("Máy / cỡ kim")}</dt><dd>{P.gauge}</dd><small>{t(MACHINES.find((m) => m.id === machine)?.label ?? "")}</small></div>
          </dl>
          {older && <p className="muted xp-note">{t("Hồ sơ máy hiện tại: {now}", older)}</p>}
          <dl className="xp-lines">
            {([["Khách hàng", P.customer || "–"], ["Sợi dài mặt sau còn lại", t("{n} đoạn > {m} mũi", { n: g.list.length, m: doc.set.fl })], ["Nguồn", originText(P.origin, t)]] as [string, string][])
              .map(([k, v]) => <div key={k}><dt>{t(k)}</dt><dd>{v}</dd></div>)}
          </dl>
            <div className="sec" style={{ marginTop: 16 }}>{t("Bảng màu sợi (gõ mã sợi của kho)")}</div>
            <div className="tw"><table><tbody>
              <tr><th>{t("Mã")}</th><th>{t("Màu")}</th><th>{t("Cò")}</th><th>{t("Mã sợi")}</th></tr>
              {P.pal.slice(0, g.k).map((c, i) => {
                const fg = hex2(c).reduce((a, b) => a + b, 0) > 400 ? "#14213a" : "#fff";
                return (
                  <tr key={i}><td className="mono">{i + BMP_INDEX_OFFSET}</td><td><span className="chip" style={{ background: c, color: fg, borderColor: "transparent" }}>{t(P.names[i])}</span></td><td className="mono">{checked ? checked.carriers[i] || "–" : "…"}</td>
                    <td><input className="input yarn" value={doc.yarn[i] ?? ""} placeholder={t("VD: NV-10{i}", { i })} aria-label={t("Mã sợi cho màu {i}", { i: i + BMP_INDEX_OFFSET })} onChange={(e) => setYarn(i, e.target.value)} /></td></tr>
                );
              })}
            </tbody></table></div>
            {wasOld && !oldWay() && <label className="a3-ck" style={{ marginTop: 10 }}><input type="checkbox" checked={carriers === "table"} disabled={busy} onChange={(e) => app.updateDoc({ ...doc, carriers: e.target.checked ? "table" : "old" })} />{t("Đặt cò theo bảng sợi (nền 5, rồi 4, 3, 2). Bỏ trống thì mẫu cũ giữ cò như trước.")}</label>}
            {doc.serverId && app.online && <KnitLog key={doc.serverId + (app.exportedAt ?? "")} id={doc.serverId} />}
        </div>
      </div>
      <div className="xcol">
        <div className="panel">
          <h2>{t("Xem trước & tải về")}</h2>
          <Preview doc={doc} g={g} width={wcm} height={hcm} />
          <div className="xp-form">
            <div className="field"><label htmlFor="xMachine">{t("Máy / phần mềm nạp")}</label>
              <select className="input" id="xMachine" value={machine} onChange={(e) => setMachine(e.target.value)}>{MACHINES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}</select></div>
            <div className="field"><label htmlFor="xFmt">{t("Định dạng BMP")}</label><select className="input" id="xFmt" defaultValue="8"><option value="8">{t("8-bit (bảng màu)")}</option><option value="24" disabled>{t("24-bit · Đang phát triển")}</option></select></div>
            <div className="field"><label htmlFor="xCode">{t("Mã bài")}</label>
              <input className="input" id="xCode" autoComplete="off" maxLength={30} placeholder="A1" title={t("Ghép vào tên file: 12G-A1-TAYTREN")} value={code} onChange={(e) => setCode(e.target.value)} /></div>
            <div className="field"><label htmlFor="xYarn">{t("Loại sợi")}</label>
              <input className="input" id="xYarn" autoComplete="off" maxLength={80} placeholder={t("Không bắt buộc")} value={yarnType} onChange={(e) => setYarnType(e.target.value)} /></div>
          </div>
          <ul className="xp-files" aria-label={t("Các file trong gói")}>
            {([
              [".DAT", "Bản vẽ", `${nm}.DAT`, t("bản vẽ KnitPaint của mảnh này, đủ lớp màu và lớp mũi; mỗi màu một hàng vẽ, số cò ở cột R3. Thợ đặt Option Line và chạy Auto Process")],
              [".BMP", "Lớp màu", `${nm}.bmp`, t("chỉ lớp màu · BMP 8-bit · {w}×{h} · ô ngoài mảnh = mã {k} (trắng)", { w: P.W, h: P.H, k: g.k + BMP_INDEX_OFFSET })],
              [".PNG", "Ảnh gửi khách", `${nm}-mockup.png`, t("ảnh mô phỏng gửi khách")],
              [".PDF", "Phiếu in", `${nm}-phieu-thong-so.pdf`, t("phiếu thông số in được, số đọc lại từ file .DAT")],
              [".JSON", "Lưới nạp lại", `${nm}-luoi.json`, t("lưới + bảng màu để nạp lại")],
            ] as const).map(([ext, label, file, tip]) => <li key={ext} title={`${file}\n${tip}`}><b>{ext}</b>{t(label)}</li>)}
          </ul>
          <p className="xp-name mono">{breakFileName(nm)}</p>
            {(doc.set.back ?? "float") !== "float" && <p className="muted" style={{ margin: "10px 0 0", fontSize: 13 }}>{t("Kiểu mặt sau đang chọn chưa vẽ trong file .DAT, thợ phải dựng trong KnitPaint. Phiếu đếm sợi dài theo file.")}</p>}
            {doc.differs && <div className="block warn" style={{ marginTop: 10 }}><Icon n="alert" /><span>{app.dirty ? t("Lưới app tính lại khác bản dệt đã lưu. Tạo gói sẽ lưu và xuất theo lưới mới.") : t("Lưới app tính lại khác bản dệt đã lưu. Gói theo bản đã lưu, không theo hình đang xem. Muốn theo lưới mới thì bấm Lưu ở Studio.")}</span></div>}
            {checked?.signed && <div className="block ok" style={{ marginTop: 10 }}><Icon n="check" /><span>{t("{n} mục Vàng đã có chữ ký còn hiệu lực: {name}. Lý do: {reason}", { n: yellows.length, ...checked.signed })}</span></div>}
            <SignBox groups={open.map((p) => ({ findings: p.findings }))} value={sign} onChange={setSign} disabled={busy} />
            <div style={{ marginTop: 12 }} role="status">
              {server.checking ? <p className="muted" style={{ margin: 0 }}><span className="spin" /> {t("Máy chủ đang kiểm file sẽ xuất…")}</p>
                : reds.length ? <div className="block err" id="xBlockMsg"><Icon n="alert" /><span>{reds.map((f) => datText(f.message, lang)).join(" ")}</span></div>
                : block ? <div className="block err" id="xBlockMsg"><Icon n="alert" /><span>{t("Còn {n} lỗi chặn, sửa xong mới tải được", { n: blockN })}</span></div>
                : server.err ? <div className="block warn"><Icon n="alert" /><span>{datText(server.err, lang)}</span></div>
                : unsigned ? <div className="block warn" id="xBlockMsg"><Icon n="alert" /><span>{t("Ghi tên và lý do cho {n} mục Vàng thì mới tạo được gói.", { n: yellows.length })}</span></div>
                : yellows.length && !checked?.signed ? <div className="block ok"><Icon n="check" /><span>{t("Đã ký nhận {n} mục Vàng, tạo được gói.", { n: yellows.length })}</span></div>
                : infoN ? <div className="block info"><Icon n="info" /><span>{t("Tạo được gói. Đọc các mục Tin trước khi gửi thợ máy.")}</span></div>
                : <div className="block ok"><Icon n="check" /><span>{t("Mọi mục đạt. Sẵn sàng gửi thợ máy.")}</span></div>}
            </div>
            {err && <div className="block err" style={{ marginTop: 10 }} role="alert"><Icon n="alert" /><span>{err}</span></div>}
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn primary wide" onClick={build} disabled={block || busy || server.checking || unsigned} aria-describedby={block || unsigned ? "xBlockMsg" : undefined}>{busy ? <><span className="spin" />{t("Đang tạo gói…")}</> : <><Icon n="down" />{done ? t("Tạo lại gói") : t("Tạo gói .zip")}</>}</button>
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
        <SizeExport key={doc.serverId ?? ""} doc={doc} machine={machine} code={code} yarnType={yarnType} />
        </div>
    </div>
  );
}
