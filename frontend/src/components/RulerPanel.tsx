"use client";
/* Bảng Thước ở Studio: số đo ảo của cả mảnh cạnh số đo thật người dùng nhập, lệch bao nhiêu %, rồi chọn dùng số thật.
   Lưới của mẫu chỉ đổi khi bấm Tính lại mảnh. */
import { useId, useState } from "react";
import Icon from "./Icon";
import InfoTip from "./InfoTip";
import { useApp } from "./store";
import { addMeasured, errorText, forgetMeasured, type RealMeasure } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { KNIT_NAME, allRib, cm1, cmH, cmW, offBy, type Density, type pieceSpans } from "@/lib/knit/ruler";
import type { Project } from "@/lib/knit/types";

const FAR = 40; // lệch quá mức này thì nhiều khả năng đo hoặc gõ nhầm

interface Props {
  P: Project; pic: string; spans: ReturnType<typeof pieceSpans>;
  knit: RealMeasure["knit"];
  /** Mật độ mẫu đang tính. */
  own: Density;
  state: RealMeasure["state"]; setState: (s: RealMeasure["state"]) => void;
  rows: RealMeasure[] | null; setRows: (r: RealMeasure[]) => void;
  /** Lần đo gần nhất đúng cỡ kim, kiểu dệt. */
  real: RealMeasure | null;
  /** Thước đang tính theo số đo thật. */
  byReal: boolean; setByReal: (v: boolean) => void;
  /** null = mảnh không có bộ số đo nên không tính lại được. */
  regrid: ((r: RealMeasure) => Promise<void>) | null;
}

export default function RulerPanel({ P, pic, spans, knit, own, state, setState, rows, setRows, real, byReal, setByReal, regrid }: Props) {
  const { t, lang } = useLang(), app = useApp(), uid = useId();
  const [w, setW] = useState(""), [h, setH] = useState("");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const num = (v: number) => (lang === "vi" ? String(v).replace(".", ",") : String(v));
  const read = (s: string) => Number(s.trim().replace(",", "."));
  const pctText = (v: number) => (v > 0 ? "+" : "") + num(v) + "%";
  const day = (at: number) => new Date(at * 1000).toLocaleDateString(lang === "en" ? "en-GB" : "vi-VN", { day: "2-digit", month: "2-digit" });
  const vw = cm1(cmW(spans.needles, own)), vh = cm1(cmH(spans.rows, own));
  const rw = read(w), rh = read(h), okW = w.trim() !== "" && rw > 0, okH = h.trim() !== "" && rh > 0;
  const dw = okW ? offBy(rw, vw) : null, dh = okH ? offBy(rh, vh) : null, far = [dw, dh].some((v) => v !== null && Math.abs(v) > FAR);
  const same = !!real && Math.abs(offBy(own.wales, real.wales)) < 0.1 && Math.abs(offBy(own.courses, real.courses)) < 0.1;
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr(errorText(e, t, t("Không làm được"))); } finally { setBusy(false); }
  };
  const save = () => run(async () => {
    setRows(await addMeasured({ name: P.name, gauge: P.gauge, knit, state, needles: spans.needles, rows: spans.rows, width_cm: rw, height_cm: rh }));
    setByReal(true); setW(""); setH("");
    app.toast(t("Đã lưu số đo thật"));
  });
  /* Chưa gõ thì hiện mờ số suy ra từ lần đo gần nhất, để luôn thấy lệch bao nhiêu */
  const cell = (id: string, label: string, virtual: number, v: string, set: (s: string) => void, typed: number | null, guess: number | null) => { const off = typed ?? (guess === null || v.trim() ? null : offBy(guess, virtual)); return (
    <tr>
      <th scope="row"><label htmlFor={uid + id}>{label}</label></th>
      <td>{num(virtual)}</td>
      <td><input id={uid + id} inputMode="decimal" value={v} placeholder={guess === null ? "cm" : num(guess)} disabled={busy} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && okW && okH && !busy && app.online) void save(); }} /></td>
      <td className={off !== null && Math.abs(off) >= 5 ? "off" : undefined}>{off === null ? "–" : pctText(off)}</td>
    </tr>
  ); };
  const mine = (rows ?? []).filter((r) => r.gauge === P.gauge && r.knit === knit);
  const at = (x: number, y: number) => ({ x: (x / P.W) * 100, y: (y / P.H) * 100 });
  const a = at(...spans.w.a), b = at(...spans.w.b), c = at(...spans.h.a), d = at(...spans.h.b);

  return (
    <div className="rpane sheet rulerp" role="tabpanel">
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div><img src={pic} alt="" /><svg aria-hidden="true">
          {["halo", ""].map((k) => <g key={k} className={k || undefined}><line x1={a.x + "%"} y1={a.y + "%"} x2={b.x + "%"} y2={b.y + "%"} /><line x1={c.x + "%"} y1={c.y + "%"} x2={d.x + "%"} y2={d.y + "%"} /></g>)}
        </svg></div>
        <figcaption>{t("Trải phẳng mảnh đã dệt, không kéo, đo theo hai đường này.")}</figcaption>
      </figure>
      <table className="rulert">
        <thead><tr><td>cm</td><th scope="col">{t("Ảo")}</th><th scope="col">{t("Thật")}</th><th scope="col">{t("Lệch")}</th></tr></thead>
        <tbody>
          {cell("w", t("Rộng"), vw, w, setW, dw, real && cm1(cmW(spans.needles, real)))}
          {cell("h", t(P.rib === "hem" && P.ribN && !allRib(P) ? "Cao, trên bo" : "Cao"), vh, h, setH, dh, real && cm1(cmH(spans.rows, real)))}
        </tbody>
      </table>
      <div className="seg" role="group" aria-label={t("Đo lúc nào")}>
        {(["washed", "raw"] as const).map((s) => <button key={s} aria-pressed={state === s} onClick={() => setState(s)}>{t(s === "washed" ? "Sau giặt" : "Trước giặt")}</button>)}
      </div>
      {far && <p className="field-err" role="alert"><Icon n="alert" />{t("Lệch hơn {n}%, xem lại số vừa gõ.", { n: FAR })}</p>}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
      {!app.online ? <p className="phelp">{t("Cần máy chủ KnitAI để lưu số đo thật.")}</p>
        : <button type="button" className={"btn" + (okW && okH ? " primary" : "")} disabled={busy || !okW || !okH} onClick={() => void save()}><Icon n="save" />{t("Lưu số đo thật")}</button>}

      {real && <section className="sh-sec" aria-labelledby={uid + "r"}>
        <h3 id={uid + "r"}>{P.gauge} · {t(KNIT_NAME[knit])} <InfoTip text={t("Số đo thật nhớ riêng theo cỡ kim, kiểu dệt, trước hay sau giặt. Mẫu khác cùng loại dùng lại được. Lần đo mới nhất được dùng.")} /></h3>
        <table className="rulert"><thead><tr><td>/ 10 cm</td><th scope="col">{t("Mẫu này")}</th><th scope="col">{t("Đo thật")}</th></tr></thead><tbody>
          <tr><th scope="row">{t("Kim")}</th><td>{num(cm1(own.wales))}</td><td>{num(cm1(real.wales))}</td></tr>
          <tr><th scope="row">{t("Hàng")}</th><td>{num(cm1(own.courses))}</td><td>{num(cm1(real.courses))}</td></tr>
        </tbody></table>
        {same ? <p className="phelp ok"><Icon n="check" />{t("Mẫu đang tính theo số đo thật.")}</p> : <>
          <div className="seg" role="group" aria-label={t("Thước tính theo")}>
            <button aria-pressed={!byReal} onClick={() => setByReal(false)}>{t("Thước theo mẫu")}</button>
            <button aria-pressed={byReal} onClick={() => setByReal(true)}>{t("Thước theo số thật")}</button>
          </div>
          {regrid ? <div className="rulergo">
            <button type="button" className="btn" disabled={busy || !app.online} onClick={() => run(() => regrid(real))}>{busy ? t("Đang tính…") : t("Tính lại mảnh theo số thật")}</button>
            <InfoTip text={t("Đổi số kim, số hàng để dệt ra đúng số đo cm của mẫu: khoảng {a} → {b} kim, {c} → {d} hàng. Mảnh khác đã lưu giữ nguyên tới khi mở ra tính lại. Ctrl+Z để hoàn tác.", { a: P.W, b: Math.round((P.W * real.wales) / own.wales), c: P.H, d: Math.round((P.H * real.courses) / own.courses) })} />
          </div> : <p className="phelp">{t("Mảnh này không có bộ số đo nên chỉ thước đổi, lưới giữ nguyên.")}</p>}
        </>}
      </section>}
      {mine.length > 0 && <div className="sh-fold"><details><summary><h3>{t("Các lần đo ({n})", { n: mine.length })}</h3></summary>
        <ul className="rulerl">{mine.map((r) => <li key={r.id}>
          <div><b>{num(r.width_cm)} × {num(r.height_cm)} cm</b><small>{day(r.at)} · {t(r.state === "washed" ? "Sau giặt" : "Trước giặt")} · {r.name}</small></div>
          <button type="button" className="tool" disabled={busy} title={t("Xóa lần đo này")} aria-label={t("Xóa lần đo này")} onClick={() => { if (window.confirm(t("Xóa lần đo {w} × {h} cm?", { w: num(r.width_cm), h: num(r.height_cm) }))) void run(async () => setRows(await forgetMeasured(r.id))); }}><Icon n="trash" /></button>
        </li>)}</ul>
      </details></div>}
    </div>
  );
}
