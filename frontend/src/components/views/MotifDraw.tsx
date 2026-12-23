"use client";

import { useState } from "react";
import Icon from "../Icon";
import { drawMotif, saveDrawnMotif, getMotif, errorText, type DrawResult, type MotifBlock } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import type { GaugeId } from "@/lib/knit/types";

/** Bộ não tự vẽ họa tiết kho chưa có (SPEC-BONAO-01 mục 2.9): xem bản vẽ, bộ kiểm, các bước tự sửa; thợ duyệt thì vào kho. */
export default function MotifDraw({ text, gauge, colors, onDone }: { text: string; gauge: GaugeId; colors: string[]; onDone: (b: MotifBlock) => void }) {
  const { t } = useLang();
  const [res, setRes] = useState<DrawResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const run = async (preferModel = false) => {
    setBusy(true); setErr("");
    try {
      setRes(await drawMotif({ text, gauge, colors, prefer_model: preferModel }));
    } catch (e) {
      setErr(errorText(e, t, t("Không vẽ được")));
    } finally {
      setBusy(false);
    }
  };
  const approve = async () => {
    if (!res?.block) return;
    setBusy(true); setErr("");
    try {
      if (res.via === "kho" && res.block_id) onDone(await getMotif(res.block_id));
      else onDone(await saveDrawnMotif({ name: res.subject, aliases: res.aliases ?? [], cells: res.block.cells, colors: res.block.colors, gauge, via: res.via ?? "" }));
    } catch (e) {
      setErr(errorText(e, t, t("Không thêm được họa tiết")));
    } finally {
      setBusy(false);
    }
  };

  const b = res?.block;
  const checks = b?.checks?.items ?? [];
  const via = res?.via === "model" ? t("Model đã vẽ") : res?.via === "dung_san" ? t("Hình dựng sẵn") : res?.via === "bieu_tuong" ? t("Kho biểu tượng mở (Noto Emoji, OFL)") : res?.via === "kho" ? t("Kho đã có hình này") : "";
  return (
    <div className="field" style={{ marginTop: 8, padding: 10, border: "1px dashed var(--line)", borderRadius: 10 }}>
      <div className="row" style={{ gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <b style={{ fontSize: 13.5 }}>{t("Bộ não tự vẽ")}: {text}</b>
        <button className="btn sm primary" onClick={() => run(false)} disabled={busy}>{busy && !res ? <><span className="spin" />{t("Đang vẽ…")}</> : t("Vẽ thử")}</button>
        {res?.block && res.via !== "kho" && <button className="btn sm" onClick={() => run(true)} disabled={busy}>{t("Nhờ model vẽ lại")}</button>}
      </div>
      {res && !b && <p className="field-err" role="status"><Icon n="info" />{res.message}</p>}
      {b && (
        <div className="row" style={{ gap: 12, flexWrap: "wrap", alignItems: "flex-start", marginTop: 8 }}>
          {b.thumb && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={b.thumb} alt={text} style={{ imageRendering: "pixelated", width: 168, borderRadius: 8, border: "1px solid var(--line)" }} />
          )}
          <div style={{ flex: 1, minWidth: 200, fontSize: 12.5 }}>
            <div className="muted">{via} · {b.width}×{b.height} {t("kim")}</div>
            <ul style={{ margin: "4px 0", paddingLeft: 16 }}>
              {checks.map((c) => <li key={c.key} style={{ color: c.ok ? undefined : "var(--bad)" }}>{c.ok ? "✓" : "✗"} {c.text} <span className="muted">({c.detail})</span></li>)}
            </ul>
            {!!b.fixes?.length && <div className="muted">{t("Đã tự sửa:")} {b.fixes.join("; ")}</div>}
            {!!res.notes?.length && <div className="muted">{res.notes.join(" · ")}</div>}
            {res.via !== "kho" && <small style={{ display: "block", marginTop: 4 }}>{t("Phỏng đoán, chưa duyệt: khóa xuất .DAT tới khi thợ duyệt. Duyệt xong mang nhãn “chưa dệt thử”.")}</small>}
            <button className="btn sm primary" style={{ marginTop: 6 }} onClick={approve} disabled={busy || (res.via !== "kho" && !res.ok)}>
              {res.via === "kho" ? t("Dùng khối trong kho") : t("Duyệt, thêm vào kho")}
            </button>
          </div>
        </div>
      )}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </div>
  );
}
