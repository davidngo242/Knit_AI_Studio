"use client";

/* Kho của màn Áo 3D: lưu áo thành mẫu, mở lại, lấy hoa văn từ mẫu vẽ kỹ thuật hoặc kho họa tiết đặt lên áo. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import KnitLog from "../KnitLog";
import MotifDraw from "../views/MotifDraw";
import { errorText, getMotif, getProject, listMotifs, listProjects, type MotifBlock, type ProjectSummary } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { claimProject } from "@/lib/knit/lock";
import { docFromRecord, settle } from "@/lib/knit/docio";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";
import { motifFromDoc, openGarment, type Taken } from "@/lib/garment/kho";
import type { Garment } from "@/lib/garment/types";

type Src = "garment" | "app" | "motif";
const SRCS: [Src, string][] = [["garment", "Vẽ 3D"], ["app", "Vẽ kỹ thuật"], ["motif", "Họa tiết"]];
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

interface Props {
  g: Garment; online: boolean | null; gauges: Record<GaugeId, GaugeInfo>; saved: boolean; busy: boolean;
  onName: (name: string) => void; onSave: () => void; onSaveAs: () => void; onNew: () => void;
  onOpen: (g: Garment) => void; onTake: (d: Taken) => void; onBlock: (b: MotifBlock) => void; onNote: (m: string) => void;
}

export default function KhoPanel({ g, online, gauges, saved, busy, onName, onSave, onSaveAs, onNew, onOpen, onTake, onBlock, onNote }: Props) {
  const t = useT();
  const [src, setSrc] = useState<Src>("garment");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<{ src: Src; q: string; list: ProjectSummary[] } | null>(null);
  const [blocks, setBlocks] = useState<MotifBlock[] | null>(null);
  const [wait, setWait] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (online !== true) return;
    let off = false;
    const fail = (e: unknown) => { if (!off) setErr(errorText(e, t, t("Không tải được thư viện."))); };
    const tm = setTimeout(() => {
      if (src === "motif") listMotifs("named").then((r) => { if (!off) { setBlocks(r.items.filter((b) => b.thumb)); setErr(""); } }).catch(fail);
      else listProjects(q.trim(), "all", "new", src).then((list) => { if (!off) { setItems({ src, q, list }); setErr(""); } }).catch(fail);
    }, q ? 250 : 0);
    return () => { off = true; clearTimeout(tm); };
  }, [online, src, q, reload, g.saved, t]);

  const run = async (id: string, fn: () => Promise<void>) => {
    setWait(id); setErr("");
    try { await fn(); } catch (e) { setErr(errorText(e, t, t("Không mở được mẫu"))); } finally { setWait(null); }
  };
  const open = (it: ProjectSummary) => run(it.id, async () => {
    if (!saved && !window.confirm(t("Áo 3D đang mở chưa lưu vào thư viện. Mở mẫu khác?"))) return;
    const got = await openGarment(it.id, gauges);
    if (!(await claimProject(it.id, t))) return;
    const { item, mark, note } = settle(got, (m) => window.confirm(m), t, it.name);
    onOpen(mark ? { ...item, saved: undefined } : item);
    if (note) onNote(note);
  });
  const take = (it: ProjectSummary) => run(it.id, async () => {
    const d = docFromRecord(await getProject(it.id)), got = motifFromDoc(d, gauges[d.P.gauge]);
    if (!got) throw new Error(t("Mẫu này chỉ có một màu, không có hoa văn để lấy."));
    onTake(got);
  });
  const pick = (b: MotifBlock) => run(b.id, async () => {
    const full = await getMotif(b.id);
    if (!full.cells?.length) throw new Error(t("Khối này không có lưới mũi."));
    onBlock(full);
  });

  const list = src !== "motif" && items?.src === src ? items.list : null;
  const found = src === "motif" ? blocks?.filter((b) => !q.trim() || [b.name, ...b.aliases].some((n) => plain(n).includes(plain(q.trim())))) ?? null : null;
  const n = src === "motif" ? found?.length : list?.length;
  return (
    <div className="a3-kho">
      <div className="field"><label htmlFor="a3n0">{t("Tên áo")}</label><input id="a3n0" className="input" maxLength={120} value={g.name} onChange={(e) => onName(e.target.value)} /></div>
      <div className="row" style={{ gap: 6, flexWrap: "wrap" }}>
        <button className="btn sm primary" disabled={busy || saved || online !== true} onClick={onSave}>{saved ? t("Đã lưu") : t("Lưu")}</button>
        {g.sid && <button className="btn sm" disabled={busy || online !== true} onClick={onSaveAs}>{t("Lưu thành mẫu mới")}</button>}
        <button className="btn sm" disabled={busy} onClick={onNew}><Icon n="plus" />{t("Áo mới")}</button>
      </div>
      {g.sid && online && <KnitLog key={g.sid} id={g.sid} size={g.size} />}
      <div className="seg" role="group" aria-label={t("Chọn nguồn mẫu")}>{SRCS.map(([k, name]) => <button key={k} type="button" aria-pressed={src === k} onClick={() => { setSrc(k); setErr(""); }}>{t(name)}</button>)}</div>
      <p className="a3-s">{src === "garment" ? t("Bấm một áo để mở ra vẽ tiếp.") : src === "app" ? t("Bấm một mẫu vẽ ở Studio để đặt hoa văn của mẫu đó lên áo.") : t("Bấm một họa tiết để đặt lên áo, giữ đúng từng mũi.")}</p>
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Tìm theo tên")} aria-label={t("Tìm trong kho")} />
      {online === false && <p className="a3-s">{t("Thư viện cần máy chủ KnitAI")}</p>}
      {err && <div className="block err" role="alert"><Icon n="alert" /><span style={{ flex: 1 }}>{err}</span><button className="btn sm" onClick={() => setReload((x) => x + 1)}>{t("Thử lại")}</button></div>}
      {online && !err && n === undefined && <p className="a3-s" role="status"><span className="spin" /> {t("Đang tải thư viện…")}</p>}
      {!!n && <ul className="a3-cards">
        {list?.map((it) => (
          <li key={it.id}><button type="button" disabled={wait !== null} onClick={() => (src === "garment" ? open(it) : take(it))}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.thumb} alt="" /><b>{it.name}</b><small>{wait === it.id ? t("Đang mở…") : `${it.gauge} · ${it.needles}×${it.rows}`}</small>
          </button></li>
        ))}
        {found?.map((b) => (
          <li key={b.id}><button type="button" disabled={wait !== null} title={t(b.label_text)} onClick={() => pick(b)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="dots" src={b.thumb!} alt="" /><b>{t(b.name)}</b><small>{t("{w}×{h} mũi", { w: b.width, h: b.height })}{b.label === "verified_workshop" ? " · " + t("Đã dệt đạt") : ""}</small>
          </button></li>
        ))}
      </ul>}
      {n === 0 && <p className="a3-s">{q.trim() ? t("Không có mẫu khớp") : src === "garment" ? t("Chưa có áo 3D nào. Bấm Lưu để cất áo đang vẽ.") : t("Chưa có mẫu nào.")}</p>}
      {src === "motif" && q.trim() && n === 0 && online && <MotifDraw key={q.trim()} text={q.trim()} gauge={g.gauge} colors={[g.ground, "#efe6d2"]} onDone={(b) => { setReload((x) => x + 1); if (b.cells?.length) onBlock(b); }} />}
    </div>
  );
}
