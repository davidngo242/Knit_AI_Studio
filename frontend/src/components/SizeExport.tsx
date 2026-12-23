"use client";
/* Xuất xưởng một size khác size đang mở, theo đúng bản dệt đã lưu trong hồ sơ (AG-106). Máy chủ kiểm và đóng gói. */
import { useEffect, useMemo, useState } from "react";
import Icon from "./Icon";
import SignBox from "./SignBox";
import { useServerCheck, type ExportPlan } from "./useServerCheck";
import { useApp } from "./store";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { errorText, exportProgram, getProgram, type ProgramPieceIn } from "@/lib/api";
import { oldWay } from "@/lib/knit/keep";
import { sizeOfDoc } from "@/lib/knit/program";
import { mustSign, redOf, signsOf, toSign, yellowOf, type SignText } from "@/lib/knit/sign";
import type { Doc } from "@/lib/knit/types";

interface Props { doc: Doc; machine: string; code: string; yarnType: string }
interface Kept { name: string; w: number; h: number }

export default function SizeExport({ doc, machine, code, yarnType }: Props) {
  const app = useApp();
  const { t, lang } = useLang();
  const { serverId, rev } = doc, open = sizeOfDoc(doc.P);
  const [got, setGot] = useState<{ id: string; rev: number; sizes: Kept[] } | null>(null);
  const [pick, setPick] = useState("");
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const on = !!serverId && !!rev && !!app.online && !oldWay();

  useEffect(() => {
    if (!on) return;
    let alive = true;
    getProgram(serverId!).then((v) => {
      const sizes = Object.entries(v.program?.pieces.find((p) => p.id === "p1")?.sizes ?? {})
        .flatMap(([name, e]) => (e.color ? [{ name, w: e.color.w, h: e.color.h }] : []));
      if (alive) setGot({ id: serverId!, rev: rev!, sizes });
    }).catch(() => { /* không đọc được hồ sơ: phần xuất chính đã báo */ });
    return () => { alive = false; };
  }, [on, serverId, rev]);

  const others = on && got?.id === serverId && got.rev === rev ? got.sizes.filter((s) => s.name !== open) : [];
  const size = others.find((s) => s.name === pick);
  const plan = useMemo<ExportPlan>(() => ({
    stored: serverId, id: serverId, kind: "app", name: doc.P.name, size: pick,
    program: { pieces: [{ id: "p1" } as ProgramPieceIn] }, old: () => [],
  }), [serverId, doc.P.name, pick]);
  const server = useServerCheck(plan, size && !app.dirty ? app.online : false);
  const checked = size ? server.out?.[0] : undefined, found = checked?.findings;
  const reds = redOf(found), yellows = yellowOf(found), todo = size ? toSign(server.out) : [], unsigned = todo.length > 0 && mustSign(found, sign);

  if (!others.length) return null;

  const build = async () => {
    setErr(""); setBusy(true);
    try {
      const { blob, name } = await exportProgram(serverId!, { size: pick, pieces: ["p1"], machine, code: code.trim(), yarn_type: yarnType.trim(), mockup_png: null, signs: signsOf(server.out, sign) });
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      app.toast(t("Gói đã sẵn sàng, đang tải về"));
    } catch (e) { setErr(datText(errorText(e, t, t("Không tạo được gói")), lang)); } finally { setBusy(false); }
  };

  return (
    <div className="panel">
      <h2>{t("Xuất size khác")}</h2>
      <div className="field"><label htmlFor="xSize">{t("Size đã nhảy trong mẫu này")}</label>
        <select className="input" id="xSize" value={size ? pick : ""} onChange={(e) => { setPick(e.target.value); setSign({ name: "", reason: "" }); setErr(""); }}>
          <option value="">{t("Chọn size")}</option>
          {others.map((s) => <option key={s.name} value={s.name}>{s.name} · {t("{w} kim × {h} hàng", { w: s.w, h: s.h })}</option>)}
        </select></div>
      <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>{t("Gói theo bản dệt đã lưu của size đó, không kèm ảnh mô phỏng. Máy, mã bài và loại sợi lấy ở phần Gói tải về.")}</p>
      {app.dirty ? <div className="block warn" style={{ marginTop: 10 }}><Icon n="alert" /><span>{t("Có thay đổi chưa lưu. Lưu mẫu và tạo lại bản dệt các size ở Studio trước.")}</span></div>
        : size && <>
          <SignBox groups={todo.map((p) => ({ findings: p.findings }))} value={sign} onChange={setSign} disabled={busy} />
          <div style={{ marginTop: 12 }} role="status">
            {server.checking ? <p className="muted" style={{ margin: 0 }}><span className="spin" /> {t("Máy chủ đang kiểm file sẽ xuất…")}</p>
              : server.err ? <div className="block warn"><Icon n="alert" /><span>{datText(server.err, lang)}</span></div>
              : reds.length ? <div className="block err"><Icon n="alert" /><span>{reds.map((f) => datText(f.message, lang)).join(" ")}</span></div>
              : unsigned ? <div className="block warn"><Icon n="alert" /><span>{t("Ghi tên và lý do cho {n} mục Vàng thì mới tạo được gói.", { n: yellows.length })}</span></div>
              : <div className="block ok"><Icon n="check" /><span>{yellows.length ? t("Đã ký nhận {n} mục Vàng, tạo được gói.", { n: yellows.length }) : t("Mọi mục đạt. Sẵn sàng gửi thợ máy.")}</span></div>}
          </div>
          {err && <div className="block err" style={{ marginTop: 10 }} role="alert"><Icon n="alert" /><span>{err}</span></div>}
          <button className="btn primary" style={{ marginTop: 12 }} onClick={build} disabled={busy || server.checking || !!server.err || reds.length > 0 || unsigned}>{busy ? <><span className="spin" />{t("Đang tạo gói…")}</> : <><Icon n="down" />{t("Tạo gói size {s}", { s: pick })}</>}</button>
        </>}
    </div>
  );
}
