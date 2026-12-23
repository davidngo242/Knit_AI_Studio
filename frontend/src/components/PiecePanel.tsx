"use client";
/* Tab "Mảnh" của Studio: đổi size, mở mảnh khác cùng bộ, sửa số đo. Hình mảnh do máy chủ tính lại. */
import { useState } from "react";
import Icon from "./Icon";
import { useLang } from "@/lib/i18n";
import { errorText, type ShapeReq } from "@/lib/api";
import { MEAS_LABEL, fieldsOf } from "@/lib/knit/pieceShape";
import type { PieceShape, Project } from "@/lib/knit/types";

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
        <h3 id="pp-size">{t("Size")}</h3>
        <div className="seg" role="group" aria-label={t("Size")}>{shape.sizes.map((s, i) => <button key={s} aria-pressed={i === shape.size} disabled={busy} onClick={() => i !== shape.size && run(() => toSize(i))}>{s}</button>)}</div>
        <p className="phelp">{t("Đổi size mở một bản riêng, hoa văn giữ chỗ so với tâm và cổ. Bản đang mở được lưu trước.")}</p>
      </section>}
      {shape.parts.length > 1 && <section className="pgroup" aria-labelledby="pp-part">
        <h3 id="pp-part">{t("Mảnh khác cùng bộ")}</h3>
        <div className="row" style={{ gap: 6 }}>{shape.parts.filter((p) => p.id !== shape.part).map((p) => <button key={p.id} className="btn sm" disabled={busy} onClick={() => run(() => toPart(p.id))}>{t(p.n)}</button>)}</div>
        <p className="phelp">{t("Mở mảnh trơn cùng màu sợi, mỗi mảnh là một mẫu riêng.")}</p>
      </section>}
      <section className="pgroup" aria-labelledby="pp-meas">
        <h3 id="pp-meas">{t("Số đo")} <small className="muted" style={{ fontWeight: 400 }}>{t("(cm, khổ phẳng)")}</small></h3>
        <div style={{ display: "grid", gap: 8 }}>
          {fieldsOf(req).filter((k) => valuesOf(req)[k] !== undefined).map((k) => (
            <label key={k} className="row" style={{ justifyContent: "space-between", fontSize: 13, gap: 8 }}>
              <span>{t(MEAS_LABEL[k])}</span>
              <input className="mcell" inputMode="decimal" value={draft[k] ?? num(valuesOf(req)[k])} onChange={(e) => { const s = e.target.value; setDraft((d) => ({ ...d, [k]: s })); }} onKeyDown={(e) => { if (e.key === "Enter") void apply(); }} />
            </label>
          ))}
        </div>
        {(req.kind === "front" || req.kind === "back") && <p className="phelp">{t("Ngực, dài, nách, vai và rộng cổ dùng chung cho thân trước và thân sau.")}</p>}
        <button className="btn primary" style={{ width: "100%", marginTop: 12 }} disabled={busy || !Object.keys(draft).length} onClick={apply}>{busy ? t("Đang tính…") : t("Tính lại mảnh")}</button>
      </section>
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </div>
  );
}
