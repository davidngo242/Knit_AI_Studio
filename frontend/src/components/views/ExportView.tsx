"use client";

import { useMemo, useState } from "react";
import Icon from "../Icon";
import KnitLog from "../KnitLog";
import SignBox from "../SignBox";
import SizeExport from "../SizeExport";
import { carriersFor, pickOf, useServerCheck, type ExportPlan } from "../useServerCheck";
import { hhmm, startNewWizard, useApp, vn } from "../store";
import { errorText, exportPackage, exportProgram } from "@/lib/api";
import { AUTO_TUCK_LABEL, BMP_INDEX_OFFSET, MACHINES, pieceOf } from "@/lib/knit/constants";
import { autoTuck, computeGrid, fixTucks, hex2 } from "@/lib/knit/engine";
import { overNote, say } from "@/lib/knit/handwork";
import { packageOfDoc } from "@/lib/knit/package";
import { pinDiff, pinned } from "@/lib/knit/pins";
import { simTo } from "@/lib/knit/render";
import { saveDoc } from "@/lib/knit/docio";
import { oldWay } from "@/lib/knit/keep";
import { programOfDoc, sizeOfDoc } from "@/lib/knit/program";
import { checkGrid } from "@/lib/knit/checks";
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

  const subtitle = doc && g
    ? <>{doc.P.name} · {doc.P.gauge} · {t("{w} kim × {h} hàng", { w: doc.P.W, h: doc.P.H })}{app.dirty ? " · " + t("có thay đổi chưa lưu (sẽ lưu khi tạo gói)") : ""}</>
    : t("Kiểm tra mẫu Studio trước khi xuất gói cho thợ máy.");

  return (
    <section className="view page">
      <header className="ph">
        <div>
          <h1 tabIndex={-1}>{t("Xuất xưởng")}</h1>
          <p>{subtitle}</p>
        </div>
        <div className="ph-act">
          {doc && <a className="btn" href="#studio"><Icon n="back" />{t("Về Studio")}</a>}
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
      <p className="muted" style={{ fontSize: 13, marginTop: 16 }}>
        <Icon n="info" /> {t("Ghi chữ vào .DAT có sẵn đã chuyển sang Thư viện mẫu: bấm “Nạp .DAT có sẵn”, rồi mở mẫu .DAT để ghi chữ, xem cỡ và lưu bản mới.")} <a href="#thu-vien">{t("Mở Thư viện mẫu")}</a>
      </p>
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
  const { P, set } = doc, now = app.gauges[P.gauge], G = pinned(now, P.pins), older = pinDiff(G, now, t); // kiểm theo hồ sơ máy hiện tại, mật độ theo mẫu
  // Bản theo ngôn ngữ đang chọn để hiển thị; bản tiếng Việt cho phiếu do packageOfDoc soạn
  const keep = checkGrid(P, g, doc.set, now, false, 0).map((c) => c.t !== "Hình mảnh");
  const L = checkGrid(P, g, doc.set, now, false, 0, t).filter((_, i) => keep[i]);
  const blockN = L.filter((c) => c.l === "err").length;
  /* Máy chủ kiểm trên đúng bản vẽ sẽ xuất: mục Vàng phải ký nhận mới tạo được gói. */
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const { edits, sedits, serverId, rev, carriers } = doc, clean = !app.dirty && !!rev;
  const plan = useMemo<ExportPlan>(() => ({
    stored: clean ? serverId : null, id: serverId, kind: "app", name: P.name, size: sizeOfDoc(P),
    program: { ...programOfDoc({ P, set, edits, sedits, yarn: [] }, now, g), carriers: carriersFor({ carriers }, serverId) },
    old: () => [packageOfDoc({ P, set, yarn: [] }, g, now, { project_id: null, machine: MACHINES[0].id, mockup_png: null })],
  }), [P, set, edits, sedits, g, now, clean, serverId, carriers]);
  const server = useServerCheck(plan, app.online), checked = server.out?.[0], found = checked?.findings;
  const reds = redOf(found), yellows = yellowOf(found), open = toSign(server.out), unsigned = open.length > 0 && mustSign(found, sign);
  const [wasOld] = useState(carriers === "old"); // mẫu cũ: cho đổi sang bảng sợi, và đổi lại khi chưa lưu
  const block = blockN > 0 || reds.length > 0;
  const infoN = L.filter((c) => c.l === "info").length;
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
        <div className="panel"><h2>{t("Kiểm tra trước khi gửi thợ máy")}</h2>
          <p className="muted" style={{ margin: "-6px 0 12px", fontSize: 13 }}>{t("Đỏ: phải sửa. Vàng: sửa hoặc ký nhận. Tin: để biết. Danh sách này tính từ lưới, máy chủ kiểm lại trên file .DAT sẽ xuất.")}</p>
          <div className="chk">
            {L.map((c) => (
              <div key={c.t}>
                <span className={"pill " + c.l}>{t(LBL[c.l])}</span>
                <span><b>{c.t}</b><p>{c.d}</p></span>
                {(c.act || c.l === "err") && (
                  <span className="acts">
                    {c.act === "apply" && <button className="btn sm" onClick={fixTuck}>{t(AUTO_TUCK_LABEL)}</button>}
                    {c.act === "bed" && <button className="btn sm" onClick={fixBed}>{t("Đặt lại đúng giường")}</button>}
                    <a className="btn sm" href="#studio">{t("Mở trong Studio để sửa")}</a>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
          <div className="panel"><h2>{t("Phiếu thông số")}</h2>
            <div className="tw"><table><tbody>
              {([["Mẫu", P.name], ["Khách hàng", P.customer || "–"], ["Hình mảnh", `${t(pieceOf(P.piece).n)} · ${num(P.wcm)}×${num(P.hcm)} cm`], ["Máy / cỡ kim", `${t(MACHINES.find((m) => m.id === machine)?.label ?? "")} · ${P.gauge}`],
                ["Mật độ", t("~{a} kim/cm × {b} hàng/cm", { a: num(G.npc.toFixed(2)), b: num(G.rpc.toFixed(2)) }) + (G.pending ? " " + t("(tạm)") : "") + (older ? ". " + t("Hồ sơ máy hiện tại: {now}", older) : "")], ["Lưới", t("{w} kim × {h} hàng", { w: P.W, h: P.H })], ["Sợi dài mặt sau còn lại", t("{n} đoạn > {m} mũi", { n: g.list.length, m: doc.set.fl })], ["Nguồn", originText(P.origin, t)]] as [string, string][])
                .map(([k, v]) => <tr key={k}><th>{t(k)}</th><td>{v}</td></tr>)}
            </tbody></table></div>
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
              <li><span title={`${nm}.DAT`}>{breakFileName(`${nm}.DAT`)}</span><span className="muted">{t("bản vẽ KnitPaint của mảnh này, đủ lớp màu và lớp mũi; mỗi màu một hàng vẽ, số cò ở cột R3. Thợ đặt Option Line và chạy Auto Process")}</span></li>
              <li><span title={`${nm}.bmp`}>{breakFileName(`${nm}.bmp`)}</span><span className="muted">{t("chỉ lớp màu · BMP 8-bit · {w}×{h} · ô ngoài mảnh = mã {k} (trắng)", { w: P.W, h: P.H, k: g.k + BMP_INDEX_OFFSET })}</span></li>
              <li><span title={`${nm}-mockup.png`}>{breakFileName(`${nm}-mockup.png`)}</span><span className="muted">{t("ảnh mô phỏng gửi khách")}</span></li>
              <li><span title={`${nm}-phieu-thong-so.pdf`}>{breakFileName(`${nm}-phieu-thong-so.pdf`)}</span><span className="muted">{t("phiếu thông số in được, số đọc lại từ file .DAT")}</span></li>
              <li><span title={`${nm}-luoi.json`}>{breakFileName(`${nm}-luoi.json`)}</span><span className="muted">{t("lưới + bảng màu để nạp lại")}</span></li>
            </ul>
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
