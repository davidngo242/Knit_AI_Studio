"use client";

/* Một ô của Thư viện: ảnh áo mặc trên người (không dựng được áo thì ảnh lưới), tên, vài dòng thông tin, nút. */
import { useRef, type ReactNode } from "react";
import type { ProjectSummary } from "@/lib/api";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";
import { useLook } from "./useLook";
import "./library.css";

export default function ShelfCard({ rows, gauges, name, label, onOpen, disabled, kit, pill, meta, tags, actions }: {
  rows: ProjectSummary[]; gauges: Record<GaugeId, GaugeInfo>; name: string; label: string; onOpen: () => void; disabled?: boolean; kit?: boolean;
  pill: ReactNode; meta: ReactNode; tags?: ReactNode; /** Nhận `true` khi mẫu có áo dựng từ số đo của chính nó (làm được thẻ giới thiệu). */ actions: (ownShirt: boolean) => ReactNode;
}) {
  const box = useRef<HTMLButtonElement>(null);
  const { look, busy } = useLook(rows, gauges, box);
  const worn = look?.url;
  return (
    <article className={kit ? "card kit" : "card"}>
      <button ref={box} className="thumbbtn lk-frame" aria-label={label} onClick={onOpen} disabled={disabled}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {worn ? <img className="lk-worn" src={worn} alt="" /> : <img className="lk-flat" src={rows[0].thumb} alt="" />}
        {busy && <span className="spin lk-wait" aria-hidden="true" />}
      </button>
      <div className="body">
        <div className="card-h"><b className="lk-name" title={name}>{name}</b>{pill}</div>
        <span className="meta">{meta}</span>
        {tags}
        <div className="acts">{actions(!!worn && look.own)}</div>
      </div>
    </article>
  );
}
