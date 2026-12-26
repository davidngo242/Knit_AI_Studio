"use client";
/* Tab "Lệnh" của Studio (chế độ Chuyên sâu): 4 lệnh kiểu KnitPaint ở dạng nút gọn, không chép hộp thoại gốc.
   Engine chạy ở backend; AI chỉ lập kế hoạch từ câu tiếng Việt, người dùng xem rồi mới áp dụng. */
import { useState } from "react";
import Icon from "./Icon";
import { useLang } from "@/lib/i18n";
import { errorText } from "@/lib/api";
import { stitchNameT } from "@/lib/knit/constants";
import { yarnLabels } from "@/lib/knit/engine";
import { type Area, type Lock, type PlanResult, type Step, MAX_CODE } from "@/lib/knit/commands";
import type { GaugeInfo, GridResult, Project } from "@/lib/knit/types";

/** "1,2,5-8" → [1,2,5,6,7,8]; null nếu sai hoặc ngoài 0..max. Rỗng → []. */
export function parseList(s: string, max = MAX_CODE): number[] | null {
  const out: number[] = [];
  for (const part of s.split(/[\s,;]+/).filter(Boolean)) {
    const m = /^(\d+)(?:-(\d+))?$/.exec(part);
    if (!m) return null;
    const a = +m[1], b = m[2] !== undefined ? +m[2] : a;
    if (a > b || b > max || b - a > 400) return null;
    for (let i = a; i <= b; i++) out.push(i);
  }
  return out;
}

interface Props {
  P: Project; g: GridResult; G: GaugeInfo;
  lock: Lock; setLock: (l: Lock) => void;
  sel: Area | null; setSel: (a: Area | null) => void;
  baseArea: Area | null; setBaseArea: (a: Area | null) => void;
  run: (steps: Step[]) => Promise<boolean>;
  plan: (text: string) => Promise<PlanResult>;
}

export default function CommandsPanel({ P, g, lock, setLock, sel, setSel, baseArea, setBaseArea, run, plan }: Props) {
  const { t } = useLang();
  const k = g.k, H = P.H, W = P.W;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  // AI
  const [text, setText] = useState("");
  const [pl, setPl] = useState<PlanResult | null>(null);
  // lặp mẫu
  const [src, setSrc] = useState<"rib1" | "rib2" | "base" | "custom">("rib1");
  const [custom, setCustom] = useState("1,2");
  const [rmode, setRmode] = useState<"force" | "clipper">("force");
  const [targets, setTargets] = useState("");
  const [rLayer, setRLayer] = useState<"color" | "stitch">("stitch");
  // chèn / xóa
  const [axis, setAxis] = useState<"row" | "col">("row");
  const [count, setCount] = useState(2);
  const [after, setAfter] = useState(true);
  const [dup, setDup] = useState(true);
  // đổi màu
  const [cLayer, setCLayer] = useState<"color" | "stitch">("color");
  const [cmode, setCmode] = useState<"change" | "exchange" | "except">("change");
  const [pairs, setPairs] = useState<[string, string][]>([["0", "1"]]);
  const [keep, setKeep] = useState("");
  const [toCode, setToCode] = useState("0");
  const [byLine, setByLine] = useState("");
  const [lAxis, setLAxis] = useState<"row" | "col">("row");
  const [lockStitch, setLockStitch] = useState("");

  const selText = sel ? t("Vùng chọn: hàng {a}–{b}, kim {c}–{d}", { a: H - sel[2], b: H - sel[0], c: sel[1] + 1, d: sel[3] + 1 }) : t("Chưa chọn vùng, lệnh áp dụng cho cả lưới");
  const exec = async (steps: Step[]) => {
    setErr(""); setBusy(true);
    try { return await run(steps); } catch (e) { setErr(errorText(e, t, t("Lệnh không chạy được"))); return false; } finally { setBusy(false); }
  };

  const toggleColor = (c: number) => setLock({ ...lock, color: lock.color.includes(c) ? lock.color.filter((x) => x !== c) : [...lock.color, c].sort((a, b) => a - b) });
  const addStitchLock = () => {
    const l = parseList(lockStitch);
    if (!l || !l.length) { setErr(t("Mã mũi khóa phải là số 0–255, ví dụ 1,2,20-30")); return; }
    setErr(""); setLock({ ...lock, stitch: Array.from(new Set([...lock.stitch, ...l])).sort((a, b) => a - b) }); setLockStitch("");
  };

  const doPlan = async () => {
    if (!text.trim()) return;
    setErr(""); setBusy(true); setPl(null);
    try { setPl(await plan(text.trim())); } catch (e) { setErr(errorText(e, t, t("AI chưa lập được kế hoạch"))); } finally { setBusy(false); }
  };

  const doRepeat = () => {
    const area = sel ?? undefined;
    const base: Step = { op: "repeat", layer: src === "rib1" || src === "rib2" ? "stitch" : rLayer, mode: rmode, ...(area ? { area } : {}) };
    if (src === "rib1") base.tile = [[1, 2]];
    else if (src === "rib2") base.tile = [[1, 1, 2, 2]];
    else if (src === "base") { if (!baseArea) { setErr(t("Chưa ghi vùng mẫu: chọn vùng rồi bấm “Ghi vùng chọn làm mẫu”")); return; } base.base = baseArea; }
    else { const l = parseList(custom); if (!l || !l.length) { setErr(t("Mẫu phải là các mã 0–255 cách nhau bằng dấu phẩy")); return; } base.tile = [l]; }
    if (rmode === "clipper") {
      const l = parseList(targets);
      if (!l || !l.length) { setErr(t("Chế độ Clipper cần danh sách mã đích, ví dụ 1,2")); return; }
      base.target_codes = l;
    }
    void exec([base]);
  };

  const doInsert = (del: boolean) => {
    if (!sel && del) { setErr(t("Chọn vùng (hàng hoặc kim) cần xóa trước")); return; }
    if (axis === "row") {
      if (del) return void exec([{ op: "delete", axis, at: sel![0], count: sel![2] - sel![0] + 1 }]);
      const at = sel ? (after ? sel[2] + 1 : sel[0]) : H;
      return void exec([{ op: "insert", axis, at, count, repeat: dup }]);
    }
    if (del) return void exec([{ op: "delete", axis, at: sel![1], count: sel![3] - sel![1] + 1 }]);
    const at = sel ? (after ? sel[3] + 1 : sel[1]) : W;
    void exec([{ op: "insert", axis, at, count, repeat: dup }]);
  };

  const doChange = () => {
    const step: Step = { op: "change", layer: cLayer, mode: cmode };
    if (sel) step.area = sel;
    if (byLine.trim()) {
      const l = parseList(byLine, 100000);
      if (!l || !l.length) { setErr(t("Danh sách hàng/kim sai, ví dụ 3,5,8-12")); return; }
      const idx = lAxis === "row" ? l.map((n) => H - n) : l.map((n) => n - 1);
      if (idx.some((i) => i < 0 || i >= (lAxis === "row" ? H : W))) { setErr(t("Số hàng/kim ngoài lưới")); return; }
      step.axis = lAxis; step.lines = idx;
    }
    if (cmode === "except") {
      const kp = parseList(keep);
      if (!kp) { setErr(t("Mã giữ nguyên sai, ví dụ 1,3")); return; }
      step.keep = kp; step.to = +toCode;
    } else {
      const pr = pairs.map(([a, b]) => [+a, +b]);
      if (pr.some((p) => p.some((x) => !Number.isInteger(x) || x < 0 || x > MAX_CODE))) { setErr(t("Mã phải là số 0–255")); return; }
      step.pairs = pr;
    }
    void exec([step]);
  };

  const codeInput = (layer: "color" | "stitch", v: string, on: (s: string) => void, label: string) =>
    layer === "color" ? (
      <select aria-label={label} value={v} onChange={(e) => on(e.target.value)}>
        {P.pal.slice(0, k).map((c, i) => <option key={i} value={i}>{i} · {t(yarnLabels(P.pal)[i])}</option>)}
      </select>
    ) : (
      <input aria-label={label} type="number" min={0} max={MAX_CODE} value={v} onChange={(e) => on(e.target.value)} title={stitchNameT(+v, t)} />
    );

  return (
    <div className="rpane cmdpane" role="tabpanel">
      <p className="muted" style={{ margin: "0 0 8px", fontSize: 12.5 }}>{t("4 lệnh chỉnh lưới theo kiểu KnitPaint. Phần mềm tính, AI chỉ hiểu câu và gọi lệnh; vùng đã khóa thì cả AI cũng không sửa được. Hoàn tác được (Ctrl+Z).")}</p>
      {err && <div className="cmderr" role="alert">{err}</div>}

      <details className="cmd" open>
        <summary><Icon n="spark" size={16} />{t("Nhờ AI")}</summary>
        <textarea className="input" rows={2} value={text} onChange={(e) => setText(e.target.value)} aria-label={t("Câu lệnh cho AI")}
          placeholder={t("Ví dụ: phủ bo 1x1 vào vùng bo cổ; giữ logo, đổi nền sang xanh; thân dài thêm 2 cm")} />
        <div className="row"><button className="btn sm" disabled={busy || !text.trim()} onClick={doPlan}>{busy ? t("Đang lập kế hoạch…") : t("Lập kế hoạch")}</button></div>
        {pl && (
          <div className="plan" aria-live="polite">
            {pl.steps.length > 0 && <ol>{pl.summary.map((s, i) => <li key={i}>{s}</li>)}</ol>}
            {pl.notes.map((n, i) => <p key={i} className="tmpnote">{n}</p>)}
            {pl.unknown.map((n, i) => <p key={i} className="muted">{n}</p>)}
            {pl.error && <p className="cmderr">{pl.error}</p>}
            {pl.preview.length > 0 && <p className="muted">{t("Dự kiến: đổi {n} ô, chèn/xóa {l} dòng, giữ nguyên {b} ô bị khóa.", { n: pl.preview.filter((r) => r.op !== "insert" && r.op !== "delete").reduce((a, r) => a + r.changed, 0), l: pl.preview.filter((r) => r.op === "insert" || r.op === "delete").reduce((a, r) => a + r.changed, 0), b: pl.preview.reduce((a, r) => a + r.blocked, 0) })}</p>}
            {pl.fallback_reason && <p className="muted">{pl.fallback_reason}</p>}
            {pl.steps.length > 0 && !pl.error && (
              <div className="row"><button className="btn primary sm" disabled={busy} onClick={async () => { if (await exec(pl.steps)) setPl(null); }}>{t("Áp dụng kế hoạch")}</button>
                <button className="btn sm" onClick={() => setPl(null)}>{t("Bỏ")}</button></div>
            )}
            {!pl.steps.length && !pl.unknown.length && <p className="muted">{t("AI chưa hiểu câu này.")}</p>}
          </div>
        )}
      </details>

      <div className="cmdsel"><span>{selText}</span>
        {sel && <button className="btn sm" onClick={() => setSel(null)}>{t("Bỏ chọn")}</button>}
        {sel && <button className="btn sm" onClick={() => { setBaseArea(sel); }}>{t("Ghi vùng chọn làm mẫu")}</button>}
        {!sel && <small className="muted">{t("Dùng công cụ Chọn vùng (M) kéo trên lưới.")}</small>}
      </div>

      <details className="cmd" open>
        <summary><Icon n="info" size={16} />{t("Khóa màu (Mask)")}{(lock.color.length + lock.stitch.length) > 0 && <span className="chip">{lock.color.length + lock.stitch.length}</span>}</summary>
        <p className="muted" style={{ margin: "0 0 6px", fontSize: 12 }}>{t("Ô mang mã đã khóa được giữ nguyên với mọi lệnh, kể cả AI.")}</p>
        <div className="lockchips" role="group" aria-label={t("Khóa màu sợi")}>
          {P.pal.slice(0, k).map((c, i) => (
            <button key={i} className="fchip" aria-pressed={lock.color.includes(i)} onClick={() => toggleColor(i)}><i className="lsw" style={{ background: c }} />{i} {t(yarnLabels(P.pal)[i])}</button>
          ))}
        </div>
        <div className="row" style={{ marginTop: 6 }}>
          <input className="mini" aria-label={t("Mã mũi cần khóa")} placeholder={t("Mã mũi, ví dụ 20-30")} value={lockStitch} onChange={(e) => setLockStitch(e.target.value)} />
          <button className="btn sm" onClick={addStitchLock}>{t("Khóa mã mũi")}</button>
        </div>
        {lock.stitch.length > 0 && <p className="muted" style={{ margin: "6px 0 0", fontSize: 12 }}>{t("Mã mũi đang khóa: {list}", { list: lock.stitch.join(", ") })}</p>}
        {(lock.color.length + lock.stitch.length) > 0 && <div className="row" style={{ marginTop: 6 }}><button className="btn sm" onClick={() => setLock({ color: [], stitch: [] })}>{t("Bỏ khóa hết")}</button></div>}
      </details>

      <details className="cmd">
        <summary><Icon n="regen" size={16} />{t("Lặp mẫu cơ sở")}</summary>
        <div className="cmdgrid">
          <label>{t("Mẫu")}
            <select value={src} onChange={(e) => setSrc(e.target.value as typeof src)}>
              <option value="rib1">{t("Bo 1×1")}</option><option value="rib2">{t("Bo 2×2")}</option>
              <option value="base">{baseArea ? t("Vùng đã ghi (hàng {a}–{b}, kim {c}–{d})", { a: H - baseArea[2], b: H - baseArea[0], c: baseArea[1] + 1, d: baseArea[3] + 1 }) : t("Vùng đã ghi (chưa có)")}</option>
              <option value="custom">{t("Nhập mã tay")}</option>
            </select></label>
          {src === "custom" && <label>{t("Mã một hàng mẫu")}<input className="mini" value={custom} onChange={(e) => setCustom(e.target.value)} /></label>}
          {(src === "base" || src === "custom") && <label>{t("Lớp")}<select value={rLayer} onChange={(e) => setRLayer(e.target.value as typeof rLayer)}><option value="stitch">{t("Loại mũi")}</option><option value="color">{t("Màu sợi")}</option></select></label>}
          <label>{t("Chế độ")}
            <select value={rmode} onChange={(e) => setRmode(e.target.value as typeof rmode)}>
              <option value="force">{t("Force: phủ cả vùng")}</option><option value="clipper">{t("Clipper: chỉ ô mang mã đích")}</option>
            </select></label>
          {rmode === "clipper" && <label>{t("Mã đích")}<input className="mini" placeholder="1,2" value={targets} onChange={(e) => setTargets(e.target.value)} /></label>}
        </div>
        <div className="row"><button className="btn sm primary" disabled={busy} onClick={doRepeat}>{t("Lặp vào vùng")}</button></div>
        <small className="muted">{t("Force và Clipper theo cách hiểu của KnitAI (tạm, chờ đối chiếu KnitPaint thật).")}</small>
      </details>

      <details className="cmd">
        <summary><Icon n="plus" size={16} />{t("Chèn / xóa hàng, kim")}</summary>
        <div className="cmdgrid">
          <label>{t("Đối tượng")}<select value={axis} onChange={(e) => setAxis(e.target.value as typeof axis)}><option value="row">{t("Hàng")}</option><option value="col">{t("Kim")}</option></select></label>
          <label>{t("Số lượng")}<input type="number" min={1} max={200} value={count} onChange={(e) => setCount(Math.max(1, Math.min(200, +e.target.value || 1)))} /></label>
          <label>{t("Vị trí chèn")}<select value={after ? "a" : "b"} onChange={(e) => setAfter(e.target.value === "a")}>
            <option value="a">{axis === "row" ? t("Dưới vùng chọn") : t("Bên phải vùng chọn")}</option><option value="b">{axis === "row" ? t("Trên vùng chọn") : t("Bên trái vùng chọn")}</option></select></label>
          <label className="chk"><input type="checkbox" checked={dup} onChange={(e) => setDup(e.target.checked)} />{t("Nhân bản dòng sát bên")}</label>
        </div>
        <div className="row">
          <button className="btn sm primary" disabled={busy} onClick={() => doInsert(false)}>{t("Chèn")}</button>
          <button className="btn sm" disabled={busy || !sel} onClick={() => doInsert(true)}>{t("Xóa dòng trong vùng chọn")}</button>
        </div>
        <small className="muted">{t("Không chọn vùng thì chèn ở cuối lưới. Xóa bị chặn nếu dải xóa có ô mang mã đã khóa.")}</small>
      </details>

      <details className="cmd">
        <summary><Icon n="pick" size={16} />{t("Đổi / hoán đổi màu")}</summary>
        <div className="cmdgrid">
          <label>{t("Lớp")}<select value={cLayer} onChange={(e) => { setCLayer(e.target.value as typeof cLayer); setPairs([["0", "1"]]); setToCode("0"); }}><option value="color">{t("Màu sợi")}</option><option value="stitch">{t("Loại mũi")}</option></select></label>
          <label>{t("Kiểu")}<select value={cmode} onChange={(e) => setCmode(e.target.value as typeof cmode)}>
            <option value="change">{t("Đổi (Change)")}</option><option value="exchange">{t("Hoán đổi (Exchange)")}</option><option value="except">{t("Đổi trừ (Except)")}</option></select></label>
        </div>
        {cmode !== "except" ? (
          <div className="pairs">
            {pairs.map((p, i) => (
              <div key={i} className="pair">
                {codeInput(cLayer, p[0], (v) => setPairs(pairs.map((q, j) => (j === i ? [v, q[1]] : q))), t("Từ"))}
                <span aria-hidden="true">→</span>
                {codeInput(cLayer, p[1], (v) => setPairs(pairs.map((q, j) => (j === i ? [q[0], v] : q))), t("Sang"))}
                {pairs.length > 1 && <button className="btn sm" aria-label={t("Xóa cặp")} onClick={() => setPairs(pairs.filter((_, j) => j !== i))}><Icon n="minus" size={14} /></button>}
              </div>
            ))}
            {pairs.length < 8 && <button className="btn sm" onClick={() => setPairs([...pairs, ["0", "1"]])}><Icon n="plus" size={14} />{t("Thêm cặp")}</button>}
          </div>
        ) : (
          <div className="cmdgrid">
            <label>{t("Giữ nguyên mã")}<input className="mini" placeholder="1,3" value={keep} onChange={(e) => setKeep(e.target.value)} /></label>
            <label>{t("Còn lại đổi thành")}{codeInput(cLayer, toCode, setToCode, t("Đổi thành"))}</label>
          </div>
        )}
        <div className="cmdgrid">
          <label>{t("Theo dòng (tùy chọn)")}<select value={lAxis} onChange={(e) => setLAxis(e.target.value as typeof lAxis)}><option value="row">{t("Hàng")}</option><option value="col">{t("Kim")}</option></select></label>
          <label>{t("Số hàng/kim")}<input className="mini" placeholder="3,5,8-12" value={byLine} onChange={(e) => setByLine(e.target.value)} /></label>
        </div>
        <div className="row"><button className="btn sm primary" disabled={busy} onClick={doChange}>{t("Đổi")}</button></div>
        <small className="muted">{t("Phạm vi là vùng chọn hoặc cả lưới; số hàng đánh từ dưới lên như trên thước.")}</small>
      </details>
    </div>
  );
}
