"use client";

import { useState, type DragEvent, type FormEvent } from "react";
import Icon from "../Icon";
import { errorText, importDatToLibrary, type DatItemRecord } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import type { GaugeId } from "@/lib/knit/types";

const stem = (n: string) => n.replace(/^.*[\\/]/, "").replace(/\.[^.]*$/, "");

/** Hộp nạp .DAT có sẵn vào Thư viện mẫu: file gốc giữ nguyên trong thư mục mẫu, mở ra để ghi chữ, xem cỡ, lưu bản mới. */
export default function DatImport({ defaultGauge, onClose, onDone }: { defaultGauge: GaugeId; onClose: () => void; onDone: (rec: DatItemRecord) => void }) {
  const { t, lang } = useLang();
  const [file, setFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [name, setName] = useState("");
  const [gauge, setGauge] = useState<GaugeId>(defaultGauge);
  const [customer, setCustomer] = useState("");
  const [tags, setTags] = useState("");
  const [verified, setVerified] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const pick = (f: File | null) => {
    setFile(f);
    setErr("");
    if (f && !name.trim()) setName(stem(f.name));
  };
  const onDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragOver(false);
    pick(e.dataTransfer.files?.[0] ?? null);
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!file) return setErr(t("Chọn một file .DAT."));
    setBusy(true);
    setErr("");
    try {
      onDone(await importDatToLibrary(file, { name, gauge, customer, tags, verified }));
    } catch (ex) {
      setErr(datText(errorText(ex, t, t("Không nạp được file .DAT")), lang));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="modal-back" role="presentation" onClick={() => !busy && onClose()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="datImpT" onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
        <h2 id="datImpT">{t("Nạp .DAT có sẵn vào kho")}</h2>
        <p className="muted" style={{ fontSize: 13 }}>{t("Bản vẽ KnitPaint đã có (bo cổ, thân, tay…) vào kho thành một mẫu. File gốc giữ nguyên; ghi chữ hay sửa thì lưu thành bản mới bên cạnh.")}</p>
        <label
          className={"drop dat-drop" + (dragOver ? " over" : "")}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
        >
          <input type="file" accept=".dat,.DAT" onClick={(e) => { e.currentTarget.value = ""; }} onChange={(e) => pick(e.currentTarget.files?.[0] ?? null)} />
          <Icon n="upload" />
          <b>{file ? t("Đã chọn: {name} ({kb} KB)", { name: file.name, kb: Math.max(1, Math.round(file.size / 1024)) }) : t("Chọn hoặc kéo thả file .DAT vào đây")}</b>
          <span>{t("Chấp nhận file KnitPaint .DAT (tối đa 8 MB).")}</span>
        </label>
        <div className="field">
          <label htmlFor="datImpName">{t("Tên mẫu")}</label>
          <input id="datImpName" className="input" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Bỏ trống thì lấy tên file")} />
        </div>
        <div className="dat-row2">
          <div className="field">
            <label htmlFor="datImpGauge">{t("Cỡ kim")}</label>
            <select id="datImpGauge" className="input" value={gauge} onChange={(e) => setGauge(e.target.value as GaugeId)}><option>12G</option><option>7G</option></select>
          </div>
          <div className="field">
            <label htmlFor="datImpCus">{t("Khách hàng")}</label>
            <input id="datImpCus" className="input" maxLength={120} value={customer} onChange={(e) => setCustomer(e.target.value)} />
          </div>
        </div>
        <div className="field">
          <label htmlFor="datImpTags">{t("Thẻ")}</label>
          <input id="datImpTags" className="input" maxLength={600} value={tags} onChange={(e) => setTags(e.target.value)} placeholder={t("Cách nhau dấu phẩy, ví dụ: bo cổ, polo")} />
        </div>
        <label className="dat-chk">
          <input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />
          <span>{t("File này đã dệt đạt ở xưởng")}</span>
        </label>
        {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
        <div className="row" style={{ justifyContent: "flex-end" }}>
          <button type="button" className="btn" onClick={onClose} disabled={busy}>{t("Hủy")}</button>
          <button type="submit" className="btn primary" disabled={busy || !file}>{busy ? <><span className="spin" aria-hidden="true" />{t("Đang nạp…")}</> : <><Icon n="upload" />{t("Nạp vào kho")}</>}</button>
        </div>
      </form>
    </div>
  );
}
