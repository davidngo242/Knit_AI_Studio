"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import { tvi, useLang, type TFn } from "@/lib/i18n";
import { freshWz, go, useApp, vn, type Wizard } from "../store";
import { getMotif, getProject, imageAi, imageGenerate, listProjects, type DesignIntent, type ImageAi, type ProjectSummary, errorText } from "@/lib/api";
import { MOTN, PALN, PRODUCTS, SAMPLES, locatePiece, pieceOf } from "@/lib/knit/constants";
import { drawDesign } from "@/lib/knit/design";
import { gridSize, recolorCanvas, type Source } from "@/lib/knit/engine";
import { docFromRecord, defaultRatio } from "@/lib/knit/docio";
import { localParse } from "@/lib/knit/localParse";
import type { BlockGrid, GaugeId, GaugeInfo } from "@/lib/knit/types";
import IntentPanel from "./IntentPanel";
import MotifDraw from "./MotifDraw";
import MotifUpload from "./MotifUpload";
import SegmentPanel from "./SegmentPanel";
import { useIntent } from "./useIntent";

const STEPS = ["Nguồn hoa văn", "Nạp nội dung", "Sản phẩm & kích thước"]; // dịch khi hiển thị
const MAX_MB = 15;

function step2Error(w: Wizard, t: TFn) {
  if (w.src === "image" && !w.img) return t("Nạp một ảnh hoặc chọn ảnh mẫu.");
  if (w.src === "lib" && !w.libP) return t("Chọn một mẫu gốc trong kho.");
  if (w.src === "ai" && w.aiPrompt.trim().length < 3) return t("Mô tả hoa văn ít nhất vài chữ, hoặc bấm một gợi ý.");
  return "";
}

function step3Error(w: Wizard, G: GaugeInfo, t: TFn) {
  if (!(w.wcm >= 5 && w.wcm <= 90 && w.hcm >= 3 && w.hcm <= 90)) return t("Kích thước chưa hợp lệ: rộng 5–90 cm, cao 3–90 cm.");
  const { W } = gridSize(G, w.wcm, w.hcm);
  if (W > G.maxN) return t("Khổ {w} kim vượt máy {id} ({max} kim). Giảm chiều rộng.", { w: W, id: G.id, max: G.maxN });
  if (!w.name.trim()) return t("Đặt tên mẫu để tìm lại trong thư viện.");
  return "";
}

/** Có đổi màu khi biến tấu không: chỉ khi câu nói tới bảng màu hoặc màu cụ thể. */
const recolors = (it: DesignIntent | null) => !!it && (!!it.palette_id || it.understood.some((u) => u.field === "colors" && u.source !== ""));

function defaultName(w: Wizard, libIntent: DesignIntent | null, aiIntent: DesignIntent | null, t: TFn, block?: BlockGrid | null) {
  const prod = PRODUCTS.find((p) => p.id === w.product), part = prod?.parts.find((p) => p.id === w.part);
  const pc = { n: prod && part ? `${prod.n} · ${part.n}` : pieceOf(w.piece).n };
  let what = "";
  if (w.src === "image") what = w.imgLabel ? t(w.imgLabel.replace(/\.[a-z0-9]+$/i, "")) : t("ảnh");
  else if (w.src === "lib") what = (w.libMotif ? t(MOTN[w.libMotif]) : t("biến tấu")) + (libIntent?.palette_id ? " " + t(PALN[libIntent.palette_id]) : "");
  else if (block) what = block.name;
  else if (aiIntent) what = t(MOTN[aiIntent.motif]) + (aiIntent.text ? " " + aiIntent.text : "");
  return `${t(pc.n)} · ${what}`.slice(0, 120);
}

function Canvas({ draw, className, style, label }: { draw: (c: HTMLCanvasElement) => void; className?: string; style?: React.CSSProperties; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) draw(ref.current); }, [draw]);
  return <canvas ref={ref} className={className} style={style} aria-label={label} role={label ? "img" : undefined} />;
}

export default function WizardView({ stepParam }: { stepParam?: string }) {
  const app = useApp();
  const { t } = useLang();
  const { wz, setWz, gauges, online } = app;
  const G = gauges[wz.gauge];
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [dims, setDims] = useState({ w: String(wz.wcm), h: String(wz.hcm) });
  const [libList, setLibList] = useState<ProjectSummary[] | null>(null);
  const [libBusy, setLibBusy] = useState<string | null>(null);

  // bước hiện tại lấy từ địa chỉ; chặn nhảy cóc khi bước trước chưa xong
  let step = Math.min(3, Math.max(1, Number(stepParam) || wz.step || 1));
  if (step >= 2 && !wz.src) step = 1;
  if (step === 3 && step2Error(wz, t)) step = wz.src ? 2 : 1;

  const lib = useIntent(wz.src === "lib" ? wz.libPrompt : "", wz.libMotif, online);
  const [motifRev, setMotifRev] = useState(0);
  const ai = useIntent(wz.src === "ai" ? wz.aiPrompt : "", null, online, motifRev);
  // Khối kho: người dùng tự chọn (blockPick) hoặc khối AI chọn; lưới tải từ máy chủ khi cần
  const blockId = wz.src === "ai" && !wz.aiImg ? (wz.blockPick !== undefined ? wz.blockPick : ai.intent?.block_id ?? null) : null;
  const [grids, setGrids] = useState<Record<string, BlockGrid>>({});
  const blockGrid = blockId ? grids[blockId] ?? null : null;
  useEffect(() => {
    if (!blockId || grids[blockId] || online !== true) return;
    let alive = true;
    getMotif(blockId).then((b) => {
      if (alive && b.cells?.length) setGrids((g) => ({ ...g, [b.id]: { id: b.id, name: b.name, w: b.width, h: b.height, cells: b.cells! } }));
    }).catch(() => { /* khối không còn trong kho: dùng họa tiết bộ luật */ });
    return () => { alive = false; };
  }, [blockId, grids, online]);
  const [imgAi, setImgAi] = useState<ImageAi | null>(null);
  const [genBusy, setGenBusy] = useState(false);

  useEffect(() => {
    if (step !== 2 || wz.src !== "ai" || online !== true) return;
    let alive = true;
    imageAi().then((d) => { if (alive) setImgAi(d); }).catch(() => { if (alive) setImgAi(null); });
    return () => { alive = false; };
  }, [step, wz.src, online]);

  useEffect(() => {
    if (step !== 2 || wz.src !== "lib" || online !== true) return;
    let alive = true;
    listProjects().then((r) => { if (alive) setLibList(r); }).catch(() => { if (alive) setLibList([]); });
    return () => { alive = false; };
  }, [step, wz.src, online]);

  const name = wz.nameTouched ? wz.name : defaultName(wz, lib.intent, ai.intent, t, blockGrid);
  const err = (k: string) => wz.err[k];
  const setErr = (k: string, m: string) => setWz((w) => ({ ...w, err: m ? { [k]: m } : {} }));
  const goStep = (n: number) => { setWz((w) => ({ ...w, step: n, err: {} })); go("tao-moi/" + n); };

  /* Bước 3: chọn Sản phẩm rồi Chi tiết; kích thước mặc định theo chi tiết, sửa được ở dưới. */
  const setPart = (productId: string, partId: string) => {
    const prod = PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[0], part = prod.parts.find((p) => p.id === partId) ?? prod.parts[0];
    setDims({ w: String(part.w), h: String(part.h) });
    setWz((w) => ({ ...w, product: prod.id, part: part.id, piece: part.piece, gauge: part.g ?? prod.g, wcm: part.w, hcm: part.h, aiFilled: [] }));
  };
  const setProduct = (productId: string) => setPart(productId, (PRODUCTS.find((p) => p.id === productId) ?? PRODUCTS[0]).parts[0].id);

  /* ---------- nạp ảnh ---------- */
  const loadFile = (f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|bmp)$/.test(f.type)) { setErr("file", t("“{name}” không phải ảnh PNG, JPG, WEBP hoặc BMP. Chọn ảnh khác.", { name: f.name })); return; }
    if (f.size > MAX_MB * 1048576) { setErr("file", t("Ảnh nặng {mb} MB, vượt {max} MB. Thu nhỏ ảnh rồi thử lại.", { mb: vn((f.size / 1048576).toFixed(1)), max: MAX_MB })); return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => setWz((w) => ({ ...w, img: im, imgLabel: f.name, imgFile: f, seg: null, segPick: null, segImg: null, sample: null, imgMeta: `${im.width}×${im.height} px · ${Math.max(1, Math.round(f.size / 1024))} KB`, err: {} }));
    im.onerror = () => setErr("file", t("Không đọc được ảnh “{name}”. File có thể bị hỏng.", { name: f.name }));
    im.src = url;
  };
  const pickSample = (sp: (typeof SAMPLES)[number]) => {
    const cv = document.createElement("canvas");
    cv.width = 1200; cv.height = Math.round((1200 * sp.h) / sp.w);
    drawDesign(cv, { ...sp.spec, wcm: sp.w });
    const pc = pieceOf(sp.piece), loc = locatePiece(sp.piece);
    setDims({ w: String(pc.w), h: String(pc.h) });
    setWz((w) => ({ ...w, product: loc.product.id, part: loc.part.id, img: cv, imgLabel: sp.n, imgFile: null, seg: null, segPick: null, segImg: null, sample: sp.id, imgMeta: t("Ảnh mẫu · {w}×{h} px", { w: cv.width, h: cv.height }), piece: pc.id, gauge: pc.g, wcm: pc.w, hcm: pc.h, err: {} }));
  };
  const pickLib = async (it: ProjectSummary) => {
    setLibBusy(it.id);
    try {
      const d = docFromRecord(await getProject(it.id));
      setDims({ w: String(d.P.wcm), h: String(d.P.hcm) });
      setWz((w) => ({ ...w, libId: it.id, libName: it.name, libMotif: d.P.motif ?? null, libP: d.P, product: locatePiece(d.P.piece).product.id, part: locatePiece(d.P.piece).part.id, piece: d.P.piece, gauge: d.P.gauge, wcm: d.P.wcm, hcm: d.P.hcm, customer: w.customer || d.P.customer, err: {} }));
    } catch (e) {
      setErr("e2", errorText(e, t, t("Không mở được mẫu gốc")));
    } finally {
      setLibBusy(null);
    }
  };

  /* ---------- điều hướng ---------- */
  const next = () => {
    if (step === 1) { if (!wz.src) return setErr("e1", t("Chọn một cách bắt đầu.")); return goStep(2); }
    if (step === 2) {
      const e = step2Error(wz, t);
      if (e) return setErr("e2", e);
      // AC2.4: AI điền sẵn hình mảnh, cỡ kim, kích thước nếu câu mô tả có nói
      const it = wz.src === "ai" ? ai.intent : null;
      if (it && (it.piece || it.gauge || it.width_cm)) {
        const filled: string[] = [];
        const pc = it.piece ? pieceOf(it.piece) : pieceOf(wz.piece);
        const g: GaugeId = it.gauge ?? (it.piece ? pc.g : wz.gauge);
        const wcm = it.width_cm ?? (it.piece ? pc.w : wz.wcm), hcm = it.height_cm ?? (it.piece ? pc.h : wz.hcm);
        if (it.piece) filled.push("piece");
        if (it.gauge) filled.push("gauge");
        if (it.width_cm) filled.push("size");
        setDims({ w: String(wcm), h: String(hcm) });
        const loc = locatePiece(pc.id);
        setWz((w) => ({ ...w, product: loc.product.id, part: loc.part.id, piece: pc.id, gauge: g, wcm, hcm, aiFilled: filled }));
      }
      return goStep(3);
    }
    const w = { ...wz, name };
    const e = step3Error(w, G, t);
    if (e) return setErr("e3", e);
    startJob(w);
  };

  const genImage = async () => {
    const st = imgAi;
    if (!st || st.active === "none") return;
    const prompt = wz.aiPrompt.trim();
    if (prompt.length < 3) return setErr("e2", t("Mô tả hoa văn ít nhất vài chữ trước khi tạo hình."));
    if (st.active_cloud && !window.confirm(t("Mô tả “{prompt}” và bảng màu sẽ được gửi lên {label}{paid}. Không gửi ảnh hay mẫu của xưởng. Tiếp tục?", { prompt, label: st.active_label, paid: st.active_paid ? " " + t("(tính phí mỗi ảnh)") : "" }))) return;
    const it = ai.intent ?? localParse(wz.aiPrompt);
    const gid: GaugeId = it.gauge ?? wz.gauge;
    setGenBusy(true);
    try {
      const r = await imageGenerate({ prompt, palette: it.colors, preset_id: gid, needles: 80, n_colors: gauges[gid]?.maxColors ?? 4, confirm_cloud: st.active_cloud });
      const im = new Image();
      im.onload = () => setWz((w) => ({ ...w, aiImg: im, aiImgLabel: r.source.label, err: {} }));
      im.src = r.image;
      setImgAi((s) => (s ? { ...s, used_today: r.used_today } : s));
    } catch (e) {
      setErr("e2", errorText(e, t, t("Không tạo được hình")));
    } finally {
      setGenBusy(false);
    }
  };

  const startJob = (w: Wizard) => {
    let src: Source;
    let aiNote: string | null = null;
    const segReg = w.segPick ? w.seg?.regions.find((g) => g.id === w.segPick) : null;
    if (w.src === "image" && w.segImg && segReg) {
      // Vùng trang phục do AI tách (chạy trên máy): engine chỉ lấy màu, họa tiết của vùng này
      src = { kind: "image", img: w.segImg, label: tvi("Ảnh: {s}", { s: tvi("{s} · vùng {r}", { s: w.imgLabel || "ảnh tải lên", r: segReg.label }) }) };
      aiNote = t("Vùng “{r}” do AI tách vùng (SegFormer, chạy trên máy) cắt ra; ảnh người mặc chỉ lấy cảm hứng màu và họa tiết, lưới mũi do engine dựng lại.", { r: t(segReg.label) });
    } else if (w.src === "image" && w.img) src = { kind: "image", img: w.img, label: tvi("Ảnh: {s}", { s: w.imgLabel || "ảnh tải lên" }) };
    else if (w.src === "lib" && w.libP) {
      const it = lib.intent;
      src = { kind: "image", img: recolorCanvas(w.libP, recolors(it) ? it!.colors : null), label: tvi("Biến tấu từ: {s}", { s: w.libName }) };
      if (it && recolors(it)) aiNote = t("Đổi màu theo “{p}” ({prov}).", { p: w.libPrompt.trim(), prov: t(it.provider_label) });
    } else if (w.aiImg) {
      // Ảnh Image AI là nguồn ảnh: engine dựng lưới, giảm màu về số cò, khử nhiễu, kiểm float như ảnh tải lên
      src = { kind: "image", img: w.aiImg, label: `Image AI (${w.aiImgLabel}): “${w.aiPrompt.trim()}”` };
      aiNote = t("Hình do {name} vẽ từ mô tả, đã qua engine lưới (giảm màu, khử nhiễu, kiểm float).", { name: w.aiImgLabel });
    } else {
      const it = ai.intent ?? localParse(w.aiPrompt);
      src = { kind: "design", label: tvi("AI vẽ: “{s}”", { s: w.aiPrompt.trim() }), spec: { motif: it.motif, pal: it.colors, text: it.text, block: blockGrid } };
      aiNote = t("{prov} hiểu: {items}.", { prov: t(it.provider_label), items: it.understood.map((u) => t(u.label)).join(", ") });
      const bm = blockGrid && it.blocks?.find((b) => b.id === blockGrid.id);
      if (blockGrid) aiNote += " " + t("Họa tiết lặp từ kho: “{name}” ({label}).", { name: blockGrid.name, label: t(bm?.label_text || "kho họa tiết") });
    }
    app.setWz(() => ({ ...w, step: 3 }));
    app.setJob({
      o: { name: w.name.trim(), customer: w.customer.trim(), gauge: G, piece: w.piece, wcm: w.wcm, hcm: w.hcm, src, maxColors: G.maxColors, productName: PRODUCTS.find((p) => p.id === w.product)?.n },
      P: null, variants: [], regen: 0, aiNote, done: false,
    });
    go("dang-tao");
  };

  const cancel = () => {
    /* AG-086: hỏi lại khi đã có ảnh, mẫu gốc, mô tả hoặc tên. */
    const started = wz.src !== null || wz.step > 1 || !!(wz.name.trim() || wz.aiPrompt.trim() || wz.libPrompt.trim());
    if (started && !window.confirm(t("Bỏ mẫu mới đang nhập dở?"))) return;
    setWz(() => freshWz()); go("thu-vien"); app.toast(t("Đã hủy mẫu mới"));
  };

  /* ---------- bước 3: tính lưới ---------- */
  const wNum = parseFloat(dims.w.replace(",", ".")), hNum = parseFloat(dims.h.replace(",", "."));
  const okW = wNum >= 5 && wNum <= 90, okH = hNum >= 3 && hNum <= 90;
  const grid = okW && okH ? gridSize(G, wNum, hNum) : null;
  const onDim = (k: "w" | "h", v: string) => {
    setDims((d) => ({ ...d, [k]: v }));
    const n = parseFloat(v.replace(",", "."));
    if (Number.isFinite(n)) setWz((w) => ({ ...w, [k === "w" ? "wcm" : "hcm"]: n, aiFilled: w.aiFilled.filter((f) => f !== "size"), err: {} }));
  };
  const aiTag = (f: string) => (wz.aiFilled.includes(f) ? <i className="aisrc" title={t("Điền theo câu mô tả, sửa được")}>{t("AI điền")}</i> : null);

  const errLine = (k: string) => (err(k) ? <p className="field-err" role="alert"><Icon n="alert" />{err(k)}</p> : null);

  return (
    <section className="view page">
      <header className="ph"><div><h1 tabIndex={-1}>{t("Tạo mẫu mới")}</h1><p>{t("Ba bước, mỗi bước một quyết định. Engine dựng lưới mũi và đưa 3 phương án ở cuối.")}</p></div></header>
      <ol className="stepper" aria-label={t("Các bước")}>
        {STEPS.map((sv, i) => {
          const st = t(sv);
          const n = i + 1, done = n < step, cur = n === step;
          return (
            <li key={sv} aria-current={cur ? "step" : undefined} className={done ? "done" : undefined}>
              {done ? <button onClick={() => goStep(n)} aria-label={t("Quay lại bước {n}: {name}", { n, name: st })}><span className="n"><Icon n="check" size={14} sw={3} /></span>{st}</button> : <><span className="n">{n}</span>{st}</>}
            </li>
          );
        })}
      </ol>
      <div className="panel">
        {step === 1 && (
          <div>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>{t("Anh/chị muốn bắt đầu từ đâu?")}</h2>
            <div className="cards">
              {([
                ["image", t("Chụp / Tải ảnh có sẵn"), t("Ảnh áo, mảnh vải, logo, phác thảo tay. Engine tách màu và dựng lưới."), <><rect key="a" x="4" y="9" width="28" height="20" rx="3" /><circle key="b" cx="18" cy="19" r="5" /><path key="c" d="M13 9l2-3h6l2 3" /></>],
                ["lib", t("Biến tấu từ kho mẫu cũ"), t("Chọn mẫu của xưởng, gõ “đổi màu Noel”."), <><rect key="a" x="5" y="5" width="11" height="11" rx="2" /><rect key="b" x="20" y="5" width="11" height="11" rx="2" /><rect key="c" x="5" y="20" width="11" height="11" rx="2" /><rect key="d" x="20" y="20" width="11" height="11" rx="2" /></>],
                ["ai", t("Mô tả để AI vẽ mới"), t("Gõ tiếng Việt, AI hiểu ý, engine dựng hoa văn lặp."), <><path key="a" d="M7 29l6-2 14-14-4-4L9 23z" /><path key="b" d="M24 7l2-2 4 4-2 2" /><path key="c" d="M27 27h4M29 25v4" /></>],
              ] as const).map(([id, tt, d, svg]) => (
                <button key={id} className="choice" aria-pressed={wz.src === id} onClick={() => setWz((w) => ({ ...w, src: id, err: {} }))}>
                  <svg viewBox="0 0 36 36" aria-hidden="true">{svg}</svg><b>{tt}</b><span>{d}</span>
                </button>
              ))}
            </div>
            {errLine("e1")}
          </div>
        )}

        {step === 2 && wz.src === "image" && (
          <div>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>{t("Nạp ảnh")}</h2>
            <label className={"drop" + (over ? " over" : "")} htmlFor="wzFile" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } }}
              onDragEnter={(e) => { e.preventDefault(); setOver(true); }} onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={(e) => { e.preventDefault(); setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); loadFile(e.dataTransfer.files[0]); }}>
              <Icon n="upload" /><b>{t("Kéo ảnh vào đây hoặc bấm để chọn")}</b><span>{t("PNG, JPG, WEBP, BMP · tối đa {max} MB · ảnh xử lý ngay trong trình duyệt; chỉ khi bấm Tách vùng trang phục, ảnh mới gửi tới máy chủ KnitAI của xưởng", { max: MAX_MB })}</span>
            </label>
            <input ref={fileRef} id="wzFile" type="file" accept="image/png,image/jpeg,image/webp,image/bmp" hidden onChange={(e) => { loadFile(e.target.files?.[0]); e.target.value = ""; }} />
            {errLine("file")}
            {wz.img && (
              <div className="preview" style={{ marginTop: 12 }}>
                <Canvas draw={(c) => { const im = wz.img!; c.width = 480; c.height = Math.max(1, Math.round((480 * im.height) / im.width)); c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height); }} label={t("Ảnh {name}", { name: wz.imgLabel })} />
                <div className="field"><b>{wz.imgLabel}</b><span className="muted mono" style={{ fontSize: 12.5 }}>{wz.imgMeta}</span><div className="row"><button className="btn sm" onClick={() => fileRef.current?.click()}>{t("Đổi ảnh")}</button></div></div>
              </div>
            )}
            <SegmentPanel wz={wz} setWz={setWz} online={online} />
            <div className="sec">{t("Chưa có ảnh? Dùng ảnh mẫu")}</div>
            <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(170px,1fr))" }}>
              {SAMPLES.map((sp) => (
                <button key={sp.id} className="choice mini" aria-pressed={wz.sample === sp.id} onClick={() => pickSample(sp)}>
                  <Canvas draw={(c) => { c.width = 300; c.height = Math.round((300 * sp.h) / sp.w); drawDesign(c, { ...sp.spec, wcm: sp.w }); }} />
                  <b>{t(sp.n)}</b><span>{t(sp.meta)}</span>
                </button>
              ))}
            </div>
            {errLine("e2")}
          </div>
        )}

        {step === 2 && wz.src === "lib" && (
          <div>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>{t("Chọn mẫu gốc và cách biến tấu")}</h2>
            {online === false ? <div className="block warn"><Icon n="alert" /><span>{t("Kho mẫu nằm trên máy chủ KnitAI. Chạy máy chủ rồi thử lại, hoặc chọn nguồn khác.")}</span></div>
              : libList === null ? <p className="muted"><span className="spin" /> {t("Đang tải kho mẫu…")}</p>
              : !libList.length ? <p className="muted">{t("Kho mẫu trống. Tạo mẫu đầu tiên từ ảnh hoặc mô tả.")}</p>
              : (
                <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))" }}>
                  {libList.map((it) => (
                    <button key={it.id} className="choice mini" aria-pressed={wz.libId === it.id} onClick={() => pickLib(it)} disabled={libBusy === it.id}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.thumb} alt="" /><b>{it.name}</b><span>{it.gauge} · {t(pieceOf(it.piece).n)}</span>
                    </button>
                  ))}
                </div>
              )}
            {wz.libP && (
              <div className="field" style={{ marginTop: 16 }}>
                <label htmlFor="libPrompt">{t("Muốn đổi gì? (không bắt buộc)")}</label>
                <input className="input" id="libPrompt" placeholder={t("Ví dụ: {s}", { s: "đổi màu Noel" })} value={wz.libPrompt} maxLength={500} onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, libPrompt: v })); }} />
                <div className="chips">{["đổi màu Noel", "tông biển", "đen trắng", "pastel nhạt", "nền đỏ đô, chữ vàng"].map((s) => <button key={s} className="sugg" lang="vi" title={t(s)} onClick={() => setWz((w) => ({ ...w, libPrompt: s }))}>{s}</button>)}</div>
                <IntentPanel intent={lib.intent} loading={lib.loading} empty={t("Để trống thì giữ nguyên màu gốc.")} hide={["motif", "text", "piece", "gauge", "size"]}
                  extra={<><span className="chip">{t("Giữ hình: {name}", { name: wz.libName })}</span><span className="chip">{recolors(lib.intent) ? t("Đổi màu") : t("Giữ màu gốc")}</span></>} />
                {lib.intent && recolors(lib.intent) && (
                  <div className="row" style={{ marginTop: 8, gap: 4 }}>{lib.intent.colors.map((c, i) => <span key={i} className="chip" style={{ background: c, width: 28, height: 22, padding: 0, borderColor: "var(--line)" }} title={lib.intent!.color_names[i] || c} />)}</div>
                )}
              </div>
            )}
            {errLine("e2")}
          </div>
        )}

        {step === 2 && wz.src === "ai" && (
          <div>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>{t("Mô tả hoa văn")}</h2>
            <div className="split2">
              <div className="field">
                <label htmlFor="aiPrompt">{t("Anh/chị muốn hoa văn thế nào?")}</label>
                <textarea className="input" id="aiPrompt" maxLength={500} placeholder={t("Ví dụ: {s}", { s: "bo cổ polo 12G, sọc ngang xanh navy viền vàng" })} value={wz.aiPrompt}
                  onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, aiPrompt: v, aiImg: null, aiImgLabel: "", blockPick: undefined, err: {} })); }} />
                <small>{t("Gõ tự nhiên, có dấu hay không dấu, sai chính tả hay tiếng Anh đều được: họa tiết (bông tuyết, ngôi sao, cây thông, chữ “ABC”, hoặc mẫu trong kho họa tiết của xưởng), màu (Noel, navy, nền đỏ…), hình mảnh, cỡ kim, kích thước (40x8 cm).")}</small>
                <div className="chips">{["bông tuyết đỏ trắng kiểu Noel", "họa tiết thoi xanh navy", "bo cổ polo 12G sọc ngang tông biển", "chữ “AN PHAT” trên nền navy", "thân áo 7G caro nâu đất 50x60 cm"].map((s) => <button key={s} className="sugg" lang="vi" title={t(s)} onClick={() => setWz((w) => ({ ...w, aiPrompt: s, aiImg: null, aiImgLabel: "", err: {} }))}>{s}</button>)}</div>
                <IntentPanel intent={ai.intent} loading={ai.loading} empty={t("Gõ mô tả hoặc bấm một gợi ý để xem AI hiểu thế nào.")} />
                {!!ai.intent?.blocks?.length && !wz.aiImg && (
                  <div style={{ marginTop: 8 }}>
                    <span className="muted" style={{ fontSize: 13 }}>{t("Họa tiết trong kho:")}</span>
                    <div className="row" style={{ gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                      {ai.intent.blocks.map((b) => (
                        <button key={b.id} className="choice mini" style={{ width: 128, padding: 6 }} aria-pressed={blockId === b.id}
                          title={t("{label}. Khớp {via}.", { label: t(b.label_text), via: t(b.via === "semantic" ? "theo nghĩa" : b.via === "llm" ? "do model chọn" : b.via === "bm25" ? "theo từ" : "theo tên") })}
                          onClick={() => setWz((w) => ({ ...w, blockPick: blockId === b.id ? null : b.id }))}>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          {b.thumb && <img src={b.thumb} alt="" style={{ imageRendering: "pixelated", width: "100%" }} />}
                          <b>{b.name}</b>
                          <span>{t(b.label_text)}</span>
                          {b.float_ok === false && <span className="pill warn">{t("Float {a} mũi, vượt {n}", { a: b.max_float ?? 0, n: b.float_limit ?? 0 })}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {!!ai.intent?.missing?.length && online === true && !wz.aiImg && (
                  <div className="block warn" style={{ marginTop: 8, display: "block" }}>
                    <span><Icon n="info" /> {t("Kho họa tiết chưa có: {w}. Để Bộ não tự vẽ, chọn họa tiết khác, hoặc thêm vào kho từ ảnh.", { w: ai.intent.missing.join(", ") })}</span>
                    <MotifDraw key={"d" + ai.intent.missing[0]} text={ai.intent.missing[0]} gauge={ai.intent.gauge ?? wz.gauge} colors={ai.intent.colors.slice(0, 2)}
                      onDone={(b) => { setWz((w) => ({ ...w, blockPick: b.id })); setMotifRev((n) => n + 1); app.toast(t("Đã thêm “{name}” vào kho họa tiết", { name: b.name })); }} />
                    <MotifUpload key={ai.intent.missing[0]} name0={ai.intent.missing[0]} gauge={ai.intent.gauge ?? wz.gauge}
                      onDone={(b) => { setWz((w) => ({ ...w, blockPick: b.id })); setMotifRev((n) => n + 1); app.toast(t("Đã thêm “{name}” vào kho họa tiết", { name: b.name })); }} />
                  </div>
                )}
              </div>
              <div className="field">
                <label>{t("Xem nhanh")}</label>
                {ai.intent ? (
                  <Canvas key={ai.intent.motif + ai.intent.colors.join() + ai.intent.text + (blockGrid?.id ?? "")} style={{ width: "100%", height: "auto", borderRadius: 10, background: "var(--surface-2)" }} label={t("Ảnh phác hoa văn")}
                    draw={(c) => { c.width = 480; c.height = 260; drawDesign(c, { wcm: 40, motif: ai.intent!.motif, pal: ai.intent!.colors, text: ai.intent!.text, block: blockGrid }); }} />
                ) : <div style={{ width: "100%", aspectRatio: "480/260", borderRadius: 10, background: "var(--surface-2)" }} />}
                {wz.aiImg ? (
                  <Canvas key={wz.aiImg.src.length} style={{ width: "100%", height: "auto", borderRadius: 10, marginTop: 8 }} label={t("Hình do {name} vẽ", { name: wz.aiImgLabel })}
                    draw={(c) => { const im = wz.aiImg!; c.width = 480; c.height = Math.max(1, Math.round((480 * im.height) / im.width)); c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height); }} />
                ) : null}
                <small>{wz.aiImg ? t("Hình do {name} vẽ. Lưới mũi thật do engine dựng ở bước sau (giảm màu về số cò, khử nhiễu, kiểm float).", { name: wz.aiImgLabel }) : t("Ảnh phác để kiểm tra ý. Lưới mũi thật do engine dựng ở bước sau.")}</small>
                {online === true && imgAi && (imgAi.active === "none" ? (
                  <div className="block warn" style={{ marginTop: 10 }}><Icon n="info" /><span>{t("Cần kết nối Image AI để vẽ hình mới từ mô tả. Hiện tại 3 phương án là biến thể tự động của bộ luật.")} <a href="#cai-dat">{t("Mở Cài đặt")}</a></span></div>
                ) : (
                  <div className="row" style={{ marginTop: 10 }}>
                    <button className="btn sm" onClick={genImage} disabled={genBusy || wz.aiPrompt.trim().length < 3}>
                      {genBusy ? <><span className="spin" />{t("Đang vẽ…")}</> : <><Icon n="spark" />{wz.aiImg ? t("Vẽ lại bằng") : t("Vẽ hình bằng")} {imgAi.active_label}</>}
                    </button>
                    {imgAi.active_paid && <span className="pill err">{t("TRẢ PHÍ")}</span>}
                    <span className="muted" style={{ fontSize: 12.5 }}>{t("Hôm nay {a}/{b} lượt", { a: imgAi.used_today, b: imgAi.daily_limit })}</span>
                    {wz.aiImg && <button className="btn sm" onClick={() => setWz((w) => ({ ...w, aiImg: null, aiImgLabel: "" }))}>{t("Bỏ hình, dùng bộ luật")}</button>}
                  </div>
                ))}
              </div>
            </div>
            {errLine("e2")}
          </div>
        )}

        {step === 3 && (
          <div>
            <h2 style={{ fontSize: 19, marginBottom: 14 }}>{t("Sản phẩm, chi tiết, cỡ kim và kích thước")}</h2>
            <div className="sec" style={{ marginTop: 0 }}>{t("Sản phẩm")} {aiTag("piece")}</div>
            <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(150px,1fr))" }}>
              {PRODUCTS.map((pr) => (
                <button key={pr.id} className="choice" aria-pressed={pr.id === wz.product} onClick={() => setProduct(pr.id)}>
                  <b>{t(pr.n)}</b><span>{pr.g} · {t("{n} chi tiết", { n: pr.parts.length })}</span>
                </button>
              ))}
            </div>
            <div className="sec">{t("Chi tiết của sản phẩm")}</div>
            <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))" }}>
              {(PRODUCTS.find((p) => p.id === wz.product) ?? PRODUCTS[0]).parts.map((pt) => {
                const pc = pieceOf(pt.piece);
                return (
                  <button key={pt.id} className="choice shape" aria-pressed={pt.id === wz.part} onClick={() => setPart(wz.product, pt.id)}>
                    <svg viewBox="0 0 60 60" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pc.svg }} /><b>{t(pt.n)}</b><span>{pt.w}×{pt.h} cm</span>
                  </button>
                );
              })}
            </div>
            <p className="muted" style={{ fontSize: 13, margin: "8px 0 0" }}>{t("Kích thước và cỡ kim mặc định là gợi ý, sửa ở bên dưới. Ở đây chỉ đặt khổ lưới; lưới chưa dựng dáng (giảm nách, khoét cổ chính xác). Số kim, số hàng và lịch tăng giảm tính ở màn Tính dáng & nhảy size. Thân trước cổ tròn, U, V, sát nách chỉ khoét cổ gần đúng để xem.")}</p>
            <div className="sec">{t("Cỡ kim")} {aiTag("gauge")}</div>
            <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
              {(["7G", "12G"] as const).map((k) => {
                const g = gauges[k];
                return (
                  <button key={k} className="choice" aria-pressed={k === wz.gauge} onClick={() => setWz((w) => ({ ...w, gauge: k, aiFilled: w.aiFilled.filter((f) => f !== "gauge"), err: {} }))}>
                    <b>{t(g.label)}</b><span>{t("{n} kim/inch · khe ~{p} mm · float {a}–{b} mũi", { n: g.npi, p: vn(g.pitch), a: g.flRange[0], b: g.flRange[1] })}{g.pending && <em> {t("(số tạm, chờ xưởng)")}</em>}</span>
                  </button>
                );
              })}
            </div>
            <div className="sec">{t("Kích thước và tên mẫu")} {aiTag("size")}</div>
            <div className="dims">
              <div className="field"><label htmlFor="wcm">{t("Rộng")}</label><div className="unit"><input className="input mono" id="wcm" inputMode="decimal" value={dims.w} aria-invalid={!okW} onChange={(e) => onDim("w", e.target.value)} /><span>cm</span></div></div>
              <div className="field"><label htmlFor="hcm">{t("Cao")}</label><div className="unit"><input className="input mono" id="hcm" inputMode="decimal" value={dims.h} aria-invalid={!okH} onChange={(e) => onDim("h", e.target.value)} /><span>cm</span></div></div>
              <div className="field"><label htmlFor="pname">{t("Tên mẫu")}</label><input className="input" id="pname" autoComplete="off" maxLength={120} value={name} onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, name: v, nameTouched: true, err: {} })); }} /></div>
              <div className="field"><label htmlFor="pcust">{t("Khách hàng (không bắt buộc)")}</label><input className="input" id="pcust" autoComplete="off" maxLength={120} value={wz.customer} onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, customer: v })); }} /></div>
            </div>
            <div className="calc" aria-live="polite">
              {grid ? (
                <>
                  <span>{t("Lưới dệt")}</span><b className="mono">{t("{w} kim × {h} hàng", { w: grid.W, h: grid.H })}</b>
                  <span className="muted">{wz.gauge} · {vn(G.npc.toFixed(2))} {t("kim/cm")} · {vn(G.rpc.toFixed(2))} {t("hàng/cm")} {G.pending && <i className="tmp">{t("mật độ tạm, chờ xưởng (K1)")}</i>}</span>
                  <span className="muted">{t("Tỷ lệ ô ngang/dọc")} {vn((defaultRatio(G) / 100).toFixed(2))}</span>
                  {grid.W > G.maxN && <span className="pill err">{t("Vượt khổ máy {n} kim", { n: G.maxN })}</span>}
                </>
              ) : <span className="muted">{t("Nhập rộng 5–90 cm, cao 3–90 cm để tính số kim và số hàng.")}</span>}
            </div>
            {errLine("e3")}
          </div>
        )}

        <div className="wz-foot">
          <button className="btn" onClick={cancel}>{t("Hủy")}</button><span className="sp" />
          {step > 1 && <button className="btn" onClick={() => goStep(step - 1)}><Icon n="back" />{t("Quay lại")}</button>}
          <button className="btn primary" onClick={next}>{step === 3 ? <><Icon n="spark" />{t("Tạo 3 phương án")}</> : <>{t("Tiếp tục")}<Icon n="next" /></>}</button>
        </div>
      </div>
    </section>
  );
}
