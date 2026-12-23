"use client";

/* Kiểm cả áo: cùng bộ kiểm với Studio, chạy cho ba mảnh và bo cổ. Bấm một lỗi thì áo xoay tới đúng chỗ. */
import { useState } from "react";
import { useT } from "@/lib/i18n";
import type { Fabric, Finding, PartKey } from "@/lib/garment/fabric";
import { PIECE_NAME } from "@/lib/garment/pieces";
import type { PieceKey } from "@/lib/garment/types";

export const partName = (k: PartKey) => (k === "collar" ? "Bo cổ" : PIECE_NAME[k]);
const RANK = { err: 0, warn: 1, info: 2, ok: 3 } as const;

export default function CheckPanel({ parts, fresh, tuck, onTuck, onGo, onDrop }: { parts: Fabric[] | null; fresh: boolean; tuck: boolean; onTuck: (on: boolean) => void; onGo: (piece: PieceKey, r: number, c: number) => void; onDrop: (piece: PieceKey) => void }) {
  const t = useT();
  const [last, setLast] = useState<{ id: string; i: number } | null>(null);
  const all = (parts ?? []).flatMap((p) => p.found.map((f) => ({ f, key: p.key }))).sort((a, b) => RANK[a.f.l] - RANK[b.f.l]);
  const stray = (parts ?? []).filter((p) => p.stray);
  const bad = all.filter((x) => x.f.l === "err").length, look = all.filter((x) => x.f.l === "warn").length + stray.length, tucks = (parts ?? []).reduce((s, p) => s + p.tucks * (p.key === "sleeve" ? 2 : 1), 0);
  const go = (key: PieceKey, f: Finding, id: string) => {
    const i = last?.id === id ? (last.i + 1) % f.at.length : 0;
    setLast({ id, i }); onGo(key, ...f.at[i]);
  };
  return (
    <section className="a3-f" aria-label={t("Kiểm cả áo")} aria-busy={!fresh}>
      <div className="row" style={{ justifyContent: "space-between", gap: 8 }}>
        <b style={{ fontSize: 13.5 }}>{t("Kiểm cả áo")}</b>
        <span className={"pill " + (!fresh || !parts ? "info" : bad ? "err" : look ? "warn" : "ok")} role="status">{!fresh || !parts ? t("Đang kiểm…") : bad ? t("{n} lỗi chặn xuất", { n: bad }) : look ? t("{n} chỗ nên xem", { n: look }) : t("Đạt")}</span>
      </div>
      <label className="a3-ck"><input type="checkbox" checked={tuck} onChange={(e) => onTuck(e.target.checked)} />{t("Tự chèn mũi bắt sợi mặt sau")}{tucks > 0 && <span className="muted">({t("{n} mũi", { n: tucks })})</span>}</label>
      {!!stray.length && <ul className="a3-finds">{stray.map((p) => (
        <li key={p.key}><div className="row0 warn"><b>{t("{p}: {n} mũi sửa tay không dùng được", { p: t(partName(p.key)), n: p.stray! })}</b>
          <span>{t("Lưới của mảnh đã đổi (hoa văn, size, cỡ kim hoặc mật độ) nên mũi sửa ở Studio không còn đúng chỗ. File xuất không có các mũi này. Hoàn tác để lấy lại, hoặc mở mảnh ở Studio để sửa lại.")}</span>
          <button type="button" className="btn sm" onClick={() => onDrop(p.key as PieceKey)}>{t("Bỏ hẳn")}</button></div></li>
      ))}</ul>}
      {!!all.length && <ul className="a3-finds">{all.map(({ f, key }) => {
        const id = key + f.t, body = <><b>{t(partName(key))}: {f.t}</b><span>{f.d}</span></>;
        return <li key={id}>{key !== "collar" && f.at.length
          ? <button type="button" className={f.l} onClick={() => go(key, f, id)}>{body}<small className="muted">{last?.id === id ? t("Chỗ {i} / {n}, bấm để tới chỗ kế", { i: last.i % f.at.length + 1, n: f.at.length }) : t("Bấm để xem trên áo")}</small></button>
          : <div className={"row0 " + f.l}>{body}</div>}</li>;
      })}</ul>}
    </section>
  );
}
