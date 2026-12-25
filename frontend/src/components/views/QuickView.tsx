"use client";

/* Áo 3D, cách Từng bước (#ao-3d/nhanh/<bước>): đường có dẫn cho người mở app lần đầu. Mỗi màn một việc, một nút Tiếp.
   Cỡ kim, mật độ, mũi bắt sợi máy tự chọn. Áo làm ra là áo 3D bình thường, chỉnh sâu ở Chi tiết hoặc Studio. */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Icon from "../Icon";
import { AoWay, MotifIcon, Yarns } from "../garment/bits";
import PalettePicker from "../garment/PalettePicker";
import PhotoPanel from "../garment/PhotoPanel";
import QuickStage, { type Shot } from "../garment/QuickStage";
import SampleRack from "../library/SampleRack";
import { go, useApp, vn } from "../store";
import { errorText, saveDrawnMotif } from "@/lib/api";
import { planOfGarment, useServerCheck } from "../useServerCheck";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { readDraft, removeDraft, writeDraft } from "@/lib/knit/drafts";
import { oldWay, StaleError } from "@/lib/knit/keep";
import { fillPins, pinned } from "@/lib/knit/pins";
import { BODY_SIZES } from "@/lib/garment/body";
import { neckText } from "@/lib/knit/checks";
import { BUILTIN, dropBelowNeck, fitOf, neckLoss } from "@/lib/garment/garment";
import { collarDoc, inspect, pieceDoc, type Fabric } from "@/lib/garment/fabric";
import { copyGarment, isSaved, saveGarment } from "@/lib/garment/kho";
import { isSynced, openWorn, specOf } from "@/lib/garment/link";
import { claimProject } from "@/lib/knit/lock";
import { KEYS, NECK_STYLES, kindOf, loadSet, neckOf, neckStyle, type PieceSet } from "@/lib/garment/pieces";
import { DRAWN, colorsOf, drawn, freshQuick, pictureOf, place, quickStarted, reach, readSaid, recolor, wearPalette, withNeckKind, type Quick, type QuickStep, type Unsaved } from "@/lib/garment/quick";
import { mergeParts, tally } from "@/lib/garment/verdict";
import type { Garment, GarmentSpec, Item, Sex, VecMotif } from "@/lib/garment/types";

const STEPS: [QuickStep, string][] = [[1, "Chọn áo"], [2, "Chọn hình"], [3, "Đổi màu"], [4, "Mặc thử"]];
const SEXES: [Sex, string][] = [["nu", "Nữ"], ["nam", "Nam"]];
type From = "pick" | "say" | "photo";
const FROMS: [From, string, string][] = [["pick", "Hình có sẵn", "lib"], ["say", "Tả bằng lời", "spark"], ["photo", "Từ ảnh", "upload"]];
const SAYS = ["con mèo trắng nền xanh", "trái tim đỏ nền kem", "chữ “LAN” màu vàng", "khủng long xanh lá"];

/** Đọc bản đang làm dở trên máy này rồi mới dựng màn. */
export default function QuickView({ stepParam }: { stepParam?: string }) {
  const { t } = useLang(), { gauges, online } = useApp();
  const [q, setQ] = useState<Quick | null>(null);
  useEffect(() => { let off = false; void readDraft<Quick>("quick").then((d) => { if (!off) setQ(d ?? freshQuick()); }); return () => { off = true; }; }, []);
  const raw = q?.g, g = useMemo(() => (raw && online ? fillPins(raw, gauges) : raw), [raw, online, gauges]);
  return q && g ? <Flow q={q} g={g} setQ={setQ} want={Number(stepParam) || q.step} /> : <p className="page muted" role="status"><span className="spin" /> {t("Đang mở…")}</p>;
}

function Flow({ q, g, setQ, want }: { q: Quick; /** Áo kèm mật độ của hồ sơ máy. */ g: Garment; setQ: React.Dispatch<React.SetStateAction<Quick | null>>; want: number }) {
  const { t, lang } = useLang(), app = useApp(), { gauges, online } = app;
  const num = (v: number) => (lang === "vi" ? vn(v.toFixed(0)) : v.toFixed(0));
  const step = reach(q, want);
  const up = useCallback((fn: (q: Quick) => Quick) => setQ((o) => o && fn(o)), [setQ]);
  const wear = (fn: (g: Garment) => Garment) => up((o) => ({ ...o, g: fn(o.g) }));
  const kind = kindOf(g), neck = neckOf(g), pic = pictureOf(g);
  const autoName = [t("Áo {k}", { k: t(neckStyle(kind).name).replace(/^./, (c) => c.toLowerCase()) }), pic && t(pic.m.name).toLowerCase()].filter(Boolean).join(", ");

  /* ---------- giữ bản đang làm dở ---------- */
  const gone = useRef(false);
  useEffect(() => {
    const save = () => { if (gone.current || !quickStarted(q)) void removeDraft("quick"); else void writeDraft("quick", { ...q, step }).catch(() => undefined); };
    const tm = setTimeout(save, 250);
    window.addEventListener("pagehide", save);
    return () => { clearTimeout(tm); window.removeEventListener("pagehide", save); if (!gone.current) save(); };
  }, [q, step]);

  /* ---------- hình mảnh từ máy chủ ---------- */
  const [loaded, setLoaded] = useState<{ spec: GarmentSpec; set: PieceSet } | null>(null);
  const [err, setErr] = useState("");
  const [tries, setTries] = useState(0);
  const { gauge, size, pins, seam } = g, cut = g.neck?.kind;
  useEffect(() => {
    if (online !== true) return;
    let off = false;
    (async () => {
      const spec = await specOf({ gauge, seam, neck: { kind: cut } }), i = spec.sizes.indexOf(size);
      return { spec, set: await loadSet(spec, Math.max(0, i), pinned(gauges[gauge], pins), neck.cm, neck.kind) };
    })().then((a) => { if (!off) { setLoaded(a); setErr(""); } }).catch((e) => { if (!off) setErr(errorText(e, t, t("Không tính được hình mảnh"))); });
    return () => { off = true; };
  }, [gauge, size, pins, seam, neck.cm, neck.kind, cut, gauges, online, tries, t]);
  const set = loaded?.set ?? null;

  /* ---------- bước 2: chọn hình ---------- */
  const [from, setFrom] = useState<From>(q.src === "say" || q.src === "photo" ? q.src : "pick");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState("");
  const [tiles, setTiles] = useState<{ name: string; m: VecMotif; unsaved?: Unsaved }[]>([]);
  const asked = useRef(false);
  useEffect(() => { // vài con vật nhờ Bộ não vẽ sẵn, hỏi một lần
    if (!set || asked.current) return;
    asked.current = true;
    void Promise.all(DRAWN.map((name) => drawn(name, g, set).then((r) => r && { name, ...r }).catch(() => null))).then((l) => setTiles(l.filter((x) => x !== null)));
  }, [set, g]);
  const pick = (src: string, m: VecMotif, unsaved?: Unsaved) => up((o) => ({ ...o, src, unsaved, g: place(o.g, m, o.ink) }));
  const latest = useRef(0);
  const say = async (s: string) => {
    if (!s.trim() || !set) return;
    const n = ++latest.current;
    setBusy(true); setSaid("");
    try {
      const r = await readSaid(s.trim(), g, set);
      if (n !== latest.current) return;
      const { m } = r, miss = r.missed.join(", ");
      if (m) up((o) => {
        const ink = [...(r.colors.ink ?? []), ...o.ink.slice(r.colors.ink?.length ?? 0)], ground = r.colors.ground ?? o.g.ground;
        return { ...o, src: "say", unsaved: r.unsaved, ink, g: { ...place({ ...o.g, ground }, m, ink), ...(r.colors.neck ? { neck: { ...o.g.neck, color: r.colors.neck } } : {}) } };
      });
      setSaid(m ? (miss ? t("Đã đặt {m}. Chưa hiểu: {w}.", { m: t(m.name), w: miss }) : t("Đã đặt {m} lên áo.", { m: t(m.name) })) : miss ? t("Máy chưa vẽ được “{w}”. Thử từ khác, hoặc đưa ảnh vào.", { w: miss }) : t("Chưa thấy hình nào trong câu. Thử: con mèo, trái tim, chữ “LAN”."));
    } catch (e) { if (n === latest.current) setSaid(errorText(e, t, t("Không vẽ được"))); } finally { if (n === latest.current) setBusy(false); }
  };

  /* ---------- bước 3: đổi màu, lùi lại được ---------- */
  const [before, setBefore] = useState<Quick[]>([]);
  const tint = (fn: (q: Quick) => Quick) => { setBefore((l) => [...l.slice(-19), q]); up(fn); };

  /* ---------- bước 4: kiểm bằng đúng bộ luật của Studio ---------- */
  const [found, setFound] = useState<{ g: Garment; parts: Fabric[] } | null>(null);
  useEffect(() => {
    if (step !== 4 || !loaded) return;
    let off = false;
    const G = gauges[g.gauge], { set, spec } = loaded;
    const run = async () => {
      const parts: Fabric[] = [];
      for (const k of [...KEYS, "collar" as const]) {
        await new Promise((r) => setTimeout(r)); // nhường màn hình giữa hai mảnh
        if (off) return;
        const d = k === "collar" ? collarDoc(g, set, G, t) : pieceDoc(g, k, spec, set, G, null, t);
        if (d) parts.push(inspect(k, d, G, t));
      }
      if (!off) setFound({ g, parts });
    };
    const tm = setTimeout(() => { run().catch((e) => { if (!off) setErr(errorText(e, t, t("Không kiểm được áo"))); }); }, 400);
    return () => { off = true; clearTimeout(tm); };
  }, [step, g, loaded, gauges, t]);
  const plan = useMemo(() => (step === 4 && found?.g === g ? planOfGarment(g, found.parts, gauges[g.gauge]) : null), [step, found, g, gauges]);
  const server = useServerCheck(plan, online);
  const verdict = useMemo(() => (plan && found && server.out ? tally(mergeParts(found.parts, server.out, t, lang, oldWay())) : null), [plan, found, server.out, t, lang]);
  const move = useCallback((d: Partial<Item>) => up((o) => ({ ...o, g: { ...o.g, items: o.g.items.map((i) => ({ ...i, ...d })) } })), [up]);
  const small = useMemo(() => { if (!set || !pic || pic.m.kind !== "photo") return null; const f = fitOf(pic.m, pic.it.scale, set); return f.ok ? null : f; }, [set, pic]);
  const cuts = useMemo(() => (set ? neckLoss(g, set) : []), [g, set]);
  const widest = pic ? Math.max(1, 34 / pic.m.w, pic.it.scale) : 1, least = pic ? Math.min(3 / pic.m.w, pic.it.scale) : 0;

  /* ---------- lưu, mở chỗ khác ---------- */
  const shot = useRef<Shot | null>(null);
  const onShot = useCallback((f: Shot) => { shot.current = f; }, []);
  const saved = useMemo(() => isSaved(g), [g]);
  const save = async () => {
    if (!loaded || !shot.current) return;
    setBusy(true); setErr("");
    try {
      await new Promise((r) => setTimeout(r, 30)); // cho nút kịp đổi trước khi tính đủ 5 mảnh
      const { set, spec } = loaded, now = gauges[g.gauge], a = { ...g, name: g.name.trim() || autoName }, thumb = shot.current(320, 240);
      if (q.unsaved) await saveDrawnMotif({ ...q.unsaved, gauge: g.gauge }); // bấm Lưu áo là đã duyệt hình Bộ não vẽ
      const put = (x: Garment) => saveGarment(x, set, spec, now, thumb);
      const done = await put(a).catch((e) => { if (!(e instanceof StaleError)) throw e; return put(copyGarment(a, t("{name} (bản riêng)", { name: a.name.slice(0, 100) }))); });
      up((o) => ({ ...o, unsaved: undefined, g: done }));
    } catch (e) { setErr(errorText(e, t, t("Không lưu được áo"))); } finally { setBusy(false); }
  };
  const again = () => {
    if (!saved && quickStarted(q) && !window.confirm(t("Bỏ áo đang làm và bắt đầu lại?"))) return;
    setQ(freshQuick()); setScratch(false); setBefore([]); setText(""); setSaid(""); setFrom("pick"); go("ao-3d/nhanh/1");
  };
  /** Giao áo cho Chi tiết hoặc Studio; từ đó áo chỉ còn sửa ở một nơi. */
  const hand = async (to: "ao-3d" | "studio", sure = false) => {
    if (!sure && app.garment && app.garment.id !== g.id && !isSaved(app.garment) && !window.confirm(t("Áo 3D đang mở chưa lưu vào thư viện. Mở mẫu khác?"))) return;
    if (to === "studio" && app.dirty && app.doc && !isSynced(app.doc) && !window.confirm(t("Mẫu đang mở ở Studio có thay đổi chưa lưu. Bỏ thay đổi và mở mảnh này?"))) return;
    setBusy(true);
    try {
      if (to === "studio") { const d = await openWorn(g, "front", gauges, app.doc, true, t, (m) => window.confirm(m)); if (d.row && d.row.id !== app.doc?.serverId && !(await claimProject(d.row.id, t))) { setBusy(false); return; } app.setDoc(d.doc); app.setDirty(d.dirty); app.setSavedAt(null); }
      app.setGarment(g.name.trim() ? g : { ...g, name: autoName }); gone.current = true; await removeDraft("quick"); go(to);
    } catch (e) { setErr(errorText(e, t, t("Không mở được mẫu"))); setBusy(false); }
  };

  /** Sang Chi tiết thì mang theo áo đang làm. Ở đó còn áo chưa lưu mà không muốn thay thì mở áo đó, bài này vẫn giữ. */
  const toDetail = () => {
    const open = app.garment;
    if (!q.src || (open && open.id !== g.id && !isSaved(open) && !window.confirm(t("Ở Chi tiết đang có áo chưa lưu. Thay bằng áo này? Bấm Hủy để giữ cả hai.")))) go("ao-3d");
    else void hand("ao-3d", true);
  };

  const goStep = (n: number) => { setBefore([]); go("ao-3d/nhanh/" + n); };
  // Màn mở đầu: chưa làm gì thì bày áo mẫu; bấm một áo là sang đổi màu ngay.
  const [scratch, setScratch] = useState(false);
  if (step === 1 && !scratch && !quickStarted(q)) return <SampleRack way={<AoWay way="quick" busy={busy} onPick={toDetail} />} onPick={(x) => { setQ(x); goStep(x.step); }} onScratch={() => setScratch(true)} />;
  const seg = <K extends string>(label: string, list: [K, string][], cur: K, on: (k: K) => void) => <div className="seg" role="group" aria-label={label}>{list.map(([k, n]) => <button key={k} type="button" aria-pressed={cur === k} onClick={() => on(k)}>{n}</button>)}</div>;
  const tile = (src: string, m: VecMotif, name: string, unsaved?: Unsaved) => <button key={src} type="button" className="qk-tile" aria-pressed={q.src === src} disabled={!set} onClick={() => pick(src, m, unsaved)}><MotifIcon m={m} colors={q.ink} ground={g.ground} /><span>{name}</span></button>;
  const ready = step === 1 || (step === 2 ? !!q.src && !busy : true);

  return (
    <section className={"view page qk qk-" + step}>
      <header className="ph">
        <div className="ao-head"><h1 tabIndex={-1}>{t(["Chọn áo muốn làm", "Chọn hình đặt lên áo", "Chọn màu", saved ? "Áo đã xong" : "Mặc thử và lưu"][step - 1])}</h1><AoWay way="quick" busy={busy} onPick={toDetail} /></div>
        <ol className="stepper" aria-label={t("Các bước")}>
          {STEPS.map(([n, name]) => <li key={n} className={n < step ? "done" : undefined} aria-current={n === step ? "step" : undefined}>
            {n < step ? <button type="button" onClick={() => goStep(n)}><span className="n"><Icon n="check" size={14} /></span>{t(name)}</button> : <><span className="n">{n}</span>{t(name)}</>}
          </li>)}
        </ol>
      </header>
      {err && <div className="block err" role="alert"><Icon n="alert" /><span style={{ flex: 1 }}>{err}</span>{!set && <button className="btn sm" onClick={() => setTries((n) => n + 1)}>{t("Thử lại")}</button>}</div>}

      {step === 1 && <>
        <div className="qk-opts">{seg(t("Người mặc"), SEXES.map(([k, n]) => [k, t(n)]), g.sex, (sex) => wear((a) => ({ ...a, sex })))}{seg(t("Size áo"), BODY_SIZES.map((s) => [s, s]), g.size as (typeof BODY_SIZES)[number], (s) => wear((a) => ({ ...a, size: s, body: s })))}</div>
        <div className="qk-shirts" role="group" aria-label={t("Kiểu áo")}>
          {NECK_STYLES.map((s) => <button key={s.kind} type="button" aria-pressed={kind === s.kind} onClick={() => wear((a) => withNeckKind(a, s.kind))} onDoubleClick={() => goStep(2)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/ao/${g.sex}-${s.kind}.webp`} alt="" width={360} height={400} /><b>{t(s.name)}</b>
          </button>)}
        </div>
      </>}

      {step > 1 && <div className="qk-grid">
        <QuickStage g={g} set={set} hint={step === 4 && !saved} onMove={move} onShot={onShot} />
        <div className="panel qk-side">
          {step === 2 && <>
            <div className="seg" role="tablist" aria-label={t("Lấy hình từ đâu")}>{FROMS.map(([k, n, ic]) => <button key={k} type="button" role="tab" aria-selected={from === k} onClick={() => setFrom(k)}><Icon n={ic} size={16} />{t(n)}</button>)}</div>
            {from === "pick" && <div className="qk-tiles" role="group" aria-label={t("Hình có sẵn")}>
              {BUILTIN.map((m) => tile(m.id, m, t(m.name)))}
              {tiles.map((x) => tile("draw:" + x.name, x.m, t(x.name), x.unsaved))}
              <button type="button" className="qk-tile" aria-pressed={q.src === "plain"} onClick={() => up((o) => ({ ...o, src: "plain", unsaved: undefined, g: { ...o.g, lib: {}, items: [] } }))}><i className="a3-ic" style={{ background: g.ground }} /><span>{t("Áo trơn")}</span></button>
            </div>}
            {from === "say" && <form className="qk-say" onSubmit={(e) => { e.preventDefault(); void say(text); }}>
              <label className="a3-h" htmlFor="qkSay">{t("Muốn hình gì, màu gì?")}</label>
              <textarea id="qkSay" className="input" rows={3} maxLength={200} value={text} placeholder={t("Ví dụ: {s}", { s: t(SAYS[0]) })} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void say(text); } }} />
              <button className="btn" disabled={busy || !text.trim() || !set}>{busy ? <><span className="spin" />{t("Đang vẽ…")}</> : <><Icon n="spark" />{t("Vẽ lên áo")}</>}</button>
              <div className="chips">{SAYS.map((s) => <button key={s} type="button" className="sugg" lang="vi" title={t(s)} disabled={!set} onClick={() => { setText(s); void say(s); }}>{s}</button>)}</div>
              {said && <p className="a3-s" role="status">{said}</p>}
            </form>}
            <div hidden={from !== "photo"}><PhotoPanel easy onRead={(m, ground) => up((o) => {
              const n = m.layers.map((l) => l.color), ink = [...n, ...o.ink.slice(n.length)];
              return { ...o, src: "photo", unsaved: undefined, ink, g: place({ ...o.g, ground }, m, ink) };
            })} /></div>
          </>}

          {step === 3 && <>
            <div className="a3-f"><b className="a3-undo">{t("Bộ phối màu")}<button type="button" className="btn sm quiet" disabled={!before.length} onClick={() => { const from = before.at(-1)!; up((o) => colorsOf(o, from)); setBefore(before.slice(0, -1)); }}><Icon n="undo" />{t("Hoàn tác")}</button></b>
              <PalettePicker g={g} onPick={(p) => tint((o) => wearPalette(o, p))} /></div>
            <div className="a3-f"><b>{t("Màu áo")}</b><Yarns label={t("Màu áo")} value={g.ground} onPick={(c) => tint((o) => recolor(o, "ground", c))} /></div>
            {pic?.m.layers.map((l, k) => <div className="a3-f" key={k}><b>{pic.m.layers.length > 1 ? t("Màu hình {n}", { n: k + 1 }) : t("Màu hình")}</b><Yarns label={t("Màu hình")} value={pic.it.colors[k] ?? l.color} onPick={(c) => tint((o) => recolor(o, k, c))} /></div>)}
            <div className="a3-f"><b>{t("Màu cổ")}</b><Yarns label={t("Màu cổ")} value={neck.color} onPick={(c) => tint((o) => ({ ...o, g: { ...o.g, neck: { ...o.g.neck, color: c === o.g.ground ? undefined : c } } }))} /></div>
          </>}

          {step === 4 && !saved && <>
            {pic && <>
              <div className="a3-f"><b>{t("Cách đặt")}</b><div className="qk-ways" role="group" aria-label={t("Cách đặt")}>
                {([["one", "Một hình"], ["band", "Vòng quanh áo"]] as [Item["mode"], string][]).map(([k, n]) => <button key={k} type="button" aria-pressed={pic.it.mode === k} onClick={() => { if (pic.it.mode !== k) wear((a) => place(a, pic.m, pic.it.colors, k)); }}>
                  <svg viewBox="0 0 64 50" aria-hidden="true"><path className="b" d="M24 6L10 12L2 30L11 34V46H53V34L62 30L54 12L40 6C38 12 26 12 24 6Z" />{(k === "one" ? [32] : [16, 24, 32, 40, 48]).map((x) => <path key={x} className="c" d={k === "one" ? "M32 18L41 28L32 38L23 28Z" : `M${x} 23L${x + 3.4} 28L${x} 33L${x - 3.4} 28Z`} />)}</svg>{t(n)}
                </button>)}
              </div></div>
              <label className="a3-f"><b>{t("Cỡ hình: rộng {n} cm", { n: num(pic.m.w * pic.it.scale) })}</b><input type="range" min={least} max={widest} step={.01} value={pic.it.scale} onChange={(e) => move({ scale: Number(e.target.value) })} /></label>
              {small && <div className="block warn"><Icon n="alert" /><span style={{ flex: 1 }}>{small.need ? t("Hình hơi nhỏ nên nét chưa rõ.") : t("Ảnh nhiều chi tiết quá nên nét chưa rõ. Chọn ảnh đơn giản hơn.")}</span>{!!small.need && <button className="btn sm" onClick={() => move({ scale: small.need })}>{t("Phóng lên")}</button>}</div>}
              {set && cuts.length > 0 && <div className="block warn" role="status"><Icon n="alert" /><span style={{ flex: 1 }}>{neckText(cuts, t)}</span>{cuts.some((c) => c.down) && <button className="btn sm" onClick={() => wear((a) => dropBelowNeck(a, set))}>{t("Dời xuống")}</button>}</div>}
              <button className="btn sm" style={{ justifySelf: "start" }} onClick={() => wear((a) => place(a, pic.m, pic.it.colors, pic.it.mode))}><Icon n="undo" />{t("Đặt lại chỗ ban đầu")}</button>
            </>}
            <div className="field"><label htmlFor="qkName">{t("Tên áo")}</label><input id="qkName" className="input" maxLength={120} value={g.name} placeholder={autoName} onChange={(e) => wear((a) => ({ ...a, name: e.target.value }))} /></div>
          </>}
          {step === 4 && saved && <div className="qk-done">
            <p className="block ok" role="status"><Icon n="check" /><span>{t("Đã lưu “{name}” vào thư viện", { name: g.name })}</span></p>
            <button className="btn" onClick={() => go("thu-vien/ao")}><Icon n="lib" />{t("Xem trong thư viện")}</button>
            <button className="btn" disabled={busy} onClick={() => hand("ao-3d")}><Icon n="shirt" />{t("Thêm hình, xuất cả áo")}</button>
            <button className="btn" disabled={busy} onClick={() => hand("studio")}><Icon n="pen" />{t("Sửa từng mũi ở Studio")}</button>
          </div>}
          {step === 4 && <p className="qk-check" role="status">{server.err ? <><span className="pill warn">{t("Chưa kiểm")}</span>{datText(server.err, lang)}</> : !verdict ? <><span className="spin" />{t("Đang kiểm xem dệt được không…")}</>
            : verdict.bad ? <><span className="pill err">{t("Chưa dệt được")}</span>{t("Còn {n} lỗi. Bấm Chi tiết để xem chỗ cần sửa.", { n: verdict.bad })}</>
            : verdict.look ? <><span className="pill warn">{t("Thợ cần xem")}</span>{t("{n} chỗ cần thợ xem trước khi dệt.", { n: verdict.look })}</>
            : <><span className="pill ok">{t("Đạt kiểm tra")}</span></>}</p>}
        </div>
      </div>}

      <div className="qk-foot">
        {quickStarted(q) && !saved && <button className="btn quiet" onClick={again}>{t("Làm lại từ đầu")}</button>}
        <span className="sp" />
        {step > 1 && !saved && <button className="btn" onClick={() => goStep(step - 1)}><Icon n="back" />{t("Quay lại")}</button>}
        {step < 4 ? <button className="btn primary" disabled={!ready} onClick={() => goStep(step + 1)}>{t("Tiếp")}<Icon n="next" /></button>
          : saved ? <button className="btn primary" onClick={again}><Icon n="plus" />{t("Làm áo khác")}</button>
          : <button className="btn primary" disabled={!set || busy || online !== true} onClick={save}>{busy ? <><span className="spin" />{t("Đang lưu…")}</> : <><Icon n="save" />{t("Lưu áo")}</>}</button>}
      </div>
    </section>
  );
}
