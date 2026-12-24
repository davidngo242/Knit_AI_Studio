"use client";

/* Kiểm cả áo: cùng bộ kiểm với Studio, chạy cho ba mảnh và bo cổ. Bấm một lỗi thì áo xoay tới đúng chỗ. */
import { useState, type ReactNode } from "react";
import Icon from "../Icon";
import { useT } from "@/lib/i18n";
import type { Fabric, Finding, PartKey } from "@/lib/garment/fabric";
import { PIECE_NAME } from "@/lib/garment/pieces";
import type { PieceKey } from "@/lib/garment/types";

export const partName = (k: PartKey) => (k === "collar" ? "Bo cổ" : PIECE_NAME[k]);
const RANK = { err: 0, warn: 1, info: 2, ok: 3 } as const;

/** Số mục Đỏ, Vàng của cả áo; mũi sửa tay không dùng được cũng tính là Vàng. */
export const tally = (parts: Fabric[] | null) => {
  const found = (parts ?? []).flatMap((p) => p.found);
  return { bad: found.filter((f) => f.l === "err").length, look: found.filter((f) => f.l === "warn").length + (parts ?? []).filter((p) => p.stray).length };
};

export default function CheckPanel({ parts, fresh, tuck, onTuck, onGo, onDrop, onNeck, children }: { /** Số đo xem thêm. */ children?: ReactNode; parts: Fabric[] | null; fresh: boolean; tuck: boolean; onTuck: (on: boolean) => void; onGo: (piece: PieceKey, r: number, c: number) => void; onDrop: (piece: PieceKey) => void; /** Dời hình bị cổ cắt xuống dưới cổ. */ onNeck: () => void }) {
  const t = useT();
  const [open, setOpen] = useState<boolean | null>(null); // null = tự mở khi có mục cần xem
  const [last, setLast] = useState<{ id: string; i: number } | null>(null);
  const all = (parts ?? []).flatMap((p) => p.found.map((f) => ({ f, key: p.key }))).sort((a, b) => RANK[a.f.l] - RANK[b.f.l]);
  const stray = (parts ?? []).filter((p) => p.stray);
  const { bad, look } = tally(parts), tucks = (parts ?? []).reduce((s, p) => s + p.tucks * (p.key === "sleeve" ? 2 : 1), 0);
  const go = (key: PieceKey, f: Finding, id: string) => {
    const i = last?.id === id ? (last.i + 1) % f.at.length : 0;
    setLast({ id, i }); onGo(key, ...f.at[i]);
  };
  return (
    <details className="a3-check" open={open ?? bad + look > 0} aria-busy={!fresh}>
      <summary onClick={(e) => { e.preventDefault(); setOpen(!(open ?? bad + look > 0)); }}>
        <b>{t("Kiểm cả áo")}</b>
        <span className={"pill " + (!fresh || !parts ? "info" : bad ? "err" : look ? "warn" : "ok")} role="status">{!fresh || !parts ? t("Đang kiểm…") : bad ? t("{n} mục Đỏ", { n: bad }) : look ? t("{n} mục Vàng", { n: look }) : t("Đạt")}</span>
        <Icon n="next" />
      </summary>
      {children}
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
          : <div className={"row0 " + f.l}>{body}</div>}{f.act === "neck" && <button type="button" className="btn sm a3-fix" onClick={onNeck}>{t("Dời hình xuống dưới cổ")}</button>}</li>;
      })}</ul>}
    </details>
  );
}
