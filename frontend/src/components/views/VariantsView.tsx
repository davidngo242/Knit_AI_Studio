"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import { ApiError, errorText } from "@/lib/api";
import { useLang, type TFn } from "@/lib/i18n";
import { freshWz, go, hhmm, useApp } from "../store";
import { makeVariants, type Variant } from "@/lib/knit/variants";
import { neckGuide, renderGrid } from "@/lib/knit/render";
import { saveDoc, defaultRatio } from "@/lib/knit/docio";
import { pieceOf } from "@/lib/knit/constants";
import { yarnLabels } from "@/lib/knit/engine";
import type { Doc, GaugeInfo, Project } from "@/lib/knit/types";

function Preview({ P, v, G }: { P: Project; v: Variant; G: GaugeInfo }) {
  const { t } = useLang();
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    renderGrid(c, P, v.g, G, 480);
    neckGuide(c.getContext("2d")!, P, c.width / P.W, c.height / P.H, c.height / 200);
  }, [P, v, G]);
  return <canvas ref={ref} aria-label={t("Xem trước phương án {id}", { id: v.id })} role="img" />;
}

export function chooseSaveToast(
  name: string,
  online: boolean | null,
  saved: boolean,
  saveErr: unknown,
  t: TFn,
): string {
  if (saved) return t("Đã tạo “{name}” và lưu nháp vào thư viện", { name });
  if (!online || (saveErr instanceof ApiError && saveErr.status === 0)) {
    return t("Đã tạo “{name}”. Chưa lưu được vì chưa kết nối máy chủ.", { name });
  }
  const detail = saveErr instanceof Error && saveErr.message.trim()
    ? errorText(saveErr, t, t("Không lưu được"))
    : t("Không lưu được");
  return t("Đã tạo “{name}”, nhưng chưa lưu được: {err}", { name, err: detail });
}

/** Mở lưới vừa dựng thành mẫu mới ở Studio, lưu luôn nếu có máy chủ. false = người dùng giữ mẫu đang mở. */
export async function openNewDoc(app: ReturnType<typeof useApp>, P: Doc["P"], set: Doc["set"], sedits: Doc["sedits"], productName: string | undefined, t: TFn): Promise<boolean> {
  /* AG-086: không đè mẫu Studio chưa lưu khi chưa hỏi (như LibraryView.open). */
  if (app.dirty && !window.confirm(t("Mẫu đang mở có thay đổi chưa lưu. Bỏ thay đổi và mở mẫu khác?"))) return false;
  const doc: Doc = { P, set, edits: [], sedits, yarn: [], serverId: null, status: "Nháp", tags: [...(productName ? [productName] : []), pieceOf(P.piece).n, "Mới"] }; // nhãn lưu vào mẫu: giữ tiếng Việt
  let saved = false;
  let saveErr: unknown = null;
  if (app.online) {
    try { Object.assign(doc, await saveDoc(doc, app.gauges[P.gauge])); saved = true; } catch (e) { saveErr = e; }
  }
  app.setDoc(doc);
  if (!saved) app.setDirty(true);
  app.setSavedAt(saved ? hhmm() : null);
  app.setWz(() => freshWz());
  go("studio");
  app.toast(chooseSaveToast(P.name, app.online, saved, saveErr, t));
  return true;
}

export default function VariantsView() {
  const app = useApp();
  const { t } = useLang();
  const { job, setJob } = app;
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => { if (!job?.P) go("tao-moi/" + app.wz.step, true); }, [job, app.wz.step]);
  if (!job?.P) return null;
  const P = job.P, G = job.o.gauge;

  const regen = () => {
    const r = job.regen + 1;
    setJob({ ...job, regen: r, variants: makeVariants(P, G, r, defaultRatio(G)) });
    app.toast(t("Đã tạo lại 3 phương án với mức làm sạch khác"));
  };

  const choose = async (v: Variant) => {
    setBusy(v.id);
    const opened = await openNewDoc(app, P, { ...v.set }, v.sedits.slice(), job.o.productName, t);
    if (opened) setJob(null);
    setBusy(null);
  };

  return (
    <section className="view page">
      <header className="ph">
        <div><h1 tabIndex={-1}>{t("Chọn một phương án")}</h1><p>{P.name} · {t(pieceOf(P.piece).n)} · {P.gauge} · {t("{w} kim × {h} hàng", { w: P.W, h: P.H })}</p>
          <p><span className="pill info">{job.o.src.label.startsWith("Image AI") ? t("Biến thể của hình Image AI, đã qua bước dựng lưới") : t("Biến thể tự động (Bộ luật)")}</span> <InfoTip text={t("Số liệu đếm thật trên lưới vừa dựng. Ngưỡng sợi dài mặt sau và mật độ hàng là số tạm, chờ khảo sát xưởng.")} /></p></div>
        <div className="ph-act"><a className="btn" href="#tao-moi/4"><Icon n="back" />{t("Sửa đầu vào")}</a><button className="btn" onClick={regen}><Icon n="regen" />{t("Tạo lại")}</button></div>
      </header>
      <div className="vgrid">
        {job.variants.map((v) => {
          const g = v.g, fcls = g.list.length ? (g.list.length > 10 ? "bad" : "mid") : "good";
          return (
            <article key={v.id} className={"vcard" + (v.rec ? " rec" : "")}>
              <Preview P={P} v={v} G={G} />
              <div className="body">
                <h3>{v.id}. {t(v.n)}{v.rec && <span className="pill info" title={t("Chọn theo luật: ít lỗi nhất, hòa thì giữ nhiều màu nhất")}>{t("AI khuyên dùng")}</span>}</h3>
                <p>{t(v.d)}</p>
                {v.rec && <p style={{ fontSize: 13, color: "var(--accent)" }}><b>{t("Vì sao:")}</b> {t("Ít lỗi nhất ({f} chỗ sợi dài mặt sau, {a} lỗi mũi) mà vẫn giữ {k} màu.", { f: g.list.length, a: g.adj.length, k: g.k })}</p>}
                <dl className="metrics">
                  <dt>{t("Số màu sợi")}</dt><dd>{g.k} · {yarnLabels(P.pal.slice(0, g.k)).map((n) => t(n)).join(", ")}</dd>
                  <dt>{t("Sợi dài mặt sau > {n} mũi", { n: v.set.fl })}</dt><dd className={fcls}>{g.list.length}{v.tuck && v.rawFloats ? " " + t("(đã chèn {n} mũi bắt sợi)", { n: v.sedits.length }) : ""}</dd>
                  <dt>{t("Màu tối đa mỗi hàng")}</dt><dd className={g.maxc > G.maxColors ? "bad" : "good"}>{g.maxc}</dd>
                  <dt>{t("Lỗi mũi")}</dt><dd className={g.adj.length ? "bad" : "good"}>{g.adj.length ? t("{n} chỗ", { n: g.adj.length }) : t("Không có")}</dd>
                </dl>
                <button className={"btn" + (v.rec ? " primary" : "")} onClick={() => choose(v)} disabled={!!busy}>{busy === v.id ? t("Đang lưu…") : t("Chọn và mở Studio")}</button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
