"use client";
/* Cột các mảnh của áo ở Studio: thấy đủ mảnh, bấm để chuyển. Mảnh đã lưu hiện ảnh của nó; mảnh chưa vẽ hiện trước bản sẽ mở ra. */
import { useEffect, useMemo, useState } from "react";
import Icon from "./Icon";
import { useApp } from "./store";
import { getProject, listProjects, shapePieces, type ProjectSummary, type ShapePieceOut } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { pieceOf } from "@/lib/knit/constants";
import { docFromRecord } from "@/lib/knit/docio";
import { computeGrid } from "@/lib/knit/engine";
import { isBand, kitOf, kitQuery, newPiece, openPart, savedParts, type PieceSource } from "@/lib/knit/kitSet";
import { densityOf, pinned } from "@/lib/knit/pins";
import { thumbDataUrl } from "@/lib/knit/render";
import type { Doc, GaugeInfo, GridResult, KitPart, PieceShape } from "@/lib/knit/types";

const THUMB = 150;

/** Mẫu lấy hoa văn cho mảnh chưa vẽ: mảnh đang mở; đang mở bo, nẹp thì lấy thân hoặc tay đã lưu gần nhất. */
export async function sourceFor(doc: Doc, saved: Map<string, ProjectSummary>): Promise<Doc> {
  const sh = doc.P.shape!;
  if (!isBand(openPart(sh), sh.size)) return doc;
  const row = sh.parts.filter((p) => !isBand(p, sh.size)).flatMap((p) => saved.get(p.id) ?? [])[0];
  return row ? docFromRecord(await getProject(row.id)) : doc;
}

export default function PieceRail({ doc, shape, g, G, busy, onPick }: {
  doc: Doc; shape: PieceShape; g: GridResult; G: GaugeInfo;
  /** Mảnh đang được mở. */
  busy: string | null; onPick: (part: string) => void;
}) {
  const { t } = useLang();
  const { online, gauges } = useApp();
  const { P, set, sedits, serverId, rev } = doc, kit = kitOf(doc.tags)?.kit, size = shape.size;

  const [rows, setRows] = useState<{ kit: string; rows: ProjectSummary[] } | null>(null);
  useEffect(() => {
    if (!online || !kit) return;
    let alive = true;
    listProjects(kitQuery(kit)).then((r) => { if (alive) setRows({ kit, rows: r }); }).catch(() => { /* mất kết nối: dải báo chung đã hiện */ });
    return () => { alive = false; };
  }, [online, kit, serverId, rev]);
  const saved = useMemo(() => (kit && rows?.kit === kit ? savedParts(rows.rows, kit, size) : new Map<string, ProjectSummary>()), [rows, kit, size]);

  /* Hình của mọi mảnh ở size đang mở */
  const ask = JSON.stringify(shape.parts.map((p) => ({ ...p.reqs[size], id: p.id, with_profile: true, density: p.reqs[size].density ?? densityOf(pinned(gauges[p.gauge], P.pins)) })));
  const [outs, setOuts] = useState<{ ask: string; by: Record<string, ShapePieceOut | { error: string }> } | null>(null);
  useEffect(() => {
    if (!online) return;
    let alive = true;
    shapePieces(JSON.parse(ask)).then((r) => { if (alive) setOuts({ ask, by: r.pieces }); }).catch(() => { /* còn hình biểu tượng */ });
    return () => { alive = false; };
  }, [ask, online]);

  /* Ảnh nhỏ: vẽ sau khi ngừng sửa một nhịp, từng mảnh một, để tay vẽ không khựng */
  const [own, setOwn] = useState("");
  useEffect(() => {
    const tm = setTimeout(() => setOwn(thumbDataUrl(P, g, G, THUMB)), 300);
    return () => clearTimeout(tm);
  }, [P, g, G]);
  const [next, setNext] = useState<Record<string, string>>({});
  useEffect(() => {
    if (outs?.ask !== ask) return;
    let alive = true;
    const tm = setTimeout(async () => {
      const from = await sourceFor({ P, set, sedits } as Doc, saved).catch(() => null);
      if (!from) return;
      const src: PieceSource = { P: from.P, set: from.set, sedits: [], k: computeGrid(from.P, from.set, [], []).k };
      for (const p of shape.parts) {
        const out = outs.by[p.id];
        if (p.id === shape.part || saved.has(p.id) || !out || "error" in out) continue;
        await new Promise((ok) => setTimeout(ok));
        if (!alive) return;
        const G2 = pinned(gauges[p.gauge], P.pins), made = newPiece(src, p, out, G2, "");
        const url = thumbDataUrl(made.P, computeGrid(made.P, made.set, [], []), G2, THUMB);
        setNext((m) => ({ ...m, [p.id]: url }));
      }
    }, 500);
    return () => { alive = false; clearTimeout(tm); };
  }, [outs, ask, P, set, sedits, saved, shape, gauges]);

  const picOf = (p: KitPart) => (p.id === shape.part ? own : saved.get(p.id)?.thumb || next[p.id]);
  return (
    <nav className="prail" aria-label={t("Các mảnh của áo")}>
      {shape.parts.map((p) => {
        const on = p.id === shape.part, drawn = on || saved.has(p.id), pic = picOf(p), name = t(p.n);
        const say = t(on ? "{p}: đang mở" : drawn ? "{p}: đã vẽ, bấm để mở" : "{p}: chưa vẽ, bấm để mở", { p: name });
        return (
          <button key={p.id} type="button" className={drawn ? undefined : "new"} aria-current={on ? "true" : undefined} aria-label={say} title={say} disabled={!!busy} onClick={() => !on && onPick(p.id)}>
            <span className="pic">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {pic ? <img src={pic} alt="" /> : <svg viewBox="0 0 60 60" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pieceOf(p.piece).svg }} />}
              {busy === p.id && <span className="spin" />}
              {!on && saved.has(p.id) && <i><Icon n="check" size={11} sw={3} /></i>}
            </span>
            <span>{name}</span>
          </button>
        );
      })}
    </nav>
  );
}
