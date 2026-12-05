"use client";

import { useState } from "react";
import Icon from "../Icon";
import type { Wizard } from "../store";
import { useLang } from "@/lib/i18n";
import { ApiError, segDownload, segStatus, segmentImage, type SegStatus } from "@/lib/api";

/** Tách vùng trang phục (áo, quần, mũ...) bằng AI chạy trên máy chủ KnitAI của xưởng, không gửi ra Internet.
 *  Không bấm tách hoặc tách lỗi thì engine dùng cả ảnh như cũ. */
export default function SegmentPanel({ wz, setWz, online }: {
  wz: Wizard; setWz: (f: (w: Wizard) => Wizard) => void; online: boolean | null;
}) {
  const { t } = useLang();
  const [busy, setBusy] = useState<"" | "seg" | "dl">("");
  const [msg, setMsg] = useState("");
  const [need, setNeed] = useState<SegStatus | null>(null);
  const im = wz.img as HTMLImageElement | null;
  if (!wz.imgFile || !im) return null;

  const run = async () => {
    setMsg(""); setNeed(null); setBusy("seg");
    try {
      const st = await segStatus();
      if (!st.ready) { setNeed(st); return; }
      const r = await segmentImage(wz.imgFile!, wz.imgLabel || "anh.png");
      if (!r.regions.length) setMsg(t("Không thấy áo, quần, mũ... trong ảnh. Engine sẽ dùng cả ảnh."));
      setWz((w) => ({ ...w, seg: r, segPick: null, segImg: null }));
    } catch (e) {
      setMsg((e instanceof ApiError || e instanceof Error ? t(e.message) : t("Không tách được vùng")) + " " + t("Engine sẽ dùng cả ảnh như cũ."));
    } finally {
      setBusy("");
    }
  };

  const download = async () => {
    if (!need) return;
    if (!window.confirm(t("Tải model tách vùng (khoảng {mb} MB) từ HuggingFace về máy chủ KnitAI. Chỉ tải model, không gửi ảnh nào lên mạng.", { mb: need.size_mb }) + "\n\n" + t("Lưu ý giấy phép: {note}", { note: need.license_note }) + "\n\n" + t("Tiếp tục?"))) return;
    setBusy("dl"); setMsg("");
    try {
      const st = await segDownload();
      setNeed(null);
      if (st.ready) await run();
    } catch (e) {
      setMsg(e instanceof Error ? t(e.message) : t("Không tải được model"));
    } finally {
      setBusy("");
    }
  };

  const pick = (id: string | null) => {
    const reg = id ? wz.seg?.regions.find((g) => g.id === id) : null;
    if (!reg) { setWz((w) => ({ ...w, segPick: null, segImg: null })); return; }
    const p = new Image();
    p.onload = () => setWz((w) => ({ ...w, segPick: reg.id, segImg: p, err: {} }));
    p.src = reg.patch;
  };

  const seg = wz.seg;
  const W = 480, H = Math.max(1, Math.round((W * im.height) / im.width));
  return (
    <div className="segbox">
      <div className="row" style={{ justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
        <div>
          <b>{t("Chỉ lấy một món đồ trong ảnh")}</b> <i className="aisrc" title={t("SegFormer clothes chạy trên máy chủ KnitAI, ảnh không ra Internet")}>{t("AI tách vùng")}</i>
          <p className="muted" style={{ fontSize: 13, margin: "2px 0 0" }}>
            {t("Ảnh người mặc: AI tô viền áo, quần, mũ, váy, giày; bấm chọn một vùng để engine chỉ lấy màu và họa tiết của vùng đó.")}{" "}
            {t("Ảnh gửi tới máy chủ KnitAI của xưởng, không ra Internet.")}
          </p>
        </div>
        <button className="btn sm" onClick={run} disabled={!!busy || online === false}>
          {busy === "seg" ? <><span className="spin" />{t("Đang tách…")}</> : <><Icon n="spark" />{seg ? t("Tách lại") : t("Tách vùng trang phục")}</>}
        </button>
      </div>
      {online === false && <p className="muted" style={{ fontSize: 13 }}>{t("Cần kết nối máy chủ KnitAI để tách vùng. Engine sẽ dùng cả ảnh.")}</p>}
      {need && (
        <div className="field-err" role="status" style={{ display: "block" }}>
          {need.reason} {t("Engine sẽ dùng cả ảnh như cũ.")}
          {need.runtime && !need.model_present && (
            <div style={{ marginTop: 6 }}>
              <button className="btn sm" onClick={download} disabled={!!busy}>
                {busy === "dl" ? <><span className="spin" />{t("Đang tải model…")}</> : <><Icon n="down" />{t("Tải model ({mb} MB)", { mb: need.size_mb })}</>}
              </button>
            </div>
          )}
        </div>
      )}
      {msg && <p className="field-err" role="alert"><Icon n="alert" />{msg}</p>}
      {seg && seg.regions.length > 0 && (
        <div className="segview">
          <div className="segimg" style={{ aspectRatio: `${W} / ${H}` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.src} alt={t("Ảnh {name}", { name: wz.imgLabel })} />
            <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
              {seg.regions.map((g) => g.polygons.map((pts, i) => (
                <polygon key={g.id + i} points={pts.map(([x, y]) => `${x},${y}`).join(" ")}
                  className={wz.segPick === g.id ? "on" : undefined} onClick={() => pick(g.id)} />
              )))}
            </svg>
          </div>
          <div>
            <div className="chips" role="radiogroup" aria-label={t("Chọn vùng")}>
              <button className="sugg" role="radio" aria-checked={!wz.segPick} onClick={() => pick(null)}>{t("Cả ảnh")}</button>
              {seg.regions.map((g) => (
                <button key={g.id} className="sugg" role="radio" aria-checked={wz.segPick === g.id} onClick={() => pick(g.id)}>
                  {g.label} · {g.area_pct}%
                </button>
              ))}
            </div>
            {wz.segImg && (
              <div className="row" style={{ gap: 10, marginTop: 10, alignItems: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={wz.segImg.src} alt={t("Vùng đã chọn")} style={{ width: 96, borderRadius: 8, border: "1px solid var(--line)" }} />
                <small className="muted">{t("Engine sẽ dựng lưới từ vùng này (giảm màu theo số cò của cỡ kim, khử nhiễu, kiểm float).")}</small>
              </div>
            )}
            <small className="muted" style={{ display: "block", marginTop: 8 }}>{seg.note}</small>
          </div>
        </div>
      )}
    </div>
  );
}
