"use client";

import { useRef, useState } from "react";
import Icon from "../Icon";
import { motifFromImage, errorText, type MotifBlock } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import type { GaugeId } from "@/lib/knit/types";

/** Thêm họa tiết kho chưa có: ảnh → lưới mũi (máy chủ KnitAI của xưởng, không gửi ra ngoài) → kiểm float → vào kho. */
export default function MotifUpload({ name0, gauge, onDone }: { name0: string; gauge: GaugeId; onDone: (b: MotifBlock) => void }) {
  const { t } = useLang();
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState(name0);
  const [aliases, setAliases] = useState("");
  const [needles, setNeedles] = useState(24);
  const [nColors, setNColors] = useState(2);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const save = async () => {
    if (!file) return setErr(t("Chọn một ảnh hình họa tiết."));
    if (!name.trim()) return setErr(t("Đặt tên cho họa tiết để lần sau gõ là tìm thấy."));
    setBusy(true); setErr("");
    try {
      onDone(await motifFromImage(file, { name: name.trim(), aliases, needles, n_colors: nColors, gauge }));
    } catch (e) {
      setErr(errorText(e, t, t("Không thêm được họa tiết")));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="field" style={{ marginTop: 8, padding: 10, border: "1px dashed var(--line)", borderRadius: 10 }}>
      <b style={{ fontSize: 13.5 }}>{t("Thêm họa tiết vào kho từ ảnh")}</b>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="btn sm" onClick={() => fileRef.current?.click()}><Icon n="upload" />{file ? file.name : t("Chọn ảnh")}</button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/bmp" hidden onChange={(e) => { setFile(e.target.files?.[0] ?? null); e.target.value = ""; }} />
        <input className="input" style={{ width: 150 }} aria-label={t("Tên họa tiết")} placeholder={t("Tên, ví dụ: tuần lộc")} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <input className="input" style={{ width: 200 }} aria-label={t("Từ gọi khác")} placeholder={t("Từ gọi khác, cách nhau dấu phẩy")} value={aliases} maxLength={300} onChange={(e) => setAliases(e.target.value)} />
        <label className="muted" style={{ fontSize: 12.5 }}>{t("Rộng")} <input className="input mono" style={{ width: 60 }} type="number" min={4} max={200} value={needles} onChange={(e) => setNeedles(Math.max(4, Math.min(200, Number(e.target.value) || 24)))} /> {t("kim")}</label>
        <label className="muted" style={{ fontSize: 12.5 }}>{t("Số màu")} <select className="input" style={{ width: 60 }} value={nColors} onChange={(e) => setNColors(Number(e.target.value))}>{[2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
        <button className="btn sm primary" onClick={save} disabled={busy}>{busy ? <><span className="spin" />{t("Đang chuyển…")}</> : t("Thêm vào kho")}</button>
      </div>
      <small>{t("Ảnh chuyển thành lưới mũi trên máy chủ KnitAI của xưởng và được kiểm sợi dài mặt sau. Họa tiết mang nhãn “chưa dệt thử” cho tới khi xưởng dệt đạt.")}</small>
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </div>
  );
}
