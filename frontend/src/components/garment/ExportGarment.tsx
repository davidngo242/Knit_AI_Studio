"use client";

/* Xuất cả áo: một gói, mỗi mảnh một thư mục và một file .DAT riêng. */
import { useState } from "react";
import Icon from "../Icon";
import SignBox from "../SignBox";
import { useApp, vn } from "../store";
import { pickOf, type ExportPlan, type ServerCheck } from "../useServerCheck";
import { errorText, exportGarment, exportProgram, type CheckedProgramPiece } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { MACHINES } from "@/lib/knit/constants";
import { oldWay } from "@/lib/knit/keep";
import { redOf, signOf, signReady, signsOf, toSign, yellowCauses, type SignText } from "@/lib/knit/sign";
import { fabricsOf, packageOf, type Fabric } from "@/lib/garment/fabric";
import { nameNew, saveGarment } from "@/lib/garment/kho";
import { LOOSE_RIB, type PieceSet } from "@/lib/garment/pieces";
import type { Garment, GarmentSpec } from "@/lib/garment/types";
import { partName } from "./CheckPanel";

/** Hai tay giống hệt nhau thì gộp một dòng. */
function alike(list: CheckedProgramPiece[]): (CheckedProgramPiece & { names: string[] })[] {
  const out = new Map<string, CheckedProgramPiece & { names: string[] }>();
  for (const p of list) { const k = JSON.stringify([p.findings, p.signed, p.id.replace(/_[lr]$/, "")]), had = out.get(k); if (had) had.names.push(p.piece); else out.set(k, { ...p, names: [p.piece] }); }
  return [...out.values()];
}

export default function ExportGarment({ g, set, spec, parts, merged, plan, server, shot, onSaved, onClose }: { g: Garment; set: PieceSet; spec: GarmentSpec; parts: Fabric[]; /** Các mảnh đã ghép kết quả máy chủ, như tab Cách dệt đang hiện. */ merged: Fabric[]; plan: ExportPlan | null; server: ServerCheck; shot: (w: number, h: number) => string; onSaved: (g: Garment) => void; onClose: () => void }) {
  const { t, lang } = useLang();
  const { gauges, online, toast } = useApp(), G = gauges[g.gauge];
  const [code, setCode] = useState("");
  const [machine, setMachine] = useState<string>(MACHINES[0].id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const bad = parts.filter((p) => p.found.some((f) => f.l === "err")), stray = parts.filter((p) => p.stray);

  /* Máy chủ kiểm từng mảnh trên đúng bản vẽ sẽ xuất: mục Vàng phải ký nhận. */
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const checked = server.out ?? [], groups = alike(checked), names = (p: { names: string[] }) => p.names.map((n) => t(n)).join(", ");
  const unsigned = toSign(checked).length > 0 && !signReady(sign);
  /* Các mảnh cùng một chữ ký gộp một dòng. */
  const signed = [...Map.groupBy(groups.filter((p) => p.signed), (p) => JSON.stringify([p.signed!.name, p.signed!.reason])).values()];
  const reds = groups.flatMap((p) => redOf(p.findings).map((f) => `${names(p)}: ${datText(f.message, lang)}`));
  const pillOf = (p: Fabric): ["err" | "warn" | "ok" | "info", string] =>
    p.found.some((f) => f.l === "err") ? ["err", "Đỏ"] : p.found.some((f) => f.l === "warn") || p.stray ? ["warn", "Vàng"] : server.out ? ["ok", "Đạt"] : ["info", server.err || online !== true ? "Chưa kiểm" : "Đang kiểm…"];
  /* Một sợi một cò ở mọi mảnh; áo cũ chưa theo bảng sợi thì mỗi mảnh có thể khác nhau. */
  const yarns = new Map<string, Set<number>>();
  checked.forEach((c, i) => (oldWay() ? plan?.old()[i] : plan?.program.pieces.find((p) => p.id === c.id))?.palette.forEach((hex, k) => { const s = yarns.get(hex.toLowerCase()) ?? new Set(); s.add(c.carriers[k]); yarns.set(hex.toLowerCase(), s); }));
  const [wasOld] = useState(g.carriers === "old");

  const build = async () => {
    if (!plan) return;
    setBusy(true); setErr("");
    try {
      await new Promise((r) => setTimeout(r, 30)); // cho nút kịp đổi chữ trước khi tính
      const old = oldWay(), named = nameNew(g), docs = () => fabricsOf(named, set, spec, G); // ghi chú trên phiếu luôn là tiếng Việt
      let id = plan.stored; // áo đang mở đúng là bản đã lưu thì xuất thẳng bản đó
      if (!id || old) { const saved = await saveGarment(g, set, spec, G, shot(320, 240), lang === "vi" ? parts : docs()); onSaved(saved); id = saved.sid!; }
      const mockup_png = shot(1200, 1200);
      const { blob, name } = old ? await exportGarment({
        project_id: id, name: named.name.trim(), code: code.trim(), size: g.size, gauge: g.gauge, mockup_png,
        pieces: docs().map((f) => packageOf(f, named, code.trim(), machine)).map((p) => ({ ...p, sign: signOf(checked.find((c) => c.piece === p.piece)?.findings, sign) })),
      }) : await exportProgram(id, { ...pickOf(plan), machine, code: code.trim(), mockup_png, signs: signsOf(checked, sign) });
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast(t("Gói đã sẵn sàng, đang tải về"));
      onClose();
    } catch (e) { setErr(datText(errorText(e, t, t("Không tạo được gói")), lang)); setBusy(false); }
  };
  return (
    <div className="modal-back" role="presentation" onClick={() => !busy && onClose()} onKeyDown={(e) => { if (e.key === "Escape" && !busy) onClose(); }}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="a3x" onClick={(e) => e.stopPropagation()}>
        <h2 id="a3x">{t("Xuất cả áo")}</h2>
        <p>{t("Một gói .zip, mỗi mảnh một thư mục có file .DAT, BMP và phiếu riêng. Áo được lưu vào thư viện trước khi xuất.")}</p>
        <ul className="a3-parts">{merged.map((p) => (
          <li key={p.key}><span>{t(partName(p.key))}{p.key === "sleeve" ? " · " + t("dệt 2 chiếc") : ""}<br /><small className="muted">{t("{w} kim × {h} hàng", { w: p.doc.P.W, h: p.doc.P.H })} · {lang === "vi" ? vn(p.doc.P.wcm) : p.doc.P.wcm} × {lang === "vi" ? vn(p.doc.P.hcm) : p.doc.P.hcm} cm</small></span>
            <span className={"pill " + pillOf(p)[0]} style={{ alignSelf: "center" }}>{t(pillOf(p)[1])}</span></li>
        ))}</ul>
        {yarns.size > 0 && <p className="row" style={{ gap: 8, flexWrap: "wrap", margin: "8px 0", fontSize: 13 }} aria-label={t("Cò của từng sợi")}>{[...yarns].map(([hex, cs]) => (
          <span key={hex} className="chip"><i aria-hidden="true" style={{ display: "inline-block", width: 12, height: 12, borderRadius: 3, background: hex, border: "1px solid rgba(0,0,0,.25)", marginRight: 6, verticalAlign: -1 }} />{t("Cò")} {[...cs].map((c) => c || "–").join(", ")}</span>
        ))}</p>}
        {wasOld && !oldWay() && <label className="a3-ck"><input type="checkbox" checked={g.carriers === "table"} disabled={busy} onChange={(e) => onSaved({ ...g, carriers: e.target.checked ? "table" : "old", saved: undefined })} />{t("Đặt cò theo bảng sợi (nền 5, rồi 4, 3, 2). Bỏ trống thì mẫu cũ giữ cò như trước.")}</label>}
        <div className="field"><label htmlFor="a3code">{t("Mã bài (không bắt buộc)")}</label><input id="a3code" className="input" autoFocus maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <div className="field"><label htmlFor="a3mc">{t("Phần mềm máy")}</label><select id="a3mc" className="input" value={machine} onChange={(e) => setMachine(e.target.value)}>{MACHINES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}</select></div>
        <div className="block info" style={{ margin: "10px 0" }}><Icon n="info" /><span>{t("Mật độ, đường cong cổ và bo cổ là số tạm. Mở từng .DAT trong KnitPaint, dệt thử một mảnh trước.")}</span></div>
        {set.notes.some((n) => n.msg === LOOSE_RIB) && <div className="block warn" role="status"><Icon n="alert" /><span>{t(LOOSE_RIB)}</span></div>}
        {stray.length > 0 && <div className="block warn" role="status"><Icon n="alert" /><span>{t("Gói không có {l}: lưới đã đổi nên mũi sửa ở Studio không còn đúng chỗ.", { l: stray.map((p) => t("{n} mũi sửa tay của {p}", { n: p.stray!, p: t(partName(p.key)).toLowerCase() })).join(", ") })}</span></div>}
        {bad.length > 0 && <div className="block err" role="alert"><Icon n="alert" /><span>{t("Còn lỗi đỏ ở {l}. Sửa xong mới xuất được.", { l: bad.map((p) => t(partName(p.key))).join(", ") })}</span></div>}
        {reds.length > 0 && <div className="block err" role="alert"><Icon n="alert" /><span>{reds.join(" ")}</span></div>}
        {(server.checking || !plan) && <p className="muted" role="status"><span className="spin" /> {t("Máy chủ đang kiểm file sẽ xuất…")}</p>}
        {server.err && <div className="block warn" role="status"><Icon n="alert" /><span>{datText(server.err, lang)}</span></div>}
        {g.differs && <div className="block warn" role="status"><Icon n="alert" /><span>{plan?.stored ? t("Lưới app tính lại khác bản dệt đã lưu. Gói theo bản đã lưu, không theo hình đang xem. Muốn theo lưới mới thì bấm Lưu trước.") : t("Lưới app tính lại khác bản dệt đã lưu. Tạo gói sẽ lưu và xuất theo lưới mới.")}</span></div>}
        {signed.map((l) => <div key={l[0].id} className="block ok"><Icon n="check" /><span>{l.map(names).join(", ")}: {t("{n} mục Vàng đã có chữ ký còn hiệu lực: {name}. Lý do: {reason}", { n: yellowCauses(l.map((p) => ({ name: names(p), findings: p.findings }))).length, ...l[0].signed! })}</span></div>)}
        <SignBox groups={toSign(groups).map((p) => ({ name: names(p), findings: p.findings }))} value={sign} onChange={setSign} disabled={busy} />
        {online === false && <div className="block warn"><Icon n="alert" /><span>{t("Chưa kết nối máy chủ KnitAI. Gói cần máy chủ để ghi BMP và kiểm lại giới hạn máy.")}</span></div>}
        {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 12 }}>
          <button className="btn" disabled={busy} onClick={onClose}>{t("Đóng")}</button>
          <button className="btn primary" disabled={busy || bad.length > 0 || reds.length > 0 || server.checking || !plan || unsigned || online !== true} onClick={build}>{busy ? <><span className="spin" />{t("Đang tạo gói…")}</> : <><Icon n="down" />{t("Tải gói cả áo")}</>}</button>
        </div>
      </div>
    </div>
  );
}
