"use client";
/* Chừa đường may: hình thân và tay tô các cạnh ráp, bấm cạnh nào sửa số cạnh đó. Dùng chung cho Studio và Áo 3D. */
import { useRef, useState } from "react";
import InfoTip from "./InfoTip";
import { useLang } from "@/lib/i18n";
import { NO_SEAM, SEAM, SEAM_LIMIT, sameSeam, type Seam, type SeamKey } from "@/lib/knit/seam";

const EDGES: [SeamKey, string, string][] = [
  ["shoulder", "Vai", "M22 18 L40 10 M78 10 L96 18"],
  ["neck", "Cổ", "M40 10 C44 26 74 26 78 10"],
  ["armhole", "Nách", "M22 18 V36 C22 42 18 46 12 47 M96 18 V36 C96 42 100 46 106 47 M118 47 C128 45 132 22 142 18 H158 C168 22 172 45 182 47"],
  ["side", "Sườn", "M12 47 V104 M106 47 V104 M118 47 L130 104 M182 47 L170 104"],
];
const BODY = "M22 18 L40 10 C44 26 74 26 78 10 L96 18 V36 C96 42 100 46 106 47 V104 H12 V47 C18 46 22 42 22 36 Z M118 47 C128 45 132 22 142 18 H158 C168 22 172 45 182 47 L170 104 H130 Z";
const PCT: [SeamKey, string][] = [["w", "Bù ngang"], ["l", "Bù dọc"]];

export default function SeamBox({ value, busy = false, onApply }: { /** Không có = mẫu cũ, chưa chừa. */ value?: Seam; busy?: boolean; onApply: (s: Seam) => void | Promise<void> }) {
  const { t, lang } = useLang();
  const now = value ?? NO_SEAM;
  const [draft, setDraft] = useState<Partial<Record<SeamKey, string>>>({});
  const [on, setOn] = useState<SeamKey | null>(null);
  const box = useRef<HTMLElement>(null);
  const num = (v: number) => (lang === "vi" ? String(v).replace(".", ",") : String(v));
  const read = (k: SeamKey) => (draft[k] === undefined ? now[k] : draft[k]!.trim() === "" ? NaN : Number(draft[k]!.replace(",", ".")));
  const bad = (k: SeamKey) => { const v = read(k), [a, b] = SEAM_LIMIT[k]; return !(v >= a && v <= b); };
  const keys = Object.keys(SEAM) as SeamKey[], next = Object.fromEntries(keys.map((k) => [k, read(k)])) as unknown as Seam;
  const changed = keys.some((k) => next[k] !== now[k]), wrong = keys.find(bad);
  const send = async (s: Seam) => { if (busy) return; await onApply(s); setDraft({}); };
  const field = (k: SeamKey, name: string, unit: string) => (
    <label key={k} className={on === k ? "on" : undefined}>
      <span>{t(name)}</span>
      <input data-k={k} inputMode="decimal" value={draft[k] ?? num(now[k])} disabled={busy} aria-invalid={bad(k) || undefined} onFocus={() => setOn(k)} onBlur={() => setOn(null)}
        onChange={(e) => { const s = e.target.value; setDraft((d) => ({ ...d, [k]: s })); }} onKeyDown={(e) => { if (e.key === "Enter" && changed && !wrong) void send(next); }} />
      <i>{unit}</i>
    </label>
  );
  return (
    <section className="seam" ref={box} aria-label={t("Chừa đường may")}>
      <b>{t("Chừa đường may")} <InfoTip text={t("Phần vải mỗi cạnh nằm trong đường ráp, cộng thêm vào mảnh dệt. Cổ, vai, nách 0,5 cm theo Help KnitPaint; sườn Help không ghi, tạm lấy bằng. Bù %: dệt to hơn số đo để trừ co, nhập khi có số đo thật.")} /><i className="tmp">{t("số tạm, chờ xưởng")}</i></b>
      <div className="seam-g">
        <svg viewBox="4 2 186 110" aria-hidden="true">
          <path className="b" d={BODY} />
          {EDGES.map(([k, , d]) => <g key={k} className={on === k ? "on" : next[k] > 0 ? "has" : undefined} onClick={() => box.current?.querySelector<HTMLInputElement>(`[data-k="${k}"]`)?.focus()}><path className="hit" d={d} /><path d={d} /></g>)}
        </svg>
        <div>{EDGES.map(([k, n]) => field(k, n, "cm"))}{PCT.map(([k, n]) => field(k, n, "%"))}</div>
      </div>
      {wrong && <p className="field-err" role="alert">{t("Nhập từ {a} đến {b}", { a: SEAM_LIMIT[wrong][0], b: SEAM_LIMIT[wrong][1] })}</p>}
      {changed ? <div className="seam-go">
        <button className="btn primary" disabled={busy || !!wrong} onClick={() => void send(next)}>{busy ? t("Đang tính…") : t("Tính lại mảnh")}</button>
        <button className="btn" disabled={busy} onClick={() => setDraft({})}>{t("Bỏ")}</button>
      </div> : sameSeam(now, NO_SEAM) && <button className="btn sm" disabled={busy} onClick={() => void send(SEAM)}>{t("Chừa 0,5 cm mỗi cạnh")}</button>}
    </section>
  );
}
