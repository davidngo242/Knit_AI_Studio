"use client";

/* Nhật ký dệt bản gọn: kết quả dệt thật, gắn với đúng file .DAT đã xuất (theo mã băm). Dùng ở Xuất xưởng và kho Áo 3D. */
import { useId, useState } from "react";
import Icon from "./Icon";
import { vn } from "./store";
import { addKnit, errorText, getProgramLog, type ProgramLogLine } from "@/lib/api";
import { useT } from "@/lib/i18n";
import { knitForm, madeFiles, type KnitForm } from "@/lib/knit/knitLog";

/** `size`: áo thì chọn sẵn lần xuất của size đang mở. Đổi mẫu thì đặt `key` theo mã mẫu. */
export default function KnitLog({ id, size }: { id: string; size?: string }) {
  const t = useT(), uid = useId();
  const [log, setLog] = useState<ProgramLogLine[] | null>(null);
  const [f, setF] = useState<KnitForm | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const files = madeFiles(log ?? []), knits = (log ?? []).filter((e) => e.event === "knit").reverse();
  const day = (at: number) => new Date(at * 1000).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

  const run = async (get: () => Promise<ProgramLogLine[]>) => {
    setBusy(true); setErr("");
    try {
      const l = await get(), made = madeFiles(l), at = made.find((x) => x.size === size) ?? made[0];
      setLog(l); setF((o) => (at ? { ...knitForm(o?.sha && made.some((x) => x.sha === o.sha) ? o.sha : at.sha), machine: o?.machine ?? "", yarn: o?.yarn ?? "" } : null));
    } catch (e) { setErr(errorText(e, t, t("Không đọc được nhật ký dệt"))); }
    finally { setBusy(false); }
  };
  const cm = (s: string) => Number(s.replace(",", ".")), w = f ? cm(f.w) : 0, h = f ? cm(f.h) : 0;
  const measured = !!f && !!(f.w.trim() || f.h.trim()), okCm = !measured || (w > 0 && w <= 300 && h > 0 && h <= 300);
  const field = (k: "machine" | "yarn" | "w" | "h" | "note", label: string, max = 80) => (
    <div className="field"><label htmlFor={uid + k}>{label}</label><input id={uid + k} className="input" maxLength={max} inputMode={k === "w" || k === "h" ? "decimal" : undefined} value={f![k]} onChange={(e) => setF({ ...f!, [k]: e.target.value })} /></div>
  );

  return (
    <details className="knitlog" onToggle={(e) => { if (e.currentTarget.open && !busy) void run(() => getProgramLog(id)); }}>
      <summary>{t("Nhật ký dệt")}</summary>
      {!log && busy && <p className="muted" role="status"><span className="spin" /> {t("Đang đọc nhật ký…")}</p>}
      {log && !files.length && <p className="muted">{t("Chưa có file .DAT nào xuất từ mẫu này. Xuất gói, dệt xong thì ghi kết quả ở đây.")}</p>}
      {knits.length > 0 && <ul>{knits.map((k, i) => (
        <li key={i}><b>{k.ok ? t("Đạt") : t("Không đạt")}</b> · {k.date} · <span className="mono">{k.file}</span>
          {[k.machine, k.yarn, k.washed_cm && t("sau giặt {w} × {h} cm", { w: vn(k.washed_cm[0]), h: vn(k.washed_cm[1]) }), k.note].filter(Boolean).map((x) => " · " + x)}</li>
      ))}</ul>}
      {f && <fieldset disabled={busy}>
        <div className="field"><label htmlFor={uid + "f"}>{t("File đã dệt")}</label>
          <select id={uid + "f"} className="input" value={f.sha} onChange={(e) => setF({ ...f, sha: e.target.value })}>{files.map((x) => <option key={x.sha} value={x.sha}>{x.names.join(", ")} · {t("bản lưu {n}, xuất {at}", { n: x.rev, at: day(x.at) })}</option>)}</select></div>
        <div className="field"><label htmlFor={uid + "o"}>{t("Kết quả")}</label>
          <select id={uid + "o"} className="input" value={f.ok} onChange={(e) => setF({ ...f, ok: e.target.value as KnitForm["ok"] })}><option value="">{t("Chọn")}</option><option value="yes">{t("Đạt")}</option><option value="no">{t("Không đạt")}</option></select></div>
        <div className="field"><label htmlFor={uid + "d"}>{t("Ngày dệt")}</label><input id={uid + "d"} type="date" className="input" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
        {field("machine", t("Máy"))}{field("yarn", t("Sợi"))}
        {field("w", t("Rộng sau giặt (cm)"), 6)}{field("h", t("Cao sau giặt (cm)"), 6)}
        {field("note", t("Ghi chú"), 500)}
        {!okCm && <p className="muted">{t("Số đo sau giặt cần đủ rộng và cao, từ 0 tới 300 cm.")}</p>}
        <button type="button" className="btn sm" disabled={!f.ok || !f.date || !okCm} onClick={() => run(() => addKnit(id, { sha256: f.sha, ok: f.ok === "yes", date: f.date, machine: f.machine.trim(), yarn: f.yarn.trim(), washed_cm: measured ? [w, h] : null, note: f.note.trim() }))}><Icon n="save" />{t("Ghi kết quả")}</button>
      </fieldset>}
      {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
    </details>
  );
}
