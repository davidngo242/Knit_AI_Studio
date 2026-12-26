"use client";

/* Áo mặc trên người mẫu cho đường làm áo nhanh: xoay, phóng, kéo hình. Bản gọn của khung 3D ở GarmentView. */
import { useEffect, useMemo, useRef, useState } from "react";
import { useT } from "@/lib/i18n";
import { makeBody } from "@/lib/garment/body";
import { useApp } from "../store";
import { paintStitches } from "@/lib/garment/draw";
import { centers, compose, motifOf, ratios, wales, wornGrid, type Grid } from "@/lib/garment/garment";
import { KEYS, neckOf, type PieceSet } from "@/lib/garment/pieces";
import type { GarmentScene, Point3 } from "@/lib/garment/scene";
import type { Garment, Item, PieceKey } from "@/lib/garment/types";

const VIEWS: [number, string][] = [[0, "Trước"], [75, "Bên"], [180, "Sau"]];
export type Shot = (w: number, h: number) => string;

export default function QuickStage({ g, set, hint, onMove, onShot }: { g: Garment; set: PieceSet | null; hint: boolean; onMove: (d: Partial<Item>) => void; /** Nhận hàm chụp ảnh áo để làm ảnh mẫu. */ onShot: (f: Shot) => void }) {
  const t = useT();
  const cv = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState<GarmentScene | null>(null);
  const [settled, setSettled] = useState(false);
  const [no3d, setNo3d] = useState(false);
  const [view, setView] = useState<number | null>(null);
  const [touched, setTouched] = useState(false);
  const { sex, body: size } = g, neck = neckOf(g);
  const rev = useApp().bodyRev;
  const body = useMemo(() => { void rev; return makeBody(sex, size); }, [sex, size, rev]);
  const grids = useMemo(() => (set ? (Object.fromEntries(KEYS.map((k) => [k, compose(g, k, set)])) as Record<PieceKey, Grid>) : null), [g, set]);

  useEffect(() => {
    const el = cv.current;
    if (!el) return;
    let sc: GarmentScene | null = null, off = false;
    const ro = new ResizeObserver(() => sc?.redraw());
    import("@/lib/garment/scene").then(({ GarmentScene: S }) => {
      if (off) return;
      sc = new S(el, setSettled);
      ro.observe(el);
      setScene(sc);
    }).catch(() => { if (!off) setNo3d(true); });
    return () => { off = true; ro.disconnect(); sc?.dispose(); setScene(null); };
  }, []);
  useEffect(() => { if (scene && set) scene.dress(set, body); }, [scene, set, body]);
  useEffect(() => {
    if (!scene || !set || !grids) return;
    const { w: W, h: H } = set.collar;
    scene.paint({ ...(Object.fromEntries(KEYS.map((k) => [k, wornGrid(grids[k], set, k)])) as typeof grids), collar: { W, H: neck.kind === "turtle" ? H : Math.max(1, Math.round(H / 2)), hem: H, pal: [neck.color], g: new Uint8Array(W * H) } }, g.ground);
  }, [scene, set, grids, neck.kind, neck.color, g.ground, body]);
  useEffect(() => {
    const el = cv.current;
    if (!el || !scene) return;
    const h = (e: WheelEvent) => { e.preventDefault(); scene.zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0012), scene.heightAt(e.clientY)); };
    el.addEventListener("wheel", h, { passive: false });
    return () => el.removeEventListener("wheel", h);
  }, [scene]);
  useEffect(() => {
    onShot((w, h) => {
      if (scene) return scene.shot(w, h);
      const out = document.createElement("canvas"), flat = document.createElement("canvas"), x = out.getContext("2d")!; // máy không có 3D: lấy thân trước phẳng
      out.width = w; out.height = h; x.fillStyle = "#f3f0ea"; x.fillRect(0, 0, w, h);
      if (grids) { paintStitches(flat, grids.front, 3, 2, { fill: -1 }); const k = Math.min(w / flat.width, h / flat.height) * .94; x.drawImage(flat, (w - flat.width * k) / 2, (h - flat.height * k) / 2, flat.width * k, flat.height * k); }
      return out.toDataURL("image/png");
    });
  }, [scene, grids, onShot]);

  /* ---------- kéo hình, xoay áo ---------- */
  const drag = useRef<{ it: Item; from: Point3; ox: number; oy: number } | { x: number; y: number } | null>(null);
  type Ptr = React.PointerEvent<HTMLCanvasElement>;
  const at = (e: Ptr) => scene?.pick(e.clientX, e.clientY) ?? null;
  const over = (p: Point3 | null) => !!p && !!grids && grids[p.piece].hits.some((h) => Math.abs(p.x - h.x) < h.w / 2 + .3 && Math.abs(p.y - h.y) < h.h / 2 + .3);
  const down = (e: Ptr) => {
    const p = at(e), it = g.items[0], m = it && motifOf(g, it.src);
    setTouched(true);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (!p || !set || !m || !over(p)) { drag.current = { x: e.clientX, y: e.clientY }; return; }
    const c = centers(it, m, p.piece, set).at[0];
    drag.current = { it, from: p, ox: p.x - c[0], oy: p.y - c[1] };
    e.currentTarget.style.cursor = "grabbing";
  };
  const move = (e: Ptr) => {
    const d = drag.current;
    if (!d) { e.currentTarget.style.cursor = over(at(e)) ? "move" : "grab"; return; }
    if (!("it" in d)) { scene?.spin(-(e.clientX - d.x) * .45, (e.clientY - d.y) * .3); if (view !== null) setView(null); drag.current = { x: e.clientX, y: e.clientY }; return; }
    const p = at(e);
    if (!p || !set) return;
    if (d.it.mode === "band") { if (p.piece === d.from.piece) onMove({ y: d.it.y + p.y - d.from.y }); return; }
    const q = ratios(set, p.piece, d.it.grow);
    onMove({ piece: p.piece, x: (p.x - d.ox - wales(set.out[p.piece], set) / 2) / q.x, y: (p.y - d.oy) / q.y });
  };
  const up = (e: Ptr) => { drag.current = null; e.currentTarget.style.cursor = "grab"; };

  return (
    <div className="a3-stage qk-stage">
      <canvas ref={cv} tabIndex={0} aria-label={t("Áo trên người mẫu. Kéo hình để dời, kéo chỗ khác để xoay")} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
        onKeyDown={(e) => { const k = ({ ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] } as Record<string, number[]>)[e.key]; if (k) { e.preventDefault(); scene?.spin(k[0], k[1], true); } }} />
      {no3d ? <p className="a3-wait">{t("Máy này không mở được hình 3D. Vẫn chọn hình, đổi màu và lưu áo được.")}</p> : (!settled || !set) && <p className="a3-wait" role="status">{t("Đang may áo…")}</p>}
      <div className="a3-views seg" role="group" aria-label={t("Góc nhìn")}>
        {VIEWS.map(([a, n]) => <button key={a} type="button" aria-pressed={view === a} onClick={() => { setView(a); scene?.turn(a); }}>{t(n)}</button>)}
      </div>
      {hint && settled && !touched && <p className="a3-hint">{g.items.length ? t("Kéo hình để dời. Kéo chỗ khác để xoay áo.") : t("Kéo để xoay áo.")}</p>}
    </div>
  );
}
