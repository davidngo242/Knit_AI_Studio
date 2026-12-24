"use client";

/* Đọc hoa văn từ ảnh vải: kéo 4 góc, nhập cỡ thật, ra hoa văn vector. Ảnh chỉ xử lý trên máy này. */
import { useCallback, useEffect, useRef, useState } from "react";
import { vn } from "../store";
import { useLang } from "@/lib/i18n";
import { hex2 } from "@/lib/knit/engine";
import { YARNS, newId } from "@/lib/garment/garment";
import { lab, readPhoto } from "@/lib/garment/photo";
import type { Pt, VecMotif } from "@/lib/garment/types";

const SAMPLES: { src: string; n: string; quad: Pt[] }[] = [
  { src: "/mau-anh/anh-1.jpg", n: "Tuần lộc", quad: [[111, 115], [957, 115], [973, 813], [140, 812]] },
  { src: "/mau-anh/anh-2.jpg", n: "Bông hoa", quad: [[152, 101], [955, 106], [1022, 808], [111, 827]] },
  { src: "/mau-anh/anh-3.jpg", n: "Khủng long", quad: [[167, 13], [945, 28], [1027, 793], [122, 757]] },
];
const MAX_PX = 1600;

/** Sợi gần màu nhất. Mũi dệt có bóng nên ảnh tối hơn màu sợi khoảng 1,28 lần. */
function nearYarn(h: string): string {
  const q = lab(...(hex2(h).map((v) => Math.min(255, v * 1.28)) as [number, number, number]));
  const far = (y: string) => lab(...hex2(y)).reduce((s, v, i) => s + (v - q[i]) ** 2 * (i ? 1.6 : .7), 0);
  return YARNS.map(([y]) => y).reduce((a, b) => (far(b) < far(a) ? b : a));
}

/** `easy`: đường làm áo nhanh. Chọn ảnh là đọc luôn cả ảnh, kéo góc thì đọc lại; cỡ thật chỉnh sau trên áo. */
export default function PhotoPanel({ onRead, easy = false }: { onRead: (m: VecMotif, ground: string) => void; easy?: boolean }) {
  const { t, lang } = useLang(), cm = (v: number) => (lang === "vi" ? vn(v.toFixed(1)) : v.toFixed(1));
  const cv = useRef<HTMLCanvasElement>(null), grab = useRef(-1);
  const [photo, setPhoto] = useState<{ cv: HTMLCanvasElement; name: string } | null>(null);
  const [quad, setQuad] = useState<Pt[]>([]);
  const [size, setSize] = useState({ w: "24", h: "20" });
  const [nColors, setColors] = useState(2);
  const [msg, setMsg] = useState("");

  const draw = useCallback(() => {
    const c = cv.current;
    if (!c || !photo) return;
    c.width = photo.cv.width; c.height = photo.cv.height;
    const x = c.getContext("2d")!, k = c.width / (c.clientWidth || 300);
    x.drawImage(photo.cv, 0, 0);
    x.beginPath(); quad.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q))); x.closePath();
    x.lineWidth = 5 * k; x.strokeStyle = "#0b1a3a"; x.stroke(); x.lineWidth = 2 * k; x.strokeStyle = "#fff"; x.stroke();
    for (const q of quad) { x.beginPath(); x.arc(q[0], q[1], 10 * k, 0, 7); x.fillStyle = "#2159c9"; x.fill(); x.lineWidth = 3 * k; x.strokeStyle = "#fff"; x.stroke(); }
  }, [photo, quad]);
  useEffect(() => {
    draw();
    const ro = new ResizeObserver(draw);
    if (cv.current) ro.observe(cv.current);
    return () => ro.disconnect();
  }, [draw]);

  const load = (src: string, name: string, q?: Pt[], edge = .12) => new Promise<HTMLCanvasElement>((ok, fail) => {
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, MAX_PX / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas"), w = (c.width = Math.round(im.naturalWidth * s)), h = (c.height = Math.round(im.naturalHeight * s));
      c.getContext("2d", { willReadFrequently: true })!.drawImage(im, 0, 0, w, h);
      setPhoto({ cv: c, name });
      setQuad(q ?? ([[edge, edge], [1 - edge, edge], [1 - edge, 1 - edge], [edge, 1 - edge]].map(([a, b]) => [a * w, b * h]) as Pt[]));
      ok(c);
    };
    im.onerror = fail;
    im.src = src;
  });
  const read = (c = photo?.cv, q = quad, name = photo?.name ?? "", w = Number(size.w.replace(",", ".")), h = Number(size.h.replace(",", ".")), colors = nColors) => {
    if (!c) return;
    if (!(w >= 2 && w <= 80 && h >= 2 && h <= 80)) { setMsg(t("Nhập bề rộng và bề cao từ 2 đến 80 cm.")); return; }
    const m = readPhoto(c.getContext("2d")!.getImageData(0, 0, c.width, c.height), q, w, h, colors);
    if (!m) { setMsg(t("Không tách được hoa văn khỏi nền. Kéo khung sát hoa văn hơn, hoặc chọn ảnh rõ màu hơn.")); return; }
    const ground = nearYarn(m.ground);
    onRead({ id: newId("a"), name, w: m.w, h: m.h, kind: "photo", layers: m.layers.map((l) => { const y = nearYarn(l.color); return { ...l, color: y === ground ? l.color : y }; }) }, ground);
    setMsg(easy ? t("Đã lấy hình, {n} màu. Chưa đúng thì kéo 4 góc sát hình hơn.", { n: m.layers.length }) : t("Đọc được {n} màu trên nền, hình {w} × {h} cm. Màu đã đổi về sợi gần nhất.", { n: m.layers.length, w: cm(m.w), h: cm(m.h) }));
  };
  /** Đọc ở đường nhanh: khung rộng 24 cm, cao theo ảnh. */
  const readEasy = (c = photo?.cv, q = quad, name = photo?.name, n = nColors) => { if (c) read(c, q, name, 24, Math.max(2, Math.min(80, (24 * Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1])) / Math.max(1, Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1])))), n); };
  const at = (e: React.PointerEvent): Pt => { const c = cv.current!, b = c.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * c.width, ((e.clientY - b.top) / b.height) * c.height]; };

  return (
    <div className="a3-photo">
      <label className="btn a3-file">{t("Chọn ảnh")}<input type="file" accept="image/*" onChange={async (e) => {
        const f = e.target.files?.[0]; e.target.value = "";
        if (!f) return;
        const u = URL.createObjectURL(f);
        try { const c = await load(u, t("Hoa văn từ ảnh"), undefined, easy ? .02 : .12); if (easy) { const k = .02; readEasy(c, [[k * c.width, k * c.height], [(1 - k) * c.width, k * c.height], [(1 - k) * c.width, (1 - k) * c.height], [k * c.width, (1 - k) * c.height]], t("Hình từ ảnh")); } else setMsg(t("Kéo 4 góc quanh hoa văn, chừa chút nền, nhập cỡ thật của khung rồi bấm Đọc.")); } catch { setMsg(t("Không mở được ảnh này. Thử file JPG hoặc PNG.")); }
        URL.revokeObjectURL(u);
      }} /></label>
      <div className="a3-samples" role="group" aria-label={t("Ảnh mẫu")}>
        {SAMPLES.map((s) => (
          <button key={s.src} type="button" title={t(s.n)} aria-label={t("Ảnh mẫu {n}", { n: t(s.n) })} onClick={async () => {
            try { const c = await load(s.src, t(s.n), s.quad); setSize({ w: "24", h: "20" }); read(c, s.quad, t(s.n), 24, 20); } catch { setMsg(t("Không mở được ảnh này. Thử file JPG hoặc PNG.")); }
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      {photo && <>
        <canvas ref={cv} className="a3-pic" aria-label={t("Ảnh vải, kéo bốn góc để khoanh hoa văn")}
          onPointerDown={(e) => { const p = at(e), d = quad.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1])), m = Math.min(...d); if (m < cv.current!.width * .09) { grab.current = d.indexOf(m); e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={(e) => { if (grab.current < 0) return; const p = at(e), c = cv.current!; setQuad(quad.map((q, i): Pt => (i === grab.current ? [Math.max(0, Math.min(c.width, p[0])), Math.max(0, Math.min(c.height, p[1]))] : q))); }}
          onPointerUp={() => { const was = grab.current; grab.current = -1; if (easy && was >= 0) readEasy(); }} onPointerCancel={() => { grab.current = -1; }} />
        {easy ? <div className="row"><b className="a3-h">{t("Nhiều nhất mấy màu")}</b><div className="seg" role="group" aria-label={t("Nhiều nhất mấy màu")}>{[1, 2, 3].map((n) => <button key={n} type="button" aria-pressed={nColors === n} onClick={() => { setColors(n); readEasy(undefined, undefined, undefined, n); }}>{n}</button>)}</div></div> : <>
        <div className="a3-row">
          <div className="field"><label htmlFor="a3w">{t("Khung rộng (cm)")}</label><input id="a3w" className="input" inputMode="decimal" value={size.w} onChange={(e) => setSize({ ...size, w: e.target.value })} /></div>
          <div className="field"><label htmlFor="a3h">{t("Khung cao (cm)")}</label><input id="a3h" className="input" inputMode="decimal" value={size.h} onChange={(e) => setSize({ ...size, h: e.target.value })} /></div>
          <div className="field"><label htmlFor="a3n">{t("Số màu")}</label><select id="a3n" className="input" value={nColors} onChange={(e) => setColors(Number(e.target.value))}>{[1, 2, 3].map((n) => <option key={n}>{n}</option>)}</select></div>
        </div>
        <button className="btn primary" onClick={() => read()}>{t("Đọc và đặt lên áo")}</button></>}
      </>}
      {!photo && !msg && <p className="a3-s">{t("Ảnh chỉ xử lý trên máy này, không gửi đi đâu.")}</p>}
      {msg && <p className="a3-s" role="status">{msg}</p>}
    </div>
  );
}
