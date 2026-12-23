"use client";
/* Tab "Mảnh" của Studio: đổi size, mở mảnh khác cùng bộ, sửa số đo, xem lịch tăng giảm mũi. Hình mảnh do máy chủ tính lại. */
import { useEffect, useState } from "react";
import Icon from "./Icon";
import InfoTip from "./InfoTip";
import PieceFigure, { DIM_OF, type Dim } from "./PieceFigure";
import SizeGrade from "./SizeGrade";
import { useApp } from "./store";
import { useLang } from "@/lib/i18n";
import { errorText, shapePieces, type ShapePieceOut, type ShapeReq } from "@/lib/api";
import { MEAS_LABEL, fieldsOf } from "@/lib/knit/pieceShape";
import { densityOf, pinned } from "@/lib/knit/pins";
import type { PieceShape, Project } from "@/lib/knit/types";
import { changeText, rowChanges } from "@/lib/schedule";

interface Props {
  P: Project; shape: PieceShape;
  /** Mật độ, ngưỡng của mẫu khác hồ sơ máy hiện tại; null = không khác. */
  older: { own: string; now: string } | null;
  refit: (req: ShapeReq) => Promise<void>;
  /** Tính lại theo hồ sơ máy hiện tại. */
  renew: (req: ShapeReq) => Promise<void>;
  toSize: (size: number) => Promise<void>;
  toPart: (part: string) => Promise<void>;
}

const valuesOf = (r: ShapeReq): Record<string, number> =>
  r.kind === "band" ? { width_cm: r.width_cm ?? 0, height_cm: r.height_cm ?? 0 } : r.measurements ?? {};

export default function PiecePanel({ P, shape, older, refit, renew, toSize, toPart }: Props) {
  const { t, lang } = useLang();
  const part = shape.parts.find((p) => p.id === shape.part)!, req = part.reqs[shape.size];
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [dim, setDim] = useState<Dim | null>(null);
  const keys = fieldsOf(req).filter((k) => valuesOf(req)[k] !== undefined);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr("");
    try { await fn(); setDraft({}); } catch (e) { setErr(errorText(e, t, t("Không tính được"))); } finally { setBusy(false); }
  };
  const num = (v: number) => (lang === "vi" ? String(v).replace(".", ",") : String(v));
  const apply = () => run(async () => {
    const next = { ...valuesOf(req) };
    for (const [k, s] of Object.entries(draft)) {
      const v = Number(s.replace(",", "."));
      if (!(v > 0)) throw new Error(t("Số đo phải lớn hơn 0"));
      next[k] = v;
    }
    await refit(req.kind === "band" ? { ...req, ...next } : { ...req, measurements: next });
  });

  return (
    <div className="rpane" role="tabpanel">
      <p style={{ margin: "0 0 14px", fontSize: 13.5 }}><b>{t(part.n)}</b> · {t("{w} kim × {h} hàng", { w: P.W, h: P.H })}</p>
      {older && <section className="pgroup" aria-labelledby="pp-dens">
        <h3 id="pp-dens">{t("Mật độ")}</h3>
        <p className="phelp">{t("Mẫu này tính theo {own}. Hồ sơ máy hiện tại: {now}. Lưới giữ nguyên tới khi bấm tính lại.", older)}</p>
        <button className="btn sm" disabled={busy} onClick={() => run(() => renew(req))}>{t("Tính lại theo số hiện tại")}</button>
        <p className="phelp">{t("Tính lại thì hình mảnh giữ số đo cm, hoa văn giữ số mũi nên to nhỏ khác đi. Ctrl+Z để hoàn tác.")}</p>
      </section>}
      {shape.sizes.length > 1 && <section className="pgroup" aria-labelledby="pp-size">
        <h3 id="pp-size">{t("Size")} <InfoTip text={t("Đổi size mở một bản riêng, hoa văn giữ chỗ so với tâm và cổ. Bản đang mở được lưu trước.")} /></h3>
        <div className="seg" role="group" aria-label={t("Size")}>{shape.sizes.map((s, i) => <button key={s} aria-pressed={i === shape.size} disabled={busy} onClick={() => i !== shape.size && run(() => toSize(i))}>{s}</button>)}</div>
      </section>}
      <section className="pgroup" aria-labelledby="pp-meas">
        <h3 id="pp-meas">{t("Số đo")} <small className="muted" style={{ fontWeight: 400 }}>cm</small>{(req.kind === "front" || req.kind === "back") && <> <InfoTip text={t("Ngực, dài, nách, vai và rộng cổ dùng chung cho thân trước và thân sau.")} /></>}</h3>
        <PieceFigure kind={req.kind} neck={req.neck} tall={(req.height_cm ?? 0) > (req.width_cm ?? 0)} on={dim} label={t("Hình số đo: {p}", { p: t(part.n) })}
          values={Object.fromEntries(keys.map((k) => [DIM_OF[k], draft[k] ?? num(valuesOf(req)[k])]))}
          onPick={(d) => { setDim(d); document.getElementById("pm-" + d)?.focus(); }} />
        <div style={{ display: "grid", gap: 8 }}>
          {keys.map((k) => (
            <label key={k} className={"row mrow" + (dim === DIM_OF[k] ? " on" : "")} onMouseEnter={() => setDim(DIM_OF[k])}>
              <span>{t(MEAS_LABEL[k])}</span>
              <input className="mcell" id={"pm-" + DIM_OF[k]} inputMode="decimal" onFocus={() => setDim(DIM_OF[k])} value={draft[k] ?? num(valuesOf(req)[k])} onChange={(e) => { const s = e.target.value; setDraft((d) => ({ ...d, [k]: s })); }} onKeyDown={(e) => { if (e.key === "Enter") void apply(); }} />
            </label>
          ))}
        </div>
        <button className="btn primary" style={{ width: "100%", marginTop: 12 }} disabled={busy || !Object.keys(draft).length} onClick={apply}>{busy ? t("Đang tính…") : t("Tính lại mảnh")}</button>
      </section>
      {shape.sizes.length > 1 && <SizeGrade P={P} shape={shape} />}
      {shape.parts.length > 1 && <section className="pgroup" aria-labelledby="pp-part">
        <h3 id="pp-part">{t("Mảnh khác cùng bộ")} <InfoTip text={t("Mở mảnh trơn cùng màu sợi, mỗi mảnh là một mẫu riêng.")} /></h3>
        <div className="row" style={{ gap: 6 }}>{shape.parts.filter((p) => p.id !== shape.part).map((p) => <button key={p.id} className="btn sm" disabled={busy} onClick={() => run(() => toPart(p.id))}>{t(p.n)}</button>)}</div>
      </section>}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
      <Schedule P={P} req={req} />
    </div>
  );
}

/** Lịch tăng giảm mũi của mảnh đang mở (AG-105): tính lại ở máy chủ theo đúng số đo và mật độ của mẫu, chỉ để xem và chép. */
function Schedule({ P, req }: { P: Project; req: ShapeReq }) {
  const { t } = useLang();
  const app = useApp();
  const G = pinned(app.gauges[P.gauge], P.pins);
  const item: ShapeReq = { ...req, with_profile: true, density: req.density ?? densityOf(G) };
  const key = JSON.stringify(item);
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"sec" | "row">("sec");
  const [got, setGot] = useState<{ key: string; out?: ShapePieceOut; err?: string } | null>(null);
  useEffect(() => {
    if (!open || !app.online || got?.key === key) return;
    let alive = true;
    const it: ShapeReq = JSON.parse(key);
    shapePieces([it]).then((res) => {
      const o = res.pieces[it.id];
      if (alive) setGot("error" in o ? { key, err: o.error } : { key, out: o });
    }).catch((e) => { if (alive) setGot({ key, err: errorText(e, t, t("Không tính được")) }); });
    return () => { alive = false; };
  }, [open, key, app.online, got?.key, t]);

  const cur = got?.key === key ? got : null, out = cur?.out;
  const rows = out?.profile ? rowChanges(out.profile) : [];
  const copy = async () => {
    if (!out) return;
    const txt = view === "sec" ? out.text
      : [t(out.label), ...rows.map((c) => `${t("Hàng {r}: {n} kim", { r: c.row, n: c.needles })} (${changeText(c, t)})`)].join("\n");
    try { await navigator.clipboard.writeText(txt); app.toast(t("Đã chép bảng thông số")); } catch { app.toast(t("Trình duyệt chặn chép: bôi đen rồi chép tay")); }
  };

  return (
    <details className="pgroup" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><h3 style={{ display: "inline" }}>{t("Lịch tăng giảm mũi")}</h3></summary>
      {!app.online ? <p className="phelp">{t("Cần máy chủ KnitAI để tính lịch tăng giảm.")}</p>
        : !cur ? <p className="phelp">{t("Đang tính…")}</p>
        : cur.err ? <p className="field-err" role="alert"><Icon n="alert" />{t(cur.err)}</p>
        : out && <>
          <p className="phelp">{t("{n} kim bắt đầu, {r} hàng, rộng nhất {w} kim, tổng {s} mũi", { n: out.cast_on, r: out.total_rows, w: out.widest, s: out.stitches_total })}</p>
          <div className="seg" role="group" aria-label={t("Lịch tăng giảm mũi")}>
            <button aria-pressed={view === "sec"} onClick={() => setView("sec")}>{t("Theo đoạn")}</button>
            <button aria-pressed={view === "row"} onClick={() => setView("row")}>{t("Từng hàng")}</button>
          </div>
          <div style={{ maxHeight: 340, overflow: "auto", marginTop: 8 }}>
            {view === "sec" ? (
              <table style={{ fontSize: 12.5 }}>
                <thead><tr><th align="left">{t("Đoạn")}</th><th align="left">{t("Hàng")}</th><th align="left">{t("Kim")}</th><th align="left">{t("Thao tác")}</th></tr></thead>
                <tbody>
                  {out.sections.map((s) => (
                    <tr key={s.name + s.row_from} style={{ verticalAlign: "top" }}>
                      <td>{t(s.name)}</td><td>{s.row_from}–{s.row_to}</td><td>{s.needles_from} → {s.needles_to}</td>
                      <td>{s.steps.length ? s.steps.map((st, i) => <div key={i}>{t(st.msg, { amount: st.amount, every: st.every, times: st.times })} {t(st.side)}</div>) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : rows.length ? (
              <table style={{ fontSize: 12.5 }}>
                <thead><tr><th align="right">{t("Hàng")}</th><th align="right">{t("Kim")}</th><th align="left">{t("Thay đổi")}</th></tr></thead>
                <tbody>{rows.map((c) => <tr key={c.row}><td align="right">{c.row}</td><td align="right">{c.needles}</td><td>{changeText(c, t)}</td></tr>)}</tbody>
              </table>
            ) : <p className="phelp">{t("Mảnh dệt thẳng, không hàng nào tăng giảm.")}</p>}
          </div>
          <p className="phelp">{view === "sec" ? t("Hàng đếm từ hàng dệt đầu tiên (mép dưới mảnh).") : t("Chỉ liệt kê hàng có số kim đổi, đếm từ hàng dệt đầu tiên. Số dương là tăng, số âm là giảm.")}</p>
          <button className="btn sm" onClick={copy}><Icon n="save" />{t("Chép bảng thông số")}</button>
        </>}
    </details>
  );
}
