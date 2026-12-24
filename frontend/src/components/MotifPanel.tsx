"use client";
/* Tab "Hoa văn" của Studio: engine nhận diện từng họa tiết trên mảnh (lớp nền bo, nền, sọc không kéo), mỗi họa tiết
   đặt, cỡ, kéo riêng với gợi ý riêng; Gộp, Tách, Ẩn, Nhận diện lại; báo chồng lấn. Thêm hoa văn từ kho như trước.
   Mọi thay đổi đi qua `change` / `setList`, Studio lo hoàn tác, chèn lại mũi bắt sợi và kiểm lại float. */
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import InfoTip from "./InfoTip";
import { GapFigure, RepIcon, SpotIcon, type Gap } from "./MotifFigures";
import ParamField from "./ParamField";
import { useLang } from "@/lib/i18n";
import { errorText, getMotif, listMotifs, type MotifBlock } from "@/lib/api";
import { MOTIF_MAX, MOTIF_MIN, renderMotif, resize, withAnchor } from "@/lib/knit/motif";
import { adviceFor, canSplit, clashes, hemDrawn, mergeMotifs, onHem, placeAt, quickSpots, setRep, splitMotif } from "@/lib/knit/layout";
import { rowNo } from "@/lib/knit/checks";
import type { GaugeInfo, MotifRep, PlacedMotif, Project } from "@/lib/knit/types";

interface Props {
  P: Project; G: GaugeInfo; k: number; online: boolean | null;
  sel: PlacedMotif | null; onSelect: (id: string | null) => void;
  change: (next: PlacedMotif) => void; remove: () => void; duplicate: () => void; center: () => void;
  add: (b: { name: string; cells: number[][] }) => void; addColor: (hex: string) => void;
  /** Nhận diện (lại) mọi họa tiết trên lưới đang thấy. */
  detect: () => void;
  /** Làm trơn bo gấu (bỏ phần hình của ảnh nằm trong bo). */
  cleanHem: () => void;
  /** Thay cả danh sách vật thể (gộp, tách, ẩn, đổi cách đặt) thành một bước hoàn tác. */
  setList: (list: PlacedMotif[], msg: string, sel?: string | null) => void;
}

const REPS: [MotifRep, string][] = [["orig", "Giữ chỗ cũ"], ["one", "Đặt một lần"], ["row", "Lặp một hàng"], ["col", "Lặp một cột"], ["fill", "Lặp kín"]];
const REP_N = Object.fromEntries(REPS) as Record<MotifRep, string>;

/** Ảnh nhỏ của họa tiết theo bảng màu mẫu; `ratio` = cao / rộng của một mũi, để hình không bị kéo dài. */
function Thumb({ mo, pal, bg, ratio }: { mo: PlacedMotif; pal: string[]; bg: string; ratio: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const g = renderMotif(mo), k = Math.max(2, Math.floor(80 / Math.max(mo.w, mo.h * ratio)));
    const y = (r: number) => Math.round(r * k * ratio);
    cv.width = mo.w * k; cv.height = Math.max(1, y(mo.h));
    const x = cv.getContext("2d")!;
    g.forEach((row, r) => row.forEach((v, c) => { if (v >= 0) { x.fillStyle = pal[v] ?? "#888"; x.fillRect(c * k, y(r), k, y(r + 1) - y(r)); } }));
  }, [mo, pal, ratio]);
  return <canvas ref={ref} className="othumb" style={{ background: bg }} aria-hidden="true" />;
}

export default function MotifPanel({ P, G, k, online, sel, onSelect, change, remove, duplicate, center, add, addColor, detect, cleanHem, setList }: Props) {
  const { t, lang } = useLang();
  const [lib, setLib] = useState<MotifBlock[] | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [lockRatio, setLockRatio] = useState(true);
  const [color, setColor] = useState("#b3262e");
  const [marked, setMarked] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [gap, setGap] = useState<Gap | null>(null); // đoạn đang sáng trên hình cỡ và khoảng cách
  const lit = (k: Gap) => ({ onFocus: () => setGap(k), onMouseEnter: () => setGap(k) });
  const repeats = sel?.rep === "row" || sel?.rep === "col" || sel?.rep === "fill";

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    listMotifs("named").then((r) => { if (alive) setLib(r.items.filter((b) => b.thumb)); }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được kho họa tiết."))); });
    return () => { alive = false; };
  }, [online, t]);

  const pick = async (b: MotifBlock) => {
    setBusy(b.id); setErr("");
    try {
      const full = await getMotif(b.id);
      if (!full.cells?.length) throw new Error(t("Khối này không có lưới mũi."));
      add({ name: full.name, cells: full.cells });
    } catch (e) { setErr(errorText(e, t, t("Không lấy được hoa văn"))); } finally { setBusy(null); }
  };

  const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
  const found = (lib ?? []).filter((b) => !q.trim() || [b.name, ...b.aliases].some((n) => plain(n).includes(plain(q.trim()))));
  const cm = (v: number) => { const s = v.toFixed(1); return lang === "vi" ? s.replace(".", ",") : s; };
  /** Tên máy tự đặt lưu bằng tiếng Việt, dịch khi hiện: "Hoa văn 3", "Chữ (cắt ở mép) 2", "Họa tiết · phần 1"… */
  const label = (name: string): string => {
    let m = /^Hoa văn (\d+)$/.exec(name);
    if (m) return t("Hoa văn {n}", { n: m[1] });
    m = /^(.*) · phần (\d+)$/.exec(name);
    if (m) return t("{s} · phần {n}", { s: label(m[1]), n: m[2] });
    m = /^(.*) \((\d+)\)$/.exec(name);
    if (m) return `${label(m[1])} (${m[2]})`;
    m = /^(.*?)( \(cắt ở mép\))?( \d+)?$/.exec(name)!;
    return t(m[1]) + (m[2] ? " " + t("(cắt ở mép)") : "") + (m[3] ?? "");
  };
  const list = P.motifs ?? [], L = P.layers;
  const picked = marked.filter((id) => list.some((x) => x.id === id));
  const clash = clashes(P), hem = L ? onHem(P) : [], hemPix = !!L && hemDrawn(P);
  const byId = (id: string) => list.find((x) => x.id === id);
  const colN = (v: number) => t(P.names[v] ?? "") || t("màu {n}", { n: v });
  const adv = sel ? adviceFor(P, sel) : null;
  const scale = sel ? Math.round((sel.w / (sel.cells[0]?.length || sel.w)) * 100) : 100;

  const doMerge = () => {
    const r = mergeMotifs(P, picked); if (!r) return;
    setMarked([]);
    setList(r.list, r.kept > 1 ? t("Đã gộp {n} họa tiết, giữ {k} bản", { n: picked.length, k: r.kept }) : t("Đã gộp {n} họa tiết thành một", { n: picked.length }), r.mo.id);
  };
  const doSplit = () => {
    if (!sel) return;
    const r = splitMotif(P, sel.id);
    if (!r) { setNote(t("Họa tiết này là một vùng liền, không tách thêm được")); return; }
    setList(r.list, t("Đã tách thành {n} họa tiết", { n: r.n }), r.first.id);
  };
  const toggleHide = (mo: PlacedMotif) => setList(list.map((x) => (x.id === mo.id ? { ...x, hidden: !x.hidden } : x)), mo.hidden ? t("Đã hiện {s}. Ctrl+Z để hoàn tác.", { s: label(mo.name) }) : t("Đã ẩn {s}. Ctrl+Z để hoàn tác.", { s: label(mo.name) }), mo.id);
  const pickRep = (rep: MotifRep) => {
    if (!sel) return;
    const r = setRep(list, sel.id, rep);
    setList(r.list, r.hidden ? t("Đã ẩn {n} nhóm cắt ở mép, vì lặp đã phủ tới mép", { n: r.hidden }) : t("Đã đổi cách đặt: {s}", { s: t(REP_N[rep]) }), sel.id);
  };
  const useAdvice = () => {
    if (!sel || !adv) return;
    const r = setRep(list, sel.id, adv.rep), mo = r.list.find((x) => x.id === sel.id)!;
    const at = adv.at ? placeAt(P, mo, adv.at.cx, adv.at.cy) : null;
    setList(r.list.map((x) => (x.id === sel.id && at ? withAnchor(x, at.r, at.c) : x)), t("Đã dùng gợi ý: {s}", { s: t(REP_N[adv.rep]) }), sel.id);
  };

  return (
    <div className="rpane" role="tabpanel">
      <section className="pgroup" aria-labelledby="mo-layers">
        <div className="row" style={{ justifyContent: "space-between", gap: 6, marginBottom: 6 }}>
          <h3 id="mo-layers" style={{ margin: 0 }}>{t("Họa tiết trên mảnh")}{L && <> <InfoTip text={<>{t("Tách được {n} họa tiết · nền {c}", { n: list.length, c: colN(L.bg) })}{L.bands.length ? " · " + t("{n} dải sọc", { n: L.bands.length }) : ""}{L.kept ? " · " + t("{n} đốm lẻ giữ trên nền", { n: L.kept }) : ""}{L.left ? " · " + t("{n} nhóm nhỏ ngoài danh sách, giữ trên nền", { n: L.left }) : ""}</>} /></>}</h3>
          <button className={"btn sm" + (L || list.length ? "" : " primary")} onClick={() => { setMarked([]); setNote(""); detect(); }} title={t("Tách lưới thành bo, nền, sọc và từng họa tiết. Gộp hoặc tách khi AI nhận sai.")}>{L ? t("Nhận diện lại") : t("Tách họa tiết để chỉnh")}</button>
        </div>
                {list.length > 0 && <div className="olist" role="list">
          {list.map((x) => (
            <div key={x.id} role="listitem" className={"orow" + (x.id === sel?.id ? " on" : "") + (x.hidden ? " off" : "")}>
              <input type="checkbox" checked={marked.includes(x.id)} aria-label={t("Chọn {s} để gộp", { s: label(x.name) })} onChange={(e) => setMarked(e.target.checked ? [...marked, x.id] : marked.filter((y) => y !== x.id))} />
              <button className="osel" aria-pressed={x.id === sel?.id} onClick={() => onSelect(x.id === sel?.id ? null : x.id)}>
                <Thumb mo={x} pal={P.pal} bg={P.pal[L?.bg ?? 0]} ratio={G.npc / G.rpc} />
                <span><span><b>{label(x.name)}</b>{x.rep === "orig" && (x.inst?.length ?? 1) > 1 && <span className="muted"> ×{x.inst!.length}</span>}</span>
                  <small className="muted mono">{x.w}×{x.h} · {t(REP_N[x.rep])}{x.hidden ? " · " + t("ẩn") : ""}</small></span>
              </button>
              <button className="btn sm" onClick={() => toggleHide(x)} aria-label={(x.hidden ? t("Hiện") : t("Ẩn")) + " " + label(x.name)}>{x.hidden ? t("Hiện") : t("Ẩn")}</button>
            </div>
          ))}
        </div>}
        {list.length > 0 && (list.length > 1 || (sel && canSplit(P, sel))) && <div className="row" style={{ gap: 6, marginTop: 8 }}>
          <button className="btn sm" disabled={picked.length < 2} onClick={doMerge}>{picked.length >= 2 ? t("Gộp {n}", { n: picked.length }) : t("Gộp")}</button>
          <button className="btn sm" disabled={!sel || !canSplit(P, sel)} onClick={doSplit}>{t("Tách")}</button>
        </div>}
        {note && <p className="muted" role="status" style={{ fontSize: 12.5, margin: "6px 0 0" }}>{note}</p>}
        {clash.slice(0, 3).map(([a, b]) => { const A = byId(a), B = byId(b); return A && B ? (
          <div key={a + b} className="block warn" style={{ marginTop: 8 }}><Icon n="alert" /><span>{t("{b} đang chồng lên {a}. Kéo ra chỗ khác, giảm cỡ hoặc tăng khoảng cách.", { a: label(A.name), b: label(B.name) })}</span></div>
        ) : null; })}
        {(hem.length > 0 || hemPix) && <div className="block warn" style={{ marginTop: 8 }}><Icon n="alert" /><span>
          {hem.length > 0 && <>{t("{s} chạm bo gấu: hoa văn không dệt trong bo. Kéo lên trên bo để thấy đủ hình.", { s: hem.slice(0, 3).map((id) => label(byId(id)!.name)).join(", ") + (hem.length > 3 ? "…" : "") })} </>}
          {hemPix && <>{t("Bo gấu còn hình của ảnh gốc.")} <button className="linkb" onClick={cleanHem}>{t("Làm trơn bo")}</button></>}
        </span></div>}
        {L && <details style={{ marginTop: 8, fontSize: 13 }}>
          <summary style={{ cursor: "pointer", fontWeight: 600, minHeight: 32 }}>{t("Lớp nền (không kéo)")}</summary>
          <ul className="cfg" style={{ marginTop: 6 }}>
            <li><span className="k">{t("Nền")}</span><span className="v">{colN(L.bg)}</span></li>
            {L.bands.map((b, i) => <li key={i}><span className="k">{t("Sọc {c}", { c: colN(b.col) })}</span><span className="v mono">{t("hàng {s}", { s: b.r0 === b.r1 ? String(rowNo(P, b.r0)) : `${rowNo(P, b.r1)}–${rowNo(P, b.r0)}` })}</span></li>)}
            <li><span className="k">{t("Bo")}</span><span className="v">{P.rib === "hem" ? t("Bo gấu, {n} hàng", { n: P.ribN }) : t("Bo mép trên, dưới")}</span></li>
          </ul>
        </details>}
      </section>
      {sel && (
        <>
          <section className="pgroup" aria-labelledby="mo-sel">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <h3 id="mo-sel" style={{ margin: 0, fontSize: 15 }}>{label(sel.name)}{sel.rep === "orig" && (sel.inst?.length ?? 1) > 1 ? ` ×${sel.inst!.length}` : ""}</h3>
              <button className="btn sm" onClick={() => onSelect(null)}>{t("Xong")}</button>
            </div>
            <div className="picks" role="group" aria-label={t("Cách đặt")}>
              {REPS.map(([id, n]) => (
                <button key={id} type="button" aria-pressed={sel.rep === id} title={adv && id === adv.rep ? t("AI gợi ý") + ": " + t(adv.text) : undefined} onClick={() => pickRep(id)}>
                  <RepIcon rep={id} /><span>{t(n)}</span>{adv && id === adv.rep && <i className="ai" aria-label={t("AI gợi ý")}><Icon n="spark" /></i>}
                </button>
              ))}
            </div>
            {adv && (sel.rep !== adv.rep || adv.at) && <button className="btn sm" style={{ marginTop: 8 }} title={t(adv.text)} onClick={useAdvice}><Icon n="spark" />{t("Dùng gợi ý")}: {t(REP_N[adv.rep])}</button>}
            <div className="pfield" style={{ marginTop: 10 }}>
              <label htmlFor="moSc" style={{ fontSize: 13, fontWeight: 600 }}>{t("Cỡ")} <output className="mono">{scale}%</output></label>
              <input id="moSc" type="range" min={50} max={200} step={10} value={Math.max(50, Math.min(200, scale))} style={{ width: "100%" }}
                onChange={(e) => { const f = +e.target.value / 100, sw = sel.cells[0]?.length || sel.w, sh = sel.cells.length || sel.h; change(resize(sel, sw * f, sh * f, { center: true })); }} />
            </div>
            {sel.rep !== "orig" && <div className="pfield" style={{ marginTop: 10 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>{t("Vị trí")}</span>
              <div className="picks four">
                {quickSpots(P).map(([n, cx, cy]) => <button key={n} type="button" title={t(n)} onClick={() => { const at = placeAt(P, sel, cx, P.rib === "edge" ? undefined : cy); change(withAnchor(sel, at.r, at.c)); }}><SpotIcon cx={cx} cy={cy} flat={P.rib === "edge"} /><span>{t(n)}</span></button>)}
              </div>
            </div>}
          </section>
          <section className="pgroup" aria-labelledby="mo-act">
            <h3 id="mo-act">{t("Chỉnh")}</h3>
            <div className="mo-acts">
              <button className="btn sm" onClick={center}>{t("Giữa mảnh")}</button>
              <button className="btn sm" onClick={duplicate}>{t("Nhân đôi")}</button>
              <button className="btn sm" aria-pressed={!!sel.flipX} onClick={() => change({ ...sel, flipX: !sel.flipX })}>{t("Lật ngang")}</button>
              <button className="btn sm" aria-pressed={!!sel.flipY} onClick={() => change({ ...sel, flipY: !sel.flipY })}>{t("Lật dọc")}</button>
              <button className="btn sm" onClick={() => change(resize(sel, sel.w * 0.8, sel.h * 0.8, { center: true, keep: true }))}><Icon n="minus" />{t("Nhỏ hơn")}</button>
              <button className="btn sm" onClick={() => change(resize(sel, sel.w * 1.25, sel.h * 1.25, { center: true, keep: true }))}><Icon n="plus" />{t("To hơn")}</button>
            </div>
          </section>
          <section className="pgroup" aria-labelledby="mo-size">
            <h3 id="mo-size">{repeats ? t("Cỡ và khoảng cách") : t("Cỡ")} <small className="muted" style={{ fontWeight: 400 }}>{cm(sel.w / G.npc)} × {cm(sel.h / G.rpc)} cm</small></h3>
            <GapFigure on={gap} row={sel.rep === "row" || sel.rep === "fill"} col={sel.rep === "col" || sel.rep === "fill"} stagger={sel.rep === "fill" && !!sel.stagger} label={t("Hình cỡ và khoảng cách")} />
            <div style={{ display: "grid", gap: 8 }}>
              <div {...lit("w")}><ParamField id="moW" label={t("Rộng")} value={sel.w} min={MOTIF_MIN} max={Math.min(MOTIF_MAX, Math.max(P.W, sel.w))} unit={t("mũi")} onChange={(v) => change(resize(sel, v, lockRatio ? (sel.h * v) / sel.w : sel.h, { center: true }))} /></div>
              <div {...lit("h")}><ParamField id="moH" label={t("Cao")} value={sel.h} min={MOTIF_MIN} max={Math.min(MOTIF_MAX, Math.max(P.H, sel.h))} unit={t("hàng")} onChange={(v) => change(resize(sel, lockRatio ? (sel.w * v) / sel.h : sel.w, v, { center: true }))} /></div>
              <label style={{ fontSize: 13 }}><input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} /> {t("Giữ tỷ lệ")}</label>
              {(sel.rep === "row" || sel.rep === "fill") && <div {...lit("gx")}><ParamField id="moGx" label={t("Cách ngang")} value={sel.gx} min={0} max={60} unit={t("mũi")} onChange={(v) => change({ ...sel, gx: v })} /></div>}
              {(sel.rep === "col" || sel.rep === "fill") && <div {...lit("gy")}><ParamField id="moGy" label={t("Cách dọc")} value={sel.gy} min={0} max={60} unit={t("hàng")} onChange={(v) => change({ ...sel, gy: v })} /></div>}
              {sel.rep === "fill" && <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!sel.stagger} onChange={(e) => change({ ...sel, stagger: e.target.checked })} /> {t("Xếp so le")}</label>}
            </div>
          </section>
          <section className="pgroup" aria-labelledby="mo-col">
            <h3 id="mo-col">{t("Màu hoa văn")}</h3>
            {sel.colors.map((c, i) => i > 0 && sel.cells.some((r) => r.includes(i)) && (
              <div className="row" key={i} style={{ gap: 6, marginBottom: 6 }} role="group" aria-label={t("Màu {n} của hoa văn", { n: i })}>
                {P.pal.slice(0, k).map((hex, j) => (
                  <button key={j} className="mo-sw" aria-pressed={c === j} title={t(P.names[j])} aria-label={t(P.names[j])} style={{ background: hex }} onClick={() => change({ ...sel, colors: sel.colors.map((x, y) => (y === i ? j : x)) })} />
                ))}
              </div>
            ))}
            {k < G.maxColors && <div className="row" style={{ gap: 8 }}>
              <input type="color" value={color} aria-label={t("Màu sợi mới")} onChange={(e) => setColor(e.target.value)} />
              <button className="btn sm" onClick={() => addColor(color)}><Icon n="plus" />{t("Thêm màu sợi")}</button>
            </div>}
          </section>
          <button className="btn sm" onClick={remove}><Icon n="trash" />{t("Bỏ hoa văn này")}</button>
        </>
      )}
      {!sel && (
        <section className="pgroup" aria-labelledby="mo-lib">
          <h3 id="mo-lib">{t("Thêm hoa văn từ kho")}</h3>
          {online === true ? <>
            <input className="input" style={{ width: "100%", marginBottom: 8 }} type="search" value={q} placeholder={t("Tìm: trái tim, tuần lộc…")} aria-label={t("Tìm hoa văn")} onChange={(e) => setQ(e.target.value)} />
            {lib === null && !err && <p className="muted"><span className="spin" /> {t("Đang tải kho họa tiết…")}</p>}
            <div className="mo-lib">
              {found.map((b) => (
                <button key={b.id} disabled={busy !== null} title={`${t(b.name)} · ${b.width}×${b.height}`} onClick={() => pick(b)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.thumb!} alt="" /><span>{t(b.name)}</span>
                </button>
              ))}
            </div>
            {lib !== null && !found.length && <p className="muted" style={{ fontSize: 13 }}>{t("Không có hoa văn nào khớp.")}</p>}
          </> : <p className="muted" style={{ fontSize: 13 }}>{t("Cần máy chủ KnitAI để mở kho hoa văn.")}</p>}
        </section>
      )}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </div>
  );
}
