"use client";

/* Mảnh giao diện dùng chung của Áo 3D và đường làm áo nhanh: hình nhỏ của hoa văn, hàng chấm màu sợi. */
import { useEffect, useRef } from "react";
import { useT } from "@/lib/i18n";
import { drawMotif } from "@/lib/garment/draw";
import { YARNS } from "@/lib/garment/garment";
import type { VecMotif } from "@/lib/garment/types";

export function MotifIcon({ m, colors, ground }: { m: VecMotif; colors: string[]; ground: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) drawMotif(ref.current, m, colors, ground); }, [m, colors, ground]);
  return <canvas ref={ref} className="a3-ic" aria-hidden="true" />;
}
export function Yarns({ label, value, onPick }: { label: string; value: string; onPick: (c: string) => void }) {
  const t = useT(), list = YARNS.some(([h]) => h === value) || !value ? YARNS : [[value, "Màu đang dùng"] as [string, string], ...YARNS];
  return <div className="a3-yarns" role="group" aria-label={label}>{list.map(([h, n]) => <button key={h} type="button" title={t(n)} aria-label={t(n)} aria-pressed={h === value} style={{ background: h }} onClick={() => onPick(h)} />)}</div>;
}
