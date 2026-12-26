"use client";

/* Áo 3D: đặt hoa văn ngay trên áo đang mặc. Áo là bản gốc; lưới mũi từng mảnh tính ra từ áo và dùng chung với Studio. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import { AoWay, DRAG, MotifIcon, Yarns } from "../garment/bits";
import CheckPanel, { partName } from "../garment/CheckPanel";
import ExportGarment from "../garment/ExportGarment";
import { useRise } from "../useRise";
import { planOfGarment, useServerCheck } from "../useServerCheck";
import { mergeParts, tally } from "@/lib/garment/verdict";
import { oldWay } from "@/lib/knit/keep";
import GarmentMenu from "../garment/GarmentMenu";
import KhoPanel from "../garment/KhoPanel";
import PalettePicker from "../garment/PalettePicker";
import PersonPanel from "../garment/PersonPanel";
import { FIT_SIZE } from "@/lib/garment/fit";
import SeamBox from "../SeamBox";
import PhotoPanel from "../garment/PhotoPanel";
import { BackPicker, NeckPicker } from "../garment/StylePanel";
import { go, useApp, vn } from "../store";
import { errorText, lockProject, unlockProject, type MotifBlock } from "@/lib/api";
import { useLang, useT, type TFn } from "@/lib/i18n";
import { computeGrid } from "@/lib/knit/engine";
import { neckText } from "@/lib/knit/checks";
import { handKey, say } from "@/lib/knit/handwork";
import { checkText, noDensity } from "@/lib/knit/pieceShape";
import { fillPins, pinDiff, pinned, pinsOf } from "@/lib/knit/pins";
import type { BackStyle, GaugeId, GaugeInfo } from "@/lib/knit/types";
import { BODY_SIZES, makeBody, sizeOf } from "@/lib/garment/body";
import { keyOf } from "@/lib/garment/bridge";
import { paintBack, paintStitches } from "@/lib/garment/draw";
import { GAP, cellsAt, centers, compose, dropBelowNeck, fitOf, floats, freeBand, freshGarment, gridKey, motifOf, neckLoss, newItem, ratios, strayHand, wales, wornGrid, type Grid } from "@/lib/garment/garment";
import { TWICE, collarDoc, inspect, isPiece, partsOf, pieceDoc, trimDoc, type Fabric, type PartKey } from "@/lib/garment/fabric";
import { RIB_TIP, RIB_WAYS, TRIM_NAME, type RibWay, type Trim } from "@/lib/knit/seam";
import { StaleError } from "@/lib/knit/keep";
import { applyPalette } from "@/lib/garment/palettes";
import { copyGarment, isSaved, motifFromBlock, saveGarment, type Taken } from "@/lib/garment/kho";
import { densityAsk, hemOnly, isSynced, openWorn, sendPiece, sentNote, specOf, strayNote } from "@/lib/garment/link";
import { claimProject } from "@/lib/knit/lock";
import { KEYS, PIECE_NAME, TRIMS, TRIM_ON, loadSet, neckOf, neckStyle, ownNeck, ownRib, ribOf, topOf, type PieceSet } from "@/lib/garment/pieces";
import type { GarmentScene, Point3, TapeId } from "@/lib/garment/scene";
import type { Box } from "@/lib/garment/yarn";
import type { Garment, GarmentSpec, Item, NeckKind, PieceKey, VecMotif } from "@/lib/garment/types";

const GAUGES: GaugeId[] = ["7G", "12G"];
const VIEWS: [number, string][] = [[0, "Trước"], [75, "Bên"], [180, "Sau"]];
/** Bốn tab theo thứ người dùng muốn đổi: cái áo, hình trên áo, cách máy dệt, người mặc. Việc của cả áo (tên, mở, lưu) nằm ở đầu màn. */
type Side = "shirt" | "motif" | "knit" | "person";
const TABS: [Side, string, string][] = [["shirt", "Kiểu áo", "shirt"], ["motif", "Hoa văn", "motif"], ["knit", "Cách dệt", "knit"], ["person", "Người mặc", "person"]];
type From = "ready" | "photo" | "drawn";
const FROMS: [From, string][] = [["ready", "Hình có sẵn"], ["photo", "Từ ảnh"], ["drawn", "Mẫu đã vẽ"]];

/** Hoa văn từ ảnh: báo khi quá nhỏ cho cỡ kim, và phóng tới cỡ đủ nét. */
function Fit({ it, m, set, onGrow }: { it: Item; m: VecMotif; set: PieceSet | null; onGrow: (scale: number) => void }) {
  const t = useT();
  const f = useMemo(() => { if (!set || m.kind !== "photo") return null; const { scale } = centers(it, m, it.piece, set); return { k: scale / it.scale, ...fitOf(m, scale, set) }; }, [it, m, set]);
  if (!f || !set) return null;
  if (f.ok) return <p className="a3-s">{f.specks ? t("Đủ nét cho {g}. Đã bỏ {n} đốm nhỏ, nét mảnh thêm cho đủ 2 mũi.", { g: set.gauge, n: f.specks }) : t("Đủ nét cho {g}.", { g: set.gauge })}</p>;
  const to = f.need ? f.need / f.k : 0;
  return <div className="block warn"><Icon n="alert" /><span style={{ flex: 1 }}>{to ? t("Quá nhỏ cho {g}: sai nét {e}%. Nên rộng từ {w} cm.", { g: set.gauge, e: Math.round(f.err * 100), w: vn((m.w * to).toFixed(0)) }) : t("Quá nhiều chi tiết cho {g}: sai nét {e}%. Chọn ảnh đơn giản hơn hoặc bớt màu.", { g: set.gauge, e: Math.round(f.err * 100) })}</span>{to > 0 && <button className="btn sm" onClick={() => onGrow(Math.ceil(to * 20) / 20)}>{t("Phóng lên")}</button>}</div>;
}
const spareYarn = (ground: string) => (ground === "#efe6d2" ? "#8e2430" : "#efe6d2"); // áo chưa có hoa văn thì hình minh họa mượn một màu
const show = (el: HTMLElement | null) => { el?.scrollIntoView({ block: "nearest" }); }; // hoa văn vừa chọn luôn nằm trong tầm mắt
const inHit = (g: Grid, p: Point3) => g.hits.findLast((h) => Math.abs(p.x - h.x) < h.w / 2 + .3 && Math.abs(p.y - h.y) < h.h / 2 + .3);

/** Lịch sử hoàn tác còn giữ khi sang Studio rồi về; `now` = áo lúc rời màn. */
let trail: { now: Garment; past: Garment[]; future: Garment[] } | null = null;
/** Lần kiểm gần nhất: rời màn rồi quay lại mà áo không đổi thì khỏi chèn mũi đỡ và kiểm lại từng mảnh. */
type Checked = { g: Garment; set: PieceSet; parts: Fabric[] };
let lastCheck: { of: Checked; G: GaugeInfo; t: TFn; memo: Map<string, Fabric> } | null = null;

export default function GarmentView() {
  const { t, lang } = useLang(), num = useCallback((n: number | string) => (lang === "vi" ? vn(n) : String(n)), [lang]);
  const app = useApp();
  const { setGarment, gauges, online } = app;
  const [seed] = useState(freshGarment), own = app.garment;
  const g = useMemo(() => own ?? (online ? fillPins(seed, gauges) : seed), [own, seed, online, gauges]);
  const [past, setPast] = useState<Garment[]>(() => (!trail ? [] : trail.now === g ? trail.past : [...trail.past, trail.now]));
  const [future, setFuture] = useState<Garment[]>(() => (trail?.now === g ? trail.future : []));
  useEffect(() => { trail = { now: g, past, future }; }, [g, past, future]);
  const [loaded, setLoaded] = useState<{ spec: GarmentSpec; set: PieceSet; other: PieceSet; size: string } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [want, setPiece] = useState<PartKey>("front");
  const list = partsOf(loaded?.set ?? null), part = list.includes(want) ? want : "front"; // bo dệt rời có thể vừa bỏ
  const piece: PieceKey = isPiece(part) ? part : part === "cuff" ? "sleeve" : "front"; // bo chỉ xem và chỉnh ở màn này, hoa văn mới đặt lên thân trước
  const [sel, setSel] = useState<string | null>(null);
  const [side, setSide] = useState<Side>("shirt");
  const sideBox = useRef<HTMLDivElement>(null);
  useRise(sideBox, side, ":scope > :not(.a3-tabs)");
  const [from, setFrom] = useState<From>("ready");
  const [heat, setHeat] = useState(false);
  const [bare, setBare] = useState(false);
  const [inside, setInside] = useState(false);
  const [tape, setTape] = useState<TapeId | null>(null);
  const [auto, setAuto] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const [settled, setSettled] = useState(false);
  const [touched, setTouched] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const [back] = useState(() => (lastCheck?.of.g === g && lastCheck.G === gauges[g.gauge] && lastCheck.t === t ? lastCheck : null));
  const [checked, setChecked] = useState<Checked | null>(back?.of ?? null);
  const [spot, setSpot] = useState<{ piece: PieceKey; r: number; c: number } | null>(null);
  const [exporting, setExporting] = useState(false);
  const [scene, setScene] = useState<GarmentScene | null>(null);
  const c3 = useRef<HTMLCanvasElement>(null), c2 = useRef<HTMLCanvasElement>(null), lens = useRef<HTMLCanvasElement>(null), lensIn = useRef<HTMLCanvasElement>(null);
  const pair = useRef<Record<GaugeId, HTMLCanvasElement | null>>({ "7G": null, "12G": null });

  /* ---------- áo và lịch sử ---------- */
  const keep = () => { setPast((p) => [...p.slice(-59), g]); setFuture([]); };
  const change = (fn: (a: Garment) => Garment, save = true) => { if (save) keep(); setGarment(fn(g)); };
  const edit = (id: string, d: Partial<Item>, save = true) => change((a) => ({ ...a, items: a.items.map((i) => (i.id === id ? { ...i, ...d } : i)) }), save);
  const step = useCallback((from: Garment[], setFrom: typeof setPast, setTo: typeof setPast) => {
    const a = from.at(-1);
    if (!a) return;
    setFrom(from.slice(0, -1)); setTo((l) => [...l, g]);
    setGarment(a.id === g.id ? { ...a, sid: g.sid, saved: g.saved, rev: g.rev, hash: g.hash, carriers: g.carriers, differs: g.differs } : a); // hoàn tác không làm mất chỗ đã lưu
  }, [g, setGarment]);
  const undo = useCallback(() => step(past, setPast, setFuture), [past, step]), redo = useCallback(() => step(future, setFuture, setPast), [future, step]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target as HTMLElement).tagName)) return;
      const k = e.key.toLowerCase();
      if (k !== "z" && k !== "y") return;
      e.preventDefault();
      if (k === "y" || e.shiftKey) redo(); else undo();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [undo, redo]);

  /* ---------- hình mảnh từ máy chủ ---------- */
  const { spec, fit, gauge, size, pins, seam, ribs } = g, neck = neckOf(g), cutAs = g.neck?.kind;
  useEffect(() => {
    if (online === false) return;
    let off = false;
    const load = async (ga: GaugeId) => { const s = await specOf({ spec, fit, seam, ribs, gauge: ga, neck: { kind: cutAs } }), i = s.sizes.indexOf(size); return { s, set: await loadSet(s, i < 0 ? 0 : i, pinned(gauges[ga], pins), neck.cm, neck.kind) }; };
    Promise.all([load(gauge), load(gauge === "7G" ? "12G" : "7G")])
      .then(([a, b]) => { if (!off) { setLoaded({ spec: a.s, set: a.set, other: b.set, size }); setErr(""); } })
      .catch((e) => { if (!off) setErr(errorText(e, t, t("Không tính được hình mảnh"))); });
    return () => { off = true; };
  }, [spec, fit, gauge, size, pins, seam, ribs, neck.cm, neck.kind, cutAs, gauges, online, t]);
  const set = loaded?.set ?? null, sizes = loaded?.spec.sizes ?? [...BODY_SIZES];
  const grids = useMemo(() => (set ? (Object.fromEntries(KEYS.map((k) => [k, compose(g, k, set)])) as Record<PieceKey, Grid>) : null), [g, set]);
  const cuts = useMemo(() => (set ? neckLoss(g, set) : []), [g, set]);
  const { sex, body: worn, person } = g, rev = app.bodyRev, body = useMemo(() => { void rev; return makeBody(sex, sizeOf({ sex, body: worn, person })); }, [sex, worn, person, rev]);
  const flats = useMemo(() => { // bốn mảnh như sẽ dệt; mũi trái, mũi sửa tay lấy từ lần kiểm gần nhất
    if (!set || !grids) return null;
    const { w: W, h: H } = set.collar, S = (k: PieceKey) => { const s = checked?.parts.find((f) => f.key === k)?.calc.S; return s?.length === grids[k].H && s[0].length === grids[k].W ? s : null; };
    return { ...(Object.fromEntries(KEYS.map((k) => [k, { ...grids[k], st: S(k), back: g.back }])) as Record<PieceKey, Grid & { st: number[][] | null; back?: BackStyle }>), collar: { W, H, hem: H, pal: [neck.color], g: new Uint8Array(W * H), hits: [] } };
  }, [grids, set, checked, neck.color, g.back]);
  const bands = useMemo(() => { // bo dệt rời, đủ phần chừa đường may như file
    const out: Partial<Record<Trim, Grid>> = {};
    for (const k of TRIMS) { const o = set?.bands?.[k]?.out; if (o) out[k] = { W: o.widest, H: o.total_rows, hem: o.total_rows, pal: [g.ground], g: new Uint8Array(o.widest * o.total_rows), hits: [] }; }
    return out;
  }, [set, g.ground]);

  /* ---------- luật dệt: chèn mũi đỡ, kiểm từng mảnh sau khi ngừng tay ---------- */
  const memo = useRef(back?.memo ?? new Map<string, Fabric>());
  useEffect(() => {
    if (!loaded || !grids || loaded.set.gauge !== g.gauge) return;
    let off = false;
    const G = gauges[g.gauge], { fl } = pinned(G, g.pins), { set, spec } = loaded;
    const run = async () => {
      const parts: Fabric[] = [], next = new Map<string, Fabric>();
      const once = async (sig: string, make: () => Fabric | null) => {
        let f = memo.current.get(sig) ?? null;
        if (!f) { await new Promise((r) => setTimeout(r)); if (off) return; f = make(); }
        if (f) { next.set(sig, f); parts.push(f); }
      };
      for (const k of KEYS) {
        const at = gridKey(grids[k].g, grids[k].W);
        await once([k, set.key, fl, at, grids[k].pal.join(), g.tuck, g.back, JSON.stringify(g.stitch?.[k]), t("Tay")].join("|"), () => ({ ...inspect(k, pieceDoc(g, k, spec, set, G, null, t), G, t), stray: strayHand(g, k, at) }));
      }
      await once(["collar", set.key, neckOf(g).color, neckOf(g).kind, t("Tay")].join("|"), () => { const d = collarDoc(g, set, G, t); return d && inspect("collar", d, G, t); });
      for (const k of TRIMS) if (set.bands?.[k]) await once([k, set.key, g.ground, t("Tay")].join("|"), () => { const d = trimDoc(g, k, set, G, t); return d && inspect(k, d, G, t); });
      if (off) return;
      memo.current = next;
      setChecked((c) => (c?.g === g && c.set === set && c.parts.length === parts.length && parts.every((p, i) => p === c.parts[i]) ? c : { g, set, parts }));
    };
    const tm = setTimeout(() => { run().catch((e) => { if (!off) setErr(errorText(e, t, t("Không kiểm được áo"))); }); }, 300);
    return () => { off = true; clearTimeout(tm); };
  }, [g, loaded, grids, gauges, t]);
  const fresh = !!checked && checked.g === g && checked.set === set;
  useEffect(() => { if (checked && fresh) lastCheck = { of: checked, G: gauges[g.gauge], t, memo: memo.current }; }, [checked, fresh, gauges, g.gauge, t]);
  /* Máy chủ đo tiếp trên đúng file sẽ xuất: giảm kim, bo, khe cổ chỉ thấy ở đó. */
  const plan = useMemo(() => (fresh && checked ? planOfGarment(g, checked.parts, gauges[g.gauge]) : null), [fresh, checked, g, gauges]);
  const server = useServerCheck(plan, online, 300), known = fresh && !server.checking;
  const merged = useMemo(() => checked && (server.out ? mergeParts(checked.parts, server.out, t, lang, oldWay()) : checked.parts), [checked, server.out, t, lang]);
  const goSpot = (k: PieceKey, r: number, c: number) => {
    if (!set) return;
    setPiece(k); setSpot({ piece: k, r, c }); setTouched(true); setHeat(false);
    scene?.focus({ piece: k, x: (c + .5) / set.npc, y: (r + .5) / set.rpc });
  };
  const clearSpot = useCallback(() => { setSpot(null); scene?.focus(null); }, [scene]);
  useEffect(() => { scene?.focus(null); }, [scene, grids]); // hoa văn đổi thì chỗ khoanh cũ không còn đúng
  const mark = spot && checked && fresh ? spot : null;

  /* ---------- kho ---------- */
  const saved = useMemo(() => isSaved(g), [g]);
  const { sid } = g;
  useEffect(() => {
    if (!sid || online !== true) return;
    void lockProject(sid).catch(() => null);
    return () => { void unlockProject(sid, { keepalive: true }); };
  }, [sid, online]);
  const shot = (w: number, h: number) => {
    if (scene) return scene.shot(w, h);
    const cv = document.createElement("canvas"), x = cv.getContext("2d")!, src = c2.current; // máy không có 3D: lấy hình mảnh phẳng
    cv.width = w; cv.height = h; x.fillStyle = "#f3f0ea"; x.fillRect(0, 0, w, h);
    if (src?.width) { const k = Math.min(w / src.width, h / src.height) * .94; x.drawImage(src, (w - src.width * k) / 2, (h - src.height * k) / 2, src.width * k, src.height * k); }
    return cv.toDataURL("image/png");
  };
  const save = async (asNew: boolean) => {
    if (!set || !loaded) return;
    setBusy(true); setErr("");
    try {
      await new Promise((r) => setTimeout(r, 30)); // cho nút kịp đổi trước khi tính đủ 5 mảnh
      let a = asNew ? copyGarment(g, g.name) : g;
      const put = (x: Garment) => saveGarment(x, set, loaded.spec, gauges[x.gauge], shot(320, 240), fresh && lang === "vi" ? checked!.parts : undefined);
      let done: Garment;
      try { done = await put(a); } catch (e) {
        if (!(e instanceof StaleError) || !window.confirm(t("Mẫu này đã được lưu ở nơi khác sau khi mở ở đây. Lưu bản đang mở thành một mẫu riêng? Bản kia giữ nguyên."))) throw e;
        a = copyGarment(g, t("{name} (bản riêng)", { name: g.name.slice(0, 100) }));
        done = await put(a);
      }
      setGarment(done);
      app.toast(t("Đã lưu “{name}” vào thư viện", { name: done.name }));
    } catch (e) { setErr(errorText(e, t, t("Không lưu được áo"))); }
    finally { setBusy(false); }
  };
  const replace = (a: Garment) => { keep(); setGarment(a); setSel(null); clearSpot(); };
  const renew = () => { if (saved || !app.garment || window.confirm(t("Áo đang vẽ chưa lưu vào thư viện. Bỏ và vẽ áo mới?"))) replace(freshGarment()); };
  const put = (m: VecMotif, o: Partial<Item>) => {
    const it = newItem(m.id, o);
    change((a) => ({ ...a, lib: { ...a.lib, [m.id]: m }, items: [...a.items, it] }));
    setSel(it.id); setSide("motif");
    if (it.mode === "one") setPiece(it.piece);
  };
  const take = ({ motif, piece: from, x, y }: Taken) => put(motif, from ? { piece: from, x, y } : { piece, scale: +Math.min(1, 34 / motif.w).toFixed(2) });
  const block = (b: MotifBlock) => { if (!set) return; const m = motifFromBlock(b, set); put(m, m.w > 12 ? { piece, grow: false } : { mode: "band", y: 4, gap: .5, grow: false }); };

  /* ---------- 3D ---------- */
  useEffect(() => {
    const cv = c3.current;
    if (!cv) return;
    let sc: GarmentScene | null = null, off = false;
    const ro = new ResizeObserver(() => sc?.redraw());
    import("@/lib/garment/scene").then(({ GarmentScene: S }) => {
      if (off) return;
      sc = new S(cv, setSettled);
      ro.observe(cv);
      setScene(sc);
    }).catch(() => { if (!off) setNo3d(true); });
    return () => { off = true; ro.disconnect(); sc?.dispose(); setScene(null); };
  }, []);
  useEffect(() => { if (scene && set) scene.dress(set, body); }, [scene, set, body]);
  useEffect(() => { if (scene && flats && set) scene.paint({ ...(Object.fromEntries(KEYS.map((k) => [k, wornGrid(flats[k], set, k)])) as Pick<typeof flats, PieceKey>), collar: { ...flats.collar, H: neck.kind === "turtle" ? flats.collar.H : Math.max(1, Math.round(flats.collar.H / 2)) } }, g.ground); }, [scene, flats, set, neck.kind, g.ground, body]);
  useEffect(() => { scene?.setInside(inside); }, [scene, inside]);
  useEffect(() => { scene?.setHeat(heat); }, [scene, heat, set, body]);
  useEffect(() => { scene?.setAuto(auto); }, [scene, auto]);
  useEffect(() => {
    const q = body.size, n = num;
    scene?.setBare(bare ? { neck: t("Chân cổ {n}", { n: n(q.neck) }), chest: t("Ngực {n}", { n: n(q.chest) }), waist: t("Eo {n}", { n: n(q.waist) }), hip: t("Mông {n}", { n: n(q.hip) }), shoulder: t("Rộng vai {n}", { n: n(q.shoulder) }), arm: t("Bắp tay {n}", { n: n(q.arm) }), sleeve: t("Dài tay {n}", { n: n(q.armLen) }) } : null, tape);
  }, [scene, bare, tape, body, t, num]);
  /** Khung quanh một hoa văn trên từng mảnh (tính bằng mũi); vòng lặp thì khung chạy hết chiều ngang. */
  const boxes = useCallback((id: string | null) => {
    const out: Partial<Record<PieceKey, Box>> = {}, it = g.items.find((i) => i.id === id);
    if (it && set && grids) for (const k of KEYS) {
      const { hits, W, H } = grids[k], h = hits.filter((q) => q.id === id);
      if (!h.length) continue;
      const lo = (f: (q: (typeof h)[number]) => number) => Math.min(...h.map(f)), hi = (f: (q: (typeof h)[number]) => number) => Math.max(...h.map(f)), one = it.mode === "one";
      out[k] = [one ? lo((q) => q.x - q.w / 2) * set.npc - 2 : -9, H - hi((q) => q.y + q.h / 2) * set.rpc - 2, one ? hi((q) => q.x + q.w / 2) * set.npc + 2 : W + 9, H - lo((q) => q.y - q.h / 2) * set.rpc + 2];
    }
    return out;
  }, [g.items, set, grids]);
  useEffect(() => { scene?.mark(boxes(sel)); }, [scene, boxes, sel]);
  useEffect(() => { // lăn chuột phải chặn cuộn trang nên không dùng onWheel của React
    const cv = c3.current;
    if (!cv || !scene) return;
    const h = (e: WheelEvent) => { e.preventDefault(); scene.zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0012), scene.heightAt(e.clientY)); };
    cv.addEventListener("wheel", h, { passive: false });
    return () => cv.removeEventListener("wheel", h);
  }, [scene]);

  /* ---------- kéo hoa văn, dùng chung cho 3D và mảnh phẳng ---------- */
  const drag = useRef<{ it: Item; from: Point3; ox: number; oy: number } | { x: number; y: number } | null>(null);
  type Ptr = React.PointerEvent<HTMLCanvasElement>;
  const onFlat = useRef(false);
  const tap = useRef<{ x: number; y: number } | null>(null);
  const flatPoint = (e: Ptr): Point3 | null => {
    const b = e.currentTarget.getBoundingClientRect();
    return set && isPiece(part) ? { piece, x: (((e.clientX - b.left) / b.width) * set.out[piece].widest) / set.npc, y: (((e.clientY - b.top) / b.height) * set.out[piece].total_rows) / set.rpc } : null;
  };
  /** Rê chuột lên hoa văn trên áo: đóng khung nó và nhắc là kéo được. */
  const hover = useRef<string | null>(null), hand = useRef<HTMLParagraphElement>(null);
  const hoverOn = (id: string | null, x = 0, y = 0) => {
    if (hover.current !== id) { hover.current = id; scene?.mark(boxes(id ?? sel)); }
    const el = hand.current, b = el?.parentElement?.getBoundingClientRect();
    if (!el || !b) return;
    el.hidden = !id;
    if (id) el.style.transform = `translate(${x - b.left + 16}px, ${y - b.top + 14}px)`;
  };
  /** Kéo hình từ bảng bên thả lên áo. */
  const dropAt = (e: React.DragEvent) => {
    if (!set || !e.dataTransfer.types.includes(DRAG)) return null;
    const p = scene?.pick(e.clientX, e.clientY) ?? null;
    if (p) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }
    return p;
  };
  const over = (e: React.DragEvent) => { const p = dropAt(e), H = p && grids![p.piece].H; if (p && set) scene?.mark({ [p.piece]: [(p.x - 3.5) * set.npc, H! - (p.y + 3.5) * set.rpc, (p.x + 3.5) * set.npc, H! - (p.y - 3.5) * set.rpc] }); else scene?.mark({}); };
  const drop = (e: React.DragEvent) => {
    const p = dropAt(e), src = e.dataTransfer.getData(DRAG);
    if (!p || !src || !set) return scene?.mark(boxes(sel));
    const it = newItem(src, { piece: p.piece }), q = ratios(set, p.piece, it.grow);
    if (src in GAP) Object.assign(it, { mode: "band", y: p.y - topOf(set, p.piece) - (p.piece === "sleeve" ? set.m.cap_height : set.m.armhole_depth) }); // zíc zắc, kẻ sọc luôn chạy vòng
    else Object.assign(it, { x: (p.x - wales(set.out[p.piece], set) / 2) / q.x, y: (p.y - topOf(set, p.piece)) / q.y });
    change((a) => ({ ...a, items: [...a.items, it] })); setSel(it.id); setPiece(p.piece); setTouched(true);
  };
  const down = (e: Ptr, p: Point3 | null) => {
    hoverOn(null); onFlat.current = e.currentTarget === c2.current;
    tap.current = { x: e.clientX, y: e.clientY }; setTouched(true); setAuto(false); if (spot) clearSpot();
    e.currentTarget.setPointerCapture(e.pointerId);
    const h = p && grids ? inHit(grids[p.piece], p) : undefined, it = h && g.items.find((i) => i.id === h.id);
    if (!p || !it || !set) { drag.current = { x: e.clientX, y: e.clientY }; return; }
    const c = centers(it, motifOf(g, it.src)!, p.piece, set).at[0];
    drag.current = { it, from: p, ox: p.x - c[0], oy: p.y - c[1] };
    keep(); setSel(it.id); setSide("motif"); setPiece(p.piece);
    e.currentTarget.style.cursor = "grabbing";
  };
  const move = (e: Ptr, p: Point3 | null, spin?: (dx: number, dy: number) => void) => {
    const d = drag.current;
    if (!d) {
      const h = p && grids ? inHit(grids[p.piece], p) : undefined;
      e.currentTarget.style.cursor = h ? "move" : "grab";
      if (e.currentTarget === c3.current) hoverOn(h?.id ?? null, e.clientX, e.clientY);
      return;
    }
    if (!("it" in d)) { if (spin) { spin(e.clientX - d.x, e.clientY - d.y); if (view !== null) setView(null); } drag.current = { x: e.clientX, y: e.clientY }; return; }
    if (!p || !set) return;
    if (d.it.mode === "band") { if (p.piece === d.from.piece) edit(d.it.id, { y: d.it.y + p.y - d.from.y }, false); return; }
    const q = ratios(set, p.piece, d.it.grow);
    edit(d.it.id, { piece: p.piece, x: (p.x - d.ox - wales(set.out[p.piece], set) / 2) / q.x, y: (p.y - d.oy - topOf(set, p.piece)) / q.y }, false);
    if (p.piece !== piece) setPiece(p.piece);
  };
  const up = (e: Ptr) => {
    const d = drag.current, p = tap.current;
    drag.current = null; tap.current = null; onFlat.current = false; e.currentTarget.style.cursor = "grab";
    if (e.currentTarget !== c3.current || !d || "it" in d || !p || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 4) return;
    const k = scene?.over(e.clientX, e.clientY); // bấm vào áo mà không kéo: chọn mảnh đó
    setSel(null);
    if (k === "collar") { setPiece(k); setSide("shirt"); } else if (k) setPiece(k);
  };
  const nudge = (e: React.KeyboardEvent) => {
    const k = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Record<string, number[]>)[e.key], it = g.items.find((i) => i.id === sel);
    if (!k || !it || !set) return;
    e.preventDefault();
    edit(it.id, { x: it.mode === "one" ? it.x + k[0] / set.npc : it.x, y: it.y + k[1] / set.rpc });
  };

  /** Chọn một mảnh: áo xoay tới mảnh đó, bảng bên mở đúng chỗ chỉnh. */
  const pickPart = (k: PartKey) => {
    setPiece(k); setTouched(true); setAuto(false); setBare(false); setView(null); if (spot) clearSpot();
    scene?.show(k === "hem" ? "front" : k === "cuff" ? "sleeve" : k);
    if (!isPiece(k)) { setSide("shirt"); setSel(null); } else if (part === "collar") { scene?.home(); scene?.show(k); }
  };
  const pickRib = (trim: Trim, way: RibWay) => {
    change((a) => { const ribs = { ...a.ribs, [trim]: way === ownRib(a.spec, trim) ? undefined : way }; return { ...a, ribs: ribs.hem || ribs.cuff ? ribs : undefined }; });
    setBare(false); setInside(false); if (way !== "none") scene?.show(TRIM_ON[trim]);
  };

  /** Đổi kiểu dệt: lộn áo và lại gần hoa văn để thấy ngay chỗ khác. */
  const pickBack = (b: BackStyle) => {
    change((a) => ({ ...a, back: b === "float" ? undefined : b }));
    const hits = grids?.front.hits ?? [], h = hits.find((q) => q.id === sel) ?? hits[0];
    setBare(false); setHeat(false); setAuto(false); setView(null); setTouched(true); setInside(true);
    if (h) scene?.near(h.y);
  };
  const pickNeck = (kind: NeckKind) => {
    change((a) => ({ ...a, neck: { ...a.neck, cm: undefined, kind: kind === ownNeck(a.spec) ? undefined : kind } }));
    pickPart("collar"); setInside(false);
  };

  /** Dời hình bị cổ cắt xuống dưới cổ, xoay áo về thân có hình đó. */
  const fixNeck = () => { if (!set || !cuts.length) return; change((a) => dropBelowNeck(a, set)); pickPart(cuts[0].piece); };

  /* ---------- mảnh phẳng, ô soi mũi, so hai cỡ kim ---------- */
  useEffect(() => {
    const cv = c2.current, gr = part === "hem" || part === "cuff" ? bands[part] : flats?.[part];
    if (!cv || !gr || !set) return;
    const hit = gr.hits.find((h) => h.id === sel), hw = 1 / set.npc, hh = 1 / set.rpc;
    const draw = () => {
    const cell: [number, number] = set.npc < 3.5 ? [10, 7] : [6, 4];
    paintStitches(cv, gr, ...cell, { fill: -1 });
    const x = cv.getContext("2d")!, kx = cell[0], ky = cell[1];
    if (hit) {
      const b = [((hit.x - hit.w / 2) / hw - 1) * kx, ((hit.y - hit.h / 2) / hh - 1) * ky, (hit.w / hw + 2) * kx, (hit.h / hh + 2) * ky] as const;
      x.lineWidth = 6; x.strokeStyle = "#fff"; x.strokeRect(...b); x.setLineDash([18, 12]); x.strokeStyle = "#2159c9"; x.strokeRect(...b); x.setLineDash([]);
    }
    if (part === "front" || part === "back") for (const [w, dash, c] of [[7, [], "#fff"], [5, [16, 12], "#14213a"]] as [number, number[], string][]) {
      x.lineWidth = w; x.setLineDash(dash); x.strokeStyle = c;
      for (const s of [1, 2]) { x.beginPath(); set.out[piece].neck_line.forEach((n, i) => x[i ? "lineTo" : "moveTo"](n[s] * kx, (gr.H - n[0]) * ky)); x.stroke(); }
      { const [r, a, b] = set.out[piece].neck_line[0]; x.beginPath(); x.moveTo(a * kx, (gr.H - r) * ky); x.lineTo(b * kx, (gr.H - r) * ky); x.stroke(); }
      x.setLineDash([]);
    }
    if (mark?.piece === part) { x.lineWidth = 12; for (const [c, w] of [["#fff", 14], ["#2159c9", 7]] as [string, number][]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); x.arc((mark.c + .5) * kx, (mark.r + .5) * ky, 34, 0, 7); x.stroke(); } }
    };
    const zoomIn = () => { // ô soi mũi
    const L = lens.current, I = lensIn.current;
    if (L) {
      const z: [number, number] = set.npc < 3.5 ? [26, 18] : [20, 14], cols = Math.ceil((L.clientWidth || 360) / z[0]), rows = Math.ceil(168 / z[1]);
      const at = mark?.piece === part ? mark : null, r0 = at ? at.r - (rows >> 1) : Math.round((hit ? hit.y / hh : gr.H / 2) - rows / 2), c0 = at ? at.c - (cols >> 1) : Math.round((hit ? hit.x / hw : gr.W / 2) - cols / 2);
      paintStitches(L, gr, ...z, { r0, c0, rows, cols });
      if (I) paintBack(I, gr, ...z, { r0, c0, rows, cols });
      const y = L.getContext("2d")!, S = fresh ? checked?.parts.find((f) => f.key === part)?.calc.S : null;
      if (S) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const v = S[r + r0]?.[c + c0]; if (v === 11 || v === 12) { y.beginPath(); y.arc((c + .5) * z[0], (r + .5) * z[1], z[1] * .3, 0, 7); y.fillStyle = "#fff"; y.fill(); y.lineWidth = 2; y.strokeStyle = "#14213a"; y.stroke(); } }
      if (at) { y.lineWidth = 3; y.strokeStyle = "#2159c9"; y.strokeRect((at.c - c0) * z[0] - 3, (at.r - r0) * z[1] - 3, z[0] + 6, z[1] + 6); }
    }
    };
    if (onFlat.current) { draw(); zoomIn(); return; } // đang kéo trên mảnh phẳng thì vẽ ngay; kéo trên áo thì đợi ngừng tay để áo chạy mượt
    let tm = setTimeout(() => { draw(); tm = setTimeout(zoomIn, 20); }, 130); // hai hình, hai khung hình
    return () => clearTimeout(tm);
  }, [flats, bands, part, piece, sel, set, mark, checked, fresh]);
  const cmp = g.items.find((i) => i.id === sel) ?? g.items[0] ?? null;
  const cmpErr = useMemo(() => {
    if (!loaded || !cmp) return null;
    const m = motifOf(g, cmp.src);
    if (!m) return null;
    return Object.fromEntries([loaded.set, loaded.other].map((s) => { const { scale } = centers(cmp, m, cmp.piece, s), c = cellsAt(m, scale, s.npc, s.rpc, s.min); return [s.gauge, { w: c.cells[0].length, err: Math.round(c.err * 100) }]; })) as Record<GaugeId, { w: number; err: number }>;
  }, [loaded, cmp, g]);
  useEffect(() => {
    if (!loaded || !cmp) return;
    const tm = setTimeout(() => { for (const s of [loaded.set, loaded.other]) {
      const cv = pair.current[s.gauge], key = cmp.mode === "band" ? KEYS.find((k) => !cmp.off?.includes(k))! : cmp.piece;
      if (!cv || !key) continue;
      const gr = compose(g, key, s), h = gr.hits.find((q) => q.id === cmp.id);
      if (!h) continue;
      const side2 = Math.max(h.w, h.h) + 1.6, cols = Math.round(side2 * s.npc), rows = Math.round(side2 * s.rpc), z = Math.max(3, Math.round(420 / cols));
      paintStitches(cv, gr, z, Math.max(2, Math.round((z * s.npc) / s.rpc)), { r0: Math.round(h.y * s.rpc - rows / 2), c0: Math.round(h.x * s.npc - cols / 2), rows, cols });
    } }, 220);
    return () => clearTimeout(tm);
  }, [loaded, cmp, g]);
  const sums = useMemo(() => {
    if (!grids) return null;
    return { colors: Math.max(...KEYS.map((k) => floats(grids[k], gauges[g.gauge].fl).colors)) };
  }, [grids, gauges, g.gauge]);

  /* ---------- qua lại với Studio ---------- */
  const sent = part === "hem" || part === "cuff" ? piece : part; // bo rời áo tự tính, chỉ sửa thân, tay, bo cổ
  const linked = app.doc?.P.garment?.id === g.id && keyOf(app.doc.P) ? app.doc : null;
  // Sau khi tải lại trang thì so lưới, để không báo nhầm mẫu chưa hề sửa
  const pending = useMemo(() => {
    if (!linked || isSynced(linked) || !set || linked.P.gauge !== set.gauge || linked.P.shape?.sizes[linked.P.shape.size] !== g.size) return !!linked && !isSynced(linked);
    const key = keyOf(linked.P)!, gr = grids![key], m = computeGrid(linked.P, linked.set, linked.edits, linked.sedits).m, kept = g.stitch?.[key];
    return gr.W !== linked.P.W || gr.H !== linked.P.H || m.some((row, r) => row.some((v, c) => v >= 0 && r < gr.H - gr.hem && linked.P.pal[v].toLowerCase() !== gr.pal[gr.g[r * gr.W + c]]))
      || handKey(linked.sedits) !== handKey(kept?.key === gridKey(gr.g, gr.W) ? kept.sedits : []);
  }, [linked, set, grids, g.size, g.stitch]);
  const toStudio = async () => {
    if (app.dirty && app.doc && !isSynced(app.doc) && !window.confirm(t("Mẫu đang mở ở Studio có thay đổi chưa lưu. Bỏ thay đổi và mở mảnh này?"))) return;
    const hem = app.doc ? hemOnly(app.doc) : 0;
    if (hem && !window.confirm(t("Mẫu đang mở ở Studio có {n} mũi hoa văn ở bo gấu mà áo 3D không giữ. Mở lại từ áo thì mất phần đó. Vẫn mở?", { n: hem }))) return;
    setBusy(true);
    try {
      const prev = app.doc, d = await openWorn(g, sent, gauges, prev, true, t, (m) => window.confirm(m));
      if (d.row && d.row.id !== prev?.serverId && !(await claimProject(d.row.id, t))) return;
      if (!app.garment) setGarment(g);
      app.setDoc(d.doc); app.setDirty(d.dirty); app.setSavedAt(null);
      const note = say(d.note, strayNote(d.stray, t));
      if (note) app.toast(note);
      go("studio");
    } catch (e) { setErr(errorText(e, t, t("Không tính được hình mảnh"))); }
    finally { setBusy(false); }
  };
  const pull = async () => {
    if (!linked) return;
    const G = gauges[linked.P.gauge], ask = densityAsk(linked, g, G, t);
    if (ask && !window.confirm(ask)) return;
    setBusy(true);
    try {
      const res = await sendPiece(linked, g, G, t), note = sentNote(res, t);
      keep(); setGarment(res.garment); setPiece(res.key); app.updateDoc(res.doc, app.dirty);
      if (note) app.toast(note);
    } catch (e) { setErr(errorText(e, t, t("Không đưa được mảnh lên áo"))); }
    finally { setBusy(false); }
  };
  const addPhoto = (m: VecMotif, ground: string) => {
    const old = g.items.find((i) => i.mode === "one" && g.lib[i.src]?.kind === "photo"), it = newItem(m.id, { scale: +Math.min(1, 34 / m.w).toFixed(2), ...(old ? { piece: old.piece, x: old.x, y: old.y } : {}) });
    change((a) => ({ ...a, ground, lib: { ...a.lib, [m.id]: m }, items: old ? a.items.map((i) => (i === old ? it : i)) : [...a.items, it] }));
    setSel(it.id); setPiece(it.piece);
  };
  const addLib = (src: string) => {
    const m = motifOf(g, src), it = newItem(src, { mode: "band", y: m && set ? freeBand(g, m, 1, set) : 4 });
    change((a) => ({ ...a, items: [...a.items, it] }));
    setSel(it.id);
  };

  /* ---------- mật độ của áo khác hồ sơ máy hiện tại ---------- */
  const now = gauges[g.gauge], older = online && set?.gauge === g.gauge ? pinDiff({ ...pinned(now, g.pins), ...set.own }, now, t) : null;
  const renumber = () => change((a) => ({ ...a, pins: pinsOf(gauges), spec: a.spec && { ...a.spec, parts: noDensity(a.spec.parts) } }));
  const dropStray = (k: PieceKey) => change((a) => ({ ...a, stitch: { ...a.stitch, [k]: undefined } }));

  const out = part === "collar" ? set?.collar.out : isPiece(part) ? set?.out[part] : set?.bands?.[part]?.out, b = body.size, ease = set ? set.m.chest_width * 2 - b.chest : 0, sum = tally(merged);
  const tool = (icon: string, label: string, act: () => void, on?: boolean) => <button type="button" data-tip={label} aria-label={label} aria-pressed={on} disabled={!scene} onClick={act}><Icon n={icon} /></button>;
  const picked = g.items.find((i) => i.id === sel && motifOf(g, i.src)) ?? null;
  const shift = (x: number, y: number) => edit(picked!.id, { x: picked!.x + x, y: picked!.y + y });
  /** Cởi áo và chỉ chỗ đo trên người; `on` = false thì mặc lại. */
  const showTape = (id: TapeId | null, on: boolean) => { setHeat(false); setInside(false); setAuto(false); setBare(on); setTape(on ? id : null); if (on && !bare) scene?.home(); };
  const seg = <K extends string>(label: string, list: [K, string][], cur: K, pick: (k: K) => void) => (
    <div className="seg" role="group" aria-label={label}>{list.map(([k, n]) => <button key={k} type="button" aria-pressed={cur === k} onClick={() => pick(k)}>{n}</button>)}</div>
  );

  return (
    <section className="view a3">
      <div className="ph">
        <div className="ao-head"><h1 tabIndex={-1}>{t("Áo 3D")}</h1><AoWay way="detail" onPick={() => go("ao-3d/nhanh")} />
          <GarmentMenu g={g} online={online} gauges={gauges} saved={saved} busy={busy || !set} onName={(name) => change((a) => ({ ...a, name }), false)} onSaveAs={() => save(true)} onNew={renew} onOpen={replace} onNote={app.toast} /></div>
        <div className="ph-act">
          <button className="btn" disabled={!past.length} onClick={undo} aria-label={t("Hoàn tác")} title={t("Hoàn tác")}><Icon n="undo" /></button>
          <button className="btn" disabled={!future.length} onClick={redo} aria-label={t("Làm lại")} title={t("Làm lại")}><Icon n="redo" /></button>
          <button className="btn" disabled={!set || busy} onClick={toStudio}><Icon n="pen" />{t("Sửa {p} ở Studio", { p: t(partName(sent)).toLowerCase() })}</button>
          <button className="btn" disabled={!set || busy || (saved && !g.differs) || online !== true} title={g.name} onClick={() => save(false)}><Icon n="save" />{saved && !g.differs ? t("Đã lưu") : t("Lưu")}</button>
          <button className="btn primary" disabled={!fresh || busy} onClick={() => setExporting(true)}><Icon n="down" />{t("Xuất cả áo")}</button>
        </div>
      </div>
      {online === false && !set && <div className="block warn" role="status"><Icon n="alert" /><span>{t("Cần máy chủ KnitAI để tính hình mảnh của áo.")}</span></div>}
      {err && <div className="block err" role="alert"><Icon n="alert" /><span>{err}</span></div>}
      {linked && pending && <div className="block info" role="status"><Icon n="info" /><span style={{ flex: 1 }}>{t("“{n}” đang mở ở Studio có thể đã sửa mà chưa đưa lên áo.", { n: linked.P.name })}</span><button className="btn sm" disabled={busy} onClick={pull}>{t("Đưa lên áo")}</button></div>}

      {older && <div className="block info" role="status"><Icon n="info" /><span style={{ flex: 1 }}>{t("Mẫu này tính theo {own}. Hồ sơ máy hiện tại: {now}. Lưới giữ nguyên tới khi bấm tính lại.", older)}</span><button className="btn sm" disabled={busy} onClick={renumber}>{t("Tính lại theo số hiện tại")}</button></div>}

      {exporting && set && loaded && checked && <ExportGarment g={g} set={set} spec={loaded.spec} parts={checked.parts} merged={merged ?? checked.parts} plan={plan} server={server} shot={shot} onSaved={setGarment} onClose={() => setExporting(false)} />}

      <div className="a3-grid">
        <div className="a3-stage" onDragOver={over} onDragLeave={() => scene?.mark(boxes(sel))} onDrop={drop}>
          <canvas ref={c3} tabIndex={0} aria-label={t("Áo 3D. Kéo hoa văn để dời, kéo chỗ khác để xoay")}
            onPointerDown={(e) => down(e, scene?.pick(e.clientX, e.clientY) ?? null)} onPointerUp={up} onPointerCancel={up} onPointerLeave={() => hoverOn(null)}
            onPointerMove={(e) => move(e, drag.current && !("it" in drag.current) ? null : scene?.pick(e.clientX, e.clientY) ?? null, (dx, dy) => scene?.spin(-dx * .45, dy * .3))}
            onKeyDown={(e) => { const k = ({ ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] } as Record<string, number[]>)[e.key]; if (k) { e.preventDefault(); scene?.spin(k[0], k[1], true); } }} />
          {no3d ? <p className="a3-wait">{t("Máy này không mở được hình 3D. Mảnh phẳng bên dưới vẫn dùng được.")}</p> : !settled && <p className="a3-wait" role="status">{t("Đang may áo…")}</p>}
          <div className="a3-views seg" role="group" aria-label={t("Góc nhìn")}>
            {VIEWS.map(([a, n]) => <button key={a} type="button" aria-pressed={view === a} onClick={() => { setAuto(false); setView(a); scene?.turn(a); }}>{t(n)}</button>)}
          </div>
          <div className="a3-tools" role="toolbar" aria-orientation="vertical" aria-label={t("Công cụ xem")}>
            {tool("plus", t("Phóng to"), () => scene?.zoom(.8))}
            {tool("minus", t("Thu nhỏ"), () => scene?.zoom(1.25))}
            {tool("frame", t("Về góc nhìn đầu"), () => { setAuto(false); setView(null); scene?.home(); })}
            <hr />
            {tool("turntable", t("Tự xoay"), () => { setView(null); setAuto(!auto); }, auto)}
            {tool("inside", t("Xem mặt trong"), () => { setBare(false); setHeat(false); setInside(!inside); }, inside)}
            {tool("stretch", t("Độ căng của vải"), () => { setBare(false); setInside(false); setHeat(!heat); }, heat)}
            {tool("person", t("Xem số đo người mặc"), () => { setHeat(false); setInside(false); setTape(null); setBare(!bare); if (!bare) { setSide("person"); scene?.home(); } }, bare)}
          </div>
          {heat ? <div className="a3-scale"><i /><span>{t("vừa")}</span><span>{t("giãn 15%")}</span><span>{t("từ 30%")}</span></div> : !touched && !bare && !picked && settled && <p className="a3-hint">{t("Kéo hoa văn để dời. Kéo chỗ khác để xoay. Lăn chuột để phóng.")}</p>}
          {inside && !bare && !heat && <button type="button" className="btn a3-inside" onClick={() => setInside(false)}><Icon n="inside" />{t("Đang xem mặt trong. Về mặt ngoài")}</button>}
          <p ref={hand} className="a3-hand" hidden>{t("Kéo để dời")}</p>
          {picked && set && !bare && <div className="a3-bar" role="toolbar" aria-label={t("Chỉnh hoa văn đang chọn")}>
            <MotifIcon m={motifOf(g, picked.src)!} colors={picked.colors} ground={g.ground} />
            {picked.mode === "one" && tool("aleft", t("Sang trái"), () => shift(-1, 0))}
            {picked.mode === "one" && tool("aright", t("Sang phải"), () => shift(1, 0))}
            {tool("aup", t("Lên"), () => shift(0, -1))}
            {tool("adown", t("Xuống"), () => shift(0, 1))}
            <hr />
            {tool("minus", t("Nhỏ hơn"), () => edit(picked.id, { scale: +Math.max(.35, picked.scale - .1).toFixed(2) }))}
            {tool("plus", t("To hơn"), () => edit(picked.id, { scale: +Math.min(Math.max(1.8, picked.scale), picked.scale + .1).toFixed(2) }))}
            <hr />
            {tool("trash", t("Bỏ hình này"), () => change((a) => ({ ...a, items: a.items.filter((i) => i.id !== picked.id) })))}
            {tool("check", t("Xong"), () => setSel(null))}
          </div>}
          <div className="a3-picks seg" role="group" aria-label={t("Chọn mảnh")}>
            {list.map((k) => <button key={k} type="button" aria-pressed={part === k} onClick={() => pickPart(k)}>{t(partName(k))}</button>)}
          </div>
        </div>

        <div className="panel a3-side" ref={sideBox}>
          <div className="a3-tabs" role="tablist" aria-label={t("Bảng chỉnh")}>{TABS.map(([k, n, icon]) => <button key={k} type="button" role="tab" aria-selected={side === k} onClick={() => setSide(k)}><Icon n={icon} />{t(n)}
            {k === "knit" && known && sum.bad + sum.look > 0 && <em className={sum.bad ? "err" : "warn"} aria-label={sum.bad ? t("{n} mục Đỏ", { n: sum.bad }) : t("{n} mục Vàng", { n: sum.look })}>{sum.bad || sum.look}</em>}</button>)}</div>
          {side === "shirt" && <>
            <div className="a3-f"><b>{t("Bộ phối màu")}</b><PalettePicker g={g} onPick={(p) => change((a) => applyPalette(a, p))} /></div>
            <div className="a3-f"><b>{t("Màu áo")}</b><Yarns label={t("Màu áo")} value={g.ground} onPick={(ground) => change((a) => ({ ...a, ground }))} /></div>
            <div className="a3-f"><b>{t("Kiểu cổ")} <InfoTip text={t("Bo cổ dệt rời, bo 1×1, rồi may vào cổ. Độ sâu cổ và cỡ bo là số tạm, chờ xưởng.")} /></b><NeckPicker value={neck.kind} onPick={pickNeck} />
              {cuts.length > 0 && <div className="block warn" role="status"><Icon n="alert" /><span style={{ flex: 1 }}>{neckText(cuts, t)}</span>{cuts.some((c) => c.down) && <button type="button" className="btn sm" onClick={fixNeck}>{t("Dời xuống")}</button>}</div>}</div>
            <div className="a3-f"><b>{t("Cao cổ")}</b>{seg(t("Cao cổ"), neckStyle(neck.kind).cms.map((cm) => [String(cm), `${num(cm)} cm`]), String(neck.cm), (v) => { change((a) => ({ ...a, neck: { ...a.neck, cm: Number(v) } })); setPiece("collar"); })}</div>
            <div className="a3-f"><b>{t("Màu bo cổ")}</b><Yarns label={t("Màu bo cổ")} value={neck.color} onPick={(c) => { change((a) => ({ ...a, neck: { ...a.neck, color: c === a.ground ? undefined : c } })); setPiece("collar"); }} /></div>
            {TRIMS.map((k) => <div className="a3-f" key={k}><b>{t(TRIM_NAME[k])}{k === "hem" && <> <InfoTip text={t(RIB_TIP)} /></>}</b>{seg(t(TRIM_NAME[k]), RIB_WAYS.map(([w, n]) => [w, t(n)]), ribOf(g, k), (w) => pickRib(k, w))}</div>)}
            <div className="a3-f"><b>{t("Size áo")} <InfoTip text={size === FIT_SIZE && fit ? t("Mảnh dệt tính từ số đo người cộng độ rộng. Phần cộng ở vai, tay là số tạm, chờ xưởng.") : g.spec ? t("Số đo áo lấy từ mẫu ở Studio.") : t("Số đo áo và mật độ là số tạm, chờ xưởng đo.")} /></b>{seg(t("Size áo"), sizes.map((s) => [s, t(s)]), g.size, (s) => change((a) => ({ ...a, size: s })))}
              {set && <dl className="a3-dl">
                <div><dt>{t("Vòng ngực áo / người")}</dt><dd>{num((set.m.chest_width * 2).toFixed(0))} / {num(b.chest)} cm</dd></div>
                <div><dt>{t("Độ rộng")}</dt><dd className={ease < 2 ? "w" : "o"}>{ease < 0 ? t("chật, vải phải giãn") : ease < 2 ? t("ôm sát") : t("dư {n} cm", { n: ease.toFixed(0) })}</dd></div>
              </dl>}</div>
            {set?.notes.map((n, i) => <div key={i} className="block warn"><Icon n="alert" /><span>{checkText(n, t)}</span></div>)}
          </>}
          {side === "motif" && <>
            <div><b className="a3-h">{t("Đang có trên áo")}</b>
              {!g.items.length && <p className="a3-s">{t("Chưa có hoa văn nào. Bấm hoặc kéo một hình bên dưới lên áo.")}</p>}
              {g.items.map((it) => {
                const m = motifOf(g, it.src);
                if (!m) return null;
                return (
                  <div className="a3-item" key={it.id} ref={it.id === sel ? show : undefined}>
                    <header>
                      <MotifIcon m={m} colors={it.colors} ground={g.ground} />
                      <b>{t(m.name)}</b>
                      <button className="btn sm" aria-expanded={it.id === sel} onClick={() => { if (it.id === sel) return setSel(null); setSel(it.id); if (it.mode === "one") setPiece(it.piece); }}>{it.id === sel ? t("Xong") : t("Sửa")}</button>
                      <button className="btn sm a3-del" aria-label={t("Bỏ {n}", { n: t(m.name) })} title={t("Bỏ {n}", { n: t(m.name) })} onClick={() => change((a) => ({ ...a, items: a.items.filter((i) => i.id !== it.id) }))}><Icon n="trash" /></button>
                    </header>
                    {it.id === sel && <>
                      <Fit it={it} m={m} set={set} onGrow={(scale) => edit(it.id, { scale })} />
                      <label className="a3-f"><b>{t("Cỡ {n} cm", { n: num((m.w * it.scale).toFixed(1)) })}</b>
                        <input type="range" min={.35} max={Math.max(1.8, it.scale)} step={.05} value={it.scale} onPointerDown={keep} onKeyDown={(e) => { if (e.key.startsWith("Arrow")) keep(); }} onChange={(e) => edit(it.id, { scale: Number(e.target.value) }, false)} /></label>
                      {!it.inst && <div className="a3-f"><b>{t("Cách đặt")}</b>{seg(t("Cách đặt"), [["one", t("Một hình")], ["band", t("Lặp vòng quanh")]], it.mode, (mode) => { if (mode !== it.mode) edit(it.id, { mode, y: mode === "band" ? 4 : 25, x: 0, piece: mode === "one" ? piece : it.piece, off: undefined }); })}</div>}
                      {it.mode === "one" && <label className="a3-ck"><input type="checkbox" checked={it.grow} onChange={(e) => edit(it.id, { grow: e.target.checked })} />{t("Phóng theo áo khi đổi size")}</label>}
                      {!!it.off?.length && <p className="a3-s">{t("Đã tách khỏi vòng ở: {l}", { l: it.off.map((k) => t(PIECE_NAME[k])).join(", ") })}</p>}
                      {m.layers.map((l, k) => <Yarns key={k} label={t("Màu sợi {n}", { n: k + 1 })} value={(it.colors[k] ?? l.color) || g.ground} onPick={(c) => edit(it.id, { colors: m.layers.map((q, j) => (j === k ? c : it.colors[j] ?? q.color)) })} />)}
                    </>}
                  </div>
                );
              })}
            </div>
          </>}
          <div className="a3-add" hidden={side !== "motif"}>
            <b className="a3-h">{t("Thêm hoa văn")}</b>
            {seg(t("Lấy hình từ đâu"), FROMS.map(([k, n]) => [k, t(n)]), from, setFrom)}
            <div hidden={from !== "photo"}><PhotoPanel onRead={addPhoto} /></div>
            {side === "motif" && from !== "photo" && <KhoPanel key={from} src={from === "ready" ? "motif" : "app"} g={g} online={online} gauges={gauges} saved={saved} onAdd={addLib} onTake={take} onBlock={block} />}
          </div>
          {side === "knit" && <>
            <div className="a3-f"><b>{t("Cỡ kim")}</b>{seg(t("Cỡ kim"), GAUGES.map((x) => [x, x]), g.gauge, (x) => change((a) => ({ ...a, gauge: x })))}</div>
            <SeamBox value={seam} busy={!set} onApply={(s) => change((a) => ({ ...a, seam: s }))} />
            <BackPicker value={g.back ?? "float"} ground={g.ground} yarn={grids?.front.pal.find((c, i) => i > 0 && c !== g.ground) ?? spareYarn(g.ground)} colors={sums?.colors ?? 0} onPick={pickBack} />
            {set && <CheckPanel parts={merged} fresh={known} unknown={!server.out} tuck={g.tuck !== false} onTuck={(on) => change((a) => ({ ...a, tuck: on }))} onGo={goSpot} onDrop={dropStray} onNeck={fixNeck}>
              {sums && <dl className="a3-dl"><div><dt>{t("Màu nhiều nhất trong một hàng")}</dt><dd className={sums.colors > gauges[g.gauge].colorsDefault ? "w" : undefined}>{sums.colors}</dd></div></dl>}
            </CheckPanel>}
          </>}
          {side === "person" && <PersonPanel g={g} b={b} bare={bare} tape={tape} sizes={sizes} ease={set ? ease : null} notes={set?.notes ?? []} change={change} onTape={showTape} />}
        </div>

        <div className="panel a3-flat">
          <div>
            <h2>{t("Mảnh dệt phẳng")}</h2>
            {seg(t("Chọn mảnh dệt"), list.map((k) => [k, t(partName(k))]), part, pickPart)}
            <p className="a3-s">{out && set ? t("{w} kim × {h} hàng, {a} × {b} cm", { w: out.widest, h: out.total_rows, a: (out.widest / set.npc).toFixed(0), b: (out.total_rows / set.rpc).toFixed(0) }) : ""}{TWICE.includes(part) ? ". " + t("Dệt 2 chiếc.") : ""}</p>
            <div className="a3-fw"><canvas ref={c2} tabIndex={0} aria-label={t("Mảnh dệt phẳng, kéo hoa văn hoặc bấm phím mũi tên để dời")} style={out && set ? { aspectRatio: `${out.widest / set.npc} / ${out.total_rows / set.rpc}` } : undefined} onPointerDown={(e) => down(e, flatPoint(e))} onPointerMove={(e) => move(e, flatPoint(e))} onPointerUp={up} onPointerCancel={up} onKeyDown={nudge} /></div>
          </div>
          <div>
            <h2>{t("Soi từng mũi")}</h2>
            <div className="a3-faces">
              <div><canvas ref={lens} className="a3-lens" aria-label={t("Phóng to từng mũi")} /><p className="a3-s">{t("Mặt ngoài")}</p></div>
              <div><canvas ref={lensIn} className="a3-lens" aria-label={t("Phóng to mặt trong")} /><p className="a3-s">{t("Mặt trong")}</p></div>
            </div>
            {cmp && <><h2>{t("Cùng hoa văn, hai cỡ kim")}</h2>
              <div className="a3-pair">
                {GAUGES.map((x) => <div key={x}><canvas ref={(el) => { pair.current[x] = el; }} className="a3-lens" aria-label={t("Hoa văn ở {g}", { g: x })} />
                  <p className="a3-s">{cmpErr ? <><b>{x}</b>: {t("rộng {w} mũi, sai nét {e}%", { w: cmpErr[x].w, e: cmpErr[x].err })}</> : null}</p></div>)}
              </div></>}
          </div>
        </div>
      </div>
    </section>
  );
}
