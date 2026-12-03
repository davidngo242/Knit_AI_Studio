"use client";

import { useMemo, useState } from "react";
import Icon from "../Icon";
import { freshWz, go, hhmm, useApp, vn } from "../store";
import { exportPackage } from "@/lib/api";
import { MACHINES, pieceOf } from "@/lib/knit/constants";
import { autoTuck, computeGrid, hex2 } from "@/lib/knit/engine";
import { simTo } from "@/lib/knit/render";
import { saveDoc } from "@/lib/knit/docio";
import { checkGrid } from "@/lib/knit/checks";

const LBL = { ok: "Đạt", warn: "Xem lại", err: "Chặn", info: "Cần xác minh" } as const;
const clean = (s: string, n: number) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, n);
/** Tên file theo quy ước xưởng: <cỡ kim>-<mã bài>-<Tên bài>, ví dụ 12G-A1-TAYTREN (khớp backend export_basename). */
const baseName = (gauge: string, code: string, name: string) => [clean(gauge, 4), clean(code, 20), clean(name, 40)].filter(Boolean).join("-") || "KNITAI";

export default function ExportView() {
  const app = useApp();
  const doc = app.doc;
  const [machine, setMachine] = useState<string>(MACHINES[0].id);
  const [yarnType, setYarnType] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ name: string; size: number; url: string } | null>(null);
  const [err, setErr] = useState("");
  const g = useMemo(() => (doc ? computeGrid(doc.P, doc.set, doc.edits, doc.sedits) : null), [doc]);

  if (!doc || !g) {
    return (
      <section className="view page">
        <div className="empty"><span className="ring"><Icon n="down" /></span><h1 tabIndex={-1} style={{ fontSize: 19 }}>Chưa có mẫu để xuất</h1>
          <p>Mở một mẫu trong Studio trước, rồi quay lại đây để kiểm tra và tải gói cho thợ máy.</p>
          <div className="row" style={{ justifyContent: "center" }}><a className="btn" href="#thu-vien">Mở từ thư viện</a><button className="btn primary" onClick={() => { app.setWz(() => freshWz()); go("tao-moi/1"); }}>Tạo mẫu mới</button></div></div>
      </section>
    );
  }
  const P = doc.P, G = app.gauges[P.gauge];
  const L = checkGrid(P, g, doc.set, G, false, 0).filter((c) => c.t !== "Hình mảnh");
  const block = L.some((c) => c.l === "err");
  const warns = L.filter((c) => c.l === "warn" || c.l === "info");
  const nm = baseName(P.gauge, code, P.name);

  const fixTuck = () => {
    const add = autoTuck(P, doc.set, doc.edits, doc.sedits);
    app.updateDoc({ ...doc, sedits: [...doc.sedits, ...add] });
    app.toast(add.length ? `Engine đã chèn ${add.length} mũi bắt sợi, danh sách đã cập nhật` : "Không chèn được thêm mũi bắt sợi");
  };
  const setYarn = (i: number, v: string) => {
    const y = doc.yarn.slice(); y[i] = v.slice(0, 40);
    app.updateDoc({ ...doc, yarn: y });
  };

  const build = async () => {
    setErr(""); setBusy(true);
    try {
      if (!app.online) throw new Error("Chưa kết nối máy chủ KnitAI. Gói cần máy chủ để ghi BMP và kiểm lại giới hạn máy.");
      const id = await saveDoc(doc, G); // lưu trước để thư viện có bản mới nhất
      const sim = document.createElement("canvas");
      simTo(sim, P, g, Math.min(1400, P.W * 6), doc.set.ratio);
      const k = g.k;
      const { blob, name } = await exportPackage({
        project_id: id, name: P.name, customer: P.customer, yarn_type: yarnType.trim(), code: code.trim(), piece: pieceOf(P.piece).n, gauge: P.gauge, machine,
        wcm: P.wcm, hcm: P.hcm, grid: g.m, palette: P.pal.slice(0, k), color_names: P.names.slice(0, k),
        yarn_codes: Array.from({ length: k }, (_, i) => doc.yarn[i] ?? ""), float_limit: doc.set.fl, float_count: g.list.length,
        warnings: warns.map((w) => `${w.t}: ${w.d}`).slice(0, 20), origin: P.origin.slice(0, 300), mockup_png: sim.toDataURL("image/png"),
      });
      if (done) URL.revokeObjectURL(done.url);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      app.updateDoc({ ...doc, serverId: id, status: "Đã xuất" }, false);
      app.setDirty(false);
      const t = hhmm(); app.setSavedAt(t); app.setExportedAt(t);
      setDone({ name, size: blob.size, url });
      app.toast("Gói đã sẵn sàng, đang tải về");
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tạo được gói");
    } finally { setBusy(false); }
  };

  return (
    <section className="view page">
      <header className="ph">
        <div><h1 tabIndex={-1}>Xuất xưởng</h1><p>{P.name} · {P.gauge} · {P.W} kim × {P.H} hàng{app.dirty ? " · có thay đổi chưa lưu (sẽ lưu khi tạo gói)" : ""}</p></div>
        <div className="ph-act"><a className="btn" href="#studio"><Icon n="back" />Về Studio</a></div>
      </header>
      <div className="xgrid">
        <div className="panel"><h2>Kiểm tra trước khi gửi thợ máy</h2>
          <p className="muted" style={{ margin: "-6px 0 12px", fontSize: 13 }}>Xanh: đạt. Vàng: nên xem lại. Đỏ: phải sửa mới tải được. Danh sách do engine tính lại từ lưới.</p>
          <div className="chk">
            {L.map((c) => (
              <div key={c.t}>
                <span className={"pill " + (c.l === "info" ? "warn" : c.l)}>{LBL[c.l]}</span>
                <span><b>{c.t}</b><p>{c.d}</p></span>
                {(c.act === "apply" || c.act === "adj" || c.l === "err") && (
                  <span className="acts">
                    {c.act === "apply" && <button className="btn sm" onClick={fixTuck}>Tự bắt sợi</button>}
                    <a className="btn sm" href="#studio">Sửa trong Studio</a>
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
        <div style={{ display: "grid", gap: 20 }}>
          <div className="panel">
            <h2>Gói tải về</h2>
            <div className="dims" style={{ gridTemplateColumns: "1fr 1fr" }}>
              <div className="field"><label htmlFor="xMachine">Máy / phần mềm nạp</label>
                <select className="input" id="xMachine" value={machine} onChange={(e) => setMachine(e.target.value)}>{MACHINES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></div>
              <div className="field"><label htmlFor="xFmt">Định dạng BMP</label><select className="input" id="xFmt" defaultValue="8"><option value="8">8-bit (bảng màu)</option><option value="24" disabled>24-bit (chờ P1)</option></select></div>
            </div>
            <div className="field" style={{ marginTop: 14 }}><label htmlFor="xCode">Mã bài (không bắt buộc, ghép vào tên file: 12G-A1-TAYTREN)</label>
              <input className="input" id="xCode" autoComplete="off" maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} /></div>
            <div className="field" style={{ marginTop: 10 }}><label htmlFor="xYarn">Loại sợi (không bắt buộc, ghi lên phiếu)</label>
              <input className="input" id="xYarn" autoComplete="off" maxLength={80} value={yarnType} onChange={(e) => setYarnType(e.target.value)} /></div>
            <ul className="files" style={{ marginTop: 14 }}>
              <li><span>{nm}.bmp</span><span className="muted">BMP 8-bit · {P.W}×{P.H} · ô ngoài mảnh = mã {g.k} (trắng)</span></li>
              <li><span>{nm}-mockup.png</span><span className="muted">ảnh mô phỏng gửi khách</span></li>
              <li><span>{nm}-phieu-thong-so.pdf</span><span className="muted">phiếu thông số, in được</span></li>
              <li><span>{nm}-luoi.json</span><span className="muted">lưới + bảng màu để nạp lại</span></li>
              <li className="off"><span>{nm}.dat</span><span className="muted">mở trong KnitPaint → ra .000 · chờ bảng mã xưởng</span></li>
            </ul>
            <div style={{ marginTop: 12 }}>
              {block ? <div className="block err"><Icon n="alert" /><span>Còn lỗi chặn ở danh sách bên trái. Sửa xong mới tải được gói.</span></div>
                : warns.length ? <div className="block warn"><Icon n="alert" /><span>Tải được, nhưng còn mục vàng nên xem lại trước khi gửi thợ máy.</span></div>
                : <div className="block ok"><Icon n="check" /><span>Mọi mục đạt. Sẵn sàng gửi thợ máy.</span></div>}
            </div>
            {err && <div className="block err" style={{ marginTop: 10 }} role="alert"><Icon n="alert" /><span>{err}</span></div>}
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn primary" onClick={build} disabled={block || busy}>{busy ? <><span className="spin" />Đang tạo gói…</> : <><Icon n="down" />{done ? "Tạo lại gói" : "Tạo gói .zip"}</>}</button>
            </div>
            {done && (
              <div>
                <div className="block ok" style={{ marginTop: 14 }}><Icon n="check" /><span><b>Đã tạo gói lúc {app.exportedAt}</b> và lưu “{P.name}” vào thư viện (trạng thái Đã xuất).</span></div>
                <ul className="files" style={{ marginTop: 10 }}>
                  <li><span>{done.name}</span><a className="btn sm primary" href={done.url} download={done.name}>Tải lại · {Math.max(1, Math.round(done.size / 1024))} KB</a></li>
                </ul>
                <div className="row" style={{ marginTop: 12 }}><a className="btn" href="#thu-vien">Về thư viện</a><a className="btn" href="#studio">Sửa tiếp</a></div>
              </div>
            )}
          </div>
          <div className="panel"><h2>Phiếu thông số</h2>
            <div className="tw"><table><tbody>
              {([["Mẫu", P.name], ["Khách hàng", P.customer || "–"], ["Hình mảnh", `${pieceOf(P.piece).n} · ${vn(P.wcm)}×${vn(P.hcm)} cm`], ["Máy / cỡ kim", `${MACHINES.find((m) => m.id === machine)?.label} · ${P.gauge}`],
                ["Mật độ", `~${vn(G.npc.toFixed(2))} kim/cm × ${vn(G.rpc.toFixed(2))} hàng/cm${G.pending ? " (tạm)" : ""}`], ["Lưới", `${P.W} kim × ${P.H} hàng`], ["Float còn lại", `${g.list.length} đoạn > ${doc.set.fl} mũi`], ["Nguồn", P.origin]] as [string, string][])
                .map(([k, v]) => <tr key={k}><th>{k}</th><td>{v}</td></tr>)}
            </tbody></table></div>
            <div className="sec" style={{ marginTop: 16 }}>Bảng màu sợi (gõ mã sợi của kho)</div>
            <div className="tw"><table><tbody>
              <tr><th>Mã</th><th>Màu</th><th>Cò</th><th>Mã sợi</th></tr>
              {P.pal.slice(0, g.k).map((c, i) => {
                const fg = hex2(c).reduce((a, b) => a + b, 0) > 400 ? "#14213a" : "#fff";
                return (
                  <tr key={i}><td className="mono">{i}</td><td><span className="chip" style={{ background: c, color: fg, borderColor: "transparent" }}>{P.names[i]}</span></td><td className="mono">{i + 1}</td>
                    <td><input className="input yarn" value={doc.yarn[i] ?? ""} placeholder={`VD: NV-10${i}`} aria-label={`Mã sợi cho màu ${i}`} onChange={(e) => setYarn(i, e.target.value)} /></td></tr>
                );
              })}
            </tbody></table></div>
          </div>
        </div>
      </div>
    </section>
  );
}
