"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon";
import { freshWz, go, hhmm, useApp, vn } from "../store";
import { aiExplain, type Advice } from "@/lib/api";
import { CODES, pieceOf, stitchName } from "@/lib/knit/constants";
import { autoTuck, computeGrid, isRibRow, isTuck } from "@/lib/knit/engine";
import { simTo } from "@/lib/knit/render";
import { saveDoc } from "@/lib/knit/docio";
import { checkGrid, rowNo, type Issue, type Level } from "@/lib/knit/checks";
import type { Doc, Edit, GridResult, Project } from "@/lib/knit/types";

const CELL = 8;
type Mode = "basic" | "expert";
type View = "grid" | "wool" | "stitch" | "float" | "split";
type Tool = "pen" | "bucket" | "pick" | "hand" | "stamp";
type Tab = "quick" | "cfg" | "ai" | "prop";
const TN: Record<Tool, string> = { pen: "Bút chấm", bucket: "Tô vùng", pick: "Hút màu/mũi", hand: "Kéo khung nhìn", stamp: "Mẫu con" };
const LAB: Record<Level, string> = { ok: "Đạt", warn: "Cảnh báo", err: "Lỗi", info: "Cần xác minh" };
const VIEWS: [View, string][] = [["grid", "Lưới màu"], ["wool", "Vân sợi"], ["stitch", "Lớp mũi"], ["float", "Float"], ["split", "Song song"]];
interface Hist { k: "e" | "s"; n: number }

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
  return (
    <section className="view studio-view">
      <div className="empty"><span className="ring"><Icon n="pen" /></span><h1 tabIndex={-1} style={{ fontSize: 19 }}>Chưa mở mẫu nào</h1>
        <p>Studio cần một mẫu để sửa. Mở mẫu từ thư viện hoặc tạo mẫu mới.</p>
        <div className="row" style={{ justifyContent: "center" }}><a className="btn" href="#thu-vien">Mở từ thư viện</a><button className="btn primary" onClick={() => { app.setWz(() => freshWz()); go("tao-moi/1"); }}>Tạo mẫu mới</button></div></div>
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
  const doc = app.doc!;
  const P = doc.P, W = P.W, H = P.H, G = app.gauges[P.gauge];
  const [mode, setModeS] = useState<Mode>("basic");
  const [view, setView] = useState<View>("grid");
  const [tool, setTool] = useState<Tool>("pen");
  const [stamp, setStamp] = useState<string | null>(null);
  const [z, setZ] = useState(5);
  const [paint, setPaint] = useState(Math.min(1, P.pal.length - 1));
  const [pen, setPen] = useState(1);
  const [tab, setTab] = useState<Tab>("quick");
  const [rclosed, setRclosed] = useState(false);
  const [aiFilter, setAiFilter] = useState<Level | "all">("all");
  const [aiSel, setAiSel] = useState(0);
  const [hover, setHover] = useState<[number, number] | null>(null);
  const [status, setStatus] = useState("");
  const [advice, setAdvice] = useState<{ key: string; a: Advice | null; err?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const cv = useRef<HTMLCanvasElement>(null), ov = useRef<HTMLCanvasElement>(null), sc = useRef<HTMLDivElement>(null);
  const rc = useRef<HTMLCanvasElement>(null), rr = useRef<HTMLCanvasElement>(null), lf = useRef<HTMLCanvasElement>(null), fc = useRef<HTMLCanvasElement>(null);
  const simRef = useRef<HTMLCanvasElement>(null), simPane = useRef<HTMLDivElement>(null);
  const hist = useRef<Hist[]>([]), redoS = useRef<{ k: "e" | "s"; items: Edit[] }[]>([]);
  const down = useRef(false), pan = useRef<{ x: number; y: number; l: number; t: number } | null>(null), lastCell = useRef<[number, number] | null>(null);
  const flash = useRef<ReturnType<typeof setInterval> | null>(null);

  const set = doc.set;
  const g: GridResult = useMemo(() => computeGrid(P, set, doc.edits, doc.sedits), [P, set, doc.edits, doc.sedits]);
  const items = useMemo(() => checkGrid(P, g, set, G, mode === "expert", doc.edits.length + doc.sedits.length), [P, g, set, G, mode, doc.edits.length, doc.sedits.length]);
  const rowH = (z * set.ratio) / 100;
  const ch = Math.max(2, Math.round((CELL * set.ratio) / 100));
  const layerS = view === "stitch";

  /* ---------- thay đổi dữ liệu ---------- */
  const commit = useCallback((next: Partial<Pick<Doc, "set" | "edits" | "sedits">>) => app.updateDoc({ ...doc, ...next }), [app, doc]);
  const push = (k: "e" | "s", add: Edit[]) => {
    if (!add.length) return;
    hist.current.push({ k, n: add.length }); redoS.current = [];
    commit(k === "e" ? { edits: [...doc.edits, ...add] } : { sedits: [...doc.sedits, ...add] });
  };
  const undo = () => {
    const h = hist.current.pop(); if (!h) return;
    const arr = (h.k === "s" ? doc.sedits : doc.edits).slice(), items = arr.splice(arr.length - h.n, h.n);
    redoS.current.push({ k: h.k, items });
    commit(h.k === "s" ? { sedits: arr } : { edits: arr });
  };
  const redo = () => {
    const h = redoS.current.pop(); if (!h) return;
    hist.current.push({ k: h.k, n: h.items.length });
    commit(h.k === "s" ? { sedits: [...doc.sedits, ...h.items] } : { edits: [...doc.edits, ...h.items] });
  };
  const setSet = (k: keyof typeof set, v: number) => {
    const ns = { ...set, [k]: v };
    if (k === "colors" && paint >= v) setPaint(0);
    commit({ set: ns });
  };
  const applyTuck = () => {
    const add = autoTuck(P, set, doc.edits, doc.sedits);
    push("s", add);
    app.toast(add.length ? `Engine đã chèn ${add.length} mũi bắt sợi` : "Không chèn được thêm mũi bắt sợi");
  };

  /* ---------- lưu ---------- */
  const save = useCallback(async () => {
    if (!app.online) { app.toast("Chưa kết nối máy chủ, chưa lưu được. Bấm Thử lại ở dải đỏ phía trên."); return false; }
    setSaving(true);
    try {
      const id = await saveDoc(doc, G);
      app.updateDoc({ ...doc, serverId: id }, false);
      app.setDirty(false); app.setSavedAt(hhmm());
      app.toast(`Đã lưu “${P.name}” vào thư viện`);
      return true;
    } catch (e) {
      app.toast(e instanceof Error ? e.message : "Không lưu được");
      return false;
    } finally { setSaving(false); }
  }, [app, doc, G, P.name]);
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
      ctx.strokeStyle = "#111"; ctx.lineWidth = 1.4; ctx.beginPath();
      const cx = x + CELL / 2, cy = y + ch / 2;
      if (mode === "expert" && CODES[t]) { ctx.fillStyle = CODES[t][1]; ctx.globalAlpha = 0.55; ctx.fillRect(x, y, CELL, ch); ctx.globalAlpha = 1; }
      if (t === 1 || t === 3) { ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(cx, y + ch - 2); ctx.lineTo(x + CELL - 1.5, y + 2); }
      if (t === 2 || t === 3) { ctx.moveTo(x + 1.5, cy); ctx.lineTo(x + CELL - 1.5, cy); }
      else if (t === 16) ctx.arc(cx, cy, 1, 0, 6.3);
      else if (isTuck(t)) { ctx.strokeStyle = "#7a1f9e"; ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(x + 1.5, y + ch - 3); ctx.lineTo(x + CELL - 1.5, y + ch - 3); ctx.lineTo(x + CELL - 1.5, y + 2); }
      else if (t === 20 || t === 30 || t === 6 || t === 7) { ctx.moveTo(x + 1.5, y + 2); ctx.lineTo(x + CELL - 1.5, y + ch - 2); ctx.moveTo(x + CELL - 1.5, y + 2); ctx.lineTo(x + 1.5, y + ch - 2); }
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
    if (!hover) return;
    const [r, c] = hover;
    x.strokeStyle = "#fff"; x.lineWidth = 3; x.strokeRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    x.strokeStyle = "#0b57d0"; x.lineWidth = 1.5; x.strokeRect(c * CELL + 1, r * ch + 1, CELL - 2, ch - 2);
    x.fillStyle = "rgba(11,87,208,.12)"; x.fillRect(0, r * ch, o.width, ch);
  }, [hover, ch, g, view, z]);

  /* vừa màn khi mở / đổi chế độ */
  const fit = useCallback(() => {
    const s = sc.current; if (!s) return;
    const avail = s.clientWidth - (mode === "expert" ? 150 : 48), availH = s.clientHeight - 30;
    let nz = Math.min(avail / W, availH / ((H * set.ratio) / 100));
    nz = Math.max(2, Math.min(24, Math.floor(nz * 10) / 10));
    setZ(nz);
  }, [mode, W, H, set.ratio]);
  useEffect(() => {
    const t = requestAnimationFrame(() => { if (window.innerWidth <= 900) setRclosed(true); fit(); });
    return () => cancelAnimationFrame(t);
    // chỉ khi mở mẫu / đổi chế độ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const setMode = (m: Mode) => { setModeS(m); if (m === "expert") setView("stitch"); else if (view === "stitch") setView("grid"); };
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
    setStatus(`Đã đặt mẫu con: ${s[0]}. Engine đã kiểm lại.`);
  };
  const act = (e: React.PointerEvent, first: boolean) => {
    const p = cellAt(e); if (!inb(p)) return;
    if (tool === "pen") {
      if (!first && lastCell.current && lastCell.current[0] === p[0] && lastCell.current[1] === p[1]) return;
      lastCell.current = p;
      if (layerS) {
        if (mode !== "expert") { setStatus("Lớp mũi chỉ xem ở chế độ Cơ bản. Chuyển sang Chuyên sâu để sửa mũi."); return; }
        push("s", [[p[0], p[1], pen]]);
      } else push("e", [[p[0], p[1], paint]]);
    } else if (tool === "bucket" && first) push(layerS ? "s" : "e", fill(p));
    else if (tool === "stamp" && first && stamp) stampAt(stamp, p);
    else if (tool === "pick" && first) {
      if (layerS) { setPen(g.S[p[0]][p[1]]); setStatus("Đã hút: " + stitchName(g.S[p[0]][p[1]])); }
      else { setPaint(g.m[p[0]][p[1]]); setStatus("Đã hút: " + P.names[g.m[p[0]][p[1]]]); }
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
      const tag = ((e.target as HTMLElement).tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = e.key.toLowerCase(), mod = e.ctrlKey || e.metaKey;
      if (mod && k === "z") { e.preventDefault(); if (e.shiftKey) redo(); else undo(); return; }
      if (mod && k === "y") { e.preventDefault(); redo(); return; }
      if (mod && k === "s") { e.preventDefault(); save(); return; }
      const m = ({ p: "pen", b: "bucket", i: "pick", h: "hand" } as Record<string, Tool>)[k];
      if (m && !mod) chooseTool(m);
    };
  });
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", h);
    const up = () => { down.current = false; pan.current = null; };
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
    catch (e) { setAdvice({ key, a: null, err: e instanceof Error ? e.message : "Không hỏi được AI" }); }
  };
  const locRows: [Level, number, number, string][] = [
    ...g.adj.map((a) => ["err", a[0], a[1], "Hai mũi bắt sợi liền nhau"] as [Level, number, number, string]),
    ...g.list.map((f) => ["warn", f[0], f[1], `Sợi ngầm ${f[2] - f[1] + 1} mũi (kim ${f[1] + 1}–${f[2] + 1})`] as [Level, number, number, string]),
  ];
  const onLoc = (e: React.SyntheticEvent<HTMLElement>) => jump(Number(e.currentTarget.dataset.r), Number(e.currentTarget.dataset.c));
  const aiHead = cnt.err ? `Cần sửa ${cnt.err} lỗi` : cnt.warn ? `Đạt, còn ${cnt.warn} cảnh báo` : "Đạt, sẵn sàng xuất";

  /* ---------- thuộc tính ô đang rê ---------- */
  const prop: [string, string][] = (() => {
    if (!hover) return [["Vị trí", "–"]];
    const [r, c] = hover; if (r < 0 || c < 0 || r >= H || c >= W) return [["Vị trí", "–"]];
    if (!P.mask[r][c]) return [["Vị trí", `Kim ${c + 1}, hàng ${H - r}`], ["Vùng", "Ngoài hình mảnh (cổ/nách), không dệt"]];
    const col = g.m[r][c], used = new Set(g.m[r].filter((v) => v >= 0));
    return [["Vị trí", `Kim ${c + 1}, hàng ${H - r}`], ["Mũi", stitchName(g.S[r][c])], ["Màu sợi", `${col} · ${P.names[col]}`], ["Cò sợi", `Cò ${col + 1}`],
      ["Vùng", isRibRow(P, r) ? "Bo 1×1" : "Thân"], ["Chiều chạy hàng", (H - r) % 2 ? "trái → phải" : "phải → trái"], ["Màu trong hàng", `${used.size} màu`]];
  })();
  const pc = pieceOf(P.piece);

  return (
    <section className="view studio-view">
      <div className="cad">
        <div className="cad-top">
          <div className="cad-title"><b>{P.name}</b><small>{P.gauge} · {pc.n} · {W}×{H} · {app.dirty ? "Có thay đổi chưa lưu" : app.savedAt ? `Đã lưu ${app.savedAt}` : "Chưa lưu"}</small></div>
          <div className="seg" role="group" aria-label="Chế độ làm việc">
            <button aria-pressed={mode === "basic"} onClick={() => setMode("basic")}>Cơ bản</button><button aria-pressed={mode === "expert"} onClick={() => setMode("expert")}>Chuyên sâu</button>
          </div>
          <div className="seg" role="group" aria-label="Chế độ xem">{VIEWS.map(([v, t]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{t}</button>)}</div>
          <div className="row" style={{ gap: 4 }} role="group" aria-label="Thu phóng">
            <button className="tool" title="Thu nhỏ" aria-label="Thu nhỏ" onClick={() => setZ((v) => Math.max(2, v - 2))}><Icon n="minus" /></button>
            <input type="range" min={2} max={24} value={Math.round(z)} aria-label="Mức phóng" style={{ width: 90 }} onChange={(e) => setZ(+e.target.value)} />
            <button className="tool" title="Phóng to" aria-label="Phóng to" onClick={() => setZ((v) => Math.min(24, v + 2))}><Icon n="plus" /></button>
            <button className="btn sm" onClick={fit}>Vừa màn</button>
          </div>
          <span className="sp" />
          <span className={"pill " + (g.list.length ? "warn" : "ok")}>{g.list.length} đoạn float</span>
          <button className="btn sm" onClick={save} disabled={saving}><Icon n="save" />{saving ? "Đang lưu…" : "Lưu"}</button>
          <a className="btn sm primary" href="#xuat">Xuất xưởng<Icon n="next" /></a>
        </div>
        <div className={"cad-body" + (mode === "basic" ? " basic" : "") + (rclosed ? " rclosed" : "")}>
          <div className="cad-tools" role="toolbar" aria-label="Công cụ" aria-orientation="vertical">
            {([["pen", "Bút chấm (P)", "pen"], ["bucket", "Tô vùng cùng màu/mũi (B)", "bucket"], ["pick", "Hút màu / mũi (I)", "pick"], ["hand", "Kéo khung nhìn (H)", "hand"]] as const).map(([t, ti, ic]) => (
              <button key={t} className="tool" aria-pressed={tool === t} title={ti} aria-label={ti} onClick={() => chooseTool(t)}><Icon n={ic} /></button>
            ))}
            <span style={{ flex: 1 }} />
            <button className="tool" title="Hoàn tác (Ctrl+Z)" aria-label="Hoàn tác" onClick={undo}><Icon n="undo" /></button>
            <button className="tool" title="Làm lại (Ctrl+Y)" aria-label="Làm lại" onClick={redo}><Icon n="redo" /></button>
            <button className="tool" title="Ẩn/hiện bảng bên phải" aria-label="Ẩn hiện bảng phải" onClick={() => setRclosed((v) => !v)}><Icon n="panel" /></button>
          </div>
          <div className="cad-main">
            {mode === "expert" && <div className="banner">Chế độ Chuyên sâu: sửa trực tiếp từng mũi bằng mã màu 0–39 ở thanh dưới. Sửa sai có thể gây lỗi máy; engine kiểm lại sau mỗi lần sửa và khi xuất.</div>}
            <div className="scroller" ref={sc} onWheel={(e) => { if (e.ctrlKey) setZ((v) => Math.max(2, Math.min(24, v + (e.deltaY < 0 ? 1 : -1)))); }}>
              <div className="gridwrap">
                <div className="corner"><span>Hàng ↑<br />Kim →</span></div>
                <div className="lfh" title="Cò sợi chính của hàng">Cò</div>
                <canvas className="rulerc" ref={rc} height={24} />
                <div className="funch" title="Độ chặt · Tốc độ · Kéo vải · Chiều chạy">Chặt·Tốc·Kéo</div>
                <canvas className="rulerr" ref={rr} width={44} />
                <canvas className="lfc" ref={lf} width={34} />
                <div className="stage2" style={{ position: "relative" }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => { e.preventDefault(); const id = e.dataTransfer.getData("text/plain"); const p = cellAt(e); if (inb(p)) stampAt(id, p); }}
                  onPointerDown={(e) => {
                    if (e.button === 1 || tool === "hand") { const s = sc.current!; pan.current = { x: e.clientX, y: e.clientY, l: s.scrollLeft, t: s.scrollTop }; e.currentTarget.setPointerCapture(e.pointerId); e.preventDefault(); return; }
                    down.current = true; lastCell.current = null; e.currentTarget.setPointerCapture(e.pointerId); act(e, true);
                  }}
                  onPointerMove={(e) => {
                    if (pan.current) { const s = sc.current!; s.scrollLeft = pan.current.l - (e.clientX - pan.current.x); s.scrollTop = pan.current.t - (e.clientY - pan.current.y); return; }
                    const p = cellAt(e);
                    if (p[0] >= 0 && p[1] >= 0 && p[0] < H && p[1] < W && (!hover || hover[0] !== p[0] || hover[1] !== p[1])) setHover(p);
                    if (down.current && tool === "pen") act(e, false);
                  }}
                  onPointerLeave={() => setHover(null)}>
                  <canvas ref={cv} className="cvx" aria-label="Lưới mũi dệt" />
                  <canvas ref={ov} className="cvx" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }} />
                </div>
                <canvas className="funcc" ref={fc} width={70} />
              </div>
            </div>
            <div className="simpane" ref={simPane} hidden={view !== "split"}>
              <div className="muted" style={{ fontSize: 12, marginBottom: 6 }}>Mô phỏng vải giản lược: mặt phải hình chữ V, mặt trái gạch ngang, bắt sợi chấm sáng. Không phải mô phỏng máy chạy.</div>
              <canvas ref={simRef} />
            </div>
            <div className="cad-pal">
              <div className="pal-group" role="group" aria-label="Bảng màu sợi"><span className="pal-label">Màu sợi</span>
                {P.pal.slice(0, g.k).map((c, i) => (
                  <button key={i} className="sw2" aria-pressed={i === paint} title={`Cò ${i + 1} · ${P.names[i]}`} onClick={() => { setPaint(i); if (view === "stitch") setView("grid"); }}><i style={{ background: c }} />{i} {P.names[i]}</button>
                ))}
              </div>
              {mode === "basic" ? (
                <div className="pal-group" role="group" aria-label="Mẫu con"><span className="pal-label">Mẫu con (kéo thả)</span>
                  {Object.entries(STAMPS).map(([id, s]) => (
                    <button key={id} className="stamp" draggable aria-pressed={tool === "stamp" && stamp === id} title="Kéo thả lên lưới, hoặc bấm rồi bấm vào lưới"
                      onDragStart={(e) => e.dataTransfer.setData("text/plain", id)}
                      onClick={() => { setTool("stamp"); setStamp(id); setStatus(`Mẫu con: ${s[0]} (bấm vào lưới để đặt)`); }}>{s[0]}</button>
                  ))}
                </div>
              ) : (
                <div className="pal-group" role="group" aria-label="Mã màu lệnh mũi"><span className="pal-label">Mã mũi</span>
                  <div className="codegrid">
                    {Array.from({ length: 40 }, (_, k) => {
                      const def = CODES[k];
                      return <button key={k} className="code" style={{ background: def ? def[1] : "transparent" }} aria-disabled={!def || undefined} aria-pressed={k === pen} title={`${k} · ${stitchName(k)}`} aria-label={`Mã ${k}: ${stitchName(k)}`}
                        onClick={() => { if (!def) return; setPen(k); if (view !== "stitch") setView("stitch"); }}>{k}</button>;
                    })}
                  </div>
                  <div className="codeinfo"><b>Mã {pen} · {stitchName(pen)}</b><span>Theo quy ước KnitPaint (tạm, chờ bảng mã của xưởng)</span></div>
                </div>
              )}
            </div>
          </div>
          <aside className="cad-right" aria-label="Bảng thuộc tính">
            <div className="rtabs" role="tablist">
              {([["quick", "Chỉnh nhanh"], ["cfg", "Cấu hình"], ["ai", "AI kiểm"], ["prop", "Mũi"]] as [Tab, string][]).map(([t, l]) => (
                <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{l}{t === "ai" && <> <span className="chip" style={{ padding: "0 7px" }}>{cnt.err + cnt.warn}</span></>}</button>
              ))}
            </div>
            {tab === "quick" && (
              <div className="rpane" role="tabpanel"><div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                <div className="ctl"><label htmlFor="sColors">Số màu sợi <output>{set.colors}</output></label><input id="sColors" type="range" min={2} max={Math.max(2, Math.min(P.pal.length, G.maxColors))} value={set.colors} onChange={(e) => setSet("colors", +e.target.value)} /><small>Gộp màu về màu gần nhất. Máy có tối đa {G.maxColors} cò sợi.</small></div>
                <div className="ctl"><label htmlFor="sClean">Độ sạch nhiễu <output>{set.clean}</output></label><input id="sClean" type="range" min={0} max={8} value={set.clean} onChange={(e) => setSet("clean", +e.target.value)} /><small>Xóa cụm lẻ nhỏ hơn N mũi.</small></div>
                <div className="ctl"><label htmlFor="sFloat">Ngưỡng float <output>{set.fl}</output></label><input id="sFloat" type="range" min={3} max={9} value={set.fl} onChange={(e) => setSet("fl", +e.target.value)} /><small>Sợi trôi mặt sau dài hơn N mũi thì báo. Mặc định {P.gauge}: {G.fl} (khoảng {G.flRange[0]}–{G.flRange[1]}, số tạm).</small></div>
                <div className="ctl"><label htmlFor="sRatio">Tỷ lệ ô ngang/dọc <output>{vn((set.ratio / 100).toFixed(2))}</output></label><input id="sRatio" type="range" min={50} max={130} value={set.ratio} onChange={(e) => setSet("ratio", +e.target.value)} /><small>Theo mật độ kim/hàng; chỉnh khi ảnh bị dẹt/phình sau khi dệt thử.</small></div>
                <button className="btn primary" style={{ width: "100%" }} onClick={() => { setAiFilter("all"); setAiSel(0); setTab("ai"); app.toast(`Engine đã kiểm lại ${H} hàng`); }}>Kiểm mũi lại</button>
              </div></div>
            )}
            {tab === "cfg" && (
              <div className="rpane" role="tabpanel">
                <p className="muted" style={{ margin: "0 0 10px", fontSize: 12.5 }}>Engine điền từ nguồn và hồ sơ máy. Chỉnh lại nếu xưởng chạy khác.</p>
                <ul className="cfg">
                  <li><span className="k">Hình mảnh</span><span className="v">{pc.n}</span></li>
                  <li><span className="k">Cỡ kim</span><span className="v">{P.gauge}</span></li>
                  <li><span className="k">Khổ rộng</span><span className="v">{vn(P.wcm)} cm = {W} kim</span></li>
                  <li><span className="k">Số hàng</span><span className="v">{H} hàng (~{vn(P.hcm)} cm) {G.pending && <i className="tmp">số tạm, chờ xưởng</i>}</span></li>
                  <li><span className="k">Bo</span><span className="v">{P.rib === "hem" ? `Bo 1×1 gấu áo, ${P.ribN} hàng` : "Bo 1×1, 2 hàng trên và dưới"}</span></li>
                  <li><span className="k">Số màu và cò sợi</span><span className="v">{g.k} màu, cò sợi 1–{g.k}</span></li>
                  <li><span className="k">Độ chặt vải</span><span className="v">Vừa ({vn(G.rpc.toFixed(1))} hàng/cm) <i className="tmp">số tạm, chờ xưởng</i></span></li>
                  <li><span className="k">Nguồn</span><span className="v">{P.origin}</span></li>
                </ul>
                <details style={{ marginTop: 12, fontSize: 13 }}><summary style={{ cursor: "pointer", fontWeight: 600, minHeight: 32 }}>Nâng cao (dành cho thợ máy)</summary>
                  <ul className="cfg" style={{ marginTop: 8 }}><li><span className="k">Tốc độ xe dệt</span><span className="v">theo mẫu máy <i className="tmp">chờ xưởng</i></span></li><li><span className="k">Độ chặt từng cò</span><span className="v">mặc định <i className="tmp">chờ xưởng</i></span></li><li><span className="k">Hướng chạy hàng đầu</span><span className="v">trái → phải</span></li></ul>
                </details>
              </div>
            )}
            {tab === "ai" && (
              <div className="rpane" role="tabpanel"><div aria-live="polite">
                <div className="row" style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div><div className="muted" style={{ fontSize: 12 }}>Engine đã kiểm mũi · AI giải thích khi cần</div><div style={{ fontSize: 19, fontWeight: 600, color: cnt.err ? "var(--err)" : cnt.warn ? "var(--warn)" : "var(--ok)" }}>{aiHead}</div></div>
                  <span className="chip">{mode === "basic" ? "Cơ bản" : "Chuyên sâu"}</span>
                </div>
                <div className="segbar" aria-hidden="true">{([["e", cnt.err], ["w", cnt.warn], ["v", cnt.info], ["o", cnt.ok]] as const).filter((s) => s[1]).map((s) => <i key={s[0]} className={s[0]} style={{ flex: s[1] }} />)}</div>
                <div className="fchips" role="group" aria-label="Lọc kết quả">
                  {([["all", "Tất cả", items.length], ["err", "Lỗi", cnt.err], ["warn", "Cảnh báo", cnt.warn], ["info", "Cần xác minh", cnt.info], ["ok", "Đạt", cnt.ok]] as const).filter((f) => f[0] === "all" || f[2]).map((f) => (
                    <button key={f[0]} className="fchip" aria-pressed={aiFilter === f[0]} onClick={() => { setAiFilter(f[0]); setAiSel(0); }}>{f[1]} <b>{f[2]}</b></button>
                  ))}
                </div>
                <ul className="ailist" role="listbox" aria-label="Kết quả kiểm">
                  {vis.map((it, ix) => (
                    <li key={it.t + ix} role="option" aria-selected={it === sel} tabIndex={0} onClick={() => setAiSel(ix)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setAiSel(ix); } }}>
                      <span className={"pill " + it.l}>{LAB[it.l]}</span><span>{it.t}</span>
                    </li>
                  ))}
                </ul>
                <div className="detail">
                  {!sel ? "Không có mục nào ở bộ lọc này." : (
                    <>
                      <h4>{LAB[sel.l]} · {sel.t}</h4><p>{sel.d}</p>
                      <div className="row">
                        {sel.act === "apply" && <button className="btn primary" onClick={applyTuck}>Để engine chèn mũi bắt sợi</button>}
                        {sel.act === "adj" && <button className="btn" onClick={() => jump(g.adj[0][0], g.adj[0][1])}>Xem trên lưới</button>}
                        {sel.kind && sel.l !== "ok" && <button className="btn" onClick={() => explain(sel)}><Icon n="spark" />AI giải thích</button>}
                      </div>
                      {advice && advice.key === advKey && (
                        <div className="advice">
                          {!advice.a && !advice.err && <span className="muted"><span className="spin" /> AI đang soạn lời giải thích…</span>}
                          {advice.err && <span style={{ color: "var(--err)" }}>{advice.err}</span>}
                          {advice.a && <>
                            <b>Vì sao:</b> {advice.a.why}
                            <ul>{advice.a.fix.map((f) => <li key={f}>{f}</li>)}</ul>
                            {advice.a.machine_note && <p style={{ margin: "6px 0 0" }}><b>Ghi chú máy:</b> {advice.a.machine_note}</p>}
                            <small>Giải thích bởi {advice.a.provider_label}.{advice.a.fallback_reason ? " " + advice.a.fallback_reason : ""} AI chỉ giải thích, không tự sửa lưới.</small>
                          </>}
                        </div>
                      )}
                    </>
                  )}
                </div>
                <h4 style={{ margin: "16px 0 6px", fontSize: 14 }}>Vị trí lỗi (Locate) <span className="chip" style={{ padding: "0 7px" }}>{locRows.length}</span></h4>
                <p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}>Bấm một dòng để nhảy tới hàng/kim trên lưới.</p>
                <div className="tw" style={{ maxHeight: 240, overflow: "auto" }}><table className="loc"><thead><tr><th>Mức</th><th>Hàng</th><th>Kim</th><th>Nội dung</th></tr></thead><tbody>
                  {locRows.length ? locRows.slice(0, 60).map((r, i) => (
                    <tr key={i} tabIndex={0} data-r={r[1]} data-c={r[2]} onClick={onLoc} onKeyDown={(e) => { if (e.key === "Enter") onLoc(e); }}>
                      <td><span className={"pill " + r[0]}>{r[0] === "err" ? "Lỗi" : "Cảnh báo"}</span></td><td className="mono">{rowNo(P, r[1])}</td><td className="mono">{r[2] + 1}</td><td>{r[3]}</td>
                    </tr>
                  )) : <tr><td colSpan={4} className="muted">Không có vị trí lỗi.</td></tr>}
                </tbody></table></div>
              </div></div>
            )}
            {tab === "prop" && (
              <div className="rpane" role="tabpanel">
                <p className="muted" style={{ margin: "0 0 10px", fontSize: 12.5 }}>Rê chuột (hoặc chạm) lên lưới để xem từng mũi.</p>
                <ul className="cfg">{prop.map(([k, v]) => <li key={k}><span className="k">{k}</span><span className="v">{v}</span></li>)}</ul>
              </div>
            )}
          </aside>
        </div>
        <div className="cad-status" role="status">
          <span>{hover ? `Kim ${hover[1] + 1} · Hàng ${H - hover[0]}` : "Kim – · Hàng –"}</span>
          <span>Phóng {Math.round((z / 5) * 100)}%</span>
          <span>Tối đa {g.maxc} màu/hàng{g.maxc > G.maxColors ? " (vượt)" : ""}</span>
          <span>{status || TN[tool]}</span>
        </div>
      </div>
    </section>
  );
}
