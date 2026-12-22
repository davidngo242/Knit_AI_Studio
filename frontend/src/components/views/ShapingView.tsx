"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Icon from "../Icon";
import { go, useApp } from "../store";
import { useT } from "@/lib/i18n";
import { pieceOf } from "@/lib/knit/constants";
import { defaultRatio } from "@/lib/knit/docio";
import { blankProject } from "@/lib/knit/pieceShape";
import type { GaugeId, KitPart, PieceId } from "@/lib/knit/types";
import {
  errorText, shapeDefaults, shapeDensity, shapeGrade, shapePieces, shapePlan,
  type ShapeBody, type ShapeDefaults, type ShapeGrade, type ShapeMsg, type ShapePiece, type ShapePlan, type ShapeReq,
} from "@/lib/api";

const FIELDS: [string, string][] = [
  ["chest_width", "Rộng ngang ngực (nửa vòng)"], ["body_length", "Dài áo (gồm bo gấu)"], ["hem_height", "Cao bo gấu"],
  ["armhole_depth", "Cao nách"], ["shoulder_width", "Rộng vai"], ["shoulder_slope", "Độ xuôi vai"],
  ["neck_width", "Rộng cổ"], ["neck_depth_front", "Sâu cổ trước"], ["neck_depth_back", "Sâu cổ sau"],
  ["cuff_width", "Rộng bo tay"], ["cuff_height", "Cao bo tay"], ["upper_arm_width", "Rộng bắp tay"],
  ["sleeve_length", "Dài tay (gồm bo)"], ["cap_height", "Cao mũ tay"], ["cap_top_width", "Rộng đỉnh mũ tay"],
];
const RULES: [string, string][] = [
  ["armhole_bindoff", "Kim gập đầu nách (mỗi bên)"], ["armhole_dec_step", "Kim giảm mỗi lần ở nách"],
  ["neck_dec_step", "Kim giảm mỗi lần ở cổ"], ["shoulder_steps", "Số bậc gập vai"],
  ["sleeve_inc_step", "Kim tăng mỗi lần ở tay"], ["cap_dec_step", "Kim giảm mỗi lần ở mũ tay"],
];
/** Mảnh của bộ tính thành mảnh vẽ được trong Studio. */
const DRAW: { id: string; kind: ShapeReq["kind"]; n: string; piece: PieceId }[] = [
  { id: "body_front", kind: "front", n: "Thân trước", piece: "body" }, { id: "body_back", kind: "back", n: "Thân sau", piece: "body" }, { id: "sleeve", kind: "sleeve", n: "Tay", piece: "sleeve" },
];
const START_PAL = ["#F4F1EA", "#1F2F4A"]; // nền sáng, hoa văn đậm; đổi được trong Studio
const num = (v: string) => (v.trim() === "" ? NaN : Number(v.replace(",", ".")));

function Shape({ p }: { p: ShapePiece }) {
  const prof = useMemo(() => p.profile ?? [], [p.profile]);
  const W = p.widest, H = p.total_rows;
  const d = useMemo(() => {
    const out: string[] = [];
    prof.forEach((segs, r) => segs.forEach(([a, b]) => out.push(`M${a} ${H - r - 1}h${b - a}v1h${a - b}z`)));
    return out.join("");
  }, [prof, H]);
  if (!prof.length) return null;
  const k = Math.min(260 / W, 300 / H);
  return (
    <svg role="img" aria-label={p.label} width={Math.ceil(W * k)} height={Math.ceil(H * k)} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none"
      style={{ background: "var(--surface-2)", border: "1px solid var(--line)", borderRadius: 8, maxWidth: "100%" }}>
      <path d={d} fill="var(--accent)" fillOpacity={0.75} shapeRendering="crispEdges" />
    </svg>
  );
}

function Msgs({ list }: { list: ShapeMsg[] }) {
  const t = useT();
  if (!list.length) return null;
  const icon = { error: "alert", warn: "alert", info: "info" } as const;
  return (
    <ul style={{ listStyle: "none", padding: 0, margin: "8px 0", display: "grid", gap: 4 }}>
      {list.map((m, i) => (
        <li key={i} className="row" style={{ gap: 8, fontSize: 13, color: m.level === "error" ? "var(--err)" : undefined }}>
          <Icon n={icon[m.level]} /><span>{t(m.msg, m.params)}</span>
        </li>
      ))}
    </ul>
  );
}

function Piece({ p, draw, busy }: { p: ShapePiece; draw: () => void; busy: boolean }) {
  const t = useT();
  return (
    <div className="panel" style={{ display: "grid", gap: 10 }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <h2 style={{ margin: 0 }}>{t(p.label)}</h2>
        <button className="btn primary" disabled={busy} onClick={draw}><Icon n="pen" />{t("Vẽ hoa văn lên mảnh này")}</button>
      </div>
      <div className="row" style={{ alignItems: "flex-start", gap: 20 }}>
        <Shape p={p} />
        <div style={{ flex: 1, minWidth: 260 }}>
          <p style={{ margin: "0 0 8px", fontSize: 13.5 }}>
            {t("{n} kim bắt đầu, {r} hàng, rộng nhất {w} kim, tổng {s} mũi", { n: p.cast_on, r: p.total_rows, w: p.widest, s: p.stitches_total })}
          </p>
          <table>
            <thead><tr><th align="left">{t("Đoạn")}</th><th align="left">{t("Hàng")}</th><th align="left">{t("Kim")}</th><th align="left">{t("Thao tác")}</th></tr></thead>
            <tbody>
              {p.sections.map((s) => (
                <tr key={s.name} style={{ verticalAlign: "top" }}>
                  <td>{t(s.name)}</td>
                  <td>{s.row_from}–{s.row_to}</td>
                  <td>{s.needles_from} → {s.needles_to}</td>
                  <td>{s.steps.length ? s.steps.map((st, i) => <div key={i}>{t(st.msg, { amount: st.amount, every: st.every, times: st.times })} {t(st.side)}</div>) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <Msgs list={p.messages.filter((m) => m.level !== "info")} />
    </div>
  );
}

export default function ShapingView() {
  const t = useT();
  const app = useApp();
  const [preset, setPreset] = useState("7G");
  const [def, setDef] = useState<ShapeDefaults | null>(null);
  const [meas, setMeas] = useState<Record<string, string>>({});
  const [rules, setRules] = useState<Record<string, string>>({});
  const [style, setStyle] = useState("gradual");
  const [dens, setDens] = useState<{ wales: string; courses: string; measured: boolean }>({ wales: "", courses: "", measured: false });
  const [sw, setSw] = useState({ stitches: "", rows: "", width_cm: "", height_cm: "" });
  const [mode, setMode] = useState<"one" | "grade">("one");
  const [sizesTxt, setSizesTxt] = useState("S, M, L, XL");
  const [baseSize, setBaseSize] = useState("M");
  const [step, setStep] = useState<Record<string, string>>({});
  const [plan, setPlan] = useState<ShapePlan | null>(null);
  const [grade, setGrade] = useState<ShapeGrade | null>(null);
  const [view, setView] = useState("M");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback((id: string) => {
    shapeDefaults(id).then((d) => {
      setDef(d);
      setMeas(Object.fromEntries(Object.entries(d.measurements).map(([k, v]) => [k, String(v)])));
      setRules(Object.fromEntries(RULES.map(([k]) => [k, String(d.rules[k])])));
      setStyle(String(d.rules.style ?? "gradual"));
      setStep(Object.fromEntries(Object.entries(d.grade_step).map(([k, v]) => [k, String(v)])));
      setDens({ wales: String(d.density.wales), courses: String(d.density.courses), measured: false });
      setPlan(null); setGrade(null); setErr("");
    }).catch((e) => setErr(errorText(e, t, t("Không tải được số mặc định"))));
  }, [t]);
  useEffect(() => { load(preset); }, [preset, load]);

  const body = (): ShapeBody => {
    const m = Object.fromEntries(Object.entries(meas).map(([k, v]) => [k, num(v)]));
    const r = Object.fromEntries(RULES.map(([k]) => [k, num(rules[k] ?? "")]));
    if ([...Object.values(m), ...Object.values(r)].some((x) => Number.isNaN(x))) throw new Error(t("Có ô số đo hoặc quy tắc còn trống hoặc không phải số."));
    const w = num(dens.wales), c = num(dens.courses);
    if (!(w > 0 && c > 0)) throw new Error(t("Mật độ phải là số lớn hơn 0."));
    return { preset_id: preset, measurements: m, rules: { ...r, style }, density: dens.measured ? { wales: w, courses: c } : undefined };
  };
  const run = async () => {
    setBusy(true); setErr("");
    try {
      const b = body();
      if (mode === "one") { setPlan(await shapePlan(b)); setGrade(null); }
      else {
        const sizes = sizesTxt.split(",").map((s) => s.trim()).filter(Boolean);
        const st = Object.fromEntries(Object.entries(step).map(([k, v]) => [k, num(v)]));
        if (Object.values(st).some((x) => Number.isNaN(x))) throw new Error(t("Có ô gia số còn trống hoặc không phải số."));
        const g = await shapeGrade({ ...b, base_size: baseSize, sizes, step: st });
        setGrade(g); setPlan(null); setView(g.sizes.includes(view) ? view : g.base_size);
      }
    } catch (e) { setErr(errorText(e, t, t("Không tính được"))); }
    finally { setBusy(false); }
  };
  const fromSwatch = async () => {
    try {
      const r = await shapeDensity(Object.fromEntries(Object.entries(sw).map(([k, v]) => [k, num(v)])) as { stitches: number; rows: number; width_cm: number; height_cm: number });
      setDens({ wales: String(r.wales), courses: String(r.courses), measured: true });
      app.toast(t("Đã lấy mật độ từ miếng thử"));
    } catch (e) { setErr(errorText(e, t, t("Không tính được mật độ"))); }
  };
  /** Mở mảnh trong Studio; giữ cả bộ và mọi size để đổi qua lại ở đó. */
  const draw = async (pieceId: string) => {
    if (app.dirty && !window.confirm(t("Mẫu đang mở có thay đổi chưa lưu. Bỏ thay đổi và mở mẫu khác?"))) return;
    setBusy(true); setErr("");
    try {
      const b = body(), g = preset as GaugeId, sizes = grade ? grade.sizes : ["M"], size = grade ? Math.max(0, sizes.indexOf(view)) : 0;
      const parts: KitPart[] = DRAW.map((d) => ({
        id: d.id, n: d.n, piece: d.piece, gauge: g,
        reqs: sizes.map((s, i) => ({ id: `${d.id}.${i}`, kind: d.kind, preset_id: g, density: b.density, rules: b.rules, measurements: grade ? grade.measurements[s] : b.measurements })),
      }));
      const part = parts.find((p) => p.id === pieceId)!, out = (await shapePieces([part.reqs[size]])).pieces[part.reqs[size].id];
      if ("error" in out) throw new Error(out.error);
      const bad = out.messages.find((m) => m.level === "error");
      if (bad) throw new Error(t(bad.msg, bad.params));
      const G = app.gauges[g];
      const P = blankProject({
        name: `${t("Mẫu áo")} ${g} · ${t(part.n)}${grade ? " · " + sizes[size] : ""}`, customer: "", gauge: G, piece: part.piece, rib: pieceOf(part.piece).rib, pal: START_PAL, out,
        shape: { part: part.id, size, sizes, parts }, origin: "Tính dáng",
      });
      app.setDoc({ P, set: { colors: G.maxColors, clean: 1, fl: G.fl, ratio: defaultRatio(G) }, edits: [], sedits: [], yarn: [], serverId: null, status: "Nháp", tags: [pieceOf(part.piece).n, "Mới"] });
      app.setDirty(true); app.setSavedAt(null);
      go("studio");
    } catch (e) { setErr(errorText(e, t, t("Không tính được"))); }
    finally { setBusy(false); }
  };
  const shown: ShapePlan | null = plan ?? (grade ? grade.plans[view] ?? null : null);
  const copy = async () => {
    if (!shown) return;
    try { await navigator.clipboard.writeText(shown.text); app.toast(t("Đã chép bảng thông số")); } catch { app.toast(t("Trình duyệt chặn chép: bôi đen rồi chép tay")); }
  };

  const field = (k: string, label: string, v: string, set: (s: string) => void, unit?: string) => (
    <div className="field" key={k}>
      <label htmlFor={"sh-" + k}>{t(label)}{unit ? ` (${unit})` : ""}</label>
      <input id={"sh-" + k} className="input" inputMode="decimal" value={v} onChange={(e) => set(e.target.value)} />
    </div>
  );

  return (
    <section className="view page">
      <div className="ph">
        <div>
          <h1 tabIndex={-1}>{t("Tính dáng & nhảy size")}</h1>
          <p>{t("Nhập số đo và mật độ, nhận số kim, số hàng, lịch tăng giảm và hình dáng từng mảnh. Nhảy size từ size gốc theo gia số.")}</p>
        </div>
      </div>
      {app.online === false && <div className="block warn" role="status"><Icon n="alert" /><span>{t("Cần máy chủ KnitAI để tải số mặc định và tính dáng.")}</span></div>}

      <div className="panel" style={{ display: "grid", gap: 14 }}>
        <div className="row">
          <div className="seg" role="group" aria-label={t("Cỡ kim")}>
            {["7G", "12G"].map((g) => <button key={g} aria-pressed={preset === g} onClick={() => setPreset(g)}>{g}</button>)}
          </div>
          <div className="seg" role="group" aria-label={t("Chế độ")}>
            <button aria-pressed={mode === "one"} onClick={() => setMode("one")}>{t("Một size")}</button>
            <button aria-pressed={mode === "grade"} onClick={() => setMode("grade")}>{t("Nhảy size")}</button>
          </div>
        </div>

        <h2 style={{ fontSize: 15, margin: 0 }}>{t("Mật độ")}</h2>
        <div className="row" style={{ alignItems: "flex-end" }}>
          {field("wales", "Kim / 10 cm", dens.wales, (v) => setDens({ ...dens, wales: v, measured: true }))}
          {field("courses", "Hàng / 10 cm", dens.courses, (v) => setDens({ ...dens, courses: v, measured: true }))}
          <span style={{ fontSize: 13, color: "var(--muted)", paddingBottom: 10 }}>{dens.measured ? t("Mật độ đo thực tế") : t("Số tạm của preset, chờ xưởng đo")}</span>
        </div>
        <details>
          <summary>{t("Tính mật độ từ miếng thử")}</summary>
          <div className="row" style={{ alignItems: "flex-end", marginTop: 8 }}>
            {field("sw1", "Số mũi đếm được", sw.stitches, (v) => setSw({ ...sw, stitches: v }))}
            {field("sw2", "Số hàng đếm được", sw.rows, (v) => setSw({ ...sw, rows: v }))}
            {field("sw3", "Bề rộng đo", sw.width_cm, (v) => setSw({ ...sw, width_cm: v }), "cm")}
            {field("sw4", "Bề cao đo", sw.height_cm, (v) => setSw({ ...sw, height_cm: v }), "cm")}
            <button className="btn sm" onClick={fromSwatch}>{t("Tính")}</button>
          </div>
        </details>

        <h2 style={{ fontSize: 15, margin: 0 }}>{mode === "grade" ? t("Số đo size gốc") : t("Số đo")} <small style={{ fontWeight: 400, color: "var(--muted)" }}>{t("(cm, khổ phẳng; mặc định là số tạm)")}</small></h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 12, alignItems: "end" }}>
          {FIELDS.map(([k, l]) => field(k, l, meas[k] ?? "", (v) => setMeas({ ...meas, [k]: v }), "cm"))}
        </div>

        {mode === "grade" && (
          <>
            <h2 style={{ fontSize: 15, margin: 0 }}>{t("Các size")}</h2>
            <div className="row" style={{ alignItems: "flex-end" }}>
              {field("sizes", "Danh sách size (phẩy ngăn cách)", sizesTxt, setSizesTxt)}
              {field("base", "Size gốc", baseSize, setBaseSize)}
            </div>
            <details>
              <summary>{t("Gia số mỗi size (cm), tạm chờ bảng size xưởng")}</summary>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 12, alignItems: "end", marginTop: 8 }}>
                {FIELDS.map(([k, l]) => field("st-" + k, l, step[k] ?? "", (v) => setStep({ ...step, [k]: v })))}
              </div>
            </details>
          </>
        )}

        <details>
          <summary>{t("Quy tắc giảm kim (tạm, chờ xưởng)")}</summary>
          <div className="row" style={{ marginTop: 8 }}>
            <div className="seg" role="group" aria-label={t("Kiểu tạo dáng")}>
              <button aria-pressed={style === "gradual"} onClick={() => setStyle("gradual")}>{t("Giảm dần từng kim")}</button>
              <button aria-pressed={style === "block"} onClick={() => setStyle("block")}>{t("Gập từng nấc")}</button>
            </div>
            <span style={{ fontSize: 13, color: "var(--muted)" }}>{style === "block" ? t("Như 12 file 12G xưởng đã dệt: vai ngang, cổ cắt khi may.") : t("Nách, cổ và mũ tay giảm đều từng kim.")}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(190px,1fr))", gap: 12, alignItems: "end", marginTop: 8 }}>
            {RULES.map(([k, l]) => field("r-" + k, l, rules[k] ?? "", (v) => setRules({ ...rules, [k]: v })))}
          </div>
        </details>

        <div className="row">
          <button className="btn primary" onClick={run} disabled={busy || !def}>{busy ? t("Đang tính…") : mode === "grade" ? t("Tính các size") : t("Tính dáng")}</button>
          <button className="btn" onClick={() => load(preset)} disabled={busy}><Icon n="regen" />{t("Về số mặc định")}</button>
          {def?.max_needles ? <span style={{ fontSize: 13, color: "var(--muted)" }}>{t("Giường máy dùng được {n} kim", { n: def.max_needles })}</span> : null}
        </div>
        {err && <div role="alert" className="block err"><Icon n="alert" /><span>{err}</span></div>}
      </div>

      {grade && (
        <div className="panel" style={{ marginTop: 16, overflowX: "auto" }}>
          <h2>{t("So sánh các size với size gốc {s}", { s: grade.base_size })}</h2>
          <table>
            <thead><tr><th align="left">{t("Size")}</th><th align="left">{t("Mảnh")}</th><th align="right">{t("Kim bắt đầu")}</th><th align="right">{t("Hàng")}</th><th align="right">{t("Chênh kim")}</th><th align="right">{t("Chênh hàng")}</th></tr></thead>
            <tbody>
              {grade.compare.map((r) => (
                <tr key={r.size + r.piece}>
                  <td>{r.size}</td><td>{t(r.label)}</td><td align="right">{r.cast_on}</td><td align="right">{r.total_rows}</td>
                  <td align="right">{r.d_cast_on > 0 ? "+" : ""}{r.d_cast_on}</td><td align="right">{r.d_rows > 0 ? "+" : ""}{r.d_rows}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="row" style={{ marginTop: 12 }}>
            <span>{t("Xem chi tiết size")}</span>
            <div className="seg" role="group" aria-label={t("Size")}>
              {grade.sizes.map((s) => <button key={s} aria-pressed={view === s} onClick={() => setView(s)}>{s}</button>)}
            </div>
          </div>
        </div>
      )}

      {shown && (
        <div style={{ display: "grid", gap: 16, marginTop: 16 }}>
          <Msgs list={shown.messages} />
          {shown.pieces.map((p) => <Piece key={p.piece} p={p} busy={busy} draw={() => draw(p.piece)} />)}
          <div className="row"><button className="btn" onClick={copy}><Icon n="save" />{t("Chép bảng thông số")}</button></div>
        </div>
      )}
    </section>
  );
}
