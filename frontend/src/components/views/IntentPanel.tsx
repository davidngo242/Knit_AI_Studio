"use client";

import type { DesignIntent } from "@/lib/api";
import Icon from "../Icon";
import { useLang } from "@/lib/i18n";
import { sourceOf } from "./useIntent";

/** Khung “AI hiểu là”: từng ý AI rút ra, ai hiểu (luật hay module), từ chưa hiểu, lý do quay về luật. */
export default function IntentPanel({ intent, loading, empty, extra, hide = [] }: { intent: DesignIntent | null; loading: boolean; empty: string; extra?: React.ReactNode; hide?: string[] }) {
  const { t } = useLang();
  if (!intent && !loading) return <div className="understood"><span className="muted">{empty}</span></div>;
  if (!intent) return <div className="understood"><span className="spin" aria-hidden="true" /><span className="muted">{t("AI đang đọc mô tả…")}</span></div>;
  return (
    <div aria-live="polite">
      <div className="understood" style={loading ? { opacity: 0.6 } : undefined}>
        <span className="muted">{t("AI hiểu là:")}</span>
        {extra}
        {intent.understood.filter((u) => !hide.includes(u.field)).map((u, i) => {
          const s = sourceOf(u.source, t);
          return <span key={u.field + i} className={"chip" + (s.ext ? " fill" : "")} title={s.title}>{t(u.label)}{s.ext && <i className="aisrc">{s.tag}</i>}</span>;
        })}
        {intent.unknown.map((w) => <span key={w} className="chip warn" title={t("AI chưa hỗ trợ ý này, không đoán bừa")}>{t("Chưa hiểu: {w}", { w })}</span>)}
      </div>
      <div className="ailine">
        <Icon n="spark" />
        <span>
          {t("Hiểu bởi")} <b>{t(intent.provider_label)}</b> · {t("độ chắc chắn")} <b>{t(intent.confidence)}</b>.
          {intent.fallback_reason ? <> {t(intent.fallback_reason)}</> : null}
          {" "}<a href="#cai-dat">{t("Đổi module AI")}</a>
        </span>
      </div>
    </div>
  );
}
