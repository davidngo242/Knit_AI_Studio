"use client";

import type { DesignIntent } from "@/lib/api";
import Icon from "../Icon";
import { sourceOf } from "./useIntent";

/** Khung “AI hiểu là”: từng ý AI rút ra, ai hiểu (luật hay module), từ chưa hiểu, lý do quay về luật. */
export default function IntentPanel({ intent, loading, empty, extra, hide = [] }: { intent: DesignIntent | null; loading: boolean; empty: string; extra?: React.ReactNode; hide?: string[] }) {
  if (!intent && !loading) return <div className="understood"><span className="muted">{empty}</span></div>;
  if (!intent) return <div className="understood"><span className="spin" aria-hidden="true" /><span className="muted">AI đang đọc mô tả…</span></div>;
  return (
    <div aria-live="polite">
      <div className="understood" style={loading ? { opacity: 0.6 } : undefined}>
        <span className="muted">AI hiểu là:</span>
        {extra}
        {intent.understood.filter((u) => !hide.includes(u.field)).map((u, i) => {
          const s = sourceOf(u.source);
          return <span key={u.field + i} className={"chip" + (s.ext ? " fill" : "")} title={s.title}>{u.label}{s.ext && <i className="aisrc">{s.tag}</i>}</span>;
        })}
        {intent.unknown.map((w) => <span key={w} className="chip warn" title="AI chưa hỗ trợ ý này, không đoán bừa">Chưa hiểu: {w}</span>)}
      </div>
      <div className="ailine">
        <Icon n="spark" />
        <span>
          Hiểu bởi <b>{intent.provider_label}</b> · độ chắc chắn <b>{intent.confidence}</b>.
          {intent.fallback_reason ? <> {intent.fallback_reason}</> : null}
          {" "}<a href="#cai-dat">Đổi module AI</a>
        </span>
      </div>
    </div>
  );
}
