"use client";

/* Mảnh giao diện dùng chung của hai cách làm ở Áo 3D: nút đổi cách, hình nhỏ của hoa văn, hàng chấm màu sợi. */
import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n";
import { drawMotif } from "@/lib/garment/draw";
import { YARNS } from "@/lib/garment/garment";
import type { VecMotif } from "@/lib/garment/types";

/** Kiểu dữ liệu khi kéo một hình từ bảng bên thả lên áo. */
export const DRAG = "text/x-a3-motif";

export function MotifIcon({ m, colors, ground }: { m: VecMotif; colors: string[]; ground: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawMotif(ref.current, m, colors, ground); }, [m, colors, ground]);
  return <canvas ref={ref} className="a3-ic" aria-hidden="true" />;
}
const WAYS = [["quick", "Từng bước"], ["detail", "Chi tiết"]] as const;
/** Đổi giữa hai cách làm áo: có dẫn từng bước, hoặc chỉnh chi tiết. */
export function AoWay({ way, busy, onPick }: { way: "quick" | "detail"; busy?: boolean; onPick: () => void }) {
  const t = useT();
  return <div className="seg ao-way" role="group" aria-label={t("Cách làm áo")}>{WAYS.map(([k, n]) => <button key={k} type="button" aria-pressed={way === k} disabled={busy} onClick={() => { if (k !== way) onPick(); }}>{t(n)}</button>)}</div>;
}
export function Yarns({ label, value, onPick }: { label: string; value: string; onPick: (c: string) => void }) {
  const t = useT(), list = YARNS.some(([h]) => h === value) || !value ? YARNS : [[value, "Màu đang dùng"] as [string, string], ...YARNS];
  return <div className="a3-yarns" role="group" aria-label={label}>{list.map(([h, n]) => <button key={h} type="button" title={t(n)} aria-label={t(n)} aria-pressed={h === value} style={{ background: h }} onClick={() => onPick(h)} />)}</div>;
}
