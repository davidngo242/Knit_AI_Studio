"use client";
/* Nhảy size mẫu vẽ theo số đo (AG-106), trong tab "Mảnh": bảng so kim, hàng từng size và tạo bản dệt các size trong cùng mẫu. */
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import InfoTip from "./InfoTip";
import { hhmm, useApp } from "./store";
import { useT } from "@/lib/i18n";
import { errorText, getProgram, shapePieces, type ShapePieceOut, type ShapeReq } from "@/lib/api";
import { saveDoc } from "@/lib/knit/docio";
import { gradeDoc } from "@/lib/knit/grade";
import { oldWay, putSizes } from "@/lib/knit/keep";
import { densityOf, pinned } from "@/lib/knit/pins";
import { programOfDoc } from "@/lib/knit/program";
import type { PieceShape, Project } from "@/lib/knit/types";

type Out = { out?: ShapePieceOut; err?: string };

export default function SizeGrade({ P, shape }: { P: Project; shape: PieceShape }) {
  const t = useT();
  const app = useApp();
  const doc = app.doc!, now = app.gauges[P.gauge], G = pinned(now, P.pins);
  const latest = useRef(doc);
  useEffect(() => { latest.current = doc; }, [doc]);
  const part = shape.parts.find((p) => p.id === shape.part)!;
  const items: ShapeReq[] = part.reqs.map((r) => ({ ...r, with_profile: true, density: r.density ?? densityOf(G) }));
  const key = JSON.stringify(items);
  const [open, setOpen] = useState(false);
  const [got, setGot] = useState<{ key: string; outs?: Out[]; err?: string } | null>(null);
  const [stored, setStored] = useState<{ id: string; rev: number; sizes: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!open || !app.online || got?.key === key) return;
    let alive = true;
    const list: ShapeReq[] = JSON.parse(key);
    shapePieces(list).then((res) => {
      const outs = list.map((r): Out => {
        const o = res.pieces[r.id];
        if ("error" in o) return { err: o.error };
        const bad = o.messages.find((m) => m.level === "error");
        return bad ? { err: t(bad.msg, bad.params) } : { out: o };
      });
      if (alive) setGot({ key, outs });
    }).catch((e) => { if (alive) setGot({ key, err: errorText(e, t, t("Không tính được")) }); });
    return () => { alive = false; };
  }, [open, key, app.online, got?.key, t]);

  const { serverId, rev } = doc;
  useEffect(() => {
    if (!open || !app.online || !serverId || !rev) return;
    let alive = true;
    getProgram(serverId).then((v) => { if (alive) setStored({ id: serverId, rev, sizes: Object.keys(v.program?.pieces.find((p) => p.id === "p1")?.sizes ?? {}) }); })
      .catch(() => { /* chỉ để hiện cột "Trong mẫu"; lúc tạo bản dệt đọc lại */ });
    return () => { alive = false; };
  }, [open, serverId, rev, app.online]);

  const outs = got?.key === key ? got.outs : undefined, cur = outs?.[shape.size]?.out;
  const have = stored && stored.id === serverId ? stored.sizes : [];
  const others = shape.sizes.map((_, i) => i).filter((i) => i !== shape.size);
  const ready = !!outs && others.every((i) => outs[i].out);
  const signed = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");

  const make = async () => {
    setErr(""); setBusy(true);
    try {
      const made = gradeDoc(doc, G, others.map((i) => ({ size: i, out: outs![i].out! })));
      const old = shape.sizes[shape.size];
      // Đọc lại hồ sơ để biết size nào sắp bị ghi đè
      const before = doc.serverId && doc.rev ? Object.keys((await getProgram(doc.serverId)).program?.pieces.find((p) => p.id === "p1")?.sizes ?? {}) : [];
      const warn = made.flatMap((m) => [
        m.dropped ? t("Size {s}: bỏ {n} mũi sửa tay nằm ngoài hình.", { s: m.name, n: m.dropped }) : "",
        m.lost ? t("Size {s}: ít hơn {n} mũi hoa văn so với size {o}.", { s: m.name, n: m.lost, o: old }) : "",
      ]).filter(Boolean);
      const over = made.filter((m) => before.includes(m.name)).map((m) => m.name);
      if (over.length) warn.push(t("Ghi đè bản dệt đã có của size {s}.", { s: over.join(", ") }));
      if (doc.differs) warn.push(t("Lưới app tính lại khác bản dệt đã lưu: size {o} sẽ lưu theo lưới đang thấy.", { o: old }));
      if (warn.length && !window.confirm(`${warn.join("\n")}\n\n${t("Tiếp tục tạo bản dệt các size?")}`)) return;
      // Size đang mở phải lưu trước, để mọi size cùng tính từ một thiết kế
      let mine = doc;
      if (app.dirty || !doc.serverId || !doc.rev || doc.differs) mine = { ...doc, ...(await saveDoc(doc, now)) };
      const kept = await putSizes(mine.serverId!, mine, made.map((m) => programOfDoc(m.doc, now).pieces[0]));
      const changed = latest.current !== doc; // vẫn sửa tiếp trong lúc đang lưu: giữ phần sửa, để là chưa lưu
      app.updateDoc({ ...(changed ? latest.current : mine), serverId: mine.serverId, ...kept }, changed);
      if (!changed) { app.setDirty(false); app.setSavedAt(hhmm()); }
      app.toast(t("Đã tạo bản dệt size {s} trong mẫu này. Xuất từng size ở Xuất xưởng.", { s: made.map((m) => m.name).join(", ") }));
    } catch (e) { setErr(errorText(e, t, t("Không tạo được bản dệt các size"))); } finally { setBusy(false); }
  };

  return (
    <details className="pgroup" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary><h3 style={{ display: "inline" }}>{t("Nhảy size")}</h3></summary>
      {!app.online ? <p className="phelp">{t("Cần máy chủ KnitAI để tính lại mảnh.")}</p>
        : got?.key === key && got.err ? <p className="field-err" role="alert"><Icon n="alert" />{got.err}</p>
        : !outs ? <p className="phelp">{t("Đang tính…")}</p>
        : <>
          <table style={{ fontSize: 12.5, width: "100%", marginTop: 8 }}>
            <thead><tr><th align="left">{t("Size")}</th><th align="right">{t("Kim")}</th><th align="right">{t("Hàng")}</th><th align="right">{t("Lệch size {o}", { o: shape.sizes[shape.size] })}</th><th align="left">{t("Trong mẫu")}</th></tr></thead>
            <tbody>
              {outs.map((o, i) => (
                <tr key={shape.sizes[i]} aria-current={i === shape.size ? "true" : undefined} style={i === shape.size ? { fontWeight: 600 } : undefined}>
                  <td>{shape.sizes[i]}</td>
                  {o.out ? <>
                    <td align="right">{o.out.widest}</td><td align="right">{o.out.total_rows}</td>
                    <td align="right">{i === shape.size || !cur ? "—" : `${signed(o.out.widest - cur.widest)} / ${signed(o.out.total_rows - cur.total_rows)}`}</td>
                  </> : <td colSpan={3} className="field-err">{t(o.err!)}</td>}
                  <td>{have.includes(shape.sizes[i]) ? t("Có") : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <InfoTip text={t("Kim là chỗ rộng nhất; cột lệch ghi kim / hàng. Bản dệt các size tính từ mẫu đang mở: sửa mẫu xong thì tạo lại.")} />
          {oldWay() ? <p className="phelp">{t("Đang bật đường lưu cũ nên không giữ được nhiều size trong một mẫu.")}</p>
            : <button className="btn sm" disabled={busy || !ready} onClick={make}>{busy ? t("Đang tính…") : t("Tạo bản dệt size {s}", { s: others.map((i) => shape.sizes[i]).join(", ") })}</button>}
        </>}
      {err && <p className="field-err" role="alert"><Icon n="alert" />{err}</p>}
    </details>
  );
}
