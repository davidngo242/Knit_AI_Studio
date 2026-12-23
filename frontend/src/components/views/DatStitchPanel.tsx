"use client";
/* Bước Cách dệt của Studio .DAT: máy chủ đọc cách dệt từng vùng từ mã mũi, người làm mẫu đổi cách dệt cả vùng hoặc sửa
   từng mũi trên lưới. Mặc định chỉ đổi qua lại mã 1 và 2; mã 3, 51, 52 phải bật cho phép. Hàng khởi đầu, kết thúc và
   ô chuyển mũi bị khóa. Lưu ra bản mới chỉ chứa mảnh đang sửa; máy chủ còn thấy lỗi đỏ thì không lưu. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SignBox from "../SignBox";
import { datEditStitches, datPieces, datStitches, errorText, type DatItemRecord, type StitchEditOut } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { CODES, stitchNameT } from "@/lib/knit/constants";
import { datCheckLabel, sortFindings } from "@/lib/knit/datCheck";
import {
  FILLS, REGION_NAME, anyDraft, apply, decodeBed, fillCode, firstNeedle, getDraft, joinPatch, lockOf, paint, putDraft, rectCells, rowsText, stitchKey, toRuns,
  type Bed, type Fill, type Lock, type Patch, type StitchDraft, type StitchInfo, type StitchRegion,
} from "@/lib/knit/datStitch";
import { mustSign, signOf, yellowOf, type SignText } from "@/lib/knit/sign";
import { lineCells } from "@/lib/knit/paint";
import { stitchSymbol } from "@/lib/knit/stitchSymbol";

type Tool = "hand" | "pen" | "sel";
type Cell = [number, number]; // [hàng, kim] từ góc trên trái
const ZOOMS = [2, 3, 4, 6, 8, 10, 14, 18, 24];
const SYMBOL_FROM = 10, GRID_FROM = 6;
const LOCK_TEXT: Record<Lock, string> = {
  row: "Hàng khởi đầu, kết thúc hoặc chỗ nối: chỉ sửa trong KnitPaint",
  structure: "Mũi này đổi thì đổi cấu trúc vải: phải bật cho phép",
  code: "Ô trống, chuyển mũi hoặc mã điều khiển: không sửa ở đây",
};

interface Props { rec: DatItemRecord; version: number; onSaved: (next: DatItemRecord, msg: string) => void }
interface Loaded { key: string; info: StitchInfo | null; bed: Bed | null; err: string }

const rgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];

export default function DatStitchPanel({ rec, version, onSaved }: Props) {
  const { t, lang } = useLang();
  const pieces = datPieces(rec.data.dat, version);
  // Quay lại bước này thì mở đúng mảnh đang sửa dở, không để người dùng tưởng mất phần sửa.
  const [chosen, setPiece] = useState<number | null>(() => pieces.find((q) => getDraft(stitchKey(rec.id, version, q.index)))?.index ?? null);
  const piece = pieces.some((q) => q.index === chosen) ? chosen! : pieces.length ? [...pieces].sort((a, b) => a.width * a.height - b.width * b.height)[0].index : 1;
  const key = stitchKey(rec.id, version, piece);

  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [draft, setDraft] = useState<StitchDraft | null>(null);
  const [tool, setTool] = useState<Tool>("hand");
  const [code, setCode] = useState(2);
  const [zoom, setZoom] = useState<number | null>(null); // null: vừa bề ngang
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [sel, setSel] = useState<[Cell, Cell] | null>(null);
  const [mark, setMark] = useState<StitchRegion | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"" | "check" | "save">("");
  const [result, setResult] = useState<{ out: StitchEditOut | null; err: string; saved: boolean } | null>(null);
  const [sign, setSign] = useState<SignText>({ name: "", reason: "" });
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<{ last: Cell; patch: Patch; cells: Uint8Array } | null>(null);
  const [view, setView] = useState({ w: 0, h: 0 });

  /* ---------- nạp mảnh ---------- */
  useEffect(() => {
    let alive = true;
    datStitches(rec.id, version, piece)
      .then((info) => {
        if (!alive) return;
        const bed = decodeBed(info);
        setLoaded({ key, info, bed, err: "" });
        setDraft(getDraft(key) ?? { cells: bed.cells, undo: [], redo: [], allow: false });
        setSel(null); setMark(null); setCursor(null); setNote("");
      })
      .catch((e) => { if (alive) setLoaded({ key, info: null, bed: null, err: datText(errorText(e, t, t("Không đọc được mảnh này")), lang) }); });
    return () => { alive = false; };
  }, [rec.id, version, piece, key, t, lang]);
  const cur = loaded?.key === key ? loaded : null, info = cur?.info ?? null, base = cur?.bed ?? null;
  const bed = useMemo<Bed | null>(() => (base && draft ? { ...base, cells: draft.cells } : null), [base, draft]);
  const allow = !!draft?.allow;
  const diff = useMemo(() => (base && bed ? toRuns(base.cells, bed.cells, base.w) : { runs: [], changed: 0 }), [base, bed]);

  const update = useCallback((d: StitchDraft) => { putDraft(key, d); setDraft(d); }, [key]);
  /* Đóng hoặc tải lại trang khi còn mũi sửa chưa lưu thì trình duyệt hỏi lại. */
  useEffect(() => {
    const h = (e: BeforeUnloadEvent) => { if (anyDraft()) e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, []);

  /* ---------- sửa ---------- */
  const commit = (cells: Iterable<Cell>, f: (x: number, y: number) => number) => {
    if (!bed || !info || !draft || busy) return;
    const { patch, skipped } = paint(bed, info.locked, allow, cells, f);
    if (patch.at.length) { update({ ...draft, cells: apply(bed.cells, patch), undo: [...draft.undo, patch], redo: [] }); setResult(null); }
    setNote(t("Đã đổi {n} mũi", { n: patch.at.length }) + (skipped ? " · " + t("bỏ qua {n} mũi bị khóa", { n: skipped }) : ""));
  };
  const undo = () => {
    const p = draft?.undo.at(-1);
    if (!draft || !p || busy) return;
    update({ ...draft, cells: apply(draft.cells, p, true), undo: draft.undo.slice(0, -1), redo: [...draft.redo, p] }); setResult(null); setNote("");
  };
  const redo = () => {
    const p = draft?.redo.at(-1);
    if (!draft || !p || busy) return;
    update({ ...draft, cells: apply(draft.cells, p), undo: [...draft.undo, p], redo: draft.redo.slice(0, -1) }); setResult(null); setNote("");
  };
  const reset = () => { if (base && draft) { update({ cells: base.cells, undo: [], redo: [], allow }); setResult(null); setNote(t("Đã bỏ mọi mũi sửa chưa lưu")); } };
  const structural = !!base && !!bed && diff.runs.some(([x, y, n, c]) => c > 2 || Array.from({ length: n }, (_, k) => base.cells[y * base.w + x + k]).some((v) => v > 2));
  const setAllow = (on: boolean) => {
    if (!draft) return;
    update({ ...draft, allow: on });
    if (!on && code > 2) setCode(2);
  };
  const fillRegion = (r: StitchRegion, kind: Fill) => {
    if (!bed) return;
    const x0 = firstNeedle(bed);
    const cells = function* (): Generator<Cell> { for (const [a, b] of r.rows) yield* rectCells([a, 0], [b - 1, bed.w - 1]); };
    commit(cells(), (x) => fillCode(kind, x, x0));
  };

  /* ---------- khung nhìn ---------- */
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setView({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [bed === null]); // eslint-disable-line react-hooks/exhaustive-deps -- khung chỉ có sau khi nạp xong mảnh
  const fit = bed && view.w ? [...ZOOMS].reverse().find((k) => k * bed.w <= view.w) ?? ZOOMS[0] : 3;
  const px = zoom ?? fit;
  const stepZoom = (d: 1 | -1) => {
    const el = box.current, next = d > 0 ? ZOOMS.find((k) => k > px) : [...ZOOMS].reverse().find((k) => k < px);
    if (!el || !next) return;
    const cx = (el.scrollLeft + el.clientWidth / 2) / px, cy = (el.scrollTop + el.clientHeight / 2) / px;
    setZoom(next);
    requestAnimationFrame(() => { el.scrollLeft = cx * next - el.clientWidth / 2; el.scrollTop = cy * next - el.clientHeight / 2; });
  };
  const showRows = (r: StitchRegion) => {
    setMark(mark === r ? null : r);
    const [a, b] = r.rows[r.rows.length - 1], el = box.current;
    if (el && mark !== r) el.scrollTop = ((a + b) / 2) * px - el.clientHeight / 2;
  };

  /* Ảnh 1 điểm mỗi mũi, dựng lại khi lưới đổi; phóng to bằng drawImage. */
  const image = useMemo(() => {
    if (!bed || !info || typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = bed.w; c.height = bed.h;
    const ctx = c.getContext("2d")!, im = ctx.createImageData(bed.w, bed.h);
    const table = Array.from({ length: 256 }, (_, k) => (k === 0 ? [255, 255, 255] : CODES[k] ? rgb(CODES[k][1]) : [120, 120, 128]));
    for (let y = 0; y < bed.h; y++) for (let x = 0; x < bed.w; x++) {
      const i = y * bed.w + x, v = bed.cells[i], m = v === 0 ? 0 : lockOf(bed, info.locked, allow, x, y) ? 0.72 : 0.35; // ô khóa nhạt hẳn
      for (let k = 0; k < 3; k++) im.data[i * 4 + k] = table[v][k] * (1 - m) + 255 * m;
      im.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(im, 0, 0);
    return c;
  }, [bed, info, allow]);

  const draw = useCallback(() => {
    const c = cv.current, el = box.current;
    if (!c || !el || !bed || !base || !image || !view.w) return;
    const dpr = window.devicePixelRatio || 1, W = Math.min(view.w, bed.w * px), H = Math.min(view.h, bed.h * px);
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); c.style.width = W + "px"; c.style.height = H + "px";
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    const sx = Math.min(el.scrollLeft, bed.w * px - W), sy = Math.min(el.scrollTop, bed.h * px - H);
    ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
    ctx.drawImage(image, sx / px, sy / px, W / px, H / px, 0, 0, W, H);
    const x0 = Math.floor(sx / px), x1 = Math.min(bed.w, Math.ceil((sx + W) / px)), y0 = Math.floor(sy / px), y1 = Math.min(bed.h, Math.ceil((sy + H) / px));
    if (px >= GRID_FROM) {
      ctx.strokeStyle = "rgba(20,33,58,.16)"; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = x0; x <= x1; x++) { ctx.moveTo(x * px - sx + 0.5, 0); ctx.lineTo(x * px - sx + 0.5, H); }
      for (let y = y0; y <= y1; y++) { ctx.moveTo(0, y * px - sy + 0.5); ctx.lineTo(W, y * px - sy + 0.5); }
      ctx.stroke();
    }
    ctx.strokeStyle = "#1b2438"; ctx.fillStyle = "#1b2438"; ctx.lineWidth = 1.3; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.font = `${Math.round(px * 0.55)}px sans-serif`;
    const edited = "#1d4ed8"; // lưới luôn nền sáng, kể cả giao diện tối
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * bed.w + x, v = bed.cells[i], X = x * px - sx, Y = y * px - sy;
      if (px >= SYMBOL_FROM && v) {
        const s = stitchSymbol(v), a = px * 0.24;
        if (s === "knit-front" || s === "knit-back" || s === "knit-both") {
          ctx.beginPath();
          if (s !== "knit-back") { ctx.moveTo(X + a, Y + a); ctx.lineTo(X + px / 2, Y + px - a); ctx.lineTo(X + px - a, Y + a); }
          if (s !== "knit-front") { ctx.moveTo(X + a, Y + px / 2); ctx.lineTo(X + px - a, Y + px / 2); }
          ctx.stroke();
        } else if (px >= 14) ctx.fillText(String(v), X + px / 2, Y + px / 2 + 0.5);
      }
      if (v !== base.cells[i]) {
        ctx.save(); ctx.strokeStyle = edited; ctx.lineWidth = Math.max(1, Math.min(2.5, px / 5));
        ctx.strokeRect(X + 1, Y + 1, Math.max(1, px - 1.5), Math.max(1, px - 1.5)); ctx.restore();
      }
    }
    if (mark) {
      ctx.fillStyle = "rgba(33,89,201,.16)"; ctx.strokeStyle = edited; ctx.lineWidth = 2;
      for (const [a, b] of mark.rows) { ctx.fillRect(0, a * px - sy, W, (b - a) * px); ctx.strokeRect(1, a * px - sy, W - 2, (b - a) * px); }
    }
    if (sel) {
      const [[r0, c0], [r1, c1]] = sel, X = Math.min(c0, c1) * px - sx, Y = Math.min(r0, r1) * px - sy;
      ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = "#111";
      ctx.strokeRect(X, Y, (Math.abs(c1 - c0) + 1) * px, (Math.abs(r1 - r0) + 1) * px); ctx.restore();
    }
    if (cursor) { ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.strokeRect(cursor[1] * px - sx, cursor[0] * px - sy, px, px); }
    /* số hàng (từ dưới lên) ở mép trái, số kim ở mép trên */
    ctx.font = "11px sans-serif"; ctx.textBaseline = "middle";
    const every = [5, 10, 20, 50, 100].find((n) => n * px >= 26) ?? 100;
    const tag = (s: string, x: number, y: number) => {
      const w = ctx.measureText(s).width + 6;
      ctx.fillStyle = "rgba(255,255,255,.88)"; ctx.fillRect(x, y - 7, w, 14); ctx.fillStyle = "#1b2438"; ctx.textAlign = "left"; ctx.fillText(s, x + 3, y + 0.5);
    };
    for (let n = every; n <= bed.h; n += every) { const Y = (bed.h - n + 0.5) * px - sy; if (Y > 22 && Y < H - 7) tag(String(n), 0, Y); }
    for (let n = every; n <= bed.w; n += every) { const X = (n - 0.5) * px - sx; if (X > 30 && X < W - 24) tag(String(n), X - 6, 7); }
  }, [bed, base, image, px, view, mark, sel, cursor]);
  useEffect(() => { draw(); }, [draw]);

  /* ---------- chuột, bàn phím ---------- */
  const cellAt = (e: React.PointerEvent): Cell | null => {
    const c = cv.current, el = box.current;
    if (!c || !el || !bed) return null;
    const r = c.getBoundingClientRect(), W = r.width, H = r.height;
    const x = Math.floor((e.clientX - r.left + Math.min(el.scrollLeft, bed.w * px - W)) / px), y = Math.floor((e.clientY - r.top + Math.min(el.scrollTop, bed.h * px - H)) / px);
    return x < 0 || y < 0 || x >= bed.w || y >= bed.h ? null : [y, x];
  };
  const drag = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  const strokeTo = (to: Cell) => {
    const s = stroke.current;
    if (!s || !bed || !info || !draft) return;
    // hai lần rê có thể tới trước khi vẽ lại: tính trên lưới của nét đang vẽ, không phải lưới lần vẽ trước
    const { patch } = paint({ ...bed, cells: s.cells }, info.locked, allow, lineCells(s.last, to), () => code);
    s.last = to;
    if (!patch.at.length) return;
    s.patch = joinPatch(s.patch, patch);
    s.cells = apply(s.cells, patch);
    setDraft({ ...draft, cells: s.cells });
  };
  const down = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const p = cellAt(e), el = box.current!;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "hand") { drag.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop }; setCursor(p); return; }
    if (!p || !bed || !info || busy) return;
    setCursor(p);
    if (tool === "sel") { setSel([p, p]); return; }
    const why = lockOf(bed, info.locked, allow, p[1], p[0]);
    setNote(why ? t(LOCK_TEXT[why]) : "");
    stroke.current = { last: p, patch: { at: [], prev: [], next: [] }, cells: bed.cells };
    strokeTo(p);
  };
  const move = (e: React.PointerEvent) => {
    if (drag.current) { const el = box.current!, d = drag.current; el.scrollLeft = d.l - (e.clientX - d.x); el.scrollTop = d.t - (e.clientY - d.y); return; }
    const p = cellAt(e);
    if (!p) return;
    if (!cursor || cursor[0] !== p[0] || cursor[1] !== p[1]) setCursor(p);
    if (stroke.current) strokeTo(p);
    else if (tool === "sel" && e.buttons === 1 && sel) setSel([sel[0], p]);
  };
  const up = () => {
    drag.current = null;
    const s = stroke.current;
    stroke.current = null;
    if (s?.patch.at.length && draft) { update({ ...draft, cells: s.cells, undo: [...draft.undo, s.patch], redo: [] }); setResult(null); }
  };
  const onKey = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redo(); return; }
    if (e.target !== cv.current || !bed) return;
    const d = ({ ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] } as Record<string, Cell>)[e.key];
    if (d) {
      e.preventDefault();
      const [r, c] = cursor ?? [Math.floor(bed.h / 2), Math.floor(bed.w / 2)];
      const n: Cell = [Math.max(0, Math.min(bed.h - 1, r + d[0])), Math.max(0, Math.min(bed.w - 1, c + d[1]))], el = box.current!;
      setCursor(n);
      if (n[1] * px < el.scrollLeft) el.scrollLeft = n[1] * px; else if ((n[1] + 1) * px > el.scrollLeft + el.clientWidth) el.scrollLeft = (n[1] + 1) * px - el.clientWidth;
      if (n[0] * px < el.scrollTop) el.scrollTop = n[0] * px; else if ((n[0] + 1) * px > el.scrollTop + el.clientHeight) el.scrollTop = (n[0] + 1) * px - el.clientHeight;
    } else if ((e.key === " " || e.key === "Enter") && cursor) { e.preventDefault(); commit([cursor], () => code); }
    else if (e.key === "Escape") setSel(null);
  };

  /* ---------- kiểm, lưu ---------- */
  const send = async (save: boolean) => {
    if (!diff.changed || busy) return;
    const body = { version, piece, runs: diff.runs, allow_structure_change: structural };
    setBusy(save ? "save" : "check");
    try {
      let seen = result?.out && !result.saved ? result.out : null; // sửa thêm mũi thì kết quả kiểm cũ đã bị bỏ
      if (!save || !seen) { setResult(null); seen = await datEditStitches(rec.id, { ...body, save: false }); }
      if (!save || mustSign(seen.check.findings, sign)) { setResult({ out: seen, err: "", saved: false }); return; }
      const out = await datEditStitches(rec.id, { ...body, save: true, sign: signOf(seen.check.findings, sign) });
      setResult({ out, err: "", saved: save });
      if (save && out.project) { putDraft(key, null); onSaved(out.project, t("Đã lưu bản {n} vào kho", { n: out.project.data.dat.versions.length })); }
    } catch (e) {
      setResult({ out: null, err: datText(errorText(e, t, t("Không lưu được bản sửa mũi")), lang), saved: false });
    } finally { setBusy(""); }
  };

  const at = cursor && bed ? bed.cells[cursor[0] * bed.w + cursor[1]] : null;
  const why = cursor && bed && info && at ? lockOf(bed, info.locked, allow, cursor[1], cursor[0]) : null;
  const palette = info ? [...info.codes, ...(allow ? info.structure_codes : [])] : [];
  const unsigned = !!result?.out && !result.saved && mustSign(result.out.check.findings, sign);
  const found = result?.out ? sortFindings(result.out.check.findings.filter((f) => f.level === "error" || (result.saved && f.level === "warning"))) : [];
  const selN = sel ? (Math.abs(sel[1][0] - sel[0][0]) + 1) * (Math.abs(sel[1][1] - sel[0][1]) + 1) : 0;

  return (
    <div onKeyDown={onKey}>
      <div className="row" style={{ gap: 12, alignItems: "flex-end", flexWrap: "wrap", marginBottom: 12 }}>
        <div className="field">
          <label htmlFor="stPiece">{t("Mảnh")}</label>
          <select id="stPiece" className="input" value={piece} onChange={(e) => { setPiece(Number(e.target.value)); setResult(null); }} disabled={!!busy}>
            {pieces.map((q) => <option key={q.index} value={q.index}>{t("Mảnh {n}", { n: q.index })} · {q.width}×{q.height}</option>)}
          </select>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 13, flex: "1 1 320px" }}>{t("Chọn mã rồi bấm hoặc rê trên lưới. Ô nhạt là ô khóa. Lưu ra bản mới, chỉ mũi có viền xanh khác bản đang làm.")}</p>
      </div>

      {cur?.err && <div className="block err" role="alert"><Icon n="alert" /><span>{cur.err}</span></div>}
      {!cur && <p className="muted" role="status"><span className="spin" /> {t("Đang đọc lưới mũi…")}</p>}

      {info && bed && draft && (
        <div className="dst">
          <div className="dst-main">
            <div className="dst-bar" role="toolbar" aria-label={t("Công cụ sửa mũi")}>
              {([["hand", "Di chuyển"], ["pen", "Bút sửa mũi"], ["sel", "Chọn vùng"]] as [Tool, string][]).map(([k, n]) => (
                <button key={k} type="button" className="tool" aria-pressed={tool === k} title={t(n)} aria-label={t(n)} onClick={() => setTool(k)}><Icon n={k} /></button>
              ))}
              <div className="dst-codes" role="group" aria-label={t("Mã mũi để sửa")}>
                {palette.map((k) => (
                  <button key={k} type="button" aria-pressed={code === k} title={stitchNameT(k, t)} onClick={() => { setCode(k); if (tool === "hand") setTool("pen"); }}>
                    <i style={{ background: CODES[k]?.[1] }} /><b className="mono">{k}</b> {stitchNameT(k, t)}
                  </button>
                ))}
              </div>
              <button type="button" className="tool" title={t("Hoàn tác (Ctrl+Z)")} aria-label={t("Hoàn tác")} disabled={!draft.undo.length} onClick={undo}><Icon n="undo" /></button>
              <button type="button" className="tool" title={t("Làm lại (Ctrl+Y)")} aria-label={t("Làm lại")} disabled={!draft.redo.length} onClick={redo}><Icon n="redo" /></button>
              <button type="button" className="tool" title={t("Thu nhỏ")} aria-label={t("Thu nhỏ")} disabled={px === ZOOMS[0]} onClick={() => stepZoom(-1)}><Icon n="minus" /></button>
              <button type="button" className="tool" title={t("Phóng to")} aria-label={t("Phóng to")} disabled={px === ZOOMS.at(-1)} onClick={() => stepZoom(1)}><Icon n="plus" /></button>
              <button type="button" className="btn sm" onClick={() => setZoom(null)}>{t("Vừa khung")}</button>
            </div>
            {sel && tool === "sel" && (
              <div className="row dst-sel" style={{ gap: 8 }}>
                <span className="mono">{t("Vùng chọn {n} ô", { n: selN })}</span>
                <button type="button" className="btn sm" onClick={() => commit(rectCells(sel[0], sel[1]), () => code)}>{t("Đổi vùng chọn thành mã {k}", { k: code })}</button>
                <button type="button" className="btn sm" onClick={() => setSel(null)}>{t("Bỏ chọn")}</button>
              </div>
            )}
            <div className="dst-box" ref={box} onScroll={draw}>
              <div style={{ width: bed.w * px, height: bed.h * px }}>
                <canvas ref={cv} tabIndex={0} className={"dst-cv " + tool} aria-label={t("Lưới mũi mảnh {n}: phím mũi tên để đi, phím cách để đổi mũi sang mã đang chọn", { n: piece })}
                  onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
              </div>
            </div>
            <p className="dst-status mono" role="status">
              {cursor && at != null ? <>{t("Kim {x} · Hàng {y}", { x: cursor[1] + 1, y: bed.h - cursor[0] })} · {at} {stitchNameT(at, t)}{why ? <> · {t(LOCK_TEXT[why])}</> : null}</> : t("Rê chuột trên lưới để xem từng mũi")}
              {note && <><br />{note}</>}
            </p>
          </div>

          <div className="dst-side">
            <h3>{t("Cách dệt từng vùng")} <InfoTip text={t("Đọc từ mã mũi của bản đang làm. Cò và độ chặt là số có trong file.")} /></h3>
            <ul className="dst-regs">
              {info.regions.map((r) => {
                const rt = rowsText(r.rows, info.height);
                return (
                  <li key={r.kind} className={mark?.kind === r.kind ? "on" : undefined}>
                    <div className="row" style={{ justifyContent: "space-between", gap: 6 }}><b>{t(REGION_NAME[r.kind])}</b>
                      <button type="button" className="btn sm" aria-pressed={mark?.kind === r.kind} onClick={() => showRows(r)}>{mark?.kind === r.kind ? t("Bỏ tô") : t("Xem trên lưới")}</button></div>
                    <div className="muted mono">{t("Hàng {r}", { r: rt.text })}{rt.more ? " " + t("và {n} dải khác", { n: rt.more }) : ""} · {t("{n} mũi", { n: r.stitches })}</div>
                    <div className="muted mono">{t("Mã")} {r.codes.join(", ") || "–"}{r.carriers?.length ? ` · ${t("Cò (R3)")} ${r.carriers.slice(0, 4).join(", ")}` : ""}{r.tension?.length ? ` · ${t("Độ chặt (R6)")} ${r.tension.slice(0, 4).join(", ")}` : ""}</div>
                    {r.changeable && (
                      <select className="input" aria-label={t("Đổi cách dệt của {r}", { r: t(REGION_NAME[r.kind]) })} value="" onChange={(e) => { if (e.target.value) fillRegion(r, e.target.value as Fill); }}>
                        <option value="">{t("Đổi cả vùng sang…")}</option>
                        {FILLS.filter((k) => k !== r.kind).map((k) => <option key={k} value={k}>{t(REGION_NAME[k])}</option>)}
                      </select>
                    )}
                  </li>
                );
              })}
            </ul>
            {info.structure_codes.length > 0 && (
              <label className="dat-chk" style={{ marginTop: 12 }}>
                <input type="checkbox" checked={allow} disabled={allow && structural} onChange={(e) => setAllow(e.target.checked)} />
                <span>{t("Cho phép mã 3, 51, 52")} <small className="muted" style={{ display: "block", fontWeight: 400 }}>{allow && structural ? t("Đang có mũi sửa dùng các mã này: hoàn tác trước khi tắt.") : t("Đổi cấu trúc vải, dễ tuột mũi. Thợ phải kiểm trong KnitPaint.")}</small></span>
              </label>
            )}

            <h3 style={{ marginTop: 16 }}>{t("Bản sửa")}</h3>
            <p style={{ margin: "0 0 8px" }}>{diff.changed ? t("{n} mũi khác bản đang làm", { n: diff.changed }) : t("Chưa sửa mũi nào")}</p>
            <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn primary" disabled={!diff.changed || !!busy || unsigned} onClick={() => send(true)}>{busy === "save" ? <span className="spin" /> : <Icon n="save" />}{t("Lưu thành bản mới")}</button>
              <button type="button" className="btn" disabled={!diff.changed || !!busy} onClick={() => send(false)}>{busy === "check" ? <span className="spin" /> : <Icon n="check" />}{t("Kiểm thử")}</button>
              <button type="button" className="btn sm" disabled={!draft.undo.length || !!busy} onClick={reset}>{t("Bỏ hết")}</button>
            </div>
          </div>
        </div>
      )}

      <div aria-live="polite">
        {result?.err && <div className="block err" role="alert" style={{ marginTop: 12 }}><Icon n="alert" /><span>{result.err}</span></div>}
        {result?.out && <div style={{ marginTop: 12 }}>
          {!result.saved && yellowOf(result.out.check.findings).length > 0 && <SignBox groups={[{ findings: result.out.check.findings }]} value={sign} onChange={setSign} disabled={!!busy} />}
          <div className="block ok"><Icon n="check" /><span>{result.saved ? t("Đã lưu {n} mũi sửa thành bản mới, không có lỗi đỏ.", { n: result.out.changed }) : t("{n} mũi sửa, không có lỗi đỏ. Chưa lưu.", { n: result.out.changed })}
            {result.out.pieces_left_out > 0 && " " + t("Bản mới chỉ chứa mảnh này, {n} mảnh khác vẫn ở bản cũ.", { n: result.out.pieces_left_out })}</span></div>
          {(result.out.warnings.length > 0 || found.length > 0) && <ul className="dat-warns" style={{ marginTop: 8 }}>
            {result.out.warnings.map((w) => <li key={w}>{datText(w, lang)}</li>)}
            {found.map((f, i) => <li key={i}>{t(datCheckLabel(f.check))}: {datText(f.message, lang)}</li>)}
          </ul>}
        </div>}
      </div>
      <div className="block warn" role="note" style={{ marginTop: 12 }}><Icon n="alert" /><span>{t("Thử nghiệm, chưa dệt kiểm chứng: mở bản mới trong KnitPaint, Auto Process và dệt thử ở xưởng trước khi chạy hàng.")}</span></div>
    </div>
  );
}
