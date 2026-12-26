"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import PieceFigure, { type Dim } from "../PieceFigure";
import { tvi, useLang, type TFn } from "@/lib/i18n";
import { freshWz, go, useApp, vn, type Wizard, type WzTask } from "../store";
import { getMotif, getProject, imageAi, imageGenerate, listProjects, textCells, shapePieces, type DesignIntent, type ImageAi, type ProjectSummary, type ShapePieceOut, type ShapeSet, ApiError, errorText } from "@/lib/api";
import { MOTN, PALN, PRODUCTS, SAMPLES, pieceOf, type PartDef } from "@/lib/knit/constants";
import { BASE_SIZE, SIZES, activePart, freshKit, gaugeOf, kitPartsOf, kitRib, trimsOf, trimWidth, measOf, measValue, productOf, visibleParts, type Kit, type Meas } from "@/lib/knit/kit";
import { RIB_TIP, RIB_WAYS, TRIM_NAME } from "@/lib/knit/seam";
import { drawDesign } from "@/lib/knit/design";
import { buildProject, gridSize, recolorCanvas, type Source } from "@/lib/knit/engine";
import { openNewDoc } from "./VariantsView";
import { docFromRecord, defaultRatio } from "@/lib/knit/docio";
import { checkText, frameOf, kitParts, kitShape } from "@/lib/knit/pieceShape";
import { localParse } from "@/lib/knit/localParse";
import type { BlockGrid, GaugeId, GaugeInfo, KitPart } from "@/lib/knit/types";
import IntentPanel from "./IntentPanel";
import MotifDraw from "./MotifDraw";
import MotifUpload from "./MotifUpload";
import SegmentPanel from "./SegmentPanel";
import { useIntent } from "./useIntent";

/* Luồng 4 bước, chọn áo trước (David chốt 20/12/2026, theo prototype): áo và cỡ kim → bộ mảnh và số đo → nguồn → nạp hoa văn. */
const STEPS = ["Chọn áo & cỡ kim", "Bộ mảnh & số đo", "Nguồn hoa văn", "Nạp hoa văn"]; // dịch khi hiển thị
const MAX_MB = 15;

/** Bộ mảnh đang dùng: bộ đã chỉnh nếu đúng sản phẩm đang chọn, nếu không thì bộ gợi ý mới. */
const kitOf = (w: Wizard): Kit => (w.kit && w.kit.prod === w.product ? w.kit : freshKit(w.product));

/** Bước 1 "Hôm nay làm gì?" (prototype 22/12): đường chính là sửa từ mẫu đã dệt đạt. */
/* Hình nét cho thẻ sản phẩm ở bước 1 (khung 60×60) */
const BODY = "M22 10L10 16L5 40l8 2 3-14v24h28V28l3 14 8-2-5-24-12-6";
const PRODUCT_ART: Record<string, string> = {
  collar: "M8 40c0-14 10-22 22-22s22 8 22 22l-8 4c-2-9-7-14-14-14s-12 5-14 14zM30 18v12",
  round: `${BODY}c-1 5-4 7-8 7s-7-2-8-7M16 47h28`,
  polo: `${BODY}l-8 6-8-6M30 16v12M26 10h8M16 47h28`,
  vneck: `${BODY}l-8 13-8-13M16 47h28`,
  uneck: `${BODY}c0 9-3 13-8 13s-8-4-8-13M16 47h28`,
  vest: "M21 9l-5 2c1 7 0 12-4 15v26h36V26c-4-3-5-8-4-15l-5-2c-1 6-4 9-9 9s-8-3-9-9M12 47h36",
  cardigan: `${BODY}l-8 14-8-14M30 24v28M34 32h.1M34 39h.1M34 46h.1`,
  other: "M20 8h20v40H20zM20 14h20M20 42h20M22 48v5M27 48v5M33 48v5M38 48v5",
};
const TASKS: { id: WzTask; n: string; d: string }[] = [
  { id: "fix", n: "Sửa mẫu đã dệt đạt", d: "Mở mẫu cũ của xưởng, đổi chữ, màu hoặc khổ. Nhanh và an toàn nhất." },
  { id: "collar", n: "Bo cổ polo 12G mới", d: "Một mảnh bo, ghi chữ được." },
  { id: "round", n: "Áo cổ tròn 12G", d: "Đủ bộ: thân trước, thân sau, tay, bo tay, bo cổ, bo gấu." },
  { id: "other", n: "Sản phẩm khác", d: "Chọn loại áo ở dưới." },
];

function srcError(w: Wizard, t: TFn) {
  if (w.src === "image" && !w.img) return t("Nạp một ảnh hoặc chọn ảnh mẫu.");
  if (w.src === "lib" && !w.libP) return t("Chọn một mẫu gốc trong kho.");
  if (w.src === "ai" && w.aiPrompt.trim().length < 3) return t("Mô tả hoa văn ít nhất vài chữ, hoặc bấm một gợi ý.");
  return "";
}

function kitError(w: Wizard, gauges: Record<GaugeId, GaugeInfo>, name: string, t: TFn) {
  const act = activePart(kitOf(w), productOf(w.product), w.part);
  if (!act) return t("Bộ cần ít nhất 1 mảnh.");
  if (!(act.wcm >= 5 && act.wcm <= 90 && act.hcm >= 3 && act.hcm <= 90)) return t("Số đo mảnh vẽ trước chưa hợp lệ: rộng 5–90 cm, cao 3–90 cm.");
  const gid = gaugeOf(act.pt, w.gauge), G = gauges[gid];
  const { W } = gridSize(G, act.wcm, act.hcm);
  if (W > G.maxN) return t("Khổ {w} kim vượt máy {id} ({max} kim). Giảm số đo rộng.", { w: W, id: gid, max: G.maxN });
  if (!name.trim()) return t("Đặt tên mẫu để tìm lại trong thư viện.");
  return "";
}

/** Có đổi màu khi biến tấu không: chỉ khi câu nói tới bảng màu hoặc màu cụ thể. */
const recolors = (it: DesignIntent | null) => !!it && (!!it.palette_id || it.understood.some((u) => u.field === "colors" && u.source !== ""));

function defaultName(w: Wizard, libIntent: DesignIntent | null, aiIntent: DesignIntent | null, t: TFn, block?: BlockGrid | null) {
  const prod = PRODUCTS.find((p) => p.id === w.product), part = prod?.parts.find((p) => p.id === w.part);
  const pc = { n: prod && part ? `${prod.n} · ${part.n}` : pieceOf(w.piece).n };
  if (!w.src) return t(pc.n).slice(0, 120);
  let what = "";
  if (w.src === "plain") what = t("trơn");
  else if (w.src === "image") what = w.imgLabel ? t(w.imgLabel.replace(/\.[a-z0-9]+$/i, "")) : t("ảnh");
  else if (w.src === "lib") what = (w.libMotif ? t(MOTN[w.libMotif]) : t("biến tấu")) + (libIntent?.palette_id ? " " + t(PALN[libIntent.palette_id]) : "");
  else if (block) what = block.name;
  else if (aiIntent) what = t(MOTN[aiIntent.motif]) + (aiIntent.text ? " " + aiIntent.text : "");
  return `${t(pc.n)} · ${what}`.slice(0, 120);
}

/** Mất kết nối thì chữ vẽ bằng nét phác: chữ và viền cùng màu hình, không lấy màu người dùng không nói. */
const flatText = (it: DesignIntent) => (it.motif === "text" && it.color_names.length ? [it.colors[0], it.colors[1], it.colors[1], it.colors[0]] : it.colors);

/** Áo trơn: nền kem, một cuộn xanh navy để vẽ. */
const PLAIN_PAL = ["#efe6d2", "#1f3a5f"];

/** Hình mảnh đã tính, vẽ đúng tỷ lệ vải. */
function ShapeIcon({ out, G }: { out: ShapePieceOut; G: GaugeInfo }) {
  const W = out.widest / G.npc, H = out.total_rows / G.rpc, kx = 1 / G.npc, ky = 1 / G.rpc;
  // gộp các hàng giống nhau thành một khối để hình nhẹ
  const d: string[] = [];
  for (let r = 0; r < out.total_rows;) {
    const key = JSON.stringify(out.profile![r]);
    let e = r + 1;
    while (e < out.total_rows && JSON.stringify(out.profile![e]) === key) e++;
    for (const [a, b] of out.profile![r]) d.push(`M${(a * kx).toFixed(2)} ${(H - e * ky).toFixed(2)}h${((b - a) * kx).toFixed(2)}v${((e - r) * ky).toFixed(2)}h${((a - b) * kx).toFixed(2)}z`);
    r = e;
  }
  return <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ stroke: "none", fill: "var(--accent)" }}><path d={d.join("")} shapeRendering="crispEdges" /></svg>;
}

function Canvas({ draw, className, style, label }: { draw: (c: HTMLCanvasElement) => void; className?: string; style?: React.CSSProperties; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { if (ref.current) draw(ref.current); }, [draw]);
  return <canvas ref={ref} className={className} style={style} aria-label={label} role={label ? "img" : undefined} />;
}

export default function WizardView({ stepParam }: { stepParam?: string }) {
  const app = useApp();
  const { t, lang } = useLang();
  const num = (n: number | string) => (lang === "en" ? String(n) : vn(n)); // dấu thập phân theo ngôn ngữ (AG-093)
  const { wz, setWz, gauges, online } = app;
  const fileRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [libList, setLibList] = useState<ProjectSummary[] | null>(null);
  const [libBusy, setLibBusy] = useState<string | null>(null);
  const [cells, setCells] = useState<Record<string, string>>({}); // ô số đo đang gõ dở, ghi khi rời ô
  const [measFull, setMeasFull] = useState(false); // bảng số đo: mặc định chỉ mảnh vẽ trước, size gốc (prototype 22/12)
  const prodHead = useRef<HTMLDivElement>(null);

  /* Bộ mảnh, mảnh vẽ trước và cỡ kim của mảnh đó (bo cổ, bo tay thường 12G kể cả khi thân 7G). */
  const prod = productOf(wz.product);
  const kit = kitOf(wz);
  const act = activePart(kit, prod, wz.part);
  const pg: GaugeId = act ? gaugeOf(act.pt, wz.gauge) : wz.gauge;
  const G = gauges[pg];

  /* Tính hình mọi mảnh ở mọi size; chờ ngừng gõ rồi mới gọi. Chỉ size gốc cần hình từng hàng. */
  const parts = kitParts(kit, prod, wz.gauge);
  const partsKey = JSON.stringify(parts);
  const [shapes, setShapes] = useState<{ key: string; set: ShapeSet } | null>(null);
  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    const all = JSON.parse(partsKey) as KitPart[];
    const base = all.map((p) => p.reqs[BASE_SIZE]), rest = all.flatMap((p) => p.reqs.filter((_, i) => i !== BASE_SIZE).map((r) => ({ ...r, with_profile: false })));
    const timer = setTimeout(() => {
      shapePieces([...base, ...rest]).then((set) => { if (alive) setShapes({ key: partsKey, set }); }).catch(() => { /* giữ hình gần đúng, dải báo mất kết nối đã hiện */ });
    }, 250);
    return () => { alive = false; clearTimeout(timer); };
  }, [partsKey, online]);
  const shapeNow = shapes?.key === partsKey ? shapes.set : null;
  const shapeOf = (partId: string, i: number = BASE_SIZE) => shapeNow?.pieces[`${partId}.${i}`] ?? null;
  /** Số đo đang dùng; dài bo cổ lấy số máy chủ tính theo vòng cổ. */
  const measNow = (pt: PartDef, m: Meas, i: number): number => { const o = m.k === "w" ? shapeOf(pt.id, i) : null; return (o && !("error" in o) && o.width_cm) || ((m.k === "w" ? trimWidth(kit, prod, pt, i) : null) ?? measValue(kit.ov, pt, m, i)); };
  const actOut = act ? shapeOf(act.pt.id) : null;
  const actShape: ShapePieceOut | null = actOut && !("error" in actOut) ? actOut : null;
  const actErr = actOut && "error" in actOut ? actOut.error : actShape?.messages.filter((m) => m.level === "error").map((m) => t(m.msg, m.params))[0] ?? "";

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
  // Hình Bộ não vẽ sẵn, chưa duyệt: chỉ để xem trước, duyệt rồi mới dựng mẫu
  const [draft, setDraft] = useState<BlockGrid | null>(null);
  // Chữ trong câu: máy chủ dựng lưới vừa mảnh đang vẽ
  const saidText = wz.src === "ai" && !blockId ? ai.intent?.text ?? null : null;
  const room = actShape ? { w: actShape.widest, h: actShape.total_rows } : act ? (({ W, H }) => ({ w: W, h: H }))(gridSize(G, act.wcm, act.hcm)) : null;
  const textRows = room && act ? (pieceOf(act.pt.piece).rib === "hem" ? room.h - Math.round(4 * G.rpc) : room.h - 4) : 0;
  const textKey = saidText && room ? [saidText, pg, room.w, textRows].join("|") : "";
  const [textRes, setTextRes] = useState<{ key: string; grid: BlockGrid | null; err: string; dropped: string } | null>(null);
  useEffect(() => {
    if (!textKey || online !== true) return;
    let alive = true;
    const [text, gauge, w, h] = textKey.split("|");
    textCells({ text, gauge: gauge as GaugeId, max_needles: Math.max(8, +w), max_rows: Math.max(6, +h) })
      .then((r) => { if (alive) setTextRes({ key: textKey, err: "", dropped: r.dropped, grid: { id: "text", name: r.text, w: r.width, h: r.height, cells: r.cells, once: true } }); })
      .catch((e) => { if (alive) setTextRes({ key: textKey, grid: null, dropped: "", err: e instanceof ApiError && e.status === 422 ? e.message : "" }); });
    return () => { alive = false; };
  }, [textKey, online]);
  const textNow = textKey && textRes?.key === textKey ? textRes : null;
  const useGrid = blockGrid ?? textNow?.grid ?? null;
  const nothingYet = online === true && !!ai.intent && !useGrid && !draft && (ai.intent.motif === "text" ? !ai.intent.text : !ai.intent.motif_found && !!ai.intent.missing?.length);
  /* Chưa có hình hay chữ để vẽ thì dừng ở đây, không tự thay bằng họa tiết khác. */
  const aiError = () => {
    if (wz.aiImg || online !== true) return "";
    if (ai.loading || (blockId && !blockGrid) || (textKey && !textNow)) return t("AI đang đọc mô tả, chờ một chút rồi bấm lại.");
    if (textNow?.err) return textNow.err;
    const it = ai.intent;
    if (!it || blockGrid) return "";
    if (it.motif === "text" && !it.text) return t("Chưa có nội dung chữ. Gõ thêm, ví dụ: chữ “TET 2027” vàng nền đỏ.");
    if (!it.motif_found && it.missing?.length) return draft ? t("Bấm “Duyệt, dùng hình này” để dùng hình {w}, hoặc chọn họa tiết khác.", { w: it.missing[0] })
      : t("Kho chưa có hình {w}. Thêm từ ảnh hoặc mô tả họa tiết khác.", { w: it.missing[0] });
    return "";
  };
  const [imgAi, setImgAi] = useState<ImageAi | null>(null);
  const [genBusy, setGenBusy] = useState(false);

  /* Bảng số đo thu gọn: chỉ mảnh vẽ trước ở size gốc; mở đủ khi cần sửa. */
  const measParts = measFull || !act ? visibleParts(kit, prod) : [act.pt];
  const measCells = visibleParts(kit, prod).reduce((a, pt) => a + measOf(pt).length, 0) * SIZES.length;

  const name = wz.nameTouched ? wz.name : defaultName({ ...wz, part: act?.pt.id ?? wz.part }, lib.intent, ai.intent, t, blockGrid);

  // bước hiện tại lấy từ địa chỉ; chặn nhảy cóc khi bước trước chưa xong
  let step = Math.min(4, Math.max(1, Number(stepParam) || wz.step || 1));
  if (step >= 3 && kitError(wz, gauges, name, t)) step = 2;
  if (step === 4 && (!wz.src || wz.src === "plain")) step = 3;
  // AG-091/AG-092: đồng bộ URL hash khi bị ghìm bước và đồng bộ wz.step khi Back/Forward.
  useEffect(() => {
    const [r, sp] = window.location.hash.slice(1).split("/");
    if (r !== "tao-moi" || sp !== stepParam) return;
    if (Number(stepParam) !== step) go("tao-moi/" + step, true);
    if (wz.step !== step) setWz((w) => (w.step === step ? w : { ...w, step }));
  }, [step, stepParam, wz.step, setWz]);

  useEffect(() => {
    if (step !== 4 || wz.src !== "ai" || online !== true) return;
    let alive = true;
    imageAi().then((d) => { if (alive) setImgAi(d); }).catch(() => { if (alive) setImgAi(null); });
    return () => { alive = false; };
  }, [step, wz.src, online]);

  useEffect(() => {
    if (step !== 4 || wz.src !== "lib" || online !== true) return;
    let alive = true;
    listProjects().then((r) => { if (alive) setLibList(r); }).catch(() => { if (alive) setLibList([]); });
    return () => { alive = false; };
  }, [step, wz.src, online]);

  const err = (k: string) => wz.err[k];
  const setErr = (k: string, m: string) => setWz((w) => ({ ...w, err: m ? { [k]: m } : {} }));
  const goStep = (n: number) => { setWz((w) => ({ ...w, step: n, err: {} })); go("tao-moi/" + n); document.querySelector("main")?.scrollTo(0, 0); };

  /* Bước 1: chọn áo (bộ mảnh gợi ý theo áo) và cỡ kim cho thân. */
  const setProduct = (productId: string) => {
    const pr = productOf(productId), pt = pr.parts[0];
    setCells({});
    setWz((w) => ({ ...w, task: pr.id === "collar" ? "collar" : "other", product: pr.id, part: pt.id, piece: pt.piece, gauge: pr.g, kit: freshKit(pr.id), err: {} }));
  };
  /* Bước 1 "Hôm nay làm gì?": sửa mẫu cũ thì sang Thư viện (nguồn Đã dệt đạt); bo cổ polo, áo cổ tròn chọn sẵn áo 12G. */
  const pickTask = (task: WzTask) => {
    if (task === "fix") { setWz((w) => ({ ...w, task, err: {} })); go("thu-vien"); app.toast(t("Chọn một mẫu đã dệt đạt rồi bấm Mở")); return; }
    if (task === "other") { setWz((w) => ({ ...w, task, err: {} })); prodHead.current?.scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    const pr = productOf(task), pt = pr.parts[0];
    setCells({});
    setWz((w) => ({ ...w, task, product: pr.id, part: pt.id, piece: pt.piece, gauge: "12G", kit: freshKit(pr.id), err: {} }));
    app.toast(t("{p} 12G: bấm Tiếp tục để xem bộ mảnh", { p: t(pr.n) }));
  };
  /* Bước 2: chỉnh bộ mảnh và số đo; mọi thay đổi ghi vào bản sao của bộ đang dùng. */
  const editKit = (fn: (k: Kit) => Kit) => setWz((w) => ({ ...w, kit: fn(kitOf(w)), err: {} }));
  const pickPart = (partId: string) => setWz((w) => ({ ...w, part: partId, err: {} }));
  const toggleUse = (partId: string, on: boolean) => {
    if (!on && visibleParts(kit, prod).length <= 1) { app.toast(t("Bộ cần ít nhất 1 mảnh")); return; }
    editKit((k) => ({ ...k, hidden: { ...k.hidden, [partId]: !on } }));
  };
  /* mũi tên đang sáng trên hình số đo, và số của từng mũi tên ở size gốc */
  const [dim, setDim] = useState<Dim | null>(null);
  const figKind = act ? act.pt.id === "front" || act.pt.id === "back" ? act.pt.id : act.pt.piece === "sleeve" ? "sleeve" as const : "band" as const : null;
  const figVals: Partial<Record<Dim, string>> = act ? Object.fromEntries(measOf(act.pt).map((m) => [m.k, num(measNow(act.pt, m, BASE_SIZE))])) : {};
  const editRow = (key: string) => editKit((k) => ({ ...k, edit: { ...k.edit, [key]: true } }));
  const resetRow = (key: string) => {
    editKit((k) => ({ ...k, edit: Object.fromEntries(Object.entries(k.edit).filter(([x]) => x !== key)), ov: Object.fromEntries(Object.entries(k.ov).filter(([x]) => !x.startsWith(key + "."))) }));
    setCells((c) => Object.fromEntries(Object.entries(c).filter(([x]) => !x.startsWith(key + "."))));
    app.toast(t("Đã về số gợi ý"));
  };
  const commitCell = (cell: string) => {
    const raw = cells[cell];
    if (raw === undefined) return;
    setCells((c) => { const n = { ...c }; delete n[cell]; return n; });
    const v = parseFloat(raw.replace(",", "."));
    if (!(v > 0)) { app.toast(t("Số đo phải lớn hơn 0")); return; }
    editKit((k) => ({ ...k, ov: { ...k.ov, [cell]: v } }));
  };
  const gaugeWarn = () => {
    if (wz.gauge === prod.g) return "";
    if (wz.task === "round" && prod.id === "round" && wz.gauge === "12G") return ""; // áo cổ tròn 12G là mẫu G1 (David 22/12), không cảnh báo
    const thin = wz.gauge === "12G";
    return thin
      ? t("{p} thường dệt {g}. Chọn {sel} thì vải mỏng hơn, số kim gần gấp đôi (thân rộng 50 cm cần khoảng {n} kim) và phải dùng sợi mảnh. Vẫn làm được nếu khách yêu cầu.", { p: t(prod.n), g: prod.g, sel: wz.gauge, n: Math.round(50 * gauges["12G"].npc) })
      : t("{p} thường dệt {g}. Chọn {sel} thì vải dày hơn, hoa văn thô, nét nhỏ dễ mất. Vẫn làm được nếu khách yêu cầu.", { p: t(prod.n), g: prod.g, sel: wz.gauge });
  };

  /* ---------- nạp ảnh ---------- */
  const loadFile = (f?: File) => {
    if (!f) return;
    if (!/^image\/(png|jpe?g|webp|bmp)$/.test(f.type)) { setErr("file", t("“{name}” không phải ảnh PNG, JPG, WEBP hoặc BMP. Chọn ảnh khác.", { name: f.name })); return; }
    if (f.size > MAX_MB * 1048576) { setErr("file", t("Ảnh nặng {mb} MB, vượt {max} MB. Thu nhỏ ảnh rồi thử lại.", { mb: num((f.size / 1048576).toFixed(1)), max: MAX_MB })); return; }
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => setWz((w) => ({ ...w, img: im, imgLabel: f.name, imgFile: f, seg: null, segPick: null, segImg: null, sample: null, imgMeta: `${im.width}×${im.height} px · ${Math.max(1, Math.round(f.size / 1024))} KB`, err: {} }));
    im.onerror = () => setErr("file", t("Không đọc được ảnh “{name}”. File có thể bị hỏng.", { name: f.name }));
    im.src = url;
  };
  const pickSample = (sp: (typeof SAMPLES)[number]) => {
    const cv = document.createElement("canvas");
    cv.width = 1200; cv.height = Math.round((1200 * sp.h) / sp.w);
    drawDesign(cv, { ...sp.spec, wcm: sp.w });
    // Áo, bộ mảnh và số đo đã chọn ở bước 1–2: ảnh mẫu chỉ là nguồn hoa văn, không đổi chúng.
    setWz((w) => ({ ...w, img: cv, imgLabel: sp.n, imgFile: null, seg: null, segPick: null, segImg: null, sample: sp.id, imgMeta: t("Ảnh mẫu · {w}×{h} px", { w: cv.width, h: cv.height }), err: {} }));
  };
  const pickLib = async (it: ProjectSummary) => {
    setLibBusy(it.id);
    try {
      const d = docFromRecord(await getProject(it.id));
      // Mẫu gốc chỉ là nguồn hoa văn; áo và khổ giữ theo bước 1–2.
      setWz((w) => ({ ...w, libId: it.id, libName: it.name, libMotif: d.P.motif ?? null, libP: d.P, customer: w.customer || d.P.customer, err: {} }));
    } catch (e) {
      setErr("e4", errorText(e, t, t("Không mở được mẫu gốc")));
    } finally {
      setLibBusy(null);
    }
  };

  /* ---------- điều hướng ---------- */
  const next = () => {
    if (step === 1) return goStep(2);
    if (step === 2) {
      const e = kitError(wz, gauges, name, t) || actErr;
      if (e) return setErr("e2", e);
      setWz((w) => ({ ...w, kit, part: act!.pt.id, piece: act!.pt.piece, wcm: act!.wcm, hcm: act!.hcm }));
      return goStep(3);
    }
    if (step === 3) {
      if (!wz.src) return setErr("e3", t("Chọn một cách bắt đầu."));
      if (wz.src === "plain") return startJob({ ...wz, name, kit, part: act!.pt.id, piece: act!.pt.piece, wcm: act!.wcm, hcm: act!.hcm }); // không có gì để chọn thêm: mở thẳng Studio
      return goStep(4);
    }
    const e = srcError(wz, t) || (wz.src === "ai" ? aiError() : "");
    if (e) return setErr("e4", e);
    startJob({ ...wz, name, kit, part: act!.pt.id, piece: act!.pt.piece, wcm: act!.wcm, hcm: act!.hcm });
  };

  const genImage = async () => {
    const st = imgAi;
    if (!st || st.active === "none") return;
    const prompt = wz.aiPrompt.trim();
    if (prompt.length < 3) return setErr("e4", t("Mô tả hoa văn ít nhất vài chữ trước khi tạo hình."));
    if (st.active_cloud && !window.confirm(t("Mô tả “{prompt}” và bảng màu sẽ được gửi lên {label}{paid}. Không gửi ảnh hay mẫu của xưởng. Tiếp tục?", { prompt, label: st.active_label, paid: st.active_paid ? " " + t("(tính phí mỗi ảnh)") : "" }))) return;
    const it = ai.intent ?? localParse(wz.aiPrompt);
    const gid: GaugeId = it.gauge ?? wz.gauge;
    setGenBusy(true);
    try {
      const r = await imageGenerate({ prompt, palette: it.colors, preset_id: gid, needles: 80, n_colors: it.color_names.length > 1 ? it.colors.length : gauges[gid]?.maxColors ?? 4, confirm_cloud: st.active_cloud });
      const im = new Image();
      im.onload = () => setWz((w) => ({ ...w, aiImg: im, aiImgLabel: r.source.label, err: {} }));
      im.src = r.image;
      setImgAi((s) => (s ? { ...s, used_today: r.used_today } : s));
    } catch (e) {
      setErr("e4", errorText(e, t, t("Không tạo được hình")));
    } finally {
      setGenBusy(false);
    }
  };

  const startJob = (w: Wizard) => {
    let src: Source;
    let aiNote: string | null = null;
    const segReg = w.segPick ? w.seg?.regions.find((g) => g.id === w.segPick) : null;
    if (w.src === "plain") src = { kind: "design", label: tvi("Tự vẽ"), spec: { motif: "stripe", pal: PLAIN_PAL, plain: true } };
    else if (w.src === "image" && w.segImg && segReg) {
      // Vùng trang phục do AI tách (chạy trên máy): engine chỉ lấy màu, họa tiết của vùng này
      src = { kind: "image", img: w.segImg, label: tvi("Ảnh: {s}", { s: tvi("{s} · vùng {r}", { s: w.imgLabel || "ảnh tải lên", r: segReg.label }) }) };
      aiNote = t("Vùng “{r}” do AI tách vùng (SegFormer, chạy trên máy) cắt ra; ảnh người mặc chỉ lấy cảm hứng màu và họa tiết, lưới mũi do phần mềm dựng lại.", { r: t(segReg.label) });
    } else if (w.src === "image" && w.img) src = { kind: "image", img: w.img, label: tvi("Ảnh: {s}", { s: w.imgLabel || "ảnh tải lên" }) };
    else if (w.src === "lib" && w.libP) {
      const it = lib.intent;
      src = { kind: "image", img: recolorCanvas(w.libP, recolors(it) ? it!.colors : null), aspect: w.libP.wcm / w.libP.hcm, label: tvi("Biến tấu từ: {s}", { s: w.libName }) };
      if (it && recolors(it)) aiNote = t("Đổi màu theo “{p}” ({prov}).", { p: w.libPrompt.trim(), prov: t(it.provider_label) });
    } else if (w.aiImg) {
      // Ảnh Image AI là nguồn ảnh: engine dựng lưới, giảm màu về số cò, khử nhiễu, kiểm float như ảnh tải lên
      src = { kind: "image", img: w.aiImg, label: `Image AI (${w.aiImgLabel}): “${w.aiPrompt.trim()}”` };
      aiNote = t("Hình do {name} vẽ từ mô tả, đã qua bước dựng lưới (giảm màu, khử nhiễu, kiểm sợi dài mặt sau).", { name: w.aiImgLabel });
    } else {
      const it = ai.intent ?? localParse(w.aiPrompt);
      src = { kind: "design", label: tvi("AI vẽ: “{s}”", { s: w.aiPrompt.trim() }), spec: { motif: it.motif, pal: useGrid ? it.colors : flatText(it), text: it.text, block: useGrid } };
      aiNote = t("{prov} hiểu: {items}.", { prov: t(it.provider_label), items: it.understood.map((u) => t(u.label)).join(", ") });
      const bm = blockGrid && it.blocks?.find((b) => b.id === blockGrid.id);
      if (blockGrid) aiNote += " " + t("Họa tiết lặp từ kho: “{name}” ({label}).", { name: blockGrid.name, label: t(bm?.label_text || "kho họa tiết") });
    }
    const plain = w.src === "plain";
    app.setWz(() => ({ ...w, step: plain ? 3 : 4 }));
    // Hình mảnh đã tính theo số đo; mất kết nối thì engine dùng hình gần đúng theo loại mảnh
    const fr = actShape ? frameOf(actShape, G, pieceOf(w.piece).rib) : null;
    const shape = fr ? { ...kitShape(parts, w.part), neck: fr.neck } : undefined;
    const o = { name: w.name.trim(), customer: w.customer.trim(), gauge: G, piece: w.piece, wcm: fr?.wcm ?? w.wcm, hcm: fr?.hcm ?? w.hcm, frame: fr ?? undefined, shape, src, maxColors: G.maxColors, productName: PRODUCTS.find((p) => p.id === w.product)?.n };
    if (plain) { // lưới trơn dựng ngay, không qua bước tạo phương án
      const P = buildProject(o);
      void openNewDoc(app, P, { colors: P.pal.length, clean: 1, fl: G.fl, ratio: defaultRatio(G) }, [], o.productName, t);
      return;
    }
    app.setJob({ o, P: null, variants: [], regen: 0, aiNote, done: false });
    go("dang-tao");
  };

  const cancel = () => {
    /* AG-086: hỏi lại khi đã có ảnh, mẫu gốc, mô tả hoặc tên. */
    const started = wz.src !== null || wz.step > 1 || !!(wz.name.trim() || wz.aiPrompt.trim() || wz.libPrompt.trim());
    if (started && !window.confirm(t("Bỏ mẫu mới đang nhập dở?"))) return;
    setWz(() => freshWz()); go("thu-vien"); app.toast(t("Đã hủy mẫu mới"));
  };

  /* ---------- bước 2: tính lưới của mảnh vẽ trước (size gốc) ---------- */
  const okW = !!act && act.wcm >= 5 && act.wcm <= 90, okH = !!act && act.hcm >= 3 && act.hcm <= 90;
  const grid = actShape ? { W: actShape.widest, H: actShape.total_rows } : act && okW && okH ? gridSize(G, act.wcm, act.hcm) : null;

  /* Lỗi nằm cuối bước, màn thấp thì khuất dưới thanh nút: cuộn tới để bấm Tiếp không giống như không có gì xảy ra. */
  const showErr = useCallback((el: HTMLParagraphElement | null) => el?.scrollIntoView({ block: "center" }), []);
  const errLine = (k: string) => (err(k) ? <p key={err(k)} ref={showErr} className="field-err" role="alert"><Icon n="alert" />{err(k)}</p> : null);

  return (
    <section className="view page">
      <header className="ph"><div><h1 tabIndex={-1}>{t("Tạo mẫu mới")}</h1></div></header>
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
      <div className="panel wz">
        {step === 3 && (
          <div>
            <h2 className="step-t">{t("Anh/chị muốn bắt đầu từ đâu?")}</h2>
            <div className="cards">
              {([
                ["image", t("Chụp / Tải ảnh có sẵn"), t("Ảnh áo, mảnh vải, logo, phác thảo tay. AI tách màu và dựng lưới."), <><rect key="a" x="4" y="9" width="28" height="20" rx="3" /><circle key="b" cx="18" cy="19" r="5" /><path key="c" d="M13 9l2-3h6l2 3" /></>],
                ["lib", t("Biến tấu từ kho mẫu cũ"), t("Chọn mẫu của xưởng, gõ “đổi màu Noel”."), <><rect key="a" x="5" y="5" width="11" height="11" rx="2" /><rect key="b" x="20" y="5" width="11" height="11" rx="2" /><rect key="c" x="5" y="20" width="11" height="11" rx="2" /><rect key="d" x="20" y="20" width="11" height="11" rx="2" /></>],
                ["plain", t("Áo trơn / tự vẽ"), t("Không có hoa văn sẵn. Mở thẳng Studio để tự vẽ."), <><rect key="a" x="7" y="6" width="22" height="24" rx="3" /><path key="b" d="M13 6c1 5 9 5 10 0" /></>],
                ["ai", t("Mô tả để AI vẽ mới"), t("Gõ tiếng Việt, AI dựng hoa văn lặp."), <><path key="a" d="M7 29l6-2 14-14-4-4L9 23z" /><path key="b" d="M24 7l2-2 4 4-2 2" /><path key="c" d="M27 27h4M29 25v4" /></>],
              ] as const).map(([id, tt, d, svg]) => (
                <button key={id} className="choice shape big" title={d} aria-pressed={wz.src === id} onClick={() => setWz((w) => ({ ...w, src: id, err: {} }))}>
                  <svg viewBox="0 0 36 36" aria-hidden="true">{svg}</svg><b>{tt}</b>
                </button>
              ))}
            </div>
            {errLine("e3")}
          </div>
        )}

        {step === 4 && wz.src === "image" && (
          <div>
            <h2 className="step-t">{t("Nạp ảnh")} <InfoTip text={t("Ảnh gửi tới máy chủ KnitAI của xưởng, không ra Internet.")} /></h2>
            <label className={"drop" + (over ? " over" : "")} htmlFor="wzFile" tabIndex={0}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); fileRef.current?.click(); } }}
              onDragEnter={(e) => { e.preventDefault(); setOver(true); }} onDragOver={(e) => { e.preventDefault(); setOver(true); }}
              onDragLeave={(e) => { e.preventDefault(); setOver(false); }} onDrop={(e) => { e.preventDefault(); setOver(false); loadFile(e.dataTransfer.files[0]); }}>
              <Icon n="upload" /><b>{t("Kéo ảnh vào đây hoặc bấm để chọn")}</b><span>{t("PNG, JPG, WEBP, BMP · tối đa {max} MB", { max: MAX_MB })}</span>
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
                  <b title={t(sp.meta)}>{t(sp.n)}</b>
                </button>
              ))}
            </div>
            {errLine("e4")}
          </div>
        )}

        {step === 4 && wz.src === "lib" && (
          <div>
            <h2 className="step-t">{t("Chọn mẫu gốc và cách biến tấu")}</h2>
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
                <input className="input" id="libPrompt" placeholder={t("Ví dụ: {s}", { s: t("đổi màu Noel") })} value={wz.libPrompt} maxLength={500} onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, libPrompt: v })); }} />
                <div className="chips">{["đổi màu Noel", "tông biển", "đen trắng", "pastel nhạt", "nền đỏ đô, chữ vàng"].map((s) => <button key={s} className="sugg" lang="vi" title={t(s)} onClick={() => setWz((w) => ({ ...w, libPrompt: s }))}>{s}</button>)}</div>
                <IntentPanel intent={lib.intent} loading={lib.loading} empty={t("Để trống thì giữ nguyên màu gốc.")} hide={["motif", "text", "piece", "gauge", "size"]}
                  extra={<><span className="chip">{t("Giữ hình: {name}", { name: wz.libName })}</span><span className="chip">{recolors(lib.intent) ? t("Đổi màu") : t("Giữ màu gốc")}</span></>} />
                {lib.intent && recolors(lib.intent) && (
                  <div className="row" style={{ marginTop: 8, gap: 4 }}>{lib.intent.colors.map((c, i) => <span key={i} className="chip" style={{ background: c, width: 28, height: 22, padding: 0, borderColor: "var(--line)" }} title={lib.intent!.color_names[i] || c} />)}</div>
                )}
              </div>
            )}
            {errLine("e4")}
          </div>
        )}

        {step === 4 && wz.src === "ai" && (
          <div>
            <h2 className="step-t">{t("Mô tả hoa văn")}</h2>
            <div className="split2">
              <div className="field">
                <label htmlFor="aiPrompt">{t("Anh/chị muốn hoa văn thế nào?")} <InfoTip text={t("Gõ tự nhiên, có dấu hay không dấu, sai chính tả hay tiếng Anh đều được: họa tiết (bông tuyết, ngôi sao, cây thông, chữ “ABC”, hoặc mẫu trong kho họa tiết của xưởng), màu (Noel, navy, nền đỏ…). Áo, mảnh, cỡ kim và số đo đã chọn ở bước 1–2.")} /></label>
                <textarea className="input" id="aiPrompt" maxLength={500} placeholder={t("Ví dụ: {s}", { s: t("sọc ngang xanh navy viền vàng") })} value={wz.aiPrompt}
                  onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, aiPrompt: v, aiImg: null, aiImgLabel: "", blockPick: undefined, err: {} })); }} />
                <div className="chips">{["bông tuyết đỏ trắng kiểu Noel", "họa tiết thoi xanh navy", "sọc ngang tông biển", "chữ “KNIT” trên nền navy", "caro nâu đất"].map((s) => <button key={s} className="sugg" lang="vi" title={t(s)} onClick={() => setWz((w) => ({ ...w, aiPrompt: s, aiImg: null, aiImgLabel: "", blockPick: undefined, err: {} }))}>{s}</button>)}</div>
                <IntentPanel intent={ai.intent} loading={ai.loading} empty={t("Gõ mô tả hoặc bấm một gợi ý để xem AI hiểu thế nào.")} hide={["piece", "gauge", "size"]} drawn={draft ? ai.intent?.missing?.[0] : undefined} />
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
                          {b.float_ok === false && <span className="pill warn">{t("Sợi dài mặt sau {a} mũi, vượt {n}", { a: b.max_float ?? 0, n: b.float_limit ?? 0 })}</span>}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {textNow && (textNow.err || textNow.dropped) && <p className="field-err" role="status"><Icon n="info" />{textNow.err || t("Chưa có mẫu chữ cho: {c}. Đã bỏ khỏi hình.", { c: textNow.dropped })}</p>}
                {!!ai.intent?.missing?.length && !blockGrid && online === true && !wz.aiImg && (
                  <div className="block warn" style={{ marginTop: 8, display: "block" }}>
                    <span><Icon n="info" /> {t("Kho họa tiết chưa có: {w}. Duyệt hình Bộ não vẽ, hoặc thêm vào kho từ ảnh.", { w: ai.intent.missing.join(", ") })}</span>
                    <MotifDraw key={["d", ai.intent.missing[0], pg, (room?.w ?? 0) >= 60, ...ai.intent.colors.slice(0, 2)].join("|")} text={ai.intent.missing[0]} gauge={pg} colors={ai.intent.colors.slice(0, 2)} large={(room?.w ?? 0) >= 60} onDraft={setDraft}
                      onDone={(b) => { setWz((w) => ({ ...w, blockPick: b.id, err: {} })); setMotifRev((n) => n + 1); app.toast(t("Đã thêm “{name}” vào kho họa tiết", { name: b.name })); }} />
                    <MotifUpload key={ai.intent.missing[0]} name0={ai.intent.missing[0]} gauge={pg}
                      onDone={(b) => { setWz((w) => ({ ...w, blockPick: b.id, err: {} })); setMotifRev((n) => n + 1); app.toast(t("Đã thêm “{name}” vào kho họa tiết", { name: b.name })); }} />
                    <a className="btn sm" href="#thu-vien/kho" style={{ marginTop: 8 }}><Icon n="lib" />{t("Mở Kho họa tiết")}</a>
                  </div>
                )}
              </div>
              <div className="field">
                <label>{t("Xem nhanh")} <InfoTip text={wz.aiImg ? t("Hình do {name} vẽ. Lưới mũi thật do phần mềm dựng ở bước sau (giảm màu về số cò, khử nhiễu, kiểm sợi dài mặt sau).", { name: wz.aiImgLabel }) : t("Ảnh phác để kiểm tra ý. Lưới mũi thật do phần mềm dựng ở bước sau.")} /></label>
                {ai.intent && nothingYet ? <div role="img" aria-label={t("Chưa có hình")} style={{ width: "100%", aspectRatio: "480/260", borderRadius: 10, background: ai.intent.colors[0] }} /> : ai.intent ? (
                  <Canvas key={ai.intent.motif + ai.intent.colors.join() + ai.intent.text + ((useGrid ?? draft)?.id ?? "") + (useGrid?.w ?? 0)} style={{ width: "100%", height: "auto", borderRadius: 10, background: "var(--surface-2)" }} label={t("Ảnh phác hoa văn")}
                    draw={(c) => { c.width = 480; c.height = 260; drawDesign(c, { wcm: 40, motif: ai.intent!.motif, pal: useGrid ?? draft ? ai.intent!.colors : flatText(ai.intent!), text: ai.intent!.text, block: useGrid ?? draft }); }} />
                ) : <div style={{ width: "100%", aspectRatio: "480/260", borderRadius: 10, background: "var(--surface-2)" }} />}
                {wz.aiImg ? (
                  <Canvas key={wz.aiImg.src.length} style={{ width: "100%", height: "auto", borderRadius: 10, marginTop: 8 }} label={t("Hình do {name} vẽ", { name: wz.aiImgLabel })}
                    draw={(c) => { const im = wz.aiImg!; c.width = 480; c.height = Math.max(1, Math.round((480 * im.height) / im.width)); c.getContext("2d")!.drawImage(im, 0, 0, c.width, c.height); }} />
                ) : null}
                {online === true && imgAi && (imgAi.active === "none" ? (
                  <p className="muted" style={{ marginTop: 10 }}>{t("Muốn AI vẽ hình mới theo mô tả?")} <a href="#cai-dat">{t("Mở Cài đặt")}</a> <InfoTip text={t("Cần kết nối Image AI để vẽ hình mới từ mô tả. Hiện tại 3 phương án là biến thể tự động của bộ luật.")} /></p>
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
            {errLine("e4")}
          </div>
        )}

        {step === 1 && (
          <div>
            <h2 className="step-t">{t("Hôm nay làm gì?")}</h2>
            <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", marginBottom: 6 }}>
              {TASKS.map((tk) => (
                <button key={tk.id} className="choice" title={t(tk.d)} aria-pressed={wz.task === tk.id} onClick={() => pickTask(tk.id)}>
                  <b>{t(tk.n)}</b>
                </button>
              ))}
            </div>
            <div className="sec" ref={prodHead}>{t("Loại sản phẩm")}</div>
            <div className="cards prods">
              {PRODUCTS.map((pr) => (
                <button key={pr.id} className="choice shape" aria-pressed={pr.id === wz.product} onClick={() => setProduct(pr.id)} title={t("{g} · {n} mảnh: {list}", { g: pr.g, n: pr.parts.length, list: pr.parts.map((pt) => t(pt.n)).join(", ") })}>
                  <svg viewBox="0 0 60 60" aria-hidden="true"><path d={PRODUCT_ART[pr.id] ?? PRODUCT_ART.other} /></svg>
                  <b>{t(pr.n)}</b>
                </button>
              ))}
            </div>
            <div className="sec">{t("Cỡ kim cho thân")} <InfoTip text={t("Mỗi mảnh có cỡ kim riêng: bo cổ, bo tay thường dệt 12G kể cả khi thân 7G. Bước sau AI gợi ý đủ bộ mảnh và số đo theo size.")} /></div>
            <div className="cards" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
              {(["7G", "12G"] as const).map((k) => {
                const g = gauges[k];
                return (
                  <button key={k} className="choice" title={t("{n} kim/inch · khe ~{p} mm · sợi dài mặt sau {a}–{b} mũi", { n: g.npi, p: num(g.pitch), a: g.flRange[0], b: g.flRange[1] }) + (g.pending ? " " + t("(số tạm, chờ xưởng)") : "")} aria-pressed={k === wz.gauge} onClick={() => setWz((w) => ({ ...w, gauge: k, err: {} }))}>
                    <b>{t(g.label)}{k === prod.g && <> <span className="pill ok">{t("Khuyên dùng")}</span></>}</b>
                  </button>
                );
              })}
            </div>
            {gaugeWarn() && <div className="gwarn" role="status"><Icon n="alert" /><span>{gaugeWarn()}</span></div>}
            {errLine("e1")}
          </div>
        )}

        {step === 2 && (
          <div>
            <h2 className="step-t">{t("Bộ mảnh và số đo theo size")} <InfoTip text={t("Bỏ tick mảnh không làm, ví dụ khách chỉ đặt thân.") + " " + t("Bấm một mảnh để chọn mảnh vẽ hoa văn trước.")} /></h2>
            {trimsOf(prod).map((k, i) => <div key={k} className="row" style={{ gap: 10, marginBottom: 10, alignItems: "center" }}>
              <span id={"rib-" + k} style={{ minWidth: 56 }}>{t(TRIM_NAME[k])}</span>
              <div className="seg" role="group" aria-labelledby={"rib-" + k}>{RIB_WAYS.map(([v, n]) => <button key={v} type="button" aria-pressed={kitRib(kit, k) === v} onClick={() => editKit((q) => ({ ...q, apart: undefined, ribs: { hem: kitRib(q, "hem"), cuff: kitRib(q, "cuff"), [k]: v } }))}>{t(n)}</button>)}</div>
              {i === 0 && <InfoTip text={t(RIB_TIP)} />}
            </div>)}
            <div className="kitcards">
              {kitPartsOf(kit, prod).map((pt) => {
                const pc = pieceOf(pt.piece), hid = !!kit.hidden[pt.id], g = gaugeOf(pt, wz.gauge), on = pt.id === act?.pt.id, out = shapeOf(pt.id);
                return (
                  <div key={pt.id} className={"kitc" + (hid ? " off" : "") + (on ? " on" : "")}>
                    <button className="kitpick" aria-pressed={on} disabled={hid} title={t("Chọn mảnh vẽ hoa văn trước")} onClick={() => pickPart(pt.id)}>
                      {out && !("error" in out) && out.profile ? <ShapeIcon out={out} G={gauges[g]} /> : <svg viewBox="0 0 60 60" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pc.svg }} />}<b>{t(pt.n)}</b>
                      <span>{g}</span>
                    </button>
                    <label className="kitchk"><input type="checkbox" checked={!hid} onChange={(e) => toggleUse(pt.id, e.target.checked)} /> {t("Dùng")}</label>
                  </div>
                );
              })}
            </div>
            <div className="sec">{measFull || !act ? t("Số đo theo mảnh") : t("Số đo {p} (cm)", { p: t(act.pt.n).toLowerCase() })} <InfoTip text={t("Số đang hiện là gợi ý theo loại áo và bảng nhảy size (số tạm, chờ xưởng). Bấm vào ô để sửa, Về gợi ý để bỏ. Sửa size gốc M thì các size khác tự nhảy theo.")} /></div>
            <div className={"meas-fig" + (measFull ? " full" : "")}>
            {!measFull && act && figKind && <PieceFigure kind={figKind} neck={act.pt.piece === "vneck" ? "v" : act.pt.piece === "uneck" ? "u" : "round"} half={act.pt.id === "front" && prod.id === "cardigan"} tall={act.hcm > act.wcm} bare={figKind !== "band" && kitRib(kit, figKind === "sleeve" ? "cuff" : "hem") !== "join"} values={figVals} on={dim} label={t("Hình số đo: {p}", { p: t(act.pt.n) })}
              onPick={(d) => { const k = `${act.pt.id}.${d}`; editRow(k); setDim(d); document.getElementById("mc-" + k)?.focus(); }} />}
            <div>
            <div className={"tw" + (measFull ? "" : " meas-one")}>
              <table className="meas">
                <thead><tr><th>{t("Số đo (cm)")}</th>{SIZES.map((sz, i) => (measFull || i === BASE_SIZE) && <th key={sz} className={i === BASE_SIZE ? "base" : undefined}>{sz}{i === BASE_SIZE ? " " + t("(gốc)") : ""}</th>)}<th /></tr></thead>
                <tbody>
                  {measParts.map((pt) => [
                    measFull && <tr key={pt.id} className="grp"><th colSpan={(measFull ? SIZES.length : 1) + 2}>{t(pt.n)} <span className="muted" style={{ fontWeight: 400 }}>· {gaugeOf(pt, wz.gauge)}{pt.id === act?.pt.id ? " · " + t("vẽ hoa văn trước") : ""}</span></th></tr>,
                    ...measOf(pt).map((m) => {
                      const key = `${pt.id}.${m.k}`, ed = !!kit.edit[key];
                      return (
                        <tr key={key} className={dim === m.k && pt.id === act?.pt.id ? "on" : undefined} onMouseEnter={() => setDim(m.k as Dim)}>
                          <td>{t(m.n)}{measFull && m.g ? <> <small className="muted">{t("+{g}/size", { g: num(m.g) })}</small></> : null}</td>
                          {SIZES.map((sz, i) => {
                            if (!measFull && i !== BASE_SIZE) return null;
                            const cell = `${key}.${i}`;
                            return (
                              <td key={sz}>
                                <input id={i === BASE_SIZE ? "mc-" + key : undefined} className={"mcell" + (kit.ov[cell] != null ? " man" : "")} inputMode="decimal"
                                  onFocus={(e) => { setDim(m.k as Dim); if (!ed) editRow(key); e.currentTarget.select(); }}
                                  value={cells[cell] ?? num(measNow(pt, m, i))}
                                  aria-label={t("{p}, {m}, size {s}", { p: t(pt.n), m: t(m.n), s: sz })}
                                  onChange={(e) => { const v = e.target.value; setCells((c) => ({ ...c, [cell]: v })); }}
                                  onBlur={() => commitCell(cell)} onKeyDown={(e) => { if (e.key === "Enter") commitCell(cell); }} />
                              </td>
                            );
                          })}
                          <td>{SIZES.some((_, i) => kit.ov[`${key}.${i}`] != null) && <button className="btn sm" onClick={() => resetRow(key)}>{t("Về gợi ý")}</button>}</td>
                        </tr>
                      );
                    }),
                  ])}
                </tbody>
              </table>
            </div>
            <p className="row" style={{ gap: 8, margin: "8px 0 0", alignItems: "center" }}>
              <button type="button" className="btn sm" aria-expanded={measFull} onClick={() => setMeasFull((v) => !v)}>
                {measFull ? t("Thu gọn: chỉ mảnh vẽ trước, size gốc") : t("Xem đủ {n} mảnh, size S–XL ({c} ô)", { n: visibleParts(kit, prod).length, c: measCells })}
              </button>
            </p>
            </div></div>
            {shapeNow && (
              <>
                <div className="sec">{t("Máy tính ra từng mảnh")} <InfoTip text={t("(kim × hàng, chỗ rộng nhất)")} /></div>
                <div className="tw"><table className="meas">
                  <thead><tr><th>{t("Mảnh")}</th>{SIZES.map((sz, i) => <th key={sz} className={i === BASE_SIZE ? "base" : undefined}>{sz}</th>)}</tr></thead>
                  <tbody>{visibleParts(kit, prod).map((pt) => (
                    <tr key={pt.id}><td>{t(pt.n)}</td>{SIZES.map((sz, i) => {
                      const o = shapeOf(pt.id, i);
                      if (!o) return <td key={sz}>–</td>;
                      const bad = "error" in o ? o.error : o.messages.filter((m) => m.level === "error").map((m) => t(m.msg, m.params))[0];
                      return <td key={sz} className="mono" title={bad} style={bad ? { color: "var(--err)" } : undefined}>{"error" in o ? t("Sai số đo") : `${o.widest} × ${o.total_rows}`}{bad && !("error" in o) ? " ⚠" : ""}</td>;
                    })}</tr>
                  ))}</tbody>
                </table></div>
                <ul className="wz-checks">
                  {shapeNow.checks.map((c, i) => <li key={i} className={c.level}><Icon n={c.level === "info" ? "check" : "alert"} />{c.at !== undefined && c.at !== String(BASE_SIZE) ? `Size ${SIZES[Number(c.at)] ?? ""}: ` : ""}{checkText(c, t)}</li>)}
                  {shapeNow.neck_opening_cm != null && <li className="info"><Icon n="info" />{t("Vòng cổ trên hai thân dài khoảng {n} cm; bo cổ dài bằng 0,9 vòng cổ.", { n: num(shapeNow.neck_opening_cm) })}</li>}
                </ul>
                {actErr && <p className="field-err" role="alert"><Icon n="alert" />{actErr}</p>}
              </>
            )}
            <div className="sec">{t("Khổ lưới mảnh vẽ trước (size M) và tên mẫu")}</div>
            <div className="dims">
              <div className="field"><label htmlFor="wcm">{t("Rộng")}</label><div className="unit"><input className="input mono" id="wcm" readOnly value={act ? num(measNow(act.pt, measOf(act.pt).find((m) => m.k === "w")!, BASE_SIZE)) : ""} aria-invalid={!okW} /><span>cm</span></div></div>
              <div className="field"><label htmlFor="hcm">{t("Cao")}</label><div className="unit"><input className="input mono" id="hcm" readOnly value={act ? num(act.hcm) : ""} aria-invalid={!okH} /><span>cm</span></div></div>
              <div className="field"><label htmlFor="pname">{t("Tên mẫu")}</label><input className="input" id="pname" autoComplete="off" maxLength={120} value={name} onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, name: v, nameTouched: true, err: {} })); }} /></div>
              <div className="field"><label htmlFor="pcust">{t("Khách hàng (không bắt buộc)")}</label><input className="input" id="pcust" autoComplete="off" maxLength={120} value={wz.customer} onChange={(e) => { const v = e.target.value; setWz((w) => ({ ...w, customer: v })); }} /></div>
            </div>
            <div className="calc" aria-live="polite">
              {grid ? (
                <>
                  <span>{t("Lưới dệt")}</span><b className="mono">{t("{w} kim × {h} hàng", { w: grid.W, h: grid.H })}</b>
                  <InfoTip text={`${pg} · ${num(G.npc.toFixed(2))} ${t("kim/cm")} · ${num(G.rpc.toFixed(2))} ${t("hàng/cm")}${G.pending ? " " + t("(số tạm, chờ xưởng)") : ""} · ${t("Tỷ lệ ô ngang/dọc")} ${num((defaultRatio(G) / 100).toFixed(2))}`} />
                  {grid.W > G.maxN && <span className="pill err">{t("Vượt khổ máy {n} kim", { n: G.maxN })}</span>}
                </>
              ) : <span className="muted">{t("Số đo mảnh vẽ trước cần rộng 5–90 cm, cao 3–90 cm để tính số kim và số hàng.")}</span>}
            </div>
            {errLine("e2")}
          </div>
        )}

        <div className="wz-foot">
          <button className="btn" onClick={cancel}>{t("Hủy")}</button><span className="sp" />
          {step > 1 && <button className="btn" onClick={() => goStep(step - 1)}><Icon n="back" />{t("Quay lại")}</button>}
          <button className="btn primary" onClick={next}>{step === 4 ? <><Icon n="spark" />{t("Tạo 3 phương án")}</> : step === 3 && wz.src === "plain" ? <>{t("Mở Studio để tự vẽ")}<Icon n="next" /></> : <>{t("Tiếp tục")}<Icon n="next" /></>}</button>
        </div>
      </div>
    </section>
  );
}
