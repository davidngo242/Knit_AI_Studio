"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon";
import CommandsPanel from "../CommandsPanel";
import ParamField from "../ParamField";
import { freshWz, go, hhmm, useApp, vn } from "../store";
import { aiExplain, type Advice, errorText } from "@/lib/api";
import { AUTO_TUCK_LABEL, CODES, pieceOf, readableTextColor, stitchNameT } from "@/lib/knit/constants";
import { CODE_GROUPS, CODE_MAP, OPTION_LINES, isUnverified } from "@/lib/knit/stitchCodes";
import { stitchSymbol } from "@/lib/knit/stitchSymbol";
import { autoTuck, computeGrid, isRibRow } from "@/lib/knit/engine";
import { simTo } from "@/lib/knit/render";
import { defaultRatio, saveDoc } from "@/lib/knit/docio";
import { type Area, type Lock, type Step, NO_LOCK, MAX_CODE, applyCommands, bake, diffEdits, planCommands, toCanvas } from "@/lib/knit/commands";
import { originText, useLang } from "@/lib/i18n";
import { checkGrid, rowNo, type Issue, type Level } from "@/lib/knit/checks";
import { GuideHint, openGuide } from "@/components/Guide";
import { BACK_STYLES, type BackStyle, type Doc, type Edit, type GridResult, type Project } from "@/lib/knit/types";

const CELL = 8;
/* Thu phóng chỉ tác động lên lưới. z = số px cho một kim; 100% = 5 px. Các mức cố định để bấm −/+ ra số tròn. */
const Z100 = 5, ZMIN = 2, ZMAX = 24;
const ZLEVELS = [2, 2.5, 3, 4, 5, 6, 7.5, 10, 12.5, 15, 20, 24];
const zpct = (z: number) => Math.round((z / Z100) * 100);
const zstep = (z: number, dir: 1 | -1) => dir > 0 ? ZLEVELS.find((l) => l > z + 0.01) ?? ZMAX : [...ZLEVELS].reverse().find((l) => l < z - 0.01) ?? ZMIN;
type Mode = "basic" | "expert";
type View = "grid" | "wool" | "stitch" | "float" | "split";
type Tool = "pen" | "bucket" | "pick" | "hand" | "stamp" | "sel";
type Tab = "quick" | "cfg" | "ai" | "prop" | "cmd";
const TN: Record<Tool, string> = { pen: "Bút chấm", bucket: "Tô vùng", pick: "Hút màu/mũi", hand: "Kéo khung nhìn", stamp: "Mẫu con", sel: "Chọn vùng" };
const LAB: Record<Level, string> = { ok: "Đạt", warn: "Cảnh báo", err: "Lỗi", info: "Cần xác minh" };
const VIEWS: [View, string][] = [["grid", "Lưới màu"], ["wool", "Vân sợi"], ["stitch", "Lớp mũi"], ["float", "Float"], ["split", "Song song"]];
type Snap = Pick<Doc, "P" | "set" | "edits" | "sedits">;
/* k: e = màu, s = mũi, b = cả hai (n màu + ns mũi), snap = lệnh đổi kích thước (lưu trạng thái trước/sau) */
interface Hist { k: "e" | "s" | "b" | "snap"; n: number; ns?: number; prev?: Snap; next?: Snap }
interface Redo { k: "e" | "s" | "b" | "snap"; items: Edit[]; sitems?: Edit[]; prev?: Snap; next?: Snap }

function css(n: string) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim() || "#888"; }

/* Mẫu con: trả về danh sách ô [hàng, kim, giá trị]; 's' = lớp mũi, 'e' = lớp màu */
const STAMPS: Record<string, [string, "s" | "e", (P: Project, r: number, c: number, k: number, paint: number) => Edit[]]> = {
  rib1: ["Bo 1×1", "s", (P, r) => { const o: Edit[] = []; for (let dr = 0; dr < 2; dr++) for (let x = 0; x < P.W; x++) o.push([r - dr, x, x % 2 ? 2 : 1]); return o; }],
  rib2: ["Bo 2×2", "s", (P, r) => { const o: Edit[] = []; for (let dr = 0; dr < 2; dr++) for (let x = 0; x < P.W; x++) o.push([r - dr, x, x % 4 < 2 ? 1 : 2]); return o; }],
  cable: ["Vặn thừng 6×8", "s", (P, r, c) => { const o: Edit[] = []; for (let dr = 0; dr < 8; dr++) for (let dc = -1; dc < 7; dc++) o.push([r - dr, c + dc, dc < 0 || dc > 5 ? 2 : dr === 3 ? (dc < 3 ? 20 : 30) : 1]); return o; }],
  diamond: ["Jacquard thoi", "e", (P, r, c, k) => { const o: Edit[] = []; for (let dr = -4; dr <= 4; dr++) { const w = 4 - Math.abs(dr); for (let dc = -w; dc <= w; dc++) o.push([r + dr, c + dc, Math.abs(dc) + Math.abs(dr) < 2 ? Math.min(2, k - 1) : Math.min(1, k - 1)]); } return o; }],
  stripe: ["Sọc 2 hàng", "e", (P, r, c, k, paint) => { const o: Edit[] = []; for (let dr = 0; dr < 2; dr++) for (let x = 0; x < P.W; x++) o.push([r - dr, x, paint]); return o; }],
};

/* Khóa ổn định theo đối tượng mẫu: mở mẫu khác thì Studio khởi tạo lại (xóa lịch sử hoàn tác). */
const KEYS = new WeakMap<Project, number>();
let keySeq = 0;
function keyOf(P: Project) { let k = KEYS.get(P); if (k === undefined) { k = ++keySeq; KEYS.set(P, k); } return k; }

function Empty() {
  const app = useApp();
  const { t } = useLang();
  return (
    <section className="view studio-view">
      <div className="empty"><span className="ring"><Icon n="pen" /></span><h1 tabIndex={-1} style={{ fontSize: 19 }}>{t("Chưa mở mẫu nào")}</h1>
        <p>{t("Studio cần một mẫu để sửa. Mở mẫu từ thư viện hoặc tạo mẫu mới.")}</p>
        <div className="row" style={{ justifyContent: "center" }}><a className="btn" href="#thu-vien">{t("Mở từ thư viện")}</a><button className="btn primary" onClick={() => { app.setWz(() => freshWz()); go("tao-moi/1"); }}>{t("Tạo mẫu mới")}</button></div></div>
    </section>
  );
}

export default function StudioView() {
  const app = useApp();
  if (!app.doc) return <Empty />;
  return <Studio key={keyOf(app.doc.P)} />;
}

function Studio() {
  const app = useApp();
  const { t } = useLang();
  const doc = app.doc!;
  const P = doc.P, W = P.W, H = P.H, G = app.gauges[P.gauge];
  const [cbg, setCbgS] = useState<"grey" | "dark">(() => { try { return localStorage.getItem("knitai.canvasBg") === "dark" ? "dark" : "grey"; } catch { return "grey"; } });
  const setCbg = (v: "grey" | "dark") => { setCbgS(v); try { localStorage.setItem("knitai.canvasBg", v); } catch { /* bỏ qua: không lưu được thì chỉ mất ghi nhớ */ } };
  const [keysOpen, setKeysOpen] = useState(false);
  const [mode, setModeS] = useState<Mode>("basic");
  const [view, setView] = useState<View>("grid");
  const [tool, setTool] = useState<Tool>("pen");
  const [stamp, setStamp] = useState<string | null>(null);
  const [z, setZ] = useState(5);
  const [paint, setPaint] = useState(Math.min(1, P.pal.length - 1));
  const [pen, setPen] = useState(1);
  const [codeGroup, setCodeGroup] = useState<string>("all");
  const [tab, setTab] = useState<Tab>("quick");
  const [rclosed, setRclosed] = useState(false);
  const [aiFilter, setAiFilter] = useState<Level | "all">("all");
  const [aiSel, setAiSel] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState("");
  const [advice, setAdvice] = useState<{ key: string; a: Advice | null; err?: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [lock, setLock] = useState<Lock>(NO_LOCK);
  const [selA, setSelA] = useState<Area | null>(null);
  const [baseArea, setBaseArea] = useState<Area | null>(null);

  const cv = useRef<HTMLCanvasElement>(null), ov = useRef<HTMLCanvasElement>(null), sc = useRef<HTMLDivElement>(null);
  const rc = useRef<HTMLCanvasElement>(null), rr = useRef<HTMLCanvasElement>(null), lf = useRef<HTMLCanvasElement>(null), fc = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<HTMLCanvasElement>(null), simPane = useRef<HTMLDivElement>(null);
  const hist = useRef<Hist[]>([]), redoS = useRef<Redo[]>([]);
  /* AG-086: số bước hoàn tác/làm lại giữ ở state để khóa nút khi lịch sử rỗng (không đọc ref lúc render). */
  const [hc, setHc] = useState({ u: 0, r: 0 });
  const syncHist = () => setHc({ u: hist.current.length, r: redoS.current.length });
  const selDrag = useRef<[number, number] | null>(null);
  const down = useRef(false), pan = useRef<{ x: number; y: number; l: number; t: number } | null>(null), lastCell = useRef<[number, number] | null>(null);
  const flash = useRef<ReturnType<typeof setInterval> | null>(null);

  const set = doc.set;
  const g: GridResult = useMemo(() => computeGrid(P, set, doc.edits, doc.sedits), [P, set, doc.edits, doc.sedits]);
  const items = useMemo(() => checkGrid(P, g, set, G, mode === "expert", doc.edits.length + doc.sedits.length, t), [P, g, set, G, mode, doc.edits.length, doc.sedits.length, t]);
  const rowH = (z * set.ratio) / 100;
  const ch = Math.max(2, Math.round((CELL * set.ratio) / 100));
  const layerS = view === "stitch";

  /* ---------- thay đổi dữ liệu ---------- */
  const commit = useCallback((next: Partial<Pick<Doc, "set" | "edits" | "sedits">>) => app.updateDoc({ ...doc, ...next }), [app, doc]);
  const push = (k: "e" | "s", add: Edit[]) => {
    if (!add.length) return;
    hist.current.push({ k, n: add.length }); redoS.current = []; syncHist();
    commit(k === "e" ? { edits: [...doc.edits, ...add] } : { sedits: [...doc.sedits, ...add] });
  };
  const pushBoth = (e: Edit[], sx: Edit[]) => {
    if (!e.length && !sx.length) return;
    hist.current.push({ k: "b", n: e.length, ns: sx.length }); redoS.current = []; syncHist();
    commit({ edits: [...doc.edits, ...e], sedits: [...doc.sedits, ...sx] });
  };
  const restore = (sn: Snap) => { setSelA(null); setHover(null); app.updateDoc({ ...doc, ...sn }); };
  const undo = () => { undoStep(); syncHist(); };
  const undoStep = () => {
    const h = hist.current.pop(); if (!h) return;
    if (h.k === "snap") { redoS.current.push({ k: "snap", items: [], prev: h.prev, next: h.next }); restore(h.prev!); return; }
    if (h.k === "b") {
      const ea = doc.edits.slice(), sa = doc.sedits.slice();
      const items = ea.splice(ea.length - h.n, h.n), sitems = sa.splice(sa.length - (h.ns ?? 0), h.ns ?? 0);
      redoS.current.push({ k: "b", items, sitems }); commit({ edits: ea, sedits: sa }); return;
    }
    const arr = (h.k === "s" ? doc.sedits : doc.edits).slice(), items = arr.splice(arr.length - h.n, h.n);
    redoS.current.push({ k: h.k, items });
    commit(h.k === "s" ? { sedits: arr } : { edits: arr });
  };
  const redo = () => { redoStep(); syncHist(); };
  const redoStep = () => {
    const h = redoS.current.pop(); if (!h) return;
    if (h.k === "snap") { hist.current.push({ k: "snap", n: 0, prev: h.prev, next: h.next }); restore(h.next!); return; }
    if (h.k === "b") { hist.current.push({ k: "b", n: h.items.length, ns: h.sitems?.length ?? 0 }); commit({ edits: [...doc.edits, ...h.items], sedits: [...doc.sedits, ...(h.sitems ?? [])] }); return; }
    hist.current.push({ k: h.k, n: h.items.length });
    commit(h.k === "s" ? { sedits: [...doc.sedits, ...h.items] } : { edits: [...doc.edits, ...h.items] });
  };
  const setSet = (k: keyof typeof set, v: number | BackStyle) => {
    const ns = { ...set, [k]: v };
    if (k === "colors" && typeof v === "number" && paint >= v) setPaint(0);
    commit({ set: ns });
  };
  const applyTuck = () => {
    const add = autoTuck(P, set, doc.edits, doc.sedits);
    push("s", add);
    app.toast(add.length ? t("Engine đã chèn {n} mũi bắt sợi", { n: add.length }) : t("Không chèn được thêm mũi bắt sợi"));
  };

  /* ---------- 4 lệnh KnitPaint (engine ở backend) ---------- */
  const runCommands = async (steps: Step[]): Promise<boolean> => {
    if (!app.online) throw new Error(t("Chưa kết nối máy chủ, chưa chạy được lệnh."));
    const res = await applyCommands(toCanvas(P, g), steps, lock, g.k);
    setLock(res.mask);
    const isLine = (r: { op: string }) => r.op === "insert" || r.op === "delete";
    const changed = res.reports.filter((r) => !isLine(r)).reduce((a, r) => a + r.changed, 0), blocked = res.reports.reduce((a, r) => a + r.blocked, 0);
    const lines = res.reports.filter(isLine).reduce((a, r) => a + r.changed, 0);
    if (res.rows === H && res.cols === W) {
      const d = diffEdits(P, g, res.canvas); pushBoth(d.e, d.s);
    } else {
      const nb = bake(P, set, res.canvas), prev: Snap = { P, set, edits: doc.edits, sedits: doc.sedits };
      const next: Snap = { P: nb.P, set: nb.set, edits: nb.edits, sedits: nb.sedits };
      KEYS.set(nb.P, keyOf(P));  // cùng khóa: Studio không khởi tạo lại, giữ lịch sử hoàn tác
      hist.current.push({ k: "snap", n: 0, prev, next }); redoS.current = []; syncHist();
      setSelA(null); setBaseArea(null);
      app.updateDoc({ ...doc, ...next });
    }
    const msg = res.reports.every((r) => r.op === "mask")
      ? t("Đã cập nhật khóa màu")
      : lines ? t("Đã chạy lệnh: đổi {n} ô, chèn/xóa {l} dòng, giữ nguyên {b} ô bị khóa", { n: changed, l: lines, b: blocked })
        : t("Đã chạy lệnh: đổi {n} ô, giữ nguyên {b} ô bị khóa", { n: changed, b: blocked });
    setStatus(msg); app.toast(msg);
    const note = res.reports.find((r) => r.note);
    if (note) app.toast(note.note);
    return true;
  };
  const planFn = (text: string) => planCommands(text, toCanvas(P, g), P, G, g.k, selA, lock);

  /* ---------- lưu ---------- */
  const save = useCallback(async () => {
    if (!app.online) { app.toast(t("Chưa kết nối máy chủ, chưa lưu được. Bấm Thử lại ở dải đỏ phía trên.")); return false; }
    setSaving(true);
    try {
      const id = await saveDoc(doc, G);
      app.updateDoc({ ...doc, serverId: id }, false);
      app.setDirty(false); app.setSavedAt(hhmm());
      app.toast(t("Đã lưu “{name}” vào thư viện", { name: P.name }));
      return true;
    } catch (e) {
      app.toast(errorText(e, t, t("Không lưu được")));
      return false;
    } finally { setSaving(false); }
  }, [app, doc, G, P.name, t]);
  const { setSaver } = app;
  useEffect(() => { setSaver(save); return () => setSaver(null); }, [setSaver, save]);

  /* ---------- vẽ ---------- */
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const ctx = c.getContext("2d")!;
    c.width = W * CELL; c.height = H * ch;
    c.style.width = W * z + "px"; c.style.height = Math.round(H * rowH) + "px";
    const o = ov.current!; o.width = c.width; o.height = c.height; o.style.width = c.style.width; o.style.height = c.style.height;
    const hatch = css("--surface-2");
    const symbol = (t: number, x: number, y: number) => {
      const sym = stitchSymbol(t);
      const cx = x + CELL / 2, cy = y + ch / 2;
      if (mode === "expert" && CODES[t]) { ctx.fillStyle = CODES[t][1]; ctx.globalAlpha = 0.55; ctx.fillRect(x, y, CELL, ch); ctx.globalAlpha = 1; }
      if (!sym) return;
      ctx.strokeStyle = "#111"; ctx.lineWidth = 1.4; ctx.beginPath();
      if (sym === "knit-front" || sym === "knit-both") { ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(cx, y + ch - 2); ctx.lineTo(x + CELL - 1.5, y + 2); }
      if (sym === "knit-back" || sym === "knit-both") { ctx.moveTo(x + 1.5, cy); ctx.lineTo(x + CELL - 1.5, cy); }
      else if (sym === "miss") ctx.arc(cx, cy, 1, 0, 6.3);
      else if (sym === "tuck") { ctx.strokeStyle = "#7a1f9e"; ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(x + 1.5, y + ch - 3); ctx.lineTo(x + CELL - 1.5, y + ch - 3); ctx.lineTo(x + CELL - 1.5, y + 2); }
      else if (sym === "move-left") {
        ctx.lineWidth = 1.1;
        ctx.moveTo(x + CELL - 1.2, cy); ctx.lineTo(x + 1.5, cy);
        ctx.moveTo(x + 4, y + 1.1); ctx.lineTo(x + 1.5, cy); ctx.lineTo(x + 4, y + ch - 1.1);
      } else if (sym === "move-right") {
        ctx.lineWidth = 1.1;
        ctx.moveTo(x + 1.2, cy); ctx.lineTo(x + CELL - 1.5, cy);
        ctx.moveTo(x + CELL - 4, y + 1.1); ctx.lineTo(x + CELL - 1.5, cy); ctx.lineTo(x + CELL - 4, y + ch - 1.1);
      } else if (sym === "transfer") {
        ctx.lineWidth = 1.0;
        ctx.moveTo(cx, y + 0.8); ctx.lineTo(x + CELL - 1.2, cy); ctx.lineTo(cx, y + ch - 0.8); ctx.lineTo(x + 1.2, cy); ctx.closePath();
      } else if (sym === "cable") {
        ctx.lineWidth = 1.15;
        ctx.moveTo(x + 1.8, y + 1.1); ctx.lineTo(x + CELL - 1.8, y + ch - 1.1);
        ctx.moveTo(x + CELL - 1.8, y + 1.1); ctx.lineTo(x + 1.8, y + ch - 1.1);
      }
      ctx.stroke(); ctx.lineWidth = 1;
    };
    for (let r = 0; r < H; r++) for (let c2 = 0; c2 < W; c2++) {
      const x = c2 * CELL, y = r * ch, v = g.m[r][c2];
      if (v < 0) { ctx.fillStyle = hatch; ctx.fillRect(x, y, CELL, ch); ctx.strokeStyle = "rgba(120,130,150,.35)"; ctx.beginPath(); ctx.moveTo(x, y + ch); ctx.lineTo(x + CELL, y); ctx.stroke(); continue; }
      ctx.fillStyle = P.pal[v]; ctx.fillRect(x, y, CELL, ch);
      if (view === "wool") {
        ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.moveTo(x + CELL / 2, y + ch - 1); ctx.lineTo(x + 1, y + 2); ctx.lineTo(x + 2.6, y + 1);
        ctx.lineTo(x + CELL / 2, y + ch - 3.5); ctx.lineTo(x + CELL - 2.6, y + 1); ctx.lineTo(x + CELL - 1, y + 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,.2)"; ctx.fillRect(x + CELL / 2 - 1, y + 1, 2, ch * 0.45);
      } else if (view === "stitch") { ctx.fillStyle = "rgba(255,255,255,.62)"; ctx.fillRect(x, y, CELL, ch); symbol(g.S[r][c2], x, y); }
      else { ctx.strokeStyle = "rgba(0,0,0,.12)"; ctx.strokeRect(x + 0.5, y + 0.5, CELL - 1, ch - 1); }
    }
    if (view === "float") {
      ctx.fillStyle = "rgba(0,0,0,.45)"; ctx.fillRect(0, 0, c.width, c.height);
      for (const s of g.list) { ctx.fillStyle = "rgba(235,40,30,.92)"; ctx.fillRect(s[1] * CELL, s[0] * ch, (s[2] - s[1] + 1) * CELL, ch); }
    }
    // thước
    const fg = css("--muted"), line = css("--line");
    const rcv = rc.current!; rcv.width = W * z; rcv.height = 24; rcv.style.width = W * z + "px"; rcv.style.height = "24px";
    let x = rcv.getContext("2d")!; x.clearRect(0, 0, rcv.width, 24); x.fillStyle = fg; x.strokeStyle = line; x.font = "10px sans-serif"; x.textBaseline = "top";
    const step = z >= 14 ? 5 : z >= 6 ? 10 : 20;
    for (let c2 = 0; c2 < W; c2++) {
      const n = c2 + 1;
      if (n % step === 0 || n === 1) { x.beginPath(); x.moveTo(c2 * z + 0.5, 14); x.lineTo(c2 * z + 0.5, 24); x.stroke(); x.fillText(String(n), c2 * z + 2, 2); }
      else if (z >= 8 && n % 5 === 0) { x.beginPath(); x.moveTo(c2 * z + 0.5, 19); x.lineTo(c2 * z + 0.5, 24); x.stroke(); }
    }
    const hh = Math.round(H * rowH), rrv = rr.current!;
    rrv.width = 44; rrv.height = hh; rrv.style.width = "44px"; rrv.style.height = hh + "px";
    x = rrv.getContext("2d")!; x.clearRect(0, 0, 44, hh); x.fillStyle = fg; x.strokeStyle = line; x.font = "10px sans-serif"; x.textBaseline = "middle"; x.textAlign = "right";
    const rs = rowH >= 14 ? 1 : rowH >= 7 ? 5 : 10;
    for (let r = 0; r < H; r++) { const no = H - r; if (no % rs === 0 || no === 1) { x.beginPath(); x.moveTo(38, r * rowH + rowH / 2 + 0.5); x.lineTo(44, r * rowH + rowH / 2 + 0.5); x.stroke(); x.fillText(String(no), 35, r * rowH + rowH / 2); } }
    if (mode === "expert") {
      const l = lf.current!; l.width = 34; l.height = hh; l.style.width = "34px"; l.style.height = hh + "px";
      x = l.getContext("2d")!; x.clearRect(0, 0, 34, hh); x.font = "10px sans-serif"; x.textBaseline = "middle"; x.textAlign = "center";
      for (let r = 0; r < H; r++) { let top = -1; for (let c2 = 0; c2 < W; c2++) if (g.m[r][c2] > top) top = g.m[r][c2]; if (top < 0) continue; x.fillStyle = P.pal[top]; x.fillRect(2, r * rowH, 14, rowH); x.fillStyle = fg; if (rowH >= 9) x.fillText(String(top + 1), 25, r * rowH + rowH / 2); }
      const f = fc.current!; f.width = 70; f.height = hh; f.style.width = "70px"; f.style.height = hh + "px";
      x = f.getContext("2d")!; x.clearRect(0, 0, 70, hh); x.font = "11px sans-serif"; x.textBaseline = "middle";
      for (let r = 0; r < H; r++) {
        const y = r * rowH, rib = isRibRow(P, r);
        x.strokeStyle = line; x.beginPath(); x.moveTo(0, y + 0.5); x.lineTo(70, y + 0.5); x.stroke();
        x.fillStyle = rib ? "#2e86de" : "#a9cbef"; x.fillRect(2, y, 14, rowH); x.fillStyle = rib ? "#e67e22" : "#f6c99b"; x.fillRect(19, y, 14, rowH); x.fillStyle = "#7f8c8d"; x.fillRect(36, y, 14, rowH);
        if (rowH >= 9) { x.fillStyle = fg; x.textAlign = "left"; x.fillText((H - r) % 2 ? "→" : "←", 55, y + rowH / 2); }
      }
    }
    if (view === "split" && simRef.current && simPane.current) simTo(simRef.current, P, g, Math.max(200, simPane.current.clientWidth - 32), set.ratio);
  }, [g, view, mode, z, rowH, ch, W, H, P, set.ratio]);

  useEffect(() => {
    const o = ov.current; if (!o) return;
    const x = o.getContext("2d")!; x.clearRect(0, 0, o.width, o.height);
    if (mode === "expert" && (lock.color.length || lock.stitch.length)) {
      x.fillStyle = "rgba(20,20,20,.38)";
      for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (P.mask[r][c] && (lock.color.includes(g.m[r][c]) || lock.stitch.includes(g.S[r][c]))) x.fillRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    }
    for (const [a, col, dash] of [[baseArea, "#c0392b", [4, 3]], [selA, "#0b57d0", [6, 3]]] as [Area | null, string, number[]][]) {
      if (!a || mode !== "expert") continue;
      x.save(); x.strokeStyle = col; x.lineWidth = 2; x.setLineDash(dash);
      x.strokeRect(a[1] * CELL + 1, a[0] * ch + 1, (a[3] - a[1] + 1) * CELL - 2, (a[2] - a[0] + 1) * ch - 2);
      x.fillStyle = col + "22"; x.fillRect(a[1] * CELL, a[0] * ch, (a[3] - a[1] + 1) * CELL, (a[2] - a[0] + 1) * ch); x.restore();
    }
    if (!hover) return;
    const [r, c] = hover;
    x.strokeStyle = "#fff"; x.lineWidth = 3; x.strokeRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    x.strokeStyle = "#0b57d0"; x.lineWidth = 1.5; x.strokeRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    x.fillStyle = "rgba(11,87,208,.12)"; x.fillRect(0, r * ch, o.width, ch);
  }, [hover, ch, g, view, z, lock, selA, baseArea, mode, P, H, W]);

  /* thu phóng quanh một điểm (con trỏ chuột) để ô đang nhìn không chạy mất */
  const zoomAnchor = useRef<{ ax: number; ay: number; cx: number; cy: number } | null>(null);
  const zoomTo = useCallback((nz: number, at?: { clientX: number; clientY: number }) => {
    const s = sc.current, c = cv.current;
    nz = Math.max(ZMIN, Math.min(ZMAX, nz));
    if (s && c) {
      const sr = s.getBoundingClientRect(), cr = c.getBoundingClientRect();
      const ax = at ? at.clientX - sr.left : s.clientWidth / 2, ay = at ? at.clientY - sr.top : s.clientHeight / 2;
      zoomAnchor.current = { ax, ay, cx: (sr.left + ax - cr.left) / cr.width, cy: (sr.top + ay - cr.top) / cr.height };
    }
    setZ(nz);
  }, []);
  useLayoutEffect(() => {
    const a = zoomAnchor.current, s = sc.current, c = cv.current;
    if (!a || !s || !c) return;
    zoomAnchor.current = null;
    const sr = s.getBoundingClientRect(), cr = c.getBoundingClientRect();
    s.scrollLeft += cr.left + a.cx * cr.width - (sr.left + a.ax);
    s.scrollTop += cr.top + a.cy * cr.height - (sr.top + a.ay);
  }, [z]);
  /* Ctrl + lăn chuột / chụm hai ngón trên lưới: phóng lưới, chặn trình duyệt phóng cả trang.
     React gắn onWheel dạng passive nên không chặn được; phải gắn trực tiếp với passive: false. */
  const zRef = useRef(z);
  useEffect(() => { zRef.current = z; }, [z]);
  useEffect(() => {
    const s = sc.current; if (!s) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const f = Math.exp(-Math.max(-100, Math.min(100, e.deltaY)) * 0.0025);
      zoomTo(Math.round(zRef.current * f * 10) / 10, e);
    };
    const stop = (e: Event) => e.preventDefault();
    s.addEventListener("wheel", onWheel, { passive: false });
    s.addEventListener("gesturestart", stop);
    s.addEventListener("gesturechange", stop);
    return () => { s.removeEventListener("wheel", onWheel); s.removeEventListener("gesturestart", stop); s.removeEventListener("gesturechange", stop); };
  }, [zoomTo]);

  /* vừa màn khi mở / đổi chế độ */
  const fit = useCallback(() => {
    const s = sc.current; if (!s) return;
    const avail = s.clientWidth - (mode === "expert" ? 150 : 48), availH = s.clientHeight - 30;
    let nz = Math.min(avail / W, availH / ((H * set.ratio) / 100));
    nz = Math.max(ZMIN, Math.min(ZMAX, Math.floor(nz * 10) / 10));
    setZ(nz);
  }, [mode, W, H, set.ratio]);
  useEffect(() => {
    const t = requestAnimationFrame(() => { if (window.innerWidth <= 900) setRclosed(true); fit(); });
    return () => cancelAnimationFrame(t);
    // chỉ khi mở mẫu / đổi chế độ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const setMode = (m: Mode) => { setModeS(m); if (m === "expert") setView("stitch"); else { if (view === "stitch") setView("grid"); if (tool === "sel") setTool("pen"); if (tab === "cmd") setTab("quick"); } };
  const chooseTool = (t: Tool) => { setTool(t); setStamp(null); setStatus(""); };

  /* ---------- thao tác trên lưới ---------- */
  const cellAt = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = cv.current!.getBoundingClientRect();
    return [Math.floor(((e.clientY - r.top) / r.height) * H), Math.floor(((e.clientX - r.left) / r.width) * W)];
  };
  const inb = (p: [number, number]) => p[0] >= 0 && p[1] >= 0 && p[0] < H && p[1] < W && P.mask[p[0]][p[1]];
  const fill = (p: [number, number]): Edit[] => {
    const out: Edit[] = [], seen = new Set<number>(), stack: [number, number][] = [p];
    const target = layerS ? g.S[p[0]][p[1]] : g.m[p[0]][p[1]];
    if (layerS ? mode !== "expert" || target === pen : target === paint) return out;
    while (stack.length && out.length < 6000) {
      const q = stack.pop()!, key = q[0] * W + q[1];
      if (seen.has(key)) continue; seen.add(key);
      if (!inb(q)) continue;
      if ((layerS ? g.S[q[0]][q[1]] : g.m[q[0]][q[1]]) !== target) continue;
      out.push([q[0], q[1], layerS ? pen : paint]);
      stack.push([q[0] + 1, q[1]], [q[0] - 1, q[1]], [q[0], q[1] + 1], [q[0], q[1] - 1]);
    }
    return out;
  };
  const stampAt = (id: string, p: [number, number]) => {
    const s = STAMPS[id]; if (!s) return;
    push(s[1], s[2](P, p[0], p[1], g.k, paint).filter((e) => inb([e[0], e[1]])));
    setStatus(t("Đã đặt mẫu con: {name}. Engine đã kiểm lại.", { name: t(s[0]) }));
  };
  const act = (e: React.PointerEvent, first: boolean) => {
    const p = cellAt(e); if (!inb(p)) return;
    if (tool === "pen") {
      if (!first && lastCell.current && lastCell.current[0] === p[0] && lastCell.current[1] === p[1]) return;
      lastCell.current = p;
      if (layerS) {
        if (mode !== "expert") { setStatus(t("Lớp mũi chỉ xem ở chế độ Cơ bản. Chuyển sang Chuyên sâu để sửa mũi.")); return; }
        push("s", [[p[0], p[1], pen]]);
      } else push("e", [[p[0], p[1], paint]]);
    } else if (tool === "bucket" && first) push(layerS ? "s" : "e", fill(p));
    else if (tool === "stamp" && first && stamp) stampAt(stamp, p);
    else if (tool === "pick" && first) {
      if (layerS) { setPen(g.S[p[0]][p[1]]); setStatus(t("Đã hút: {name}", { name: stitchNameT(g.S[p[0]][p[1]], t) })); }
      else { setPaint(g.m[p[0]][p[1]]); setStatus(t("Đã hút: {name}", { name: t(P.names[g.m[p[0]][p[1]]]) })); }
    }
  };
  const jump = (r: number, c: number) => {
    const s = sc.current; if (!s) return;
    const off = mode === "expert" ? 78 : 44;
    s.scrollLeft = Math.max(0, off + c * z - s.clientWidth / 2); s.scrollTop = Math.max(0, 24 + r * rowH - s.clientHeight / 2);
    if (flash.current) clearInterval(flash.current);
    let n = 0; setHover([r, c]);
    flash.current = setInterval(() => { n++; setHover(n % 2 ? null : [r, c]); if (n > 5) { clearInterval(flash.current!); setHover([r, c]); } }, 180);
  };
  useEffect(() => () => { if (flash.current) clearInterval(flash.current); }, []);

  /* phím tắt */
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keyRef.current = (e: KeyboardEvent) => {
      // Ctrl + / Ctrl − phóng lưới thay vì cả trang. Ctrl 0 để lại cho trình duyệt (đưa trang về 100%).
      if ((e.ctrlKey || e.metaKey) && !e.altKey && ["=", "+", "-", "_"].includes(e.key)) {
        e.preventDefault(); zoomTo(zstep(z, e.key === "=" || e.key === "+" ? 1 : -1)); return;
      }
      const tag = ((e.target as HTMLElement).tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (e.key === "?" && !mod) { setKeysOpen((v) => !v); return; }
      if (e.key === "Escape") setKeysOpen(false);
      if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && k === "y") { e.preventDefault(); redo(); return; }
      if (mod && k === "s") { e.preventDefault(); save(); return; }
      const m = ({ p: "pen", b: "bucket", i: "pick", h: "hand", m: "sel" } as Record<string, Tool>)[k];
      if (m && !mod && (m !== "sel" || mode === "expert")) chooseTool(m);
    };
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    const up = () => { down.current = false; pan.current = null; selDrag.current = null; };
    window.addEventListener("pointerup", up);
    return () => { window.removeEventListener("keydown", h); window.removeEventListener("pointerup", up); };
  }, []);

  /* ---------- AI kiểm ---------- */
  const cnt = { err: 0, warn: 0, info: 0, ok: 0 };
  items.forEach((i) => cnt[i.l]++);
  const vis = items.filter((i) => aiFilter === "all" || i.l === aiFilter);
  const sel: Issue | undefined = vis[Math.min(aiSel, Math.max(0, vis.length - 1))];
  const advKey = sel ? sel.t + JSON.stringify(sel.params ?? {}) : "";
  const explain = async (it: Issue) => {
    if (!it.kind) return;
    const key = it.t + JSON.stringify(it.params ?? {});
    setAdvice({ key, a: null });
    try { setAdvice({ key, a: await aiExplain({ kind: it.kind, gauge: P.gauge, ...it.params }) }); }
    catch (e) { setAdvice({ key, a: null, err: errorText(e, t, t("Không hỏi được AI")) }); }
  };
  const locRows: [Level, number, number, string][] = [
    ...g.adj.map((a) => ["err", a[0], a[1], t("Hai mũi bắt sợi liền nhau")] as [Level, number, number, string]),
    ...g.list.map((f) => ["warn", f[0], f[1], t("Sợi ngầm {n} mũi (kim {a}–{b})", { n: f[2] - f[1] + 1, a: f[1] + 1, b: f[2] + 1 })] as [Level, number, number, string]),
  ];
  const onLoc = (e: React.SyntheticEvent<HTMLElement>) => jump(Number(e.currentTarget.dataset.r), Number(e.currentTarget.dataset.c));
  const aiHead = cnt.err ? t("Cần sửa {n} lỗi", { n: cnt.err }) : cnt.warn ? t("Đạt, còn {n} cảnh báo", { n: cnt.warn }) : t("Đạt, sẵn sàng xuất");

  /* ---------- thuộc tính ô đang rê ---------- */
  const prop: [string, string][] = (() => {
    const pos = (r: number, c: number) => t("Kim {c}, hàng {r}", { c: c + 1, r: H - r });
    if (!hover) return [[t("Vị trí"), "–"]];
    const [r, c] = hover; if (r < 0 || c < 0 || r >= H || c >= W) return [[t("Vị trí"), "–"]];
    if (!P.mask[r][c]) return [[t("Vị trí"), pos(r, c)], [t("Vùng"), t("Ngoài hình mảnh (cổ/nách), không dệt")]];
    const col = g.m[r][c], used = new Set(g.m[r].filter((v) => v >= 0));
    return [[t("Vị trí"), pos(r, c)], [t("Mũi"), stitchNameT(g.S[r][c], t)], [t("Màu sợi"), `${col} · ${t(P.names[col])}`], [t("Cò sợi"), t("Cò {n}", { n: col + 1 })],
      [t("Vùng"), isRibRow(P, r) ? t("Bo 1×1") : t("Thân")], [t("Chiều chạy hàng"), (H - r) % 2 ? t("trái → phải") : t("phải → trái")], [t("Màu trong hàng"), t("{n} màu", { n: used.size })]];
  })();
  const pc = pieceOf(P.piece);
  const titleMeta = `${P.gauge} · ${t(pc.n)} · ${W}×${H} · ${app.dirty ? t("Có thay đổi chưa lưu") : app.savedAt ? t("Đã lưu {time}", { time: app.savedAt }) : t("Chưa lưu")}`;

  return (
    <section className="view studio-view">
      <div className="cad">
        <div className="cad-top">
          <div className="cad-title"><b title={P.name}>{P.name}</b><small title={titleMeta}>{titleMeta}</small></div>
          <div className="seg" role="group" aria-label={t("Chế độ làm việc")}>
            <button aria-pressed={mode === "basic"} onClick={() => setMode("basic")}>{t("Cơ bản")}</button><button aria-pressed={mode === "expert"} onClick={() => setMode("expert")}>{t("Chuyên sâu")}</button>
          </div>
          <div className="seg" role="group" aria-label={t("Chế độ xem")}>{VIEWS.map(([v, lb]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t(lb)}</button>)}</div>
          <div className="zoombar" role="group" aria-label={t("Thu phóng lưới")}>
            <button title={t("Thu nhỏ lưới (Ctrl −)")} aria-label={t("Thu nhỏ")} disabled={z <= ZMIN} onClick={() => zoomTo(zstep(z, -1))}><Icon n="minus" /></button>
            <button className="zpct" title={t("Về 100%")} aria-label={t("Mức phóng {n}%, bấm để về 100%", { n: zpct(z) })} onClick={() => zoomTo(Z100)}>{zpct(z)}%</button>
            <button title={t("Phóng to lưới (Ctrl +)")} aria-label={t("Phóng to")} disabled={z >= ZMAX} onClick={() => zoomTo(zstep(z, 1))}><Icon n="plus" /></button>
            <button className="zfit" title={t("Vừa khung nhìn")} onClick={fit}>{t("Vừa màn")}</button>
          </div>
          <div className="cad-act">
            <span className={"pill " + (g.list.length ? "warn" : "ok")}>{t("{n} đoạn float", { n: g.list.length })}</span>
            <button className="btn sm" onClick={save} disabled={saving}><Icon n="save" />{saving ? t("Đang lưu…") : t("Lưu")}</button>
            <a className="btn sm primary" href="#xuat">{t("Xuất xưởng")}<Icon n="next" /></a>
          </div>
        </div>
        <div className={"cad-body" + (mode === "basic" ? " basic" : "") + (rclosed ? " rclosed" : "")}>
          <div className="cad-tools" role="toolbar" aria-label={t("Công cụ")} aria-orientation="vertical">
            {([["pen", "Bút chấm (P)", "pen"], ["bucket", "Tô vùng cùng màu/mũi (B)", "bucket"], ["pick", "Hút màu / mũi (I)", "pick"], ["hand", "Kéo khung nhìn (H)", "hand"], ...(mode === "expert" ? [["sel", "Chọn vùng cho lệnh (M)", "sel"] as const] : [])] as const).map(([tl, ti, ic]) => (
              <button key={tl} className="tool" aria-pressed={tool === tl} title={t(ti)} aria-label={t(ti)} onClick={() => chooseTool(tl)}><Icon n={ic} /></button>
            ))}
            <span style={{ flex: 1 }} />
            <button className="tool" title={t("Hoàn tác (Ctrl+Z)")} aria-label={t("Hoàn tác")} disabled={hc.u === 0} onClick={undo}><Icon n="undo" /></button>
            <button className="tool" title={t("Làm lại (Ctrl+Y)")} aria-label={t("Làm lại")} disabled={hc.r === 0} onClick={redo}><Icon n="redo" /></button>
            <button className="tool" title={cbg === "grey" ? t("Nền lưới tối") : t("Nền lưới xám")} aria-label={cbg === "grey" ? t("Nền lưới tối") : t("Nền lưới xám")} aria-pressed={cbg === "dark"} onClick={() => setCbg(cbg === "grey" ? "dark" : "grey")}><span aria-hidden="true">◐</span></button>
            <button className="tool" title={t("Phím tắt (?)")} aria-label={t("Phím tắt")} aria-expanded={keysOpen} aria-controls="keysPop" onClick={() => setKeysOpen((v) => !v)}><span aria-hidden="true">?</span></button>
            <button className="tool" title={t("Ẩn/hiện bảng bên phải")} aria-label={t("Ẩn hiện bảng phải")} onClick={() => setRclosed((v) => !v)}><Icon n="panel" /></button>
          </div>
          {keysOpen && (
            <div className="keys-pop" id="keysPop" role="dialog" aria-label={t("Phím tắt trong Studio")}>
              <h2>{t("Phím tắt trong Studio")}</h2>
              <dl>
                <dt>Ctrl+Z</dt><dd>{t("Hoàn tác")}</dd>
                <dt>Ctrl+Y</dt><dd>{t("Làm lại")} (Ctrl+Shift+Z)</dd>
                <dt>Ctrl+S</dt><dd>{t("Lưu")}</dd>
                <dt>P · B · I · H · M</dt><dd>{t("Bút · Tô vùng · Hút màu · Kéo khung nhìn · Chọn vùng (Chuyên sâu)")}</dd>
                <dt>Ctrl + / − / {t("lăn chuột")}</dt><dd>{t("Thu phóng lưới")}</dd>
                <dt>?</dt><dd>{t("Mở/đóng bảng này")}</dd>
              </dl>
            </div>
          )}
          <div className="cad-main">
            {mode === "expert" && <div className="banner">{t("Chế độ Chuyên sâu: sửa trực tiếp từng mũi bằng mã 0–255 ở thanh dưới. Sửa sai có thể gây lỗi máy; engine kiểm lại sau mỗi lần sửa và khi xuất.")}</div>}
            {view === "stitch" && (
              <div style={{ padding: "4px 16px", fontSize: 12, color: "var(--muted)", background: "var(--surface)", borderBottom: "1px solid var(--line)" }}>
                {t("Ký hiệu lớp mũi: V dệt phải · — dệt trái · · bỏ mũi · U bắt sợi · ←/→ dịch mũi · ◇ chuyển mũi thuần · × vặn thừng (tạm 20/30)")}
              </div>
            )}
            <div className="scroller" ref={sc} data-canvas={cbg}>
              <div className="gridwrap">
                <div className="corner" title={t("Hàng") + " ↑ " + t("Kim") + " →"}><span>{t("Hàng")} ↑<br />{t("Kim")} →</span></div>
                <div className="lfh" title={t("Cò sợi chính của hàng")}>{t("Cò")}</div>
                <canvas className="rulerc" ref={rc} height={24} />
                <div className="funch" title={t("Độ chặt · Tốc độ · Kéo vải · Chiều chạy")}>{t("Chặt·Tốc·Kéo")}</div>
                <canvas className="rulerr" ref={rr} width={44} />
                <canvas className="lfc" ref={lf} width={34} />
                <div className="stage2" style={{ position: "relative" }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); const p = cellAt(e); if (inb(p)) stampAt(id, p); }}
                  onPointerDown={(e) => {
                    if (e.button === 1 || tool === "hand") { const s = sc.current!; pan.current = { x: e.clientX, y: e.clientY, l: s.scrollLeft, t: s.scrollTop }; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault(); return; }
                    if (tool === "sel") {
                      const p = cellAt(e), q: [number, number] = [Math.max(0, Math.min(H - 1, p[0])), Math.max(0, Math.min(W - 1, p[1]))];
                      selDrag.current = q; setSelA([q[0], q[1], q[0], q[1]]); e.currentTarget.setPointerCapture(e.pointerId); return;
                    }
                    down.current = true; lastCell.current = null; e.currentTarget.setPointerCapture(e.pointerId); act(e, true);
                  }}
                  onPointerMove={(e) => {
                    if (pan.current) { const s = sc.current!; s.scrollLeft = pan.current.l - (e.clientX - pan.current.x); s.scrollTop = pan.current.t - (e.clientY - pan.current.y); return; }
                    const p = cellAt(e);
                    if (p[0] >= 0 && p[1] >= 0 && p[0] < H && p[1] < W && (!hover || hover[0] !== p[0] || hover[1] !== p[1])) setHover(p);
                    if (selDrag.current) {
                      const a = selDrag.current, q: [number, number] = [Math.max(0, Math.min(H - 1, p[0])), Math.max(0, Math.min(W - 1, p[1]))];
                      setSelA([Math.min(a[0], q[0]), Math.min(a[1], q[1]), Math.max(a[0], q[0]), Math.max(a[1], q[1])]);
                    }
                    if (down.current && tool === "pen") act(e, false);
                  }}
                  onPointerLeave={() => setHover(null)}>
                  <canvas ref={cv} className="cvx" aria-label={t("Lưới mũi dệt")} />
                  <canvas ref={ov} className="cvx" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }} />
                </div>
                <canvas className="funcc" ref={fc} width={70} />
              </div>
            </div>
            <div className="simpane" ref={simPane} hidden={view !== "split"}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>{t("Mô phỏng vải giản lược: mặt phải hình chữ V, mặt trái gạch ngang, bắt sợi chấm sáng. Không phải mô phỏng máy chạy.")}</div>
              <canvas ref={simRef} />
            </div>
            <div className="cad-pal">
              <div className="pal-group" role="group" aria-label={t("Bảng màu sợi")}><span className="pal-label">{t("Màu sợi")}</span>
                {P.pal.slice(0, g.k).map((c, i) => (
                  <button key={i} className="sw2" aria-pressed={i === paint} title={`${t("Cò {n}", { n: i + 1 })} · ${t(P.names[i])}`} onClick={() => { setPaint(i); if (view === "stitch") setView("grid"); }}><i style={{ background: c }} />{i} {t(P.names[i])}</button>
                ))}
              </div>
              {mode === "basic" ? (
                <div className="pal-group" role="group" aria-label={t("Mẫu con")}><span className="pal-label">{t("Mẫu con (kéo thả)")}</span>
                  {Object.entries(STAMPS).map(([id, s]) => (
                    <button key={id} className="stamp" draggable aria-pressed={tool === "stamp" && stamp === id} title={t("Kéo thả lên lưới, hoặc bấm rồi bấm vào lưới")}
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
                      onClick={() => { setTool("stamp"); setStamp(id); setStatus(t("Mẫu con: {name} (bấm vào lưới để đặt)", { name: t(s[0]) })); }}>{t(s[0])}</button>
                  ))}
                </div>
              ) : (
                <div className="pal-group" role="group" aria-label={t("Mã màu lệnh mũi")}><span className="pal-label">{t("Mã mũi")}</span>
                  <div className="codecol">
                  <div className="codegroups" role="group" aria-label={t("Nhóm mã")}>
                    {[["all", "Tất cả"], ...CODE_GROUPS.map((g) => [g.id, g.vi]), ["free", "Chưa gán"]].map(([id, label]) => (
                      <button key={id} aria-pressed={codeGroup === id} onClick={() => setCodeGroup(id)}>{t(label)}</button>
                    ))}
                  </div>
                  <div className="codegrid">
                    {Array.from({ length: MAX_CODE + 1 }, (_, k) => {
                      const def = CODES[k], cd = CODE_MAP[k];
                      if (codeGroup === "free" ? !!cd : codeGroup !== "all" && cd?.group !== codeGroup) return null;
                      return <button key={k} className="code" style={def ? { background: def[1], color: readableTextColor(def[1]) } : { background: "transparent" }} data-free={!def || undefined} aria-pressed={k === pen} title={`${k} · ${stitchNameT(k, t)}`} aria-label={t("Mã {k}: {name}", { k, name: stitchNameT(k, t) })}
                        onClick={() => { setPen(k); if (view !== "stitch") setView("stitch"); }}>{k}</button>;
                    })}
                  </div>
                  </div>
                  <div className="codeinfo"><label className="codein">{t("Mã")} <input type="number" min={0} max={MAX_CODE} value={pen} aria-label={t("Nhập mã mũi 0–255")} onChange={(e) => { const v = Math.round(+e.target.value); if (v >= 0 && v <= MAX_CODE) { setPen(v); if (view !== "stitch") setView("stitch"); } }} /></label>
                    <b>{stitchNameT(pen, t)}{isUnverified(pen) && <i className="tmp">{t("chưa kiểm chứng")}</i>}</b>
                    {CODE_MAP[pen] && <span>{t("Nhóm")}: {t(CODE_GROUPS.find((g) => g.id === CODE_MAP[pen].group)?.vi ?? "")}{CODE_MAP[pen].note ? ` · ${t(CODE_MAP[pen].note!)}` : ""}</span>}
                    <span title={isUnverified(pen) ? t("Chưa kiểm chứng với file .dat thật. Xưởng quy ước ý nghĩa cuối cùng.") : t("Theo quy ước KnitPaint (tạm, chờ bảng mã của xưởng). Mã chưa gán vẫn dùng được, xưởng quy ước ý nghĩa.")}>{isUnverified(pen) ? t("Chưa kiểm chứng với file .dat thật.") : t("Theo KnitPaint, chờ bảng mã xưởng.")}</span></div>
                </div>
              )}
            </div>
          </div>
          <aside className="cad-right" aria-label={t("Bảng thuộc tính")}>
            <div className="rtabs" role="tablist">
              {([["quick", "Chỉnh nhanh"], ["cfg", "Cấu hình"], ["ai", "AI kiểm"], ["prop", "Mũi"], ...(mode === "expert" ? [["cmd", "Lệnh"]] : [])] as [Tab, string][]).map(([tb, l]) => (
                <button key={tb} role="tab" aria-selected={tab === tb} onClick={() => setTab(tb)}>{t(l)}{tb === "ai" && cnt.err + cnt.warn > 0 && <span className={"tabn " + (cnt.err ? "err" : "warn")} aria-label={t("{n} mục cần xem", { n: cnt.err + cnt.warn })}>{cnt.err + cnt.warn}</span>}</button>
              ))}
            </div>
            {tab === "quick" && (
              <div className="rpane" role="tabpanel">
                <section className="pgroup" aria-labelledby="pg-color">
                  <h3 id="pg-color">{t("Màu và độ sạch")}</h3>
                  <ParamField id="sColors" label={t("Số màu sợi")} value={set.colors} min={2} max={Math.max(2, Math.min(P.pal.length, G.maxColors))} unit={t("màu")}
                    help={t("Gộp màu về màu gần nhất. Tối đa {n} màu (giới hạn số màu mỗi hàng).", { n: G.maxColors })} onChange={(v) => setSet("colors", v)} />
                  <ParamField id="sClean" label={t("Độ sạch nhiễu")} value={set.clean} min={0} max={8} unit={t("mũi")}
                    help={t("Xóa cụm lẻ nhỏ hơn N mũi.")} onChange={(v) => setSet("clean", v)} />
                </section>
                <section className="pgroup" aria-labelledby="pg-back">
                  <h3 id="pg-back">{t("Mặt sau và sợi nổi")}</h3>
                  <div className="pfield">
                    <div className="pfield-head"><label htmlFor="sBack">{t("Kiểu mặt sau")}</label><GuideHint id="mat-sau" /></div>
                    <select id="sBack" className="pselect" value={set.back ?? "float"} onChange={(e) => setSet("back", e.target.value as BackStyle)}>{BACK_STYLES.map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select>
                    <p className="phelp">{set.back === "bag" ? t("Mặt sau đặc, không kiểm float.") : t("Mắt chim và thang tạm dùng cùng ngưỡng float, chờ thợ xác nhận.")}</p>
                  </div>
                  <ParamField id="sFloat" label={t("Ngưỡng float")} value={set.fl} min={3} max={9} def={G.fl} unit={t("mũi")} extra={<GuideHint id="float" />}
                    help={t("Sợi trôi mặt sau dài hơn N mũi thì báo. Mặc định {gauge}: {fl} (khoảng {a}–{b}, số tạm).", { gauge: P.gauge, fl: G.fl, a: G.flRange[0], b: G.flRange[1] })} onChange={(v) => setSet("fl", v)} />
                </section>
                <section className="pgroup" aria-labelledby="pg-cell">
                  <h3 id="pg-cell">{t("Tỷ lệ ô lưới")}</h3>
                  <ParamField id="sRatio" label={t("Tỷ lệ ô ngang/dọc")} value={set.ratio} min={50} max={130} scale={100} def={defaultRatio(G)}
                    help={t("Theo mật độ kim/hàng; chỉnh khi ảnh bị dẹt/phình sau khi dệt thử.")} onChange={(v) => setSet("ratio", v)} />
                </section>
                <button className="btn primary" style={{ width: "100%" }} onClick={() => { setAiFilter("all"); setAiSel(0); setTab("ai"); app.toast(t("Engine đã kiểm lại {n} hàng", { n: H })); }}>{t("Kiểm mũi lại")}</button>
              </div>
            )}
            {tab === "cfg" && (
              <div className="rpane" role="tabpanel">
                <p className="muted" style={{ margin: "0 0 10px", fontSize: 12.5 }}>{t("Engine điền từ nguồn và hồ sơ máy. Chỉnh lại nếu xưởng chạy khác.")}</p>
                <ul className="cfg">
                  <li><span className="k">{t("Hình mảnh")}</span><span className="v">{t(pc.n)}</span></li>
                  <li><span className="k">{t("Cỡ kim")}</span><span className="v">{P.gauge}</span></li>
                  <li><span className="k">{t("Khổ rộng")}</span><span className="v">{vn(P.wcm)} cm = {W} {t("kim")}</span></li>
                  <li><span className="k">{t("Số hàng")}</span><span className="v">{H} {t("hàng")} (~{vn(P.hcm)} cm) {G.pending && <i className="tmp">{t("số tạm, chờ xưởng")}</i>}</span></li>
                  <li><span className="k">{t("Bo")}</span><span className="v">{P.rib === "hem" ? t("Bo 1×1 gấu áo, {n} hàng", { n: P.ribN }) : t("Bo 1×1, 2 hàng trên và dưới")}</span></li>
                  <li><span className="k">{t("Số màu và cò sợi")}</span><span className="v">{t("{k} màu, cò sợi 1–{k}", { k: g.k })}</span></li>
                  <li><span className="k">{t("Mật độ hàng")}</span><span className="v">{vn(G.rpc.toFixed(1))} {t("hàng/cm")} <i className="tmp">{t("số tạm, chờ xưởng")}</i></span></li>
                  <li><span className="k">{t("Nguồn")}</span><span className="v">{originText(P.origin, t)}</span></li>
                </ul>
                <details style={{ marginTop: 12, fontSize: 13 }}><summary style={{ cursor: "pointer", fontWeight: 600, minHeight: 32 }}>{t("Nâng cao (dành cho thợ máy)")}</summary>
                  <ul className="cfg" style={{ marginTop: 8 }}><li><span className="k">{t("Tốc độ xe dệt")}</span><span className="v">{t("theo mẫu máy")} <i className="tmp">{t("chờ xưởng")}</i></span></li><li><span className="k">{t("Độ chặt từng cò")}</span><span className="v">{t("mặc định")} <i className="tmp">{t("chờ xưởng")}</i></span></li><li><span className="k">{t("Hướng chạy hàng đầu")}</span><span className="v">{t("trái → phải")}</span></li></ul>
                  <h4 style={{ margin: "14px 0 4px", fontSize: 13 }}>{t("Option Line (cột chức năng L/R)")} <i className="tmp">{t("chưa kiểm chứng")}</i></h4>
                  <p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}>{t("Các cột chức năng hai bên lưới trong file .dat. Chưa kiểm chứng với file .dat thật; ưu tiên kiểm R3, R6, L10.")}</p>
                  <div className="tw"><table className="loc"><thead><tr><th>{t("Cột")}</th><th>{t("Chức năng")}</th><th>{t("Ưu tiên kiểm")}</th></tr></thead><tbody>
                    {OPTION_LINES.map((o) => (
                      <tr key={o.side + o.n} title={`${t("Tài liệu KnitPaint")}: ${o.doc || "–"}\nknitout_to_dat_python: ${o.ref || "–"}`}><td className="mono">{o.side}{o.n}</td><td>{t(o.vi)}{o.status === "conflict" && <i className="tmp">{t("hai nguồn lệch nhau")}</i>}</td><td>{o.p1 ? o.p1 : ""}</td></tr>
                    ))}
                  </tbody></table></div>
                </details>
              </div>
            )}
            {tab === "ai" && (
              <div className="rpane" role="tabpanel"><div aria-live="polite">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div><div className="muted" style={{ fontSize: 12 }}>{t("Engine đã kiểm mũi · AI giải thích khi cần")}</div><div style={{ fontSize: 19, fontWeight: 600, color: cnt.err ? "var(--err)" : cnt.warn ? "var(--warn)" : "var(--ok)" }}>{aiHead}</div></div>
                  <span className="chip">{mode === "basic" ? t("Cơ bản") : t("Chuyên sâu")}</span>
                </div>
                <div className="segbar" aria-hidden="true">{([["e", cnt.err], ["w", cnt.warn], ["v", cnt.info], ["o", cnt.ok]] as const).filter((s) => s[1]).map((s) => <i key={s[0]} className={s[0]} style={{ flex: s[1] }} />)}</div>
                <div className="fchips" role="group" aria-label={t("Lọc kết quả")}>
                  {([["all", "Tất cả", items.length], ["err", "Lỗi", cnt.err], ["warn", "Cảnh báo", cnt.warn], ["info", "Cần xác minh", cnt.info], ["ok", "Đạt", cnt.ok]] as const).filter((f) => f[0] === "all" || f[2]).map((f) => (
                    <button key={f[0]} className="fchip" aria-pressed={aiFilter === f[0]} onClick={() => { setAiFilter(f[0]); setAiSel(0); }}>{t(f[1])} <b>{f[2]}</b></button>
                  ))}
                </div>
                <ul className="ailist" role="listbox" aria-label={t("Kết quả kiểm")}>
                  {vis.map((it, ix) => (
                    <li key={it.t + ix} role="option" aria-selected={it === sel} tabIndex={0} onClick={() => setAiSel(ix)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAiSel(ix); } }}>
                      <span className={"pill " + it.l}>{t(LAB[it.l])}</span><span>{it.t}</span>
                    </li>
                  ))}
                </ul>
                <div className="detail">
                  {!sel ? t("Không có mục nào ở bộ lọc này.") : (
                    <>
                      <h4>{t(LAB[sel.l])} · {sel.t}</h4><p>{sel.d}</p>
                      <div className="row">
                        {sel.act === "apply" && <button className="btn primary" onClick={applyTuck}>{t(AUTO_TUCK_LABEL)}</button>}
                        {sel.act === "adj" && <button className="btn" onClick={() => jump(g.adj[0][0], g.adj[0][1])}>{t("Xem trên lưới")}</button>}
                        {(sel.kind === "float" || sel.kind === "bed_width") && <button className="btn" onClick={() => openGuide(sel.kind === "float" ? "float" : "may")}><Icon n="info" />{t("Đọc hướng dẫn")}</button>}
                        {sel.kind && sel.l !== "ok" && <button className="btn" onClick={() => explain(sel)}><Icon n="spark" />{t("AI giải thích")}</button>}
                      </div>
                      {advice && advice.key === advKey && (
                        <div className="advice">
                          {!advice.a && !advice.err && <span className="muted"><span className="spin" /> {t("AI đang soạn lời giải thích…")}</span>}
                          {advice.err && <span style={{ color: "var(--err)" }}>{advice.err}</span>}
                          {advice.a && <>
                            <b>{t("Vì sao:")}</b> {advice.a.why}
                            <ul>{advice.a.fix.map((f) => <li key={f}>{f}</li>)}</ul>
                            {advice.a.machine_note && <p style={{ margin: "6px 0 0" }}><b>{t("Ghi chú máy:")}</b> {advice.a.machine_note}</p>}
                            <small>{t("Giải thích bởi {name}.", { name: advice.a.provider_label })}{advice.a.fallback_reason ? " " + advice.a.fallback_reason : ""} {t("AI chỉ giải thích, không tự sửa lưới.")}</small>
                          </>}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <h4 style={{ margin: "16px 0 6px", fontSize: 14 }}>{t("Vị trí lỗi (Locate)")} <span className="chip" style={{ padding: "0 7px" }}>{locRows.length}</span></h4>
                <p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}>{t("Bấm một dòng để nhảy tới hàng/kim trên lưới.")}</p>
                <div className="tw" style={{ maxHeight: 240, overflow: "auto" }}><table className="loc"><thead><tr><th>{t("Mức")}</th><th>{t("Hàng")}</th><th>{t("Kim")}</th><th>{t("Nội dung")}</th></tr></thead><tbody>
                  {locRows.length ? locRows.slice(0, 60).map((r, i) => (
                    <tr key={i} tabIndex={0} data-r={r[1]} data-c={r[2]} onClick={onLoc} onKeyDown={(e) => { if (e.key === "Enter") onLoc(e); }}>
                      <td><span className={"pill " + r[0]}>{r[0] === "err" ? t("Lỗi") : t("Cảnh báo")}</span></td><td className="mono">{rowNo(P, r[1])}</td><td className="mono">{r[2] + 1}</td><td>{r[3]}</td>
                    </tr>
                  )) : <tr><td colSpan={4} className="muted">{t("Không có vị trí lỗi.")}</td></tr>}
                </tbody></table></div>
              </div></div>
            )}
            {tab === "cmd" && mode === "expert" && (
              <CommandsPanel P={P} g={g} G={G} lock={lock} setLock={setLock} sel={selA} setSel={setSelA} baseArea={baseArea} setBaseArea={setBaseArea} run={runCommands} plan={planFn} />
            )}
            {tab === "prop" && (
              <div className="rpane" role="tabpanel">
                <p className="muted" style={{ margin: "0 0 10px", fontSize: 12.5 }}>{t("Rê chuột (hoặc chạm) lên lưới để xem từng mũi.")}</p>
                <ul className="cfg">{prop.map(([k, v]) => <li key={k}><span className="k">{k}</span><span className="v">{v}</span></li>)}</ul>
              </div>
            )}
          </aside>
        </div>
        <div className="cad-status" role="status">
          <span>{hover ? t("Kim {c} · Hàng {r}", { c: hover[1] + 1, r: H - hover[0] }) : t("Kim – · Hàng –")}</span>
          <span>{t("Phóng {n}%", { n: zpct(z) })}</span>
          <span>{t("Tối đa {n} màu/hàng", { n: g.maxc })}{g.maxc > G.maxColors ? " " + t("(vượt)") : ""}</span>
          <span>{status || t(TN[tool])}</span>
        </div>
      </div>
    </section>
  );
}
