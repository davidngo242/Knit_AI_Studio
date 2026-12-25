"use client";

/* Màn mở đầu của đường làm áo: vài áo mẫu mặc trên người, bấm là sửa ngay. Ảnh chụp sẵn đóng theo app (public/mau-ao) nên hiện ngay;
   chụp lại bằng `node scripts/shoot-samples.mjs` sau khi hình 3D hay danh sách áo mẫu đổi. */
import { useEffect, useState, type ReactNode } from "react";
import Icon from "../Icon";
import { useApp } from "../store";
import { renderLook, setOf } from "@/lib/garment/look";
import type { Quick } from "@/lib/garment/quick";
import { SAMPLES, sampleQuick, type Sample } from "@/lib/garment/samples";
import { useT } from "@/lib/i18n";
import "./library.css";

/** Lệnh chụp lại bật khóa này để màn dựng áo tại chỗ thay vì dùng ảnh đã chụp. */
const SHOOT = "knitai.shoot-samples";
const shooting = () => { try { return window.localStorage.getItem(SHOOT) === "1"; } catch { return false; } };

export default function SampleRack({ way, onPick, onScratch }: { way: ReactNode; onPick: (q: Quick) => void; onScratch: () => void }) {
  const t = useT(), { gauges, online, toast } = useApp();
  const [shot, setShot] = useState<Record<string, string>>({});
  const [shoot] = useState(shooting);
  const [busy, setBusy] = useState("");
  useEffect(() => {
    if (!shoot || online !== true) return;
    let off = false;
    (async () => {
      for (const s of SAMPLES) {
        const q = await sampleQuick(s, gauges);
        if (!q) continue;
        const url = await renderLook(q.g, await setOf(q.g, gauges), 920, 800, () => off);
        if (!off) setShot((o) => ({ ...o, [s.key]: url }));
      }
    })().catch(() => undefined);
    return () => { off = true; };
  }, [shoot, gauges, online]);
  const pick = async (s: Sample) => {
    setBusy(s.key);
    const q = await sampleQuick(s, gauges).catch(() => null);
    setBusy("");
    if (q) onPick(q); else toast(t("Không mở được mẫu"));
  };
  return (
    <section className="view page">
      <header className="ph">
        <div className="ao-head"><h1 tabIndex={-1}>{t("Chọn một áo để bắt đầu")}</h1>{way}</div>
        <div className="ph-act"><button type="button" className="btn" onClick={onScratch}><Icon n="plus" />{t("Tự chọn từ đầu")}</button></div>
      </header>
      <div className="lk-rack">
        {SAMPLES.map((s) => <button key={s.key} type="button" data-sample={s.key} disabled={online !== true || !!busy} onClick={() => void pick(s)}>
          <span className="lk-frame-s">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {(!shoot || shot[s.key]) && <img src={shoot ? shot[s.key] : `/mau-ao/${s.key}.webp`} alt="" width={920} height={800} />}
            {busy === s.key && <span className="spin lk-wait" aria-hidden="true" />}
          </span>
          <b>{t(s.name)}</b>
        </button>)}
      </div>
    </section>
  );
}
