"use client";

/* Danh sách lấy từ thư viện cho màn Áo 3D: áo đã lưu để mở lại, hoặc hoa văn để đặt lên áo. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import { DRAG, MotifIcon } from "./bits";
import MotifDraw from "../views/MotifDraw";
import { errorText, getMotif, getProject, listMotifs, listProjects, type MotifBlock, type ProjectSummary } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { claimProject } from "@/lib/knit/lock";
import { docFromRecord, settle } from "@/lib/knit/docio";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";
import { BUILTIN } from "@/lib/garment/garment";
import { motifFromDoc, openGarment, type Taken } from "@/lib/garment/kho";
import type { Garment } from "@/lib/garment/types";

const NO_COLORS: string[] = [];
const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d");

export type Src = "garment" | "app" | "motif";

interface Props {
  /** garment: mở áo khác; app: lấy hoa văn từ mẫu đã vẽ; motif: hình có sẵn và kho họa tiết. */
  src: Src; g: Garment; online: boolean | null; gauges: Record<GaugeId, GaugeInfo>; saved: boolean;
  onOpen?: (g: Garment) => void; onTake?: (d: Taken) => void; onBlock?: (b: MotifBlock) => void; onAdd?: (id: string) => void; onNote?: (m: string) => void;
}

export default function KhoPanel({ src, g, online, gauges, saved, onOpen, onTake, onBlock, onAdd, onNote }: Props) {
  const t = useT();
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
    onOpen?.(mark ? { ...item, saved: undefined } : item);
    if (note) onNote?.(note);
  });
  const take = (it: ProjectSummary) => run(it.id, async () => {
    const d = docFromRecord(await getProject(it.id)), got = motifFromDoc(d, gauges[d.P.gauge]);
    if (!got) throw new Error(t("Mẫu này chỉ có một màu, không có hoa văn để lấy."));
    onTake?.(got);
  });
  const pick = (b: MotifBlock) => run(b.id, async () => {
    const full = await getMotif(b.id);
    if (!full.cells?.length) throw new Error(t("Khối này không có lưới mũi."));
    onBlock?.(full);
  });

  const list = src !== "motif" && items?.src === src ? items.list : null;
  const hit = (...names: string[]) => !q.trim() || names.some((n) => plain(n).includes(plain(q.trim())));
  const ready = src === "motif" ? BUILTIN.filter((m) => hit(m.name, t(m.name))) : [];
  const found = src === "motif" ? blocks?.filter((b) => hit(b.name, ...b.aliases)) ?? null : null;
  const n = src === "motif" ? found?.length : list?.length;
  return (
    <div className="a3-kho">
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("Tìm theo tên")} aria-label={t("Tìm trong kho")} />
      {!!ready.length && <div className="a3-lib">{ready.map((m) => <button key={m.id} type="button" draggable onDragStart={(e) => { e.dataTransfer.setData(DRAG, m.id); e.dataTransfer.effectAllowed = "copy"; }} onClick={() => onAdd?.(m.id)}><MotifIcon m={m} colors={NO_COLORS} ground={g.ground} />{t(m.name)}</button>)}</div>}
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
      {n === 0 && !ready.length && <p className="a3-s">{q.trim() ? t("Không có mẫu khớp") : src === "garment" ? t("Chưa có áo 3D nào. Bấm Lưu để cất áo đang vẽ.") : t("Chưa có mẫu nào.")}</p>}
      {src === "motif" && q.trim() && n === 0 && !ready.length && online && <MotifDraw key={q.trim()} text={q.trim()} gauge={g.gauge} colors={[g.ground, "#efe6d2"]} onDone={(b) => { setReload((x) => x + 1); if (b.cells?.length) onBlock?.(b); }} />}
    </div>
  );
}
