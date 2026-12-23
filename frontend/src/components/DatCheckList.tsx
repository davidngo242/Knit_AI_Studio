"use client";
/* Bước Kiểm tra của Studio .DAT: chạy bộ kiểm trước khi lên máy (/api/dat/check) trên đúng bản đang làm. */
import { useEffect, useState } from "react";
import Icon from "./Icon";
import { datCheck, errorText, type DatCheckReport } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { datCheckLabel, sortFindings } from "@/lib/knit/datCheck";
import type { GaugeId } from "@/lib/knit/types";

export default function DatCheckList({ file, gauge, project }: { file: File; gauge: GaugeId; project: string }) {
  const { t, lang } = useLang();
  const [res, setRes] = useState<{ file: File; out: DatCheckReport | null; err: string } | null>(null);
  useEffect(() => {
    let alive = true;
    datCheck(file, gauge, project)
      .then((out) => { if (alive) setRes({ file, out, err: "" }); })
      .catch((e) => { if (alive) setRes({ file, out: null, err: datText(errorText(e, t, t("Không kiểm được file .DAT")), lang) }); });
    return () => { alive = false; };
  }, [file, gauge, project, t, lang]);

  const cur = res?.file === file ? res : null, check = cur?.out;
  return (
    <div className="dat-warns-box" aria-live="polite" style={{ marginTop: 12 }}>
      <h3>{t("Kiểm trước khi lên máy")}</h3>
      {!cur && <p className="muted" role="status"><span className="spin" /> {t("Đang kiểm bản đang làm…")}</p>}
      {cur?.err && <div className="block err" role="alert"><Icon n="alert" /><span>{cur.err}</span></div>}
      {check && <>
        <div className="row" style={{ gap: 6, marginBottom: 8 }}>
          <span className={"pill " + (check.errors ? "err" : "ok")}>{t("{n} lỗi đỏ", { n: check.errors })}</span>
          <span className={"pill " + (check.warnings ? "warn" : "ok")}>{t("{n} cảnh báo vàng", { n: check.warnings })}</span>
        </div>
        {check.findings.length > 0 ? (
          <ul className="dat-warns">
            {sortFindings(check.findings).map((f, i) => (
              <li key={i}><b>{f.level === "error" ? t("Đỏ") : f.level === "warning" ? t("Vàng") : t("Tin")}</b>
                {" · "}{t(datCheckLabel(f.check))}{f.piece != null ? " · " + t("mảnh {n}", { n: f.piece }) : ""}: {datText(f.message, lang)}</li>
            ))}
          </ul>
        ) : <p className="muted" style={{ margin: 0, fontSize: 13 }}>{t("Không có lỗi hay cảnh báo nào.")}</p>}
        {Object.entries(check.not_run).map(([c, why]) => (
          <p key={c} className="muted" style={{ margin: "6px 0 0", fontSize: 13 }}>{t("Chưa kiểm: {what} ({why})", { what: t(datCheckLabel(c)), why: datText(why, lang) })}</p>
        ))}
      </>}
    </div>
  );
}
