"use client";

/* Kiểm cả áo: cùng bộ kiểm với Studio, chạy cho mọi mảnh dệt. Bấm một lỗi thì áo xoay tới đúng chỗ. */
import { useState, type ReactNode } from "react";
import Icon from "../Icon";
import { useT } from "@/lib/i18n";
import InfoTip from "../InfoTip";
import { isPiece, type Fabric, type Finding, type PartKey } from "@/lib/garment/fabric";
import { PIECE_NAME } from "@/lib/garment/pieces";
import type { PieceKey } from "@/lib/garment/types";
import { causesOf, tally, type Cause } from "@/lib/garment/verdict";
import { PLAIN_AWAY } from "@/lib/knit/plain";
import { TRIM_NAME } from "@/lib/knit/seam";

export const partName = (k: PartKey) => (isPiece(k) ? PIECE_NAME[k] : k === "collar" ? "Bo cổ" : TRIM_NAME[k]);
export default function CheckPanel({ parts, fresh, unknown, tuck, onTuck, onGo, onDrop, onNeck, children }: { /** Số đo xem thêm. */ children?: ReactNode; parts: Fabric[] | null; /** Đã có kết quả của máy chủ cho đúng áo đang xem. */ fresh: boolean; /** Máy chủ không kiểm được: không được ghi Đạt. */ unknown: boolean; tuck: boolean; onTuck: (on: boolean) => void; onGo: (piece: PieceKey, r: number, c: number) => void; onDrop: (piece: PieceKey) => void; /** Dời hình bị cổ cắt xuống dưới cổ. */ onNeck: () => void }) {
  const t = useT();
  const [open, setOpen] = useState<boolean | null>(null); // null = tự mở khi có mục cần xem
  const [last, setLast] = useState<{ id: string; i: number } | null>(null);
  const all = causesOf(parts ?? []);
  const stray = (parts ?? []).filter((p) => p.stray);
  const { bad, look } = tally(parts), tucks = (parts ?? []).reduce((s, p) => s + p.tucks * (p.key === "sleeve" ? 2 : 1), 0);
  const go = (key: PieceKey, f: Finding, id: string) => {
    const i = last?.id === id ? (last.i + 1) % f.at.length : 0;
    setLast({ id, i }); onGo(key, ...f.at[i]);
  };
  const where = (id: string, n: number) => (last?.id === id ? t("Chỗ {i} / {n}, bấm để tới chỗ kế", { i: last.i % n + 1, n }) : t("Bấm để xem trên áo"));
  const line = (c: Cause) => {
    const said = c.at.map(({ key, f }) => `${t(partName(key))}: ${f.d}`), plain = PLAIN_AWAY[c.rule], same = c.at.every(({ f }) => f.d === c.at[0].f.d);
    const head = <b>{c.t}: {c.at.map(({ key }) => t(partName(key))).join(", ")}</b>;
    return <div className={"row0 " + c.l}>{head}
      {plain ? <span>{t(plain)} <InfoTip text={said.join(" ")} /></span> : same ? <span>{c.at[0].f.d}</span> : said.map((s) => <span key={s}>{s}</span>)}
      {c.at.some(({ key, f }) => isPiece(key) && f.at.length) && <div className="a3-where">{c.at.map(({ key, f }) => isPiece(key) && f.at.length > 0 && (
        <button key={key} type="button" className="btn sm" title={where(c.id + key, f.at.length)} onClick={() => go(key, f, c.id + key)}><Icon n="search" size={14} />{t(partName(key))}{last?.id === c.id + key && f.at.length > 1 && ` ${last.i % f.at.length + 1}/${f.at.length}`}</button>))}</div>}
    </div>;
  };
  return (
    <details className="a3-check" open={open ?? bad + look > 0} aria-busy={!fresh}>
      <summary onClick={(e) => { e.preventDefault(); setOpen(!(open ?? bad + look > 0)); }}>
        <b>{t("Kiểm cả áo")}</b>
        <span className={"pill " + (!fresh || !parts ? "info" : bad ? "err" : look || unknown ? "warn" : "ok")} role="status">{!fresh || !parts ? t("Đang kiểm…") : bad ? t("{n} mục Đỏ", { n: bad }) : look ? t("{n} mục Vàng", { n: look }) : unknown ? t("Chưa kiểm") : t("Đạt")}</span>
        <Icon n="next" />
      </summary>
      {children}
      <label className="a3-ck"><input type="checkbox" checked={tuck} onChange={(e) => onTuck(e.target.checked)} />{t("Tự chèn mũi bắt sợi mặt sau")}{tucks > 0 && <span className="muted">({t("{n} mũi", { n: tucks })})</span>}</label>
      {!!stray.length && <ul className="a3-finds">{stray.map((p) => (
        <li key={p.key}><div className="row0 warn"><b>{t("{p}: {n} mũi sửa tay không dùng được", { p: t(partName(p.key)), n: p.stray! })}</b>
          <span>{t("Lưới của mảnh đã đổi (hoa văn, size, cỡ kim hoặc mật độ) nên mũi sửa ở Studio không còn đúng chỗ. File xuất không có các mũi này. Hoàn tác để lấy lại, hoặc mở mảnh ở Studio để sửa lại.")}</span>
          <button type="button" className="btn sm" onClick={() => onDrop(p.key as PieceKey)}>{t("Bỏ hẳn")}</button></div></li>
      ))}</ul>}
      {!!all.length && <ul className="a3-finds">{all.map((c) => <li key={c.id}>{line(c)}{c.at.some(({ f }) => f.act === "neck") && <button type="button" className="btn sm a3-fix" onClick={onNeck}>{t("Dời hình xuống dưới cổ")}</button>}</li>)}</ul>}
    </details>
  );
}
