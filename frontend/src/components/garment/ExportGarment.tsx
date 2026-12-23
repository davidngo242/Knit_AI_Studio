"use client";

/* Xuất cả áo: một gói, mỗi mảnh một thư mục và một file .DAT riêng. */
import { useMemo, useState } from "react";
import Icon from "../Icon";
import SignBox from "../SignBox";
import { useApp, vn } from "../store";
import { useServerCheck } from "../useServerCheck";
import { errorText, exportGarment } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { MACHINES } from "@/lib/knit/constants";
import { redOf, signOf, signReady, yellowOf, type SignText } from "@/lib/knit/sign";
import { collarDoc, inspect, packageOf, pieceDoc, type Fabric } from "@/lib/garment/fabric";
import { saveGarment } from "@/lib/garment/kho";
import { KEYS, type PieceSet } from "@/lib/garment/pieces";
import type { Garment, GarmentSpec } from "@/lib/garment/types";
import { partName } from "./CheckPanel";

export default function ExportGarment({ g, set, spec, parts, shot, onSaved, onClose }: { g: Garment; set: PieceSet; spec: GarmentSpec; parts: Fabric[]; shot: (w: number, h: number) => string; onSaved: (g: Garment) => void; onClose: () => void }) {
  const { t, lang } = useLang();
  const { gauges, online, toast } = useApp(), G = gauges[g.gauge];
  const [code, setCode] = useState("");
  const [machine, setMachine] = useState<string>(MACHINES[0].id);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const bad = parts.filter((p) => p.found.some((f) => f.l === "err")), stray = parts.filter((p) => p.stray);

  /* Máy chủ kiểm từng mảnh trên đúng bản vẽ sẽ xuất: mục Vàng phải ký nhận. */
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const pieces = useMemo(() => parts.map((p) => packageOf(p, g, "", MACHINES[0].id)), [parts, g]);
  const server = useServerCheck(pieces, online), checked = server.out ?? [];
  const yellowN = checked.reduce((n, p) => n + yellowOf(p.findings).length, 0), unsigned = yellowN > 0 && !signReady(sign);
  const reds = checked.flatMap((p) => redOf(p.findings).map((f) => `${t(p.piece)}: ${datText(f.message, lang)}`));
  const pillOf = (p: Fabric, i: number): ["err" | "warn" | "ok", string] =>
    bad.includes(p) || redOf(checked[i]?.findings).length ? ["err", "Đỏ"] : (server.out ? yellowOf(checked[i]?.findings).length : p.found.some((f) => f.l === "warn")) ? ["warn", "Vàng"] : ["ok", "Đạt"];

  const build = async () => {
    setBusy(true); setErr("");
    try {
      await new Promise((r) => setTimeout(r, 30)); // cho nút kịp đổi chữ trước khi tính
      const saved = await saveGarment(g, set, shot(320, 240)), vi = (s: string) => s;
      onSaved(saved);
      const collar = collarDoc(g, set, G, vi), docs = [...KEYS.map((k) => inspect(k, pieceDoc(g, k, spec, set, G, null, vi), G)), ...(collar ? [inspect("collar", collar, G)] : [])];
      const { blob, name } = await exportGarment({
        project_id: saved.sid!, name: g.name.trim() || "Áo 3D", code: code.trim(), size: g.size, gauge: g.gauge, mockup_png: shot(1200, 1200),
        pieces: docs.map((f) => packageOf(f, g, code.trim(), machine)).map((p) => ({ ...p, sign: signOf(checked.find((c) => c.piece === p.piece)?.findings, sign) })),
      });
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
        <ul className="a3-parts">{parts.map((p, i) => (
          <li key={p.key}><span>{t(partName(p.key))}{p.key === "sleeve" ? " · " + t("dệt 2 chiếc") : ""}<br /><small className="muted">{t("{w} kim × {h} hàng", { w: p.doc.P.W, h: p.doc.P.H })} · {vn(p.doc.P.wcm)} × {vn(p.doc.P.hcm)} cm</small></span>
            <span className={"pill " + pillOf(p, i)[0]} style={{ alignSelf: "center" }}>{t(pillOf(p, i)[1])}</span></li>
        ))}</ul>
        <div className="field"><label htmlFor="a3code">{t("Mã bài (không bắt buộc)")}</label><input id="a3code" className="input" autoFocus maxLength={20} value={code} onChange={(e) => setCode(e.target.value)} /></div>
        <div className="field"><label htmlFor="a3mc">{t("Phần mềm máy")}</label><select id="a3mc" className="input" value={machine} onChange={(e) => setMachine(e.target.value)}>{MACHINES.map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}</select></div>
        <div className="block info" style={{ margin: "10px 0" }}><Icon n="info" /><span>{t("Mật độ, đường cong cổ và bo cổ là số tạm. Mở từng .DAT trong KnitPaint, dệt thử một mảnh trước.")}</span></div>
        {stray.length > 0 && <div className="block warn" role="status"><Icon n="alert" /><span>{t("Gói không có {l}: lưới đã đổi nên mũi sửa ở Studio không còn đúng chỗ.", { l: stray.map((p) => t("{n} mũi sửa tay của {p}", { n: p.stray!, p: t(partName(p.key)).toLowerCase() })).join(", ") })}</span></div>}
        {bad.length > 0 && <div className="block err" role="alert"><Icon n="alert" /><span>{t("Còn lỗi đỏ ở {l}. Sửa xong mới xuất được.", { l: bad.map((p) => t(partName(p.key))).join(", ") })}</span></div>}
        {reds.length > 0 && <div className="block err" role="alert"><Icon n="alert" /><span>{reds.join(" ")}</span></div>}
        {server.checking && <p className="muted" role="status"><span className="spin" /> {t("Máy chủ đang kiểm file sẽ xuất…")}</p>}
        {server.err && <div className="block warn" role="status"><Icon n="alert" /><span>{datText(server.err, lang)}</span></div>}
        <SignBox groups={checked.map((p) => ({ name: p.piece, findings: p.findings }))} value={sign} onChange={setSign} disabled={busy} />
        {online === false && <div className="block warn"><Icon n="alert" /><span>{t("Chưa kết nối máy chủ KnitAI. Gói cần máy chủ để ghi BMP và kiểm lại giới hạn máy.")}</span></div>}
        {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
        <div className="row" style={{ justifyContent: "flex-end", marginTop: 12 }}>
          <button className="btn" disabled={busy} onClick={onClose}>{t("Đóng")}</button>
          <button className="btn primary" disabled={busy || bad.length > 0 || reds.length > 0 || server.checking || unsigned || online !== true} onClick={build}>{busy ? <><span className="spin" />{t("Đang tạo gói…")}</> : <><Icon n="down" />{t("Tải gói cả áo")}</>}</button>
        </div>
      </div>
    </div>
  );
}
