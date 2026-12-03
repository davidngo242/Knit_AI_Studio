"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import { freshWz, go, hhmm, useApp } from "../store";
import { makeVariants, type Variant } from "@/lib/knit/variants";
import { renderGrid } from "@/lib/knit/render";
import { saveDoc, defaultRatio } from "@/lib/knit/docio";
import { pieceOf } from "@/lib/knit/constants";
import type { Doc, GaugeInfo, Project } from "@/lib/knit/types";

function Preview({ P, v, G }: { P: Project; v: Variant; G: GaugeInfo }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) renderGrid(ref.current, P, v.g, G, 420); }, [P, v, G]);
  return <canvas ref={ref} aria-label={`Xem trước phương án ${v.id}`} role="img" />;
}

export default function VariantsView() {
  const app = useApp();
  const { job, setJob } = app;
  const [busy, setBusy] = useState<string | null>(null);

  useEffect(() => { if (!job?.P) go("tao-moi/1", true); }, [job]);
  if (!job?.P) return null;
  const P = job.P, G = job.o.gauge;

  const regen = () => {
    const r = job.regen + 1;
    setJob({ ...job, regen: r, variants: makeVariants(P, G, r, defaultRatio(G)) });
    app.toast("Đã tạo lại 3 phương án với mức làm sạch khác");
  };

  const choose = async (v: Variant) => {
    setBusy(v.id);
    const doc: Doc = { P, set: { ...v.set }, edits: [], sedits: v.sedits.slice(), yarn: [], serverId: null, status: "Nháp", tags: [pieceOf(P.piece).n, "Mới"] };
    let saved = false;
    if (app.online) {
      try { doc.serverId = await saveDoc(doc, G); saved = true; } catch { /* báo ở dưới */ }
    }
    app.setDoc(doc);
    app.setSavedAt(saved ? hhmm() : null);
    setJob(null);
    app.setWz(() => freshWz());
    setBusy(null);
    go("studio");
    app.toast(saved ? `Đã tạo “${P.name}” và lưu nháp vào thư viện` : `Đã tạo “${P.name}”. Chưa lưu được vì chưa kết nối máy chủ.`);
  };

  return (
    <section className="view page">
      <header className="ph">
        <div><h1 tabIndex={-1}>Chọn một phương án</h1><p>{P.name} · {pieceOf(P.piece).n} · {P.gauge} · {P.W} kim × {P.H} hàng. Engine tách được {P.pal.length} màu từ nguồn.</p>
          <p><span className="pill info">{job.o.src.label.startsWith("Image AI") ? "Biến thể của hình Image AI, đã qua engine lưới" : "Biến thể tự động (Bộ luật)"}</span></p></div>
        <div className="ph-act"><a className="btn" href="#tao-moi/3"><Icon n="back" />Sửa đầu vào</a><button className="btn" onClick={regen}><Icon n="regen" />Tạo lại</button></div>
      </header>
      <div className="vgrid">
        {job.variants.map((v) => {
          const g = v.g, fcls = g.list.length ? (g.list.length > 10 ? "bad" : "mid") : "good";
          return (
            <article key={v.id} className={"vcard" + (v.rec ? " rec" : "")}>
              <Preview P={P} v={v} G={G} />
              <div className="body">
                <h3>{v.id}. {v.n}{v.rec && <span className="pill info" title="Chọn theo luật: ít lỗi nhất, hòa thì giữ nhiều màu nhất">AI khuyên dùng</span>}</h3>
                <p>{v.d}</p>
                {v.rec && <p style={{ fontSize: 13, color: "var(--accent)" }}><b>Vì sao:</b> {v.why}</p>}
                <dl className="metrics">
                  <dt>Số màu sợi</dt><dd>{g.k} · {P.names.slice(0, g.k).join(", ")}</dd>
                  <dt>Float &gt; {v.set.fl} mũi</dt><dd className={fcls}>{g.list.length}{v.tuck && v.rawFloats ? ` (đã chèn ${v.sedits.length} mũi bắt sợi)` : ""}</dd>
                  <dt>Màu tối đa mỗi hàng</dt><dd className={g.maxc > G.maxColors ? "bad" : "good"}>{g.maxc}</dd>
                  <dt>Lỗi mũi</dt><dd className={g.adj.length ? "bad" : "good"}>{g.adj.length ? `${g.adj.length} chỗ` : "Không có"}</dd>
                </dl>
                <button className={"btn" + (v.rec ? " primary" : "")} onClick={() => choose(v)} disabled={!!busy}>{busy === v.id ? "Đang lưu…" : "Chọn và mở Studio"}</button>
              </div>
            </article>
          );
        })}
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>Số liệu đếm thật trên lưới vừa dựng. Ngưỡng float và mật độ hàng là số tạm, chờ khảo sát xưởng.</p>
    </section>
  );
}
