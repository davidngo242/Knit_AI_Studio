"use client";
/* Phiếu dệt của mảnh ở Studio: hình áo ghi số đo (bấm số để sửa), mật độ đo trên miếng 10 × 10 cm, sợi, rồi tới phần của thợ máy.
   Hình mảnh do máy chủ tính lại. Mảnh không có bộ số đo (ảnh, khổ tự chọn) thì phiếu chỉ để xem. */
import { ribWayOf } from "@/lib/knit/seam";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import InfoTip from "./InfoTip";
import PieceFigure, { DIM_OF, type Dim } from "./PieceFigure";
import SeamBox from "./SeamBox";
import SizeGrade from "./SizeGrade";
import YarnBall from "./YarnBall";
import { pct, shareOf } from "./YarnDock";
import { yarnLabels } from "@/lib/knit/engine";
import { useApp, vn } from "./store";
import { originText, useLang } from "@/lib/i18n";
import { errorText, shapePieces, type ShapePieceOut, type ShapeReq } from "@/lib/api";
import { MEAS_LABEL, fieldsOf } from "@/lib/knit/pieceShape";
import { densityOf, pinned } from "@/lib/knit/pins";
import { pieceOf } from "@/lib/knit/constants";
import { thumbDataUrl } from "@/lib/knit/render";
import { OPTION_LINES } from "@/lib/knit/stitchCodes";
import { woolTo } from "@/lib/knit/wool";
import type { GaugeInfo, GridResult, Project } from "@/lib/knit/types";
import { changeText, rowChanges } from "@/lib/schedule";

interface Props {
  P: Project; g: GridResult; G: GaugeInfo;
  /** Màu nền của mảnh, để vẽ miếng mật độ. */
  ground: number;
  /** Mật độ, ngưỡng của mẫu khác hồ sơ máy hiện tại; null = không khác. */
  older: { own: string; now: string } | null;
  refit: (req: ShapeReq) => Promise<void>;
  /** Tính lại theo hồ sơ máy hiện tại. */
  renew: (req: ShapeReq) => Promise<void>;
  toSize: (size: number) => Promise<void>;
  /** Mở thước, so với số đo thật. */
  measure: () => void;
}

/** `fit`: dài bo cổ máy chủ tính theo vòng cổ. */
const valuesOf = (r: ShapeReq, fit?: number): Record<string, number> =>
  r.kind === "band" ? { width_cm: (r.around && fit) || (r.width_cm ?? 0), height_cm: r.height_cm ?? 0 } : r.measurements ?? {};

export default function PieceSheet(p: Props) {
  const { P, g, G, ground, older, renew } = p;
  const { t } = useLang();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const run = async (fn: () => Promise<void>) => {
    setBusy(true); setErr("");
    try { await fn(); } catch (e) { setErr(errorText(e, t, t("Không tính được"))); } finally { setBusy(false); }
  };
  const shape = P.shape, part = shape?.parts.find((x) => x.id === shape.part), req = part?.reqs[shape!.size], share = shareOf(g);

  return (
    <div className="rpane sheet" role="tabpanel">
      <div className="sh-top">
        <div><h3>{t(part?.n ?? pieceOf(P.piece).n)}</h3><small>{t("{w} kim × {h} hàng", { w: P.W, h: P.H })}</small></div>
        {shape && shape.sizes.length > 1 && <div className="seg" role="group" aria-label={t("Size")} title={t("Đổi size mở một bản riêng, hoa văn giữ chỗ so với tâm và cổ. Bản đang mở được lưu trước.")}>
          {shape.sizes.map((s, i) => <button key={s} aria-pressed={i === shape.size} disabled={busy} onClick={() => i !== shape.size && run(() => p.toSize(i))}>{s}</button>)}
        </div>}
      </div>
      {shape && req ? <Measures key={shape.part + shape.size} req={req} fit={shape.fit} name={t(part!.n)} busy={busy} apply={(r, done) => run(async () => { await p.refit(r); done(); })} fail={setErr} />
        // eslint-disable-next-line @next/next/no-img-element
        : <figure className="sh-pic"><img src={thumbDataUrl(P, g, G, 220)} alt="" /><figcaption className="h"><span>{vn(P.hcm)}</span></figcaption><figcaption className="w"><span>{vn(P.wcm)}</span></figcaption></figure>}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}

      {req && (req.kind !== "band" || req.seam) && <div className="sh-sec"><SeamBox key={shape!.part + shape!.size} value={req.seam} busy={busy} onApply={(seam) => run(() => p.refit({ ...req, seam }))} /></div>}

      <section className="sh-sec sh-dens" aria-labelledby="sh-dens">
        <Swatch color={P.pal[ground]} wales={Math.round(G.npc * 10)} rows={Math.round(G.rpc * 10)} />
        <div>
          <h3 id="sh-dens">{t("Mật độ")} {G.pending && <InfoTip text={t("Số tạm, chờ xưởng đo trên miếng dệt thật.")} />}</h3>
          <dl>
            <div><dt>{t("Cỡ kim")}</dt><dd>{P.gauge}</dd></div>
            <div><dt>{t("Bo")}</dt><dd>{P.rib === "full" ? t("Bo 1×1 cả dải") : P.rib === "hem" ? (P.ribN ? t("1×1, {n} hàng", { n: P.ribN }) : t(ribWayOf(req) === "none" ? "Không bo, gập mép" : "Bo dệt rời")) : t("1×1, 2 hàng mỗi mép")}{P.rib === "edge" && pieceOf(P.piece).rib === "full" && <> <InfoTip text={t("Mẫu này chỉ có 2 hàng bo ở mỗi mép, phần giữa dệt trơn nên dễ cuốn. Muốn bo 1×1 cả dải thì tạo lại mảnh bo này từ Tạo mẫu mới.")} /></>}</dd></div>
          </dl>
          <button type="button" className="btn sm sh-real" onClick={p.measure}><Icon n="ruler" />{t("So với số đo thật")}</button>
        </div>
      </section>
      {older && <div className="block info sh-old">
        <span>{t("Mẫu này tính theo {own}. Hồ sơ máy hiện tại: {now}. Lưới giữ nguyên tới khi bấm tính lại.", older)}</span>
        {req && <span><button className="btn sm" disabled={busy} onClick={() => run(() => renew(req))}>{t("Tính lại theo số hiện tại")}</button> <InfoTip text={t("Tính lại thì hình mảnh giữ số đo cm, hoa văn giữ số mũi nên to nhỏ khác đi. Ctrl+Z để hoàn tác.")} /></span>}
      </div>}

      <section className="sh-sec" aria-labelledby="sh-yarn">
        <h3 id="sh-yarn">{t("Sợi")}</h3>
        <div className="sh-bar" aria-hidden="true">{share.map((v, i) => v > 0 && <i key={i} style={{ flexGrow: Math.max(v, 1.5), background: P.pal[i] }} />)}</div>
        <ul className="sh-yarns">{P.pal.slice(0, g.k).map((c, i) => <li key={i} className={share[i] ? undefined : "off"}><YarnBall color={c} size={28} /><span>{t(yarnLabels(P.pal)[i])}</span><b>{share[i] ? pct(share[i]) : t("không dùng")}</b></li>)}</ul>
      </section>

      <div className="sh-fold">
        {shape && shape.sizes.length > 1 && <SizeGrade P={P} shape={shape} />}
        {req && <Schedule P={P} req={req} />}
        <Machine />
      </div>
      <p className="sh-src">{t("Nguồn")}: {originText(P.origin, t)}</p>
    </div>
  );
}

/** Hình áo ghi số đo: bấm một số thì sửa số đó ở ô bên dưới. Sửa mấy số rồi tính lại một lần. */
function Measures({ req, fit, name, busy, apply, fail }: { req: ShapeReq; fit?: number; name: string; busy: boolean; apply: (r: ShapeReq, done: () => void) => void; fail: (m: string) => void }) {
  const { t, lang } = useLang();
  const now = valuesOf(req, fit), keys = fieldsOf(req).filter((k) => now[k] !== undefined);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [key, setKey] = useState(keys[0]);
  const input = useRef<HTMLInputElement>(null);
  const num = (v: number) => (lang === "vi" ? String(v).replace(".", ",") : String(v));
  const shown = (k: string) => draft[k] ?? num(now[k]), changed = keys.filter((k) => draft[k] !== undefined && draft[k] !== num(now[k]));
  const send = () => {
    if (!changed.length || busy) return;
    const next = { ...now };
    for (const k of changed) {
      const v = Number(draft[k].replace(",", "."));
      if (!(v > 0)) { setKey(k); fail(t("Số đo phải lớn hơn 0")); return; }
      next[k] = v;
    }
    apply(req.kind === "band" ? { ...req, ...next, ...(changed.includes("width_cm") && { around: undefined }) } : { ...req, measurements: next }, () => setDraft({}));
  };
  const pick = (d: Dim) => { setKey(keys.find((k) => DIM_OF[k] === d)!); requestAnimationFrame(() => { input.current?.focus(); input.current?.select(); }); };
  return (
    <section className="sh-meas" aria-label={t("Số đo")}>
      <PieceFigure kind={req.kind} neck={req.neck} tall={(req.height_cm ?? 0) > (req.width_cm ?? 0)} bare={(req.kind === "sleeve" ? req.measurements?.cuff_height : req.measurements?.hem_height) === 0} on={DIM_OF[key]} changed={changed.map((k) => DIM_OF[k])} label={t("Hình số đo: {p}", { p: name })}
        names={Object.fromEntries(keys.map((k) => [DIM_OF[k], t(MEAS_LABEL[k])]))} values={Object.fromEntries(keys.map((k) => [DIM_OF[k], shown(k)]))} onPick={pick} />
      <label className="sh-edit">
        <span>{t(MEAS_LABEL[key])}{(req.kind === "front" || req.kind === "back") && !key.startsWith("neck_depth") && <> <InfoTip text={t("Ngực, dài, nách, vai và rộng cổ dùng chung cho thân trước và thân sau.")} /></>}{req.around && key === "width_cm" && <> <InfoTip text={t("Tính từ vòng cổ của hai thân, ngắn hơn 10% để ôm cổ (số tạm). Đổi số đo cổ thì bo cổ đổi theo; tự nhập thì giữ số đã nhập.")} /></>}</span>
        <input ref={input} inputMode="decimal" value={shown(key)} onChange={(e) => { const s = e.target.value; setDraft((d) => ({ ...d, [key]: s })); }} onKeyDown={(e) => { if (e.key === "Enter") send(); }} />
        <i>cm</i>
      </label>
      {changed.length > 0 && <div className="sh-go">
        <button className="btn primary" disabled={busy} onClick={send}>{busy ? t("Đang tính…") : t("Tính lại mảnh")}</button>
        <button className="btn" disabled={busy} onClick={() => setDraft({})}>{t("Bỏ")}</button>
      </div>}
    </section>
  );
}

/** Miếng vải 10 × 10 cm như trên phiếu đan: bao nhiêu mũi ngang, bao nhiêu hàng dọc. */
function Swatch({ color, wales, rows }: { color: string; wales: number; rows: number }) {
  const { t } = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const W = 13, H = 15, all = <T,>(v: T) => Array.from({ length: H }, () => Array<T>(W).fill(v));
    const mask = Array.from({ length: H + 8 }, () => Array<boolean>(W + 8).fill(true));
    woolTo(cv, { W, H, pal: [color], mask } as unknown as Project, { m: all(0), S: all(1) } as unknown as GridResult, 14, 86);
  }, [color]);
  return (
    <div className="sh-swatch" role="img" aria-label={t("10 × 10 cm: {w} mũi, {r} hàng", { w: wales, r: rows })}>
      <span className="w">{t("{n} mũi", { n: wales })}</span><span className="h">{t("{n} hàng", { n: rows })}</span><canvas ref={ref} /><small>10 × 10 cm</small>
    </div>
  );
}

/** Phần thợ máy đặt trên KnitPaint; người thiết kế không cần đọc. */
function Machine() {
  const { t } = useLang();
  const wait = <i className="tmp">{t("chờ xưởng")}</i>;
  return (
    <details className="pgroup">
      <summary><h3 style={{ display: "inline" }}>{t("Dành cho thợ máy")}</h3></summary>
      <ul className="cfg">
        <li><span className="k">{t("Tốc độ xe dệt")}</span><span className="v">{t("theo mẫu máy")} {wait}</span></li>
        <li><span className="k">{t("Độ chặt từng cò")}</span><span className="v">{t("mặc định")} {wait}</span></li>
        <li><span className="k">{t("Hướng chạy hàng đầu")}</span><span className="v">{t("trái → phải")}</span></li>
      </ul>
      <h4 className="sh-h4">{t("Option Line (cột chức năng L/R)")} <InfoTip text={t("Các cột chức năng hai bên lưới trong file .dat. Chưa kiểm chứng với file .dat thật; ưu tiên kiểm R3, R6, L10.")} /></h4>
      <ul className="sh-opt">
        {OPTION_LINES.map((o) => (
          <li key={o.side + o.n} title={`${t("Tài liệu KnitPaint")}: ${o.doc || "–"}\nknitout_to_dat_python: ${o.ref || "–"}`}>
            <code>{o.side}{o.n}</code><span>{t(o.vi)}{o.status === "conflict" && <i className="tmp">{t("hai nguồn lệch nhau")}</i>}{o.p1 > 0 && <i className="tmp">{t("Ưu tiên kiểm")} {o.p1}</i>}</span>
          </li>
        ))}
      </ul>
    </details>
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
