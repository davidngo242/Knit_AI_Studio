"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import { motifFromImage, previewMotifImage, errorText, type MotifBlock, type MotifPreview } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { cropPixels, cutPng, dragCrop, FULL_CROP, type Crop } from "@/lib/knit/photoGrid";
import type { GaugeId } from "@/lib/knit/types";

const WAIT_MS = 300; // chờ người dùng gõ, kéo xong mới tính lại
const NEEDLES = { min: 4, max: 200, def: 24 };

/** Thêm họa tiết kho chưa có: ảnh → khoanh vùng → xem trước lưới mũi (máy chủ KnitAI của xưởng, không gửi ra ngoài) → vào kho. */
export default function MotifUpload({ name0, gauge, onDone }: { name0: string; gauge: GaugeId; onDone: (b: MotifBlock) => void }) {
  const { t } = useLang();
  const fileRef = useRef<HTMLInputElement>(null);
  const picking = useRef(0);
  const cut = useRef<{ key: string; blob: Blob } | null>(null);
  const from = useRef<[number, number] | null>(null);
  const [pic, setPic] = useState<{ name: string; url: string; el: HTMLImageElement } | null>(null);
  const [crop, setCrop] = useState<Crop>(FULL_CROP);
  const [drag, setDrag] = useState<Crop | null>(null);
  const [name, setName] = useState(name0);
  const [aliases, setAliases] = useState("");
  const [width, setWidth] = useState(String(NEEDLES.def));
  const [nColors, setNColors] = useState(2);
  const [tries, setTries] = useState(0);
  const [out, setOut] = useState<{ key: string; blob?: Blob; b?: MotifPreview; err?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const needles = Math.max(NEEDLES.min, Math.min(NEEDLES.max, Math.round(Number(width)) || NEEDLES.def));
  const cutKey = pic ? [pic.url, crop.x, crop.y, crop.w, crop.h].join("|") : "";
  // Kết quả chỉ dùng được khi đúng ảnh, khung và thông số đang chọn
  const key = [cutKey, needles, nColors, gauge, tries].join("|");
  const pending = !!pic && out?.key !== key;
  const ready = !pending && out?.b && out.blob ? { b: out.b, blob: out.blob } : null;

  useEffect(() => () => { if (pic) URL.revokeObjectURL(pic.url); }, [pic]);

  useEffect(() => {
    if (!pic) return;
    const stop = new AbortController();
    const timer = setTimeout(async () => {
      try {
        let blob = cut.current?.key === cutKey ? cut.current.blob : null;
        if (!blob) {
          blob = await cutPng(pic.el, cropPixels(crop, pic.el.naturalWidth, pic.el.naturalHeight));
          if (stop.signal.aborted) return;
          cut.current = { key: cutKey, blob };
        }
        const b = await previewMotifImage(blob, { needles, n_colors: nColors, gauge }, stop.signal);
        if (!stop.signal.aborted) setOut({ key, blob, b });
      } catch (e) {
        if (!stop.signal.aborted) setOut({ key, err: errorText(e, t, t("Không dựng được lưới xem trước")) });
      }
    }, WAIT_MS);
    return () => { clearTimeout(timer); stop.abort(); };
  }, [pic, crop, cutKey, key, needles, nColors, gauge, t]);

  const pick = (f?: File) => {
    if (!f) return;
    const n = ++picking.current, url = URL.createObjectURL(f), el = new Image();
    setErr("");
    el.onload = () => {
      if (n !== picking.current) return URL.revokeObjectURL(url);
      setPic({ name: f.name, url, el }); setCrop(FULL_CROP); setDrag(null); setOut(null);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      if (n === picking.current) setErr(t("“{name}” không phải ảnh PNG, JPG, WEBP hoặc BMP. Chọn ảnh khác.", { name: f.name }));
    };
    el.src = url;
  };

  const at = (e: PointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    from.current = at(e);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => { if (from.current) setDrag(dragCrop(...from.current, ...at(e))); };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    const c = from.current && dragCrop(...from.current, ...at(e));
    from.current = null; setDrag(null);
    if (c) setCrop(c);
  };
  const cancel = () => { from.current = null; setDrag(null); };

  const save = async () => {
    if (!pic) return setErr(t("Chọn một ảnh hình họa tiết."));
    if (!name.trim()) return setErr(t("Đặt tên cho họa tiết để lần sau gõ là tìm thấy."));
    if (!ready) return;
    setBusy(true); setErr("");
    try {
      onDone(await motifFromImage(ready.blob, { name: name.trim(), aliases, needles, n_colors: nColors, gauge }));
    } catch (e) {
      setErr(errorText(e, t, t("Không thêm được họa tiết")));
    } finally {
      setBusy(false);
    }
  };

  const box = drag ?? crop, full = box.w === 1 && box.h === 1;
  const fl = out?.b?.float[gauge];
  return (
    <div className="field" style={{ margin: "4px 0 16px", padding: 14, gap: 10, border: "1px solid var(--line)", borderRadius: 12, background: "var(--surface)" }}>
      <b style={{ fontSize: 13.5 }}>{t("Thêm họa tiết vào kho từ ảnh")} <InfoTip text={t("Ảnh chuyển thành lưới mũi trên máy chủ KnitAI của xưởng và được kiểm sợi dài mặt sau. Họa tiết mang nhãn “chưa dệt thử” cho tới khi xưởng dệt đạt.")} /></b>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className="btn sm" onClick={() => fileRef.current?.click()}><Icon n="upload" /><span className="mu-file">{pic ? pic.name : t("Chọn ảnh")}</span></button>
        <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/bmp" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
        <input className="input sm" style={{ width: 190 }} aria-label={t("Tên họa tiết")} placeholder={t("Tên, ví dụ: tuần lộc")} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />
        <input className="input sm" style={{ width: 270 }} aria-label={t("Từ gọi khác")} placeholder={t("Từ gọi khác, cách nhau dấu phẩy")} value={aliases} maxLength={300} onChange={(e) => setAliases(e.target.value)} />
        <label className="muted" style={{ fontSize: 12.5 }}>{t("Rộng")} <input className="input sm mono" style={{ width: 72 }} type="number" min={NEEDLES.min} max={NEEDLES.max} value={width} onChange={(e) => setWidth(e.target.value)} onBlur={() => setWidth(String(needles))} /> {t("kim")}</label>
        <label className="muted" style={{ fontSize: 12.5 }}>{t("Số màu")} <select className="input sm" value={nColors} onChange={(e) => setNColors(Number(e.target.value))}>{[2, 3, 4].map((n) => <option key={n}>{n}</option>)}</select></label>
        <button className="btn sm primary" onClick={save} disabled={busy || (!!pic && !ready)}>{busy ? <><span className="spin" />{t("Đang chuyển…")}</> : t("Thêm vào kho")}</button>
      </div>
      {pic && (
        <div className="mu-view">
          <figure>
            <div className="mu-crop" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pic.url} alt={t("Ảnh {name}", { name: pic.name })} draggable={false} />
              {!full && <i style={{ left: box.x * 100 + "%", top: box.y * 100 + "%", width: box.w * 100 + "%", height: box.h * 100 + "%" }} />}
            </div>
            <figcaption>
              {full ? t("Đang lấy cả ảnh. Kéo khung quanh hình nếu chỉ cần một phần.") : t("Chỉ lấy phần trong khung. Kéo lại để đổi khung.")}
              {!full && !drag && <button className="btn sm" onClick={() => setCrop(FULL_CROP)}>{t("Lấy cả ảnh")}</button>}
            </figcaption>
          </figure>
          <figure aria-busy={pending}>
            <div className="mu-grid" data-old={pending}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {out?.b && <img src={out.b.thumb} alt={t("Lưới mũi xem trước")} style={{ imageRendering: out.b.width > 40 ? "auto" : "pixelated" }} />}
              {pending && <span className="spin" role="status" aria-label={t("Đang tính lưới…")} />}
            </div>
            <figcaption>
              {!pending && out?.err && <><span className="field-err" role="alert"><Icon n="alert" />{out.err}</span><button className="btn sm" onClick={() => setTries((n) => n + 1)}>{t("Thử lại")}</button></>}
              {pending && t("Đang tính lưới…")}
              {ready && <b>{t("{w} kim × {h} hàng · {n} màu", { w: ready.b.width, h: ready.b.height, n: ready.b.colors.length })}</b>}
              {ready && ready.b.width < needles && <span className="pill warn">{t("Hình quá cao cho {n} kim: đã giảm còn {w} kim để giữ tỉ lệ (tối đa 200 hàng)", { n: needles, w: ready.b.width })}</span>}
              {ready && fl && <span className={"pill " + (fl.ok ? "ok" : "warn")}>{fl.ok ? t("Sợi dài mặt sau ≤ {n} mũi", { n: fl.limit }) : t("Sợi dài mặt sau tới {a} mũi, vượt {n}", { a: fl.max_float, n: fl.limit })}</span>}
              {ready && <span>{t("Chưa lưu. Hình vẽ theo tỉ lệ mũi {g} (mật độ tạm).", { g: gauge })}</span>}
            </figcaption>
          </figure>
        </div>
      )}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </div>
  );
}
