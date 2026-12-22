"use client";
/* Tab "Hoa văn" của Studio: đặt hoa văn từ kho lên mảnh rồi chỉnh bằng nút lớn, không cần biết vẽ.
   Mọi thay đổi đi qua `change`, Studio lo hoàn tác, chèn lại mũi bắt sợi và kiểm lại float. */
import { useEffect, useState } from "react";
import Icon from "./Icon";
import ParamField from "./ParamField";
import { useLang } from "@/lib/i18n";
import { errorText, getMotif, listMotifs, type MotifBlock } from "@/lib/api";
import { MOTIF_MAX, MOTIF_MIN, resize } from "@/lib/knit/motif";
import type { GaugeInfo, PlacedMotif, Project } from "@/lib/knit/types";

interface Props {
  P: Project; G: GaugeInfo; k: number; online: boolean | null;
  sel: PlacedMotif | null; onSelect: (id: string | null) => void;
  change: (next: PlacedMotif) => void; remove: () => void; duplicate: () => void; center: () => void;
  add: (b: { name: string; cells: number[][] }) => void; addColor: (hex: string) => void;
}

const REPS: [PlacedMotif["rep"], string][] = [["one", "Một hình"], ["row", "Lặp ngang"], ["fill", "Kín mảnh"]];

export default function MotifPanel({ P, G, k, online, sel, onSelect, change, remove, duplicate, center, add, addColor }: Props) {
  const { t, lang } = useLang();
  const [lib, setLib] = useState<MotifBlock[] | null>(null);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [lockRatio, setLockRatio] = useState(true);
  const [color, setColor] = useState("#b3262e");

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
  /** Tên máy tự đặt lưu bằng tiếng Việt, dịch khi hiện. */
  const label = (name: string) => { const m = /^Hoa văn (\d+)$/.exec(name); return m ? t("Hoa văn {n}", { n: m[1] }) : name; };
  const list = P.motifs ?? [];

  return (
    <div className="rpane" role="tabpanel">
      {!sel && <p className="muted" style={{ margin: "0 0 12px", fontSize: 13 }}>{t("Bấm một hoa văn trên lưới để chọn, kéo để dời, kéo góc để phóng thu. Hình đã vẽ sẵn cũng nhấc lên được; hình dính liền nhau thì kéo khung quanh phần cần lấy.")}</p>}
      {sel && (
        <>
          <section className="pgroup" aria-labelledby="mo-sel">
            <div className="row" style={{ justifyContent: "space-between", marginBottom: 8 }}>
              <h3 id="mo-sel" style={{ margin: 0, fontSize: 15 }}>{label(sel.name)}</h3>
              <button className="btn sm" onClick={() => onSelect(null)}>{t("Xong")}</button>
            </div>
            <div className="mo-acts">
              <button className="btn sm" onClick={center}>{t("Giữa mảnh")}</button>
              <button className="btn sm" onClick={duplicate}>{t("Nhân đôi")}</button>
              <button className="btn sm" aria-pressed={!!sel.flipX} onClick={() => change({ ...sel, flipX: !sel.flipX })}>{t("Lật ngang")}</button>
              <button className="btn sm" aria-pressed={!!sel.flipY} onClick={() => change({ ...sel, flipY: !sel.flipY })}>{t("Lật dọc")}</button>
              <button className="btn sm" onClick={() => change(resize(sel, sel.w * 0.8, sel.h * 0.8, { center: true, keep: true }))}><Icon n="minus" />{t("Nhỏ hơn")}</button>
              <button className="btn sm" onClick={() => change(resize(sel, sel.w * 1.25, sel.h * 1.25, { center: true, keep: true }))}><Icon n="plus" />{t("To hơn")}</button>
            </div>
          </section>
          <section className="pgroup" aria-labelledby="mo-rep">
            <h3 id="mo-rep">{t("Lặp lại")}</h3>
            <div className="seg" role="group" aria-label={t("Lặp lại")}>
              {REPS.map(([id, n]) => <button key={id} aria-pressed={sel.rep === id} onClick={() => change({ ...sel, rep: id })}>{t(n)}</button>)}
            </div>
            {sel.rep !== "one" && <div style={{ marginTop: 8, display: "grid", gap: 8 }}>
              <ParamField id="moGx" label={t("Cách ngang")} value={sel.gx} min={0} max={60} unit={t("mũi")} onChange={(v) => change({ ...sel, gx: v })} />
              {sel.rep === "fill" && <>
                <ParamField id="moGy" label={t("Cách dọc")} value={sel.gy} min={0} max={60} unit={t("hàng")} onChange={(v) => change({ ...sel, gy: v })} />
                <label style={{ fontSize: 13 }}><input type="checkbox" checked={!!sel.stagger} onChange={(e) => change({ ...sel, stagger: e.target.checked })} /> {t("Xếp so le")}</label>
              </>}
            </div>}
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
          <section className="pgroup" aria-labelledby="mo-size">
            <h3 id="mo-size">{t("Cỡ")} <small className="muted" style={{ fontWeight: 400 }}>{cm(sel.w / G.npc)} × {cm(sel.h / G.rpc)} cm</small></h3>
            <div style={{ display: "grid", gap: 8 }}>
              <ParamField id="moW" label={t("Rộng")} value={sel.w} min={MOTIF_MIN} max={Math.min(MOTIF_MAX, Math.max(P.W, sel.w))} unit={t("mũi")} onChange={(v) => change(resize(sel, v, lockRatio ? (sel.h * v) / sel.w : sel.h, { center: true }))} />
              <ParamField id="moH" label={t("Cao")} value={sel.h} min={MOTIF_MIN} max={Math.min(MOTIF_MAX, Math.max(P.H, sel.h))} unit={t("hàng")} onChange={(v) => change(resize(sel, lockRatio ? (sel.w * v) / sel.h : sel.w, v, { center: true }))} />
              <label style={{ fontSize: 13 }}><input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} /> {t("Giữ tỷ lệ")}</label>
            </div>
          </section>
          <button className="btn sm" onClick={remove}><Icon n="trash" />{t("Bỏ hoa văn này")}</button>
        </>
      )}
      {!sel && list.length > 0 && (
        <section className="pgroup" aria-labelledby="mo-list">
          <h3 id="mo-list">{t("Đang có trên mảnh")}</h3>
          <div className="row" style={{ gap: 6 }}>{list.map((m) => <button key={m.id} className="btn sm" onClick={() => onSelect(m.id)}>{label(m.name)}</button>)}</div>
        </section>
      )}
      {!sel && (
        <section className="pgroup" aria-labelledby="mo-lib">
          <h3 id="mo-lib">{t("Thêm hoa văn từ kho")}</h3>
          {online === true ? <>
            <input className="input" style={{ width: "100%", marginBottom: 8 }} type="search" value={q} placeholder={t("Tìm: trái tim, tuần lộc…")} aria-label={t("Tìm hoa văn")} onChange={(e) => setQ(e.target.value)} />
            {lib === null && !err && <p className="muted"><span className="spin" /> {t("Đang tải kho họa tiết…")}</p>}
            <div className="mo-lib">
              {found.map((b) => (
                <button key={b.id} disabled={busy !== null} title={`${b.name} · ${b.width}×${b.height}`} onClick={() => pick(b)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={b.thumb!} alt="" /><span>{b.name}</span>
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
