"use client";
/* Hàng cuộn len dưới vải. Rê vào một cuộn thì hiện tên, mã màu, phần màu trên mảnh; đang lấy màu thì cuộn ứng với chỗ đang trỏ nhấc lên. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import YarnBall from "./YarnBall";
import { useLang } from "@/lib/i18n";
import type { GridResult } from "@/lib/knit/types";

/** Phần trăm số mũi của từng màu trên mảnh. */
export function shareOf(g: GridResult): number[] {
  const n: number[] = Array(g.k).fill(0);
  let all = 0;
  for (const row of g.m) for (const v of row) if (v >= 0) { n[v] = (n[v] ?? 0) + 1; all++; }
  return n.map((x) => (all ? (x / all) * 100 : 0));
}
export const pct = (v: number) => (v === 0 ? "0%" : v < 1 ? "<1%" : v > 99 && v < 100 ? ">99%" : `${Math.round(v)}%`);

export default function YarnDock({ pal, names, g, numbered, on, aim, hit, onPick, children }: {
  pal: string[]; names: string[]; g: GridResult; numbered: boolean;
  /** Cuộn đang chọn, cuộn dưới con trỏ khi lấy màu, và số lần vừa lấy (đổi số thì cuộn nảy lại). */
  on: number | null; aim: number | null; hit: number;
  /** Thiếu = bước này không vẽ, cuộn len chỉ để xem. */
  onPick?: (i: number) => void; children?: React.ReactNode;
}) {
  const { t } = useLang();
  const [tip, setTip] = useState<{ i: number; x: number; y: number; share: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const show = (i: number) => (e: React.SyntheticEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setTip({ i, x: Math.max(92, Math.min(window.innerWidth - 92, r.left + r.width / 2)), y: window.innerHeight - r.top + 10, share: shareOf(g)[i] ?? 0 });
  };
  const hide = () => setTip(null);
  useEffect(() => {
    if (hit) box.current?.querySelector(".yarnb.on")?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [hit]);
  return (
    <div className="yarns" role="group" aria-label={t("Bảng màu sợi")} ref={box}>
      {pal.map((c, i) => {
        const cls = "yarnb" + (i === on ? " on" : "") + (i === aim ? " aim" : "") + (hit && i === on ? " hit" : ""), name = t(names[i]);
        const face = <><YarnBall key={i === on ? hit : 0} color={c} /><span>{numbered ? `${i + 1} · ` : ""}{name}</span></>;
        const ev = { onMouseEnter: show(i), onMouseLeave: hide, onFocus: show(i), onBlur: hide };
        return onPick
          ? <button key={i} type="button" className={cls} aria-pressed={i === on} aria-label={`${name}, ${c.toUpperCase()}`} onClick={() => { hide(); onPick(i); }} {...ev}>{face}</button>
          : <span key={i} className={cls} tabIndex={0} aria-label={`${name}, ${c.toUpperCase()}`} {...ev}>{face}</span>;
      })}
      {children}
      {tip && pal[tip.i] && createPortal(
        <div className="ytip" role="tooltip" style={{ left: tip.x, bottom: tip.y }}>
          <i style={{ background: pal[tip.i] }} /><b>{t(names[tip.i])}</b><code>{pal[tip.i].toUpperCase()}</code>
          <small>{tip.share ? t("{p} số mũi của mảnh", { p: pct(tip.share) }) : t("Chưa dùng ở mảnh này")}</small>
        </div>, document.body)}
    </div>
  );
}
