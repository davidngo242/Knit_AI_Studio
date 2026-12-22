"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import { deleteMotif, listMotifs, motifImportDat, patchMotif, errorText, type MotifBlock } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import type { GaugeId } from "@/lib/knit/types";
import MotifUpload from "./MotifUpload";

/** Kho họa tiết (motif_blocks): khối cắt từ .DAT cũ chờ đặt tên, khối đã có tên, khối dựng sẵn. */
export default function MotifKho({ online, toast }: { online: boolean | null; toast: (m: string) => void }) {
  const { t } = useLang();
  const fileRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<MotifBlock[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [gauge, setGauge] = useState<GaugeId>("12G");
  const [verified, setVerified] = useState(false);
  const [edit, setEdit] = useState<Record<string, { name: string; aliases: string }>>({});
  const [reload, setReload] = useState(0);
  const [fromImage, setFromImage] = useState(false);
  const [src, setSrc] = useState<"all" | "dat" | "image" | "draw">("all");

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    listMotifs().then((r) => { if (alive) { setItems(r.items); setErr(""); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được kho họa tiết."))); });
    return () => { alive = false; };
  }, [online, reload, t]);

  if (online !== true) return null;

  const importDat = async (f?: File) => {
    if (!f) return;
    setBusy(true); setErr("");
    try {
      const r = await motifImportDat(f, gauge, verified);
      toast(t("Đã cắt {n} khối từ {f}, chờ đặt tên", { n: r.blocks, f: f.name }));
      setReload((n) => n + 1);
    } catch (e) {
      setErr(errorText(e, t, t("Không nhập được file .DAT")));
    } finally {
      setBusy(false);
    }
  };
  const save = async (b: MotifBlock) => {
    const v = edit[b.id];
    if (!v?.name.trim()) return setErr(t("Đặt tên trước khi lưu."));
    try {
      await patchMotif(b.id, { name: v.name.trim(), aliases: v.aliases.split(",").map((s) => s.trim()).filter(Boolean) });
      toast(t("Đã đặt tên “{name}”", { name: v.name.trim() }));
      setReload((n) => n + 1);
    } catch (e) { setErr(errorText(e, t, t("Không lưu được"))); }
  };
  const remove = async (b: MotifBlock) => {
    if (!window.confirm(t("Bỏ khối “{name}” khỏi kho? Khối được chuyển vào .trash của kho, không xóa hẳn.", { name: b.name || b.id }))) return;
    try { await deleteMotif(b.id); setReload((n) => n + 1); } catch (e) { setErr(errorText(e, t, t("Không xóa được"))); }
  };

  const shown = (items ?? []).filter((b) => src === "all" || b.source?.kind === src);
  const unnamed = shown.filter((b) => b.status === "unnamed");
  const named = shown.filter((b) => b.status === "named" && b.thumb);
  const card = (b: MotifBlock) => {
    const fl = b.float[gauge] ?? Object.values(b.float)[0];
    return (
      <article className="card" key={b.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {b.thumb && <img className="thumb" src={b.thumb} alt="" style={{ imageRendering: "pixelated" }} />}
        <div className="body">
          {b.status === "unnamed" ? (
            <div className="field">
              <input className="input" aria-label={t("Tên họa tiết")} placeholder={t("Tên, ví dụ: tuần lộc")} maxLength={60} value={edit[b.id]?.name ?? ""} onChange={(e) => { const name = e.target.value; setEdit((s) => ({ ...s, [b.id]: { name, aliases: s[b.id]?.aliases ?? "" } })); }} />
              <input className="input" aria-label={t("Từ gọi khác")} placeholder={t("Từ gọi khác, cách nhau dấu phẩy")} maxLength={300} value={edit[b.id]?.aliases ?? ""} onChange={(e) => { const aliases = e.target.value; setEdit((s) => ({ ...s, [b.id]: { name: s[b.id]?.name ?? "", aliases } })); }} />
            </div>
          ) : <b>{b.name}</b>}
          <span className="meta">{b.width}×{b.height} {t("mũi")} · {t(b.label_text)}{b.count && b.count > 1 ? " · " + t("gặp {n} lần", { n: b.count }) : ""}</span>
          {fl && <span className={"pill " + (fl.ok ? "ok" : "warn")}>{fl.ok ? t("Sợi dài mặt sau ≤ {n} mũi", { n: fl.limit }) : t("Sợi dài mặt sau tới {a} mũi, vượt {n}", { a: fl.max_float, n: fl.limit })}</span>}
          {!b.id.startsWith("seed-") && (
            <div className="acts">
              {b.status === "unnamed" && <button className="btn sm primary" onClick={() => save(b)}>{t("Lưu tên")}</button>}
              <button className="btn sm" aria-label={t("Bỏ {name}", { name: b.name || b.id })} onClick={() => remove(b)}><Icon n="trash" /></button>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <section style={{ marginTop: 28 }} aria-labelledby="khoT">
      <h2 id="khoT" style={{ fontSize: 19 }}>{t("Kho họa tiết")}</h2>
      <p className="muted" style={{ fontSize: 13 }}>{t("Họa tiết có tên thì gõ ở Tạo mẫu mới là tìm thấy (có dấu, không dấu, gõ sai, tiếng Anh). Thêm bằng cách cắt từ .DAT cũ hoặc chuyển từ ảnh. Khối cắt từ .DAT cũ phải đặt tên mới dùng được: bỏ khối là logo hay chữ của khách.")}</p>
      <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
        <button className="btn sm" onClick={() => fileRef.current?.click()} disabled={busy}>{busy ? <span className="spin" /> : <Icon n="upload" />}{t("Cắt họa tiết từ .DAT cũ")}</button>
        <button className="btn sm" aria-expanded={fromImage} onClick={() => setFromImage((v) => !v)}><Icon n="plus" />{t("Thêm họa tiết từ ảnh")}</button>
        <input ref={fileRef} type="file" accept=".dat,.DAT" hidden onChange={(e) => { importDat(e.target.files?.[0]); e.target.value = ""; }} />
        <select className="input" style={{ width: "auto" }} aria-label={t("Cỡ kim")} value={gauge} onChange={(e) => setGauge(e.target.value as GaugeId)}><option>12G</option><option>7G</option></select>
        <label className="muted" style={{ fontSize: 13 }}><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} /> {t("File này đã dệt đạt ở xưởng")}</label>
      </div>
      {fromImage && (
        <MotifUpload key={gauge} name0="" gauge={gauge} onDone={(b) => { setFromImage(false); toast(t("Đã thêm “{name}” vào kho", { name: b.name })); setReload((n) => n + 1); }} />
      )}
      <div className="seg" role="group" aria-label={t("Nguồn họa tiết")} style={{ marginBottom: 10 }}>
        {([["all", "Tất cả"], ["dat", "Cắt từ .DAT"], ["image", "Từ ảnh"], ["draw", "Bộ não vẽ"]] as const).map(([k, n]) => (
          <button key={k} aria-pressed={src === k} onClick={() => setSrc(k)}>{t(n)}</button>
        ))}
      </div>
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {items === null && !err && <p className="muted"><span className="spin" /> {t("Đang tải kho họa tiết…")}</p>}
      {unnamed.length > 0 && <><div className="sec">{t("Chờ đặt tên ({n})", { n: unnamed.length })}</div><div className="lib">{unnamed.map(card)}</div></>}
      {named.length > 0 && <><div className="sec">{t("Đã có tên ({n})", { n: named.length })}</div><div className="lib">{named.map(card)}</div></>}
    </section>
  );
}
