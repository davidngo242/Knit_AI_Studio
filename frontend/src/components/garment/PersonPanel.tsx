"use client";

/* Người mặc: size phổ thông, hoặc số đo của một người cụ thể. Bấm hay sửa số nào thì chỗ đó trên người đậm lên. */
import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import { useApp, vn } from "../store";
import FitSketch from "./FitSketch";
import { useLang } from "@/lib/i18n";
import { BODIES, BODY_SIZES, BODY_STD, LIMITS, nearSize, personSize } from "@/lib/garment/body";
import { STANDARDS } from "@/lib/garment/standards";
import { EASES, EASE_LIMIT, FIT_SIZE, minRound, refit } from "@/lib/garment/fit";
import { forget, loadPeople, remember, type Known } from "@/lib/garment/people";
import type { TapeId } from "@/lib/garment/scene";
import { checkText } from "@/lib/knit/pieceShape";
import { errorText, type ShapeMsg } from "@/lib/api";
import type { BodySize, Garment, Person, Sex } from "@/lib/garment/types";

const SEXES: [Sex, string][] = [["nu", "Nữ"], ["nam", "Nam"]];
type Key = keyof BodySize;
/** Bốn số đầu ai cũng đo được; các số sau để trống thì máy tính theo chiều cao và vòng ngực. */
const MAIN: [Key, string, TapeId | null][] = [["height", "Cao", null], ["chest", "Ngực", "chest"], ["waist", "Eo", "waist"], ["hip", "Mông", "hip"]];
const MORE: [Key, string, TapeId | null][] = [["neck", "Chân cổ", "neck"], ["shoulder", "Rộng vai", "shoulder"], ["arm", "Bắp tay", "arm"], ["armLen", "Dài tay", "sleeve"], ["wrist", "Cổ tay", null], ["back", "Dài lưng", null]];

function Cm({ name, lim, own, auto, on, onFocus, onSet }: { name: string; lim: [number, number]; own: number | undefined; auto: number; on: boolean; onFocus?: () => void; onSet: (v: number | undefined) => void }) {
  const { t, lang } = useLang(), show = (v: number) => (lang === "vi" ? vn(String(v)) : String(v)), [min, max] = lim;
  const [text, setText] = useState<string | null>(null), [bad, setBad] = useState(false);
  const commit = () => {
    if (text === null) return;
    const s = text.trim().replace(",", "."), v = Math.round(Number(s) * 10) / 10;
    if (s && !(v >= min && v <= max)) { setBad(true); return; }
    setText(null); setBad(false);
    if ((s ? v : undefined) !== own) onSet(s ? v : undefined);
  };
  return (
    <label className={"a3-cm" + (on ? " on" : "") + (bad ? " bad" : "")}>
      <span>{t(name)}</span>
      <input inputMode="decimal" autoComplete="off" value={text ?? (own === undefined ? "" : show(own))} placeholder={show(auto)} aria-invalid={bad} onFocus={(e) => { e.target.select(); onFocus?.(); }}
        onChange={(e) => { setText(e.target.value); setBad(false); }} onBlur={commit} onKeyDown={(e) => { if (e.key === "Enter") commit(); if (e.key === "Escape") { setText(null); setBad(false); } }} />
      {bad && <em role="alert">{t("Từ {a} đến {b} cm", { a: min, b: max })}</em>}
    </label>
  );
}

export default function PersonPanel({ g, b, bare, tape, sizes, ease, notes, change, onTape }: {
  g: Garment; /** Số đo đang dùng. */ b: BodySize; bare: boolean; tape: TapeId | null; sizes: string[]; /** Áo rộng hơn vòng ngực bao nhiêu cm; null = chưa tính. */ ease: number | null; /** Lời nhắc của máy khi tính mảnh. */ notes: ShapeMsg[];
  change: (fn: (a: Garment) => Garment, save?: boolean) => void; onTape: (id: TapeId | null, on: boolean) => void;
}) {
  const { t, lang } = useLang(), app = useApp(), p = g.person, num = (v: number) => (lang === "vi" ? vn(v.toFixed(1).replace(/\.0$/, "")) : v.toFixed(1).replace(/\.0$/, ""));
  const [people, setPeople] = useState<Known[]>([]);
  const online = app.online === true;
  const failed = (e: unknown) => app.toast(errorText(e, t, t("Không lưu được")));
  useEffect(() => {
    let alive = true;
    if (app.online !== null) loadPeople(app.online).then((l) => { if (alive) setPeople(l); }).catch((e) => { if (alive) app.toast(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ tải lại khi nối hoặc mất máy chủ
  }, [app.online]);
  const [last, setLast] = useState<Person | null>(null); // số vừa nhập, để quay lại sau khi xem size phổ thông
  const seg = <K extends string>(label: string, list: [K, string][], cur: K | null, pick: (k: K) => void) => (
    <div className="seg" role="group" aria-label={label}>{list.map(([k, n]) => <button key={k} type="button" aria-pressed={cur === k} onClick={() => pick(k)}>{n}</button>)}</div>
  );
  const top = useRef<HTMLDivElement>(null), was = useRef(!!p);
  useEffect(() => { // vừa mở "Tùy chỉnh": cuộn bảng bên cho các ô nhập vào tầm mắt, trang đứng yên
    const el = top.current, side = el?.closest<HTMLElement>(".a3-side");
    if (p && !was.current && el && side) side.scrollTop += el.getBoundingClientRect().top - side.getBoundingClientRect().top - 52;
    was.current = !!p;
  }, [p]);
  const kepts = useRef<HTMLDivElement>(null), [added, setAdded] = useState(0);
  useEffect(() => { if (added) kepts.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [added]); // vừa nhớ ai: đưa hàng tên vào tầm mắt
  const [turn, setTurn] = useState(0); // đổi người thì bỏ số đang gõ dở
  const near = nearSize(g.sex, b), fitted = !!g.fit && g.size === FIT_SIZE;
  const wear = (person: Person | undefined, sex = g.sex, undo = true) => change((a) => { const { person: _, ...rest } = a; void _;
    if (person) return refit({ ...rest, sex, person });
    const { fit, ...std } = rest; // người phổ thông mặc size có sẵn
    return { ...std, sex, ...(fit && a.size === FIT_SIZE ? { size: sizes.includes(near) ? near : sizes[0] } : {}) };
  }, undo);
  const set = (k: Key, v: number | undefined) => { const size = { ...p!.size }; if (v === undefined) delete size[k]; else size[k] = v; wear({ ...p, size }); };
  /** Số của size đang xem thành số riêng để sửa tiếp; số nào máy suy ra đúng y thì để trống cho nó chạy theo cao, ngực. */
  const copy = (from: BodySize): Person => {
    const { height, chest, waist, hip } = from, size: Person["size"] = { height, chest, waist, hip }, auto = personSize(g.sex, size);
    for (const [k] of MORE) if (from[k] !== auto[k]) size[k] = from[k];
    return { size };
  };
  const own = (fresh = false) => { wear((!fresh && last) || copy(b)); onTape(null, true); };
  const std = () => { if (p) setLast(p); wear(undefined); };
  const name = p?.name?.trim() ?? "", kept = people.find((q) => q.name === name), same = !!kept && kept.sex === g.sex && JSON.stringify(kept.size) === JSON.stringify(p?.size);
  /** May theo người với độ rộng này; undefined = về size có sẵn. */
  const sew = (e: number | undefined) => { change((a) => (e === undefined ? { ...a, size: sizes.includes(near) ? near : sizes[0] } : { ...refit(a, e), size: FIT_SIZE })); onTape(null, false); };
  const cell = ([k, n, id]: [Key, string, TapeId | null]) => <Cm key={k + g.id + turn} lim={LIMITS[k]} name={n} own={p!.size[k]} auto={b[k]} on={bare && !!id && tape === id} onFocus={() => onTape(id, true)} onSet={(v) => set(k, v)} />;

  return (
    <div className="a3-f a3-person" ref={top}><b>{t("Người mặc")} <InfoTip text={p ? t("Đơn vị cm. Ô để trống thì máy tính theo chiều cao và vòng ngực.") : t("Đơn vị cm. Số chuẩn theo size, chỉ đổi dáng ma nơ canh, không đổi mảnh dệt.")} /></b>
      {seg(t("Cách chọn dáng"), [["std", t("Phổ thông")], ["own", t("Tùy chỉnh")]], p ? "own" : "std", (k) => { if ((k === "own") !== !!p) if (k === "own") own(); else std(); })}
      {seg(t("Người mặc"), SEXES.map(([k, n]) => [k, t(n)]), g.sex, (sex) => wear(p, sex))}
      {!p && <>
        {seg(t("Size người"), BODY_SIZES.map((s) => [s, s]), g.body as (typeof BODY_SIZES)[number], (s) => change((a) => ({ ...a, body: s })))}
        <div className="a3-body a3-std" role="group" aria-label={t("Bấm một số đo để xem trên người")}>{[...MAIN.slice(1), ...MORE.slice(0, 4)].map(([k, n, id]) => <button key={k} type="button" aria-pressed={bare && tape === id} onClick={() => onTape(id, !(bare && tape === id))}><span>{t(n)}</span><b>{num(b[k])}</b></button>)}<div><span>{t("Cao")}</span><b>{num(b.height)}</b></div></div>
        <p className="a3-s">{t("Chuẩn {n}", { n: t(STANDARDS[BODY_STD].name) })} · <a href="#ma-no-canh">{t("Đổi ở Cài đặt")}</a></p>
        <button type="button" className="btn sm" onClick={() => own(true)}><Icon n="pencil" />{t("Tùy chỉnh số đo")}</button>
      </>}
      {p && <>
        {!!people.length && <p className="a3-s">{online ? t("Người đã lưu trong thư mục thư viện") : t("Người đã lưu tạm trên trình duyệt này")}</p>}
        {!!people.length && <div className="a3-people" ref={kepts} role="group" aria-label={t("Người đã lưu")}>{people.map((q) => <button key={q.name} type="button" aria-pressed={q.name === name && same} onClick={() => { setTurn(turn + 1); wear({ name: q.name, size: q.size }, q.sex); }}><Icon n="person" size={14} />{q.name}</button>)}</div>}
        <div className="a3-body">{MAIN.map(cell)}</div>
        <button type="button" className="btn sm" onClick={() => { setTurn(turn + 1); wear({ ...copy(BODIES[g.sex][g.body] ?? BODIES[g.sex].M), name: p.name }); }}>{t("Về số chuẩn")}</button>
        <details className="a3-more"><summary>{t("Số đo chi tiết")}</summary><div className="a3-body">{MORE.map(cell)}</div></details>
        <form className="a3-who" onSubmit={(e) => { e.preventDefault(); if (!name) return; if (kept && !same && !window.confirm(t("Đã có “{n}”. Thay bằng số đo này?", { n: name }))) return; remember({ name, sex: g.sex, size: p.size }, online).then((l) => { setPeople(l); setAdded((n) => n + 1); app.toast(t("Đã nhớ số đo của {n}", { n: name })); }).catch(failed); }}>
          <input className="input sm" value={p.name ?? ""} maxLength={40} placeholder={t("Tên người mặc")} aria-label={t("Tên người mặc")} onChange={(e) => wear({ ...p, name: e.target.value }, g.sex, false)} />
          {same
            ? <button key="del" type="button" className="btn sm" aria-label={t("Bỏ {n} khỏi danh sách", { n: name })} title={t("Bỏ {n} khỏi danh sách", { n: name })} onClick={() => { if (window.confirm(t("Bỏ {n} khỏi danh sách người đã lưu? Áo đang mở giữ nguyên số đo.", { n: name }))) forget(name, online).then(setPeople).catch(failed); }}><Icon n="trash" /></button>
            : <button key="keep" type="submit" className="btn sm" disabled={!name}>{t("Nhớ người này")}</button>}
        </form>
        <div className="a3-f a3-fit"><b>{t("Áo cho người này")} <InfoTip text={t("Mảnh dệt tính từ số đo người cộng độ rộng. Phần cộng ở vai, tay là số tạm, chờ xưởng.")} /></b>
          {seg(t("Áo cho người này"), [["std", t("Size có sẵn")], ["fit", t("May theo người")]], fitted ? "fit" : "std", (k) => { if ((k === "fit") !== fitted) sew(k === "fit" ? g.fit?.ease ?? EASES[1][1] : undefined); })}
          {fitted && <>
            <div className="a3-ease">{seg(t("Độ rộng"), EASES.map(([n, cm]) => [String(cm), t(n)]), String(g.fit!.ease), (v) => sew(Number(v)))}
              <Cm key={"ease" + g.id} lim={EASE_LIMIT} name={t("Dư ngực")} own={g.fit!.ease} auto={EASES[1][1]} on={false} onSet={(v) => sew(v ?? EASES[1][1])} /></div>
            <FitSketch m={g.fit!.m} num={num} t={t} />
            {minRound(b) > b.chest + g.fit!.ease && <p className="a3-s">{t("Thân áo lấy theo vòng mông, eo vì lớn hơn ngực.")}</p>}
            {notes.map((n, i) => <div key={i} className={"block " + (n.level === "error" ? "err" : "warn")}><Icon n="alert" /><span>{checkText(n, t)}</span></div>)}
          </>}
        </div>
        {!fitted && ease !== null && ease < 0 && <div className="block warn"><Icon n="alert" /><span>{t("Áo size {s} hẹp hơn vòng ngực {n} cm.", { s: g.size, n: num(-ease) })}</span></div>}
        {!fitted && near !== g.size && sizes.includes(near) && <button type="button" className="btn sm" onClick={() => change((a) => ({ ...a, size: near }))}>{t("Đổi sang áo size {s}, gần người này nhất", { s: near })}</button>}
      </>}
      {bare && <button type="button" className="btn sm" onClick={() => onTape(null, false)}><Icon n="shirt" />{t("Mặc áo lại")}</button>}
    </div>
  );
}
