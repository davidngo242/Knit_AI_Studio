"use client";
/* Đổi khổ và nhảy size thẳng trên .DAT đã có (David chốt 21/12): lặp hoặc cắt nguyên chu kỳ hoa văn, mũi, mật độ,
   số hàng, cột chức năng và Option Line giữ nguyên. Chỉ mảnh thẳng mép (bo cổ, bo tay, bo gấu, nẹp); mảnh có dáng chờ
   "Tính dáng khi nhảy size". Mỗi kết quả là bản mới trong kho, bản gốc giữ nguyên. Thử nghiệm, chưa dệt kiểm chứng. */
import { useEffect, useState } from "react";
import Icon from "../Icon";
import { datGrade, datPieces, datRepeat, datResize, errorText, type DatItemRecord, type RepeatOut, type SizeId, type SizeRow } from "@/lib/api";
import { useLang } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";
import { SIZE_ROWS } from "./SizeTableView";

const SIZES: SizeId[] = ["S", "M", "L", "XL"];
const MOVED = "Chỗ thêm bớt đã dời để không chạm chữ hoặc họa tiết riêng: xem lại vị trí chữ";
type Anchor = "center" | "left" | "right";

interface Props { rec: DatItemRecord; version: number; mode: "resize" | "grade"; onSaved: (next: DatItemRecord, msg: string) => void }

export default function DatResizePanel({ rec, version, mode, onSaved }: Props) {
  const { t, lang } = useLang();
  const pieces = datPieces(rec.data.dat, version);
  const [chosen, setPiece] = useState<number | null>(null);
  // Bản khác có thể không còn mảnh đã chọn: về mảnh nhỏ nhất (thường là bo)
  const piece = pieces.some((q) => q.index === chosen) ? chosen! : pieces.length ? [...pieces].sort((a, b) => a.width * a.height - b.width * b.height)[0].index : 1;
  const [base, setBase] = useState<SizeId>("M");
  const [table, setTable] = useState<SizeRow | "">("");
  const [rep, setRep] = useState<{ key: string; out: RepeatOut | null; err: string } | null>(null);
  const [width, setWidth] = useState<number | null>(null);
  const [anchor, setAnchor] = useState<Anchor>("center");
  const [on, setOn] = useState<Record<SizeId, boolean>>({ S: true, M: false, L: true, XL: true });
  const [custom, setCustom] = useState(false);
  const [cw, setCw] = useState<Partial<Record<SizeId, number>>>({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string[] | null>(null);

  const key = `${rec.id}:${version}:${piece}:${base}:${table}:${rec.data.dat.versions.length}`;
  useEffect(() => {
    let alive = true;
    datRepeat(rec.id, version, piece, base, mode === "grade" ? table : "")
      .then((out) => { if (alive) { setRep({ key, out, err: "" }); setWidth(null); } })
      .catch((e) => { if (alive) setRep({ key, out: null, err: datText(errorText(e, t, t("Không đọc được mảnh này")), lang) }); });
    return () => { alive = false; };
  }, [rec.id, version, piece, base, table, mode, key, t, lang]);

  const cur = rep?.key === key ? rep : null, out = cur?.out ?? null, info = out?.info;
  const p = info?.period ?? 0, w0 = info?.knit_width ?? 0, w = width ?? w0, maxN = out?.max_needles ?? null;
  const off = p ? (((w - w0) % p) + p) % p : 0;
  const checks: [("ok" | "err" | "warn"), string][] = [];
  if (info && !info.reason) {
    if (off) checks.push(["err", t("Khổ mới lệch {n} kim so với nguyên chu kỳ {p} kim: mép sẽ cắt dở họa tiết.", { n: off, p })]);
    if (maxN) checks.push(w > maxN ? ["err", t("Khổ {w} kim vượt khổ máy ({m} kim), thừa {d} kim.", { w, m: maxN, d: w - maxN })] : ["ok", t("Vừa khổ máy ({w}/{m} kim)", { w, m: maxN })]);
    if (w < 2 * p) checks.push(["err", t("Khổ quá nhỏ: ít nhất 2 chu kỳ ({n} kim).", { n: 2 * p })]);
    if (!off && w !== w0) checks.push(["ok", w > w0 ? t("Lặp thêm {n} chu kỳ", { n: (w - w0) / p }) : t("Cắt bớt {n} chu kỳ", { n: (w0 - w) / p })]);
    checks.push(["ok", t("Mũi, mật độ, số hàng, cột chức năng và Option Line giữ nguyên")]);
  }
  const blocked = !info || !!info.reason || checks.some((c) => c[0] === "err") || w === w0;

  const doResize = async () => {
    setBusy(true); setDone(null);
    try {
      const r = await datResize(rec.id, { version, piece, width: w, anchor });
      setDone([r.project.data.dat.versions.at(-1)?.file.split("/").pop() ?? "", ...(r.result.moved ? [t(MOVED)] : [])]);
      onSaved(r.project, t("Đã lưu khổ {w} kim thành bản mới", { w: r.result.new_width }));
    } catch (e) { setDone(null); setRep(cur && { ...cur, err: datText(errorText(e, t, t("Không đổi khổ được")), lang) }); } finally { setBusy(false); }
  };
  // Khổ tùy chỉnh của từng size: phải nguyên chu kỳ, trong khổ máy, tối thiểu 2 chu kỳ (cùng luật với Chỉnh kích thước)
  const customErr = (width: number): string => {
    if (!p || !w0) return "";
    if (((width - w0) % p + p) % p) return t("Lệch nguyên chu kỳ {p} kim", { p });
    if (maxN && width > maxN) return t("Vượt khổ {m} kim", { m: maxN });
    if (width < 2 * p) return t("Tối thiểu {n} kim", { n: 2 * p });
    return "";
  };
  // AG-103: tỉ lệ sát nhau làm tròn về cùng số chu kỳ thì hai size giống hệt nhau, size sau phải được báo
  const widthOf = (r: { size: SizeId; width: number }) => (custom ? cw[r.size] ?? r.width : r.width);
  const twinOf = (size: SizeId) => {
    const rows = out?.sizes ?? [], i = rows.findIndex((r) => r.size === size), wv = i < 0 ? w0 : widthOf(rows[i]);
    return wv === w0 ? undefined : rows.slice(0, i).find((r) => !r.base && widthOf(r) === wv && !(custom ? customErr(wv) : r.too_wide))?.size;
  };
  const twinPill = (size: SizeId) => <span className="pill warn">{t("Trùng khổ size {s}", { s: size })}</span>;
  const doGrade = async () => {
    const sizes = SIZES.filter((s) => s !== base && on[s]);
    if (!sizes.length) return;
    setBusy(true); setDone(null);
    try {
      if (custom) {
        const made: string[] = [], skipped: string[] = [], madeAt = new Map<number, SizeId>();
        let last: DatItemRecord | null = null;
        for (const s of sizes) {
          const width = cw[s] ?? out?.sizes.find((r) => r.size === s)?.width ?? w0;
          const bad = customErr(width);
          if (bad) { skipped.push(`${s}: ${bad}`); continue; }
          if (width === w0) { skipped.push(`${s}: ${t("Trùng khổ gốc")}`); continue; }
          const twin = madeAt.get(width);
          if (twin) { skipped.push(`${s}: ${t("Trùng khổ size {s}", { s: twin })}`); continue; }
          const r = await datResize(rec.id, { version, piece, width, anchor: "center" });
          last = r.project;
          madeAt.set(width, s);
          made.push(`${s} · ${width} ${t("kim")} · ` + (r.project.data.dat.versions.at(-1)?.file.split("/").pop() ?? "") + (r.result.moved ? " · " + t(MOVED) : ""));
        }
        setDone([...made, ...skipped]);
        if (last) onSaved(last, t("Đã ra {n} bản theo size", { n: made.length }));
        return;
      }
      const r = await datGrade(rec.id, { version, piece, base, sizes, ...(table ? { table } : {}) });
      setDone([...r.made.map((m) => (m.file.split("/").pop() ?? "") + (m.moved ? " · " + t(MOVED) : "")), ...r.skipped.map((s) => `${s.size}: ${datText(s.reason, lang)}`)]);
      onSaved(r.project, t("Đã ra {n} bản theo size", { n: r.made.length }));
    } catch (e) { setRep(cur && { ...cur, err: datText(errorText(e, t, t("Không nhảy size được")), lang) }); } finally { setBusy(false); }
  };

  const pick = (
    <div className="field">
      <label htmlFor="rzPiece">{t("Mảnh")}</label>
      <select id="rzPiece" className="input" value={piece} onChange={(e) => setPiece(Number(e.target.value))}>
        {pieces.map((q) => <option key={q.index} value={q.index}>{t("Mảnh {n}", { n: q.index })} · {q.width}×{q.height}</option>)}
      </select>
    </div>
  );
  const status = <div className="block warn" role="note" style={{ marginTop: 12 }}><Icon n="alert" /><span>{t("Thử nghiệm, chưa dệt kiểm chứng: mở bản mới trong KnitPaint, Auto Process và dệt thử ở xưởng trước khi chạy hàng.")}</span></div>;

  return (
    <div className="panel">
      <h2>{mode === "resize" ? t("Chỉnh kích thước") : t("Nhảy size")}</h2>
      <p className="muted" style={{ fontSize: 13, margin: "0 0 10px" }}>{mode === "resize"
        ? t("Đổi khổ mẫu cũ mà không vẽ lại: thêm hoặc bớt nguyên chu kỳ họa tiết. Phần bo, cột chức năng và Option Line giữ nguyên.")
        : t("Ra các size từ một .DAT đã dệt đạt: hoa văn lặp hoặc cắt theo nguyên chu kỳ cho vừa khổ mới.")}</p>
      {pick}
      {mode === "grade" && <div className="field" style={{ marginTop: 10 }}><label htmlFor="rzTable">{t("Tỉ lệ size")}</label>
        <select id="rzTable" className="input" value={table} onChange={(e) => { setTable(e.target.value as SizeRow | ""); setDone(null); }}>
          <option value="">{t("Tỉ lệ chuẩn ±6% mỗi size (số tạm)")}</option>
          {SIZE_ROWS.map(([k, n]) => <option key={k} value={k}>{t("Bảng size xưởng: {name}", { name: t(n) })}</option>)}
        </select></div>}
      {cur?.err && <div className="block err" role="alert" style={{ marginTop: 10 }}><Icon n="alert" /><span>{cur.err}</span></div>}
      {!cur && <p className="muted" role="status"><span className="spin" /> {t("Đang tìm chu kỳ hoa văn…")}</p>}
      {info?.reason && <div className="block warn" role="note" style={{ marginTop: 10 }}><Icon n="alert" /><span>{datText(info.reason, lang)}</span></div>}

      {info && !info.reason && mode === "resize" && <>
        <p className="muted mono" style={{ fontSize: 12.5, margin: "10px 0" }}>{t("Khổ dệt gốc {w} kim · chu kỳ {p} kim", { w: w0, p })}</p>
        <div className="row" style={{ gap: 8, alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="field"><label htmlFor="rzW">{t("Rộng mới (kim)")}</label>
            <input id="rzW" className="input mono" type="number" min={2 * p} value={w} onChange={(e) => { setWidth(Number(e.target.value) || 0); setDone(null); }} style={{ width: 120 }} /></div>
          <button className="btn sm" onClick={() => { setWidth(Math.max(2 * p, w - off - (off ? 0 : p))); setDone(null); }}>{t("− 1 chu kỳ")}</button>
          <button className="btn sm" onClick={() => { setWidth(w - off + p); setDone(null); }}>{t("+ 1 chu kỳ")}</button>
        </div>
        <div className="field" style={{ marginTop: 10 }}><span style={{ fontSize: 13.5, fontWeight: 600 }}>{t("Phần thêm hoặc bớt nằm ở")}</span>
          <div className="seg" role="group" aria-label={t("Phần thêm hoặc bớt nằm ở")}>
            {([["center", "Giữa mảnh"], ["right", "Gần mép phải"], ["left", "Gần mép trái"]] as [Anchor, string][]).map(([k, n]) => <button key={k} aria-pressed={anchor === k} onClick={() => setAnchor(k)}>{t(n)}</button>)}
          </div></div>
        <ul className="chkl" style={{ marginTop: 10 }}>
          {checks.map(([lv, s], i) => <li key={i} className={lv}><Icon n={lv === "ok" ? "check" : "alert"} /><span>{s}</span></li>)}
        </ul>
        <div className="row" style={{ marginTop: 12 }}><button className="btn primary" disabled={blocked || busy} onClick={doResize}>{busy ? <span className="spin" /> : <Icon n="save" />}{t("Lưu thành .DAT mới")}</button></div>
      </>}

      {info && !info.reason && mode === "grade" && out && <>
        <div className="field" style={{ marginTop: 10 }}><label htmlFor="rzBase">{t("File này là size")}</label>
          <select id="rzBase" className="input" value={base} onChange={(e) => setBase(e.target.value as SizeId)} style={{ width: "auto" }}>{SIZES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div className="tw" style={{ marginTop: 10 }}><table>
          <thead><tr><th>{t("Ra")}</th><th>{t("Size")}</th><th>{t("Kim")}</th><th>{t("So với gốc")}</th></tr></thead>
          <tbody>{out.sizes.map((r) => (
            <tr key={r.size}>
              <td>{r.base ? <span className="muted">{t("gốc")}</span> : <input type="checkbox" checked={on[r.size]} aria-label={t("Ra size {s}", { s: r.size })} onChange={(e) => { setOn({ ...on, [r.size]: e.target.checked }); setDone(null); }} />}</td>
              <td><b>{r.size}</b></td>
              <td className="mono">{custom && !r.base
                ? <input className="input mono" type="number" step={p || 1} min={2 * p} style={{ width: 90, minHeight: 32 }} aria-label={t("Kim size {s}", { s: r.size })} value={cw[r.size] ?? r.width} onChange={(e) => { setCw({ ...cw, [r.size]: Number(e.target.value) }); setDone(null); }} />
                : r.width}</td>
              <td>{custom && !r.base ? (() => { const wv = cw[r.size] ?? r.width, bad = customErr(wv); return bad ? <span className="pill err">{bad}</span> : wv === w0 ? <span className="pill warn">{t("Trùng khổ gốc")}</span> : twinOf(r.size) ? twinPill(twinOf(r.size)!) : <span className="mono">{(wv > w0 ? "+" : "") + (wv - w0) / p} {t("chu kỳ")}</span>; })() : r.base ? "–" : r.too_wide ? <span className="pill err">{t("Vượt khổ {m} kim", { m: maxN ?? 0 })}</span> : r.same_as_base ? <span className="pill warn">{t("Trùng khổ gốc")}</span> : twinOf(r.size) ? twinPill(twinOf(r.size)!) : <span className="mono">{(r.repeats > 0 ? "+" : "") + r.repeats} {t("chu kỳ")}</span>}</td>
            </tr>))}</tbody>
        </table></div>
        {out.sizes.some((r) => !r.base && twinOf(r.size)) && <p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>{t("Size trùng khổ nhau ra hai bản giống hệt: khi chọn cả hai, app chỉ ra bản của size đứng trước.")}</p>}
        <div className="row" style={{ marginTop: 8, gap: 6 }}>
          <button className="btn sm" aria-pressed={custom} onClick={() => { setCustom(!custom); setDone(null); }}>{t("Tùy chỉnh size")}</button>
          {(custom || Object.keys(cw).length > 0) && <button className="btn sm" onClick={() => { setCw({}); setCustom(false); setDone(null); }}>{t("Về gợi ý")}</button>}
        </div>
        {out.sizes.some((r) => r.same_as_base) && <p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>{t("Size trùng khổ gốc: chênh dưới 1 chu kỳ, app không tự thêm nền.")}</p>}
        <p className="muted" style={{ fontSize: 12.5, margin: "6px 0 0" }}>{t("Kim làm tròn theo nguyên chu kỳ {p} kim; số hàng giữ nguyên.", { p })} <a href="#bang-size">{t("Nhập ở Bảng size xưởng")}</a></p>
        <div className="shopt"><label className="shsw"><input type="checkbox" disabled /> <span><b>{t("Tính dáng khi nhảy size")}</b> <span className="pill info">{t("Đang phát triển")}</span></span></label></div>
        <div className="row" style={{ marginTop: 12 }}><button className="btn primary" disabled={busy || !SIZES.some((s) => s !== base && on[s]) || (custom && SIZES.some((s) => s !== base && on[s] && !!customErr(cw[s] ?? out?.sizes.find((r) => r.size === s)?.width ?? w0)))} onClick={doGrade}>{busy ? <span className="spin" /> : <Icon n="save" />}{t("Ra .DAT các size đã chọn")}</button></div>
      </>}

      {done && <ul className="files" style={{ marginTop: 10 }}>{done.map((f) => <li key={f}><span>{f}</span></li>)}</ul>}
      {info && !info.reason && status}
    </div>
  );
}
