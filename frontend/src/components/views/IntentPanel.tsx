"use client";

import type { DesignIntent } from "@/lib/api";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import { useLang } from "@/lib/i18n";
import { MOTN } from "@/lib/knit/constants";
import { sourceOf } from "./useIntent";

/** Khung “AI hiểu là”: từng ý AI rút ra, ai hiểu (luật hay module), từ chưa hiểu, lý do quay về luật. */
export default function IntentPanel({ intent, loading, empty, extra, hide = [], drawn }: { intent: DesignIntent | null; loading: boolean; empty: string; extra?: React.ReactNode; hide?: string[]; /** hình kho chưa có nhưng Bộ não đã vẽ được */ drawn?: string }) {
  const { t } = useLang();
  if (!intent && !loading) return <div className="understood"><span className="muted">{empty}</span></div>;
  if (!intent) return <div className="understood"><span className="spin" aria-hidden="true" /><span className="muted">{t("AI đang đọc mô tả…")}</span></div>;
  // Hiểu rõ thì chỉ để trong ⓘ; chưa chắc, có từ lạ hoặc phải quay về bộ luật mới hiện cả dòng.
  const by = <>{t("Hiểu bởi")} <b>{t(intent.provider_label)}</b> · {t("độ chắc chắn")} <b>{t(intent.confidence)}</b>.</>;
  const sure = intent.confidence === "cao" && !intent.fallback_reason && !intent.unknown.length;
  return (
    <div aria-live="polite">
      <div className="understood" style={loading ? { opacity: 0.6 } : undefined}>
        <span className="muted">{t("AI hiểu là:")}{sure && <> <InfoTip text={by} /></>}</span>
        {extra}
        {intent.understood.filter((u) => !hide.includes(u.field)).map((u, i) => {
          const s = sourceOf(u.source, t);
          return <span key={u.field + i} className={"chip" + (s.ext ? " fill" : "")} title={s.title}>{t(u.label)}{s.ext && <i className="aisrc">{s.tag}</i>}</span>;
        })}
        {!intent.understood.some((u) => u.field === "motif" || u.field === "text") && !intent.missing?.length && !intent.blocks?.length && !hide.includes("motif") && intent.provider !== "local"
          && <span className="chip warn">{t("Chưa thấy họa tiết trong câu, tạm vẽ {m}", { m: t(MOTN[intent.motif]) })}</span>}
        {drawn && <span className="chip">{drawn}</span>}
        {intent.unknown.filter((w) => w !== drawn).map((w) => <span key={w} className="chip warn" title={t("AI chưa hỗ trợ ý này, không đoán bừa")}>{t("Chưa hiểu: {w}", { w })}</span>)}
      </div>
      {intent.asks?.map((q) => <div key={q} className="ailine"><Icon n="spark" /><span><b>{t("Cần hỏi lại:")}</b> {t(q)}</span></div>)}
      {intent.warnings?.map((w) => <div key={w.rule} className="ailine"><Icon n="alert" /><span><b>{t("Lưu ý khi dệt:")}</b> {t(w.text)}</span></div>)}
      {!sure && <div className="ailine">
        <Icon n="spark" />
        <span>
          {by}
          {intent.fallback_reason ? <> {t(intent.fallback_reason)}</> : null}
          {" "}<a href="#cai-dat">{t("Đổi module AI")}</a>
        </span>
      </div>}
    </div>
  );
}
