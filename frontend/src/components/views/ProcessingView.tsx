"use client";

import { useEffect, useState } from "react";
import Icon from "../Icon";
import { useLang } from "@/lib/i18n";
import { ApiError, errorText } from "@/lib/api";
import { go, useApp } from "../store";
import { buildProject, gridSize } from "@/lib/knit/engine";
import { photoGrid } from "@/lib/knit/photoGrid";
import { makeVariants } from "@/lib/knit/variants";
import { defaultRatio } from "@/lib/knit/docio";
import { pieceOf } from "@/lib/knit/constants";

const STEPS: [string, string][] = [ // dịch khi hiển thị
  ["Đọc nguồn và cắt theo hình mảnh", "Engine"],
  ["Lấy mẫu lại theo mật độ kim × hàng (resample)", "Engine"],
  ["Giảm màu theo giới hạn số màu (quantize)", "Engine"],
  ["Làm sạch nhiễu (denoise)", "Engine"],
  ["Kiểm sợi dài mặt sau, chèn mũi bắt sợi, dựng 3 phương án", "Engine + luật"],
];

export default function ProcessingView() {
  const app = useApp();
  const { t } = useLang();
  const { job, setJob, setWz } = app;
  const [i, setI] = useState(0);

  useEffect(() => {
    if (!job) { go("tao-moi/" + app.wz.step, true); return; }
    if (job.done) { go("phuong-an", true); return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const stop = new AbortController();
    const { src } = job.o;
    // Ảnh: máy chủ tách màu, gửi ngay lúc mở màn; bước 2 (lấy mẫu) chờ kết quả rồi mới đi tiếp
    const colors = src.kind === "image" ? photoGrid(job.o, src, stop.signal) : Promise.resolve(undefined);
    colors.catch(() => { /* lỗi được báo ở bước 2 */ });
    const fail = (e: unknown) => {
      setJob(null);
      // Mất kết nối không phải lỗi của ảnh: chỉ báo máy chủ, không khuyên đổi ảnh
      const err = e instanceof ApiError && e.status === 0 ? errorText(e, t, "") : t("Engine không dựng được lưới từ nguồn này ({err}). Thử ảnh khác.", { err: errorText(e, t, String(e)) });
      setWz((w) => ({ ...w, err: { e4: err } }));
      go("tao-moi/4", true);
    };
    let n = 0;
    const tick = async () => {
      if (n === 1) {
        try {
          const P = buildProject(job.o, await colors);
          if (stop.signal.aborted) return;
          job.P = P; job.variants = makeVariants(P, job.o.gauge, 0, defaultRatio(job.o.gauge));
        } catch (e) {
          if (!stop.signal.aborted) fail(e);
          return;
        }
      }
      n++;
      setI(n);
      if (n >= STEPS.length) { timers.push(setTimeout(() => { setJob({ ...job, done: true }); go("phuong-an", true); }, 250)); return; }
      timers.push(setTimeout(tick, 380));
    };
    timers.push(setTimeout(tick, 200));
    return () => { stop.abort(); timers.forEach(clearTimeout); };
    // chỉ chạy một lần cho mỗi job
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job]);

  if (!job) return null;
  const { W, H } = job.o.frame ?? gridSize(job.o.gauge, job.o.wcm, job.o.hcm);
  const pct = Math.round((i / STEPS.length) * 100);
  return (
    <section className="view page">
      <div className="proc panel" aria-busy="true">
        <h1 tabIndex={-1} style={{ fontSize: 21 }}>{t("Đang dựng lưới mũi")}</h1>
        <p className="muted" style={{ margin: "4px 0 0", fontSize: 14 }}>{job.o.name} · {t(pieceOf(job.o.piece).n)} · {job.o.gauge.id} · {t("{w} kim × {h} hàng", { w: W, h: H })}</p>
        {job.aiNote && <div className="ailine"><Icon n="spark" /><span><b>{t("AI đã hiểu ý ở bước trước.")}</b> {job.aiNote}</span></div>}
        <p className="muted" style={{ margin: "8px 0 0", fontSize: 13 }}>{t("Đang dựng… (chạy trên máy này)")}</p>
        <ol>
          {STEPS.map(([sv, who], j) => (
            <li key={sv} className={j < i ? "done" : j === i ? "run" : ""}>
              <span className="st">{j < i && <Icon n="check" />}</span>{t(sv)}<i className="eng who" title={t("Thuật toán tất định: cùng đầu vào luôn ra cùng lưới")}>{t(who)}</i>
            </li>
          ))}
        </ol>
        <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={t("Tiến độ")}><i style={{ width: pct + "%" }} /></div>
        <div className="row" style={{ marginTop: 16, justifyContent: "flex-end" }}>
          <button className="btn" onClick={() => { setJob(null); go("tao-moi/4"); }}>{t("Hủy và sửa đầu vào")}</button>
        </div>
      </div>
    </section>
  );
}
