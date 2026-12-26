"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import Pop from "../Pop";
import { askNewWizard, freshWz, go, startNewWizard, useApp } from "../store";
import { deleteProject, getProject, listProjects, type LibSource, type ProjectSummary, errorText } from "@/lib/api";
import { docFromRecord, openDoc, seedLibrary, settle } from "@/lib/knit/docio";
import { isKitTag, kitOf, shelve } from "@/lib/knit/kitSet";
import { claimProject } from "@/lib/knit/lock";
import { copyGarment, isSaved, openGarment } from "@/lib/garment/kho";
import { LIB_SEEDS, PIECES, PRODUCTS, locatePiece, pieceOf } from "@/lib/knit/constants";
import { useLang } from "@/lib/i18n";
import MotifKho from "./MotifKho";
import DatImport from "./DatImport";
import ShelfCard from "../library/ShelfCard";
import GarmentCard from "../library/GarmentCard";

const fmtDate = (ts: number, loc = "vi-VN") => new Date(ts * 1000).toLocaleDateString(loc, { day: "2-digit", month: "2-digit", year: "numeric" });

/** Nhãn do hệ thống sinh (sản phẩm, chi tiết, mẫu ví dụ, "Mới"): vẫn tìm được nhưng không hiện trên thẻ cho gọn; thẻ người dùng tự gõ thì hiện. */
const SYSTEM_TAGS = new Set<string>([
  "Mới", "Áo 3D", "Ví dụ",
  ...PRODUCTS.map((p) => p.n),
  ...PRODUCTS.flatMap((p) => p.parts.map((pt) => pt.n)),
  ...PIECES.map((p) => p.n),
  ...LIB_SEEDS.flatMap((s) => s.t),
]);

const shownTag = (tag: string) => !SYSTEM_TAGS.has(tag) && !isKitTag(tag);

/** Nguồn mẫu trong danh sách: đã dệt đạt (mặc định, David 22/12: đường chính là sửa từ mẫu đã dệt đạt),
 *  tất cả, vẽ 3D (màn Áo 3D), vẽ kỹ thuật (Studio), .DAT có sẵn tải lên (David 21/12). */
const SOURCES: { id: LibSource; label: string }[] = [
  { id: "ok", label: "Đã dệt đạt" },
  { id: "all", label: "Tất cả" },
  { id: "garment", label: "Vẽ 3D" },
  { id: "app", label: "Vẽ kỹ thuật" },
  { id: "dat", label: ".DAT tải lên" },
];

/** `kho`: mở thẳng tab Kho họa tiết (#thu-vien/kho, vd từ bước 4 Tạo mẫu mới). `ao`: mở thẳng các áo Vẽ 3D (#thu-vien/ao, từ Làm áo nhanh). */
export default function LibraryView({ kho = false, ao = false }: { kho?: boolean; ao?: boolean }) {
  const app = useApp();
  const { t, lang } = useLang();
  const loc = lang === "en" ? "en-GB" : "vi-VN";
  const [q, setQ] = useState("");
  const [gf, setGf] = useState<"all" | "7G" | "12G">("all");
  const [sort, setSort] = useState<"new" | "name">("new");
  const [src, setSrc] = useState<LibSource>(ao ? "garment" : "ok");
  const [importing, setImporting] = useState(false);
  const [view, setView] = useState<"mau" | "kho">(kho ? "kho" : "mau");
  const [items, setItems] = useState<ProjectSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [del, setDel] = useState<ProjectSummary | null>(null);
  const [share, setShare] = useState<{ rows: ProjectSummary[]; name: string } | null>(null); // thẻ giới thiệu đang mở
  const [openKit, setOpenKit] = useState<string | null>(null); // đang xem các mảnh của một áo
  const [reload, setReload] = useState(0);
  const seeded = useRef(false);
  const firstLook = useRef(true); // chưa có mẫu dệt đạt nào thì lần mở đầu cho xem tất cả, không để màn trống
  const { online, gauges, toast } = app;

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    const tm = setTimeout(async () => {
      try {
        let rows = await listProjects(q.trim(), gf, sort, src);
        if (!rows.length && !q.trim() && gf === "all" && (src === "all" || src === "app") && !seeded.current) {
          seeded.current = true;
          const all = await listProjects();
          if (!all.length) {
            await seedLibrary(gauges);
            rows = await listProjects("", "all", sort, src);
            if (alive) toast(t("Đã nạp 6 mẫu ví dụ vào thư viện"));
          }
        }
        if (firstLook.current && alive) {
          firstLook.current = false;
          if (!rows.length && src === "ok") { setSrc("all"); return; }
        }
        // Lọc hay tìm trúng một mảnh thì vẫn đưa đủ các mảnh của áo đó
        const kits = new Set(rows.flatMap((r) => kitOf(r.tags)?.kit ?? []));
        if (kits.size && (q.trim() || gf !== "all")) {
          const hit = new Set(rows.map((r) => r.id));
          rows = (await listProjects("", "all", sort, src)).filter((r) => hit.has(r.id) || kits.has(kitOf(r.tags)?.kit ?? ""));
        }
        if (alive) { setItems(rows); setErr(""); }
      } catch (e) {
        if (alive) setErr(errorText(e, t, t("Không tải được thư viện.")));
      }
    }, q ? 250 : 0);
    return () => { alive = false; clearTimeout(tm); };
  }, [q, gf, sort, src, online, gauges, toast, reload, t]);

  const open = async (it: ProjectSummary, vary: boolean) => {
    if (it.kind === "dat") { go("studio/dat/" + encodeURIComponent(it.id)); return; }
    if (it.kind === "garment") {
      if (app.garment && !isSaved(app.garment) && !window.confirm(t("Áo 3D đang mở chưa lưu vào thư viện. Mở mẫu khác?"))) return;
      setBusy(it.id);
      try {
        const got = await openGarment(it.id, app.gauges);
        if (!vary && !(await claimProject(it.id, t))) return;
        const { item: a, mark, note } = settle(got, (m) => window.confirm(m), t, it.name), g = mark ? { ...a, saved: undefined } : a;
        if (note) toast(note);
        app.setGarment(vary ? copyGarment(g, t("{name} (biến tấu)", { name: g.name }).slice(0, 120)) : g);
        go("ao-3d");
      } catch (e) { toast(errorText(e, t, t("Không mở được mẫu"))); } finally { setBusy(null); }
      return;
    }
    if (app.dirty && !vary && !window.confirm(t("Mẫu đang mở có thay đổi chưa lưu. Bỏ thay đổi và mở mẫu khác?"))) return;
    if (vary) {
      const a = askNewWizard(app.wz, (m) => window.confirm(m), t); // AG-110: không xóa bài Tạo mẫu mới đang dở
      if (a === "stay") return;
      if (a === "continue") { go("tao-moi/" + app.wz.step); return; }
    }
    setBusy(it.id);
    try {
      if (vary) {
        const doc = docFromRecord(await getProject(it.id));
        app.setWz(() => ({
          // Luồng 4 bước: chọn sẵn áo theo hình mảnh của mẫu gốc, vẫn đi từ bước 1 (áo, bộ mảnh); nguồn hoa văn đã điền sẵn.
          ...freshWz(), step: 1, src: "lib", libId: it.id, libName: it.name, libMotif: doc.P.motif ?? null, libP: doc.P,
          product: locatePiece(doc.P.piece).product.id, part: locatePiece(doc.P.piece).part.id,
          piece: doc.P.piece, gauge: locatePiece(doc.P.piece).product.g, wcm: doc.P.wcm, hcm: doc.P.hcm, customer: doc.P.customer,
        }));
        go("tao-moi/1");
      } else {
        const got = await openDoc(it.id, app.gauges);
        if (!(await claimProject(it.id, t))) return;
        const { item: doc, mark, note } = settle(got, (m) => window.confirm(m), t, it.name);
        app.setDoc(doc);
        if (mark) app.setDirty(true);
        if (note) toast(note);
        app.setSavedAt(fmtDate(it.updated, loc));
        go("studio");
      }
    } catch (e) {
      toast(errorText(e, t, t("Không mở được mẫu")));
    } finally {
      setBusy(null);
    }
  };

  const doDelete = async () => {
    if (!del) return;
    const it = del;
    setDel(null);
    try {
      await deleteProject(it.id);
      if (app.doc?.serverId === it.id) app.setDoc(null);
      if (app.garment?.sid === it.id) app.setGarment({ ...app.garment, sid: undefined, saved: undefined });
      toast(t("Đã xóa “{name}”", { name: it.name }));
      setReload((n) => n + 1);
    } catch (e) {
      toast(errorText(e, t, t("Không xóa được")));
    }
  };

  const newDesign = () => startNewWizard(app, t);
  const draft = !!app.wz.src || app.wz.step > 1; // bài Tạo mẫu mới đang làm dở
  const shareBtn = (rows: ProjectSummary[], name: string) => <button className="btn sm quiet" aria-label={t("Tải ảnh giới thiệu {name}", { name })} title={t("Tải ảnh giới thiệu")} onClick={() => setShare({ rows, name })}>{t("Tải ảnh")}</button>;
  /* Nút chính: lọc về mẫu đã dệt đạt, đưa con trỏ tới nút Mở đầu tiên (prototype 22/12). */
  const editKnitted = () => {
    setView("mau"); setSrc("ok"); setGf("all"); setQ("");
    setTimeout(() => (document.querySelector(".lib .acts .btn.primary") as HTMLButtonElement | null)?.focus(), 400);
    toast(t("Chọn một mẫu đã dệt đạt rồi bấm Mở"));
  };
  const filtered = !!q.trim() || gf !== "all" || src !== "all";
  const shelves = shelve(items ?? []);
  const inKit = openKit ? (items ?? []).filter((r) => kitOf(r.tags)?.kit === openKit) : [];
  const cards = inKit.length ? shelve(inKit).flatMap((s) => s.rows.map((r) => ({ kit: null, rows: [r] }))) : shelves;
  const kitName = (rows: ProjectSummary[]) => rows[0].name.split(" · ")[0];

  return (
    <section className="view page">
      <header className="ph">
        <div><h1 tabIndex={-1}>{t("Thư viện mẫu")}</h1></div>
        <div className="ph-act">
          <Pop cls="btn primary" box="menu right lk-new" label={t("Tạo mẫu mới")} face={<><Icon n="plus" />{t("Tạo mẫu mới")}<Icon n="caret" /></>}>
            {(close) => <>
              <button type="button" onClick={() => { close(); newDesign(); }}><span className="lk-ic"><Icon n="pen" /></span><span>{t("Vẽ mới")}{draft && <small>{t("Đang ở bước {n}/4", { n: app.wz.step })}</small>}</span></button>
              <button type="button" onClick={() => { close(); editKnitted(); }} disabled={online !== true}><span className="lk-ic"><Icon n="knit" /></span><span>{t("Từ mẫu đã dệt đạt")}</span></button>
              <button type="button" onClick={() => { close(); setImporting(true); }} disabled={online !== true}><span className="lk-ic"><Icon n="upload" /></span><span>{t("Nạp file .DAT")}</span></button>
            </>}
          </Pop>
        </div>
      </header>
      <div className="seg" role="tablist" aria-label={t("Phần thư viện")} style={{ marginBottom: 12 }}>
        <button type="button" role="tab" aria-selected={view === "mau"} onClick={() => setView("mau")}>{t("Mẫu")}</button>
        <button type="button" role="tab" aria-selected={view === "kho"} onClick={() => setView("kho")}>{t("Kho họa tiết")}</button>
      </div>
      {view === "mau" && <>
      <div className="lib-bar">
        <div className="search"><Icon n="search" /><input className="input" type="search" placeholder={t("Tìm theo tên mẫu, khách hàng, thẻ")} aria-label={t("Tìm mẫu")} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="seg" role="group" aria-label={t("Chọn nguồn mẫu")}>
          {SOURCES.map((o) => <button key={o.id} aria-pressed={src === o.id} onClick={() => setSrc(o.id)}>{t(o.label)}</button>)}
        </div>
        <div className="seg" role="group" aria-label={t("Lọc cỡ kim")}>
          {(["all", "7G", "12G"] as const).map((g) => <button key={g} aria-pressed={gf === g} onClick={() => setGf(g)}>{g === "all" ? t("Tất cả") : g}</button>)}
        </div>
        <select className="input" aria-label={t("Sắp xếp")} style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as "new" | "name")}>
          <option value="new">{t("Mới nhất")}</option><option value="name">{t("Tên A–Z")}</option>
        </select>
      </div>

      {online === false && (
        <div className="empty"><span className="ring"><Icon n="alert" /></span><h2>{t("Thư viện cần máy chủ KnitAI")}</h2>
          <p>{t("Vẫn có thể tạo mẫu mới và chỉnh trong Studio; lưu và xuất gói sẽ mở lại khi máy chủ chạy.")}</p>
          <div className="row" style={{ justifyContent: "center" }}><button className="btn" onClick={app.recheck}>{t("Thử kết nối lại")}</button><button className="btn primary" onClick={newDesign}>{t("Tạo mẫu mới")}</button></div></div>
      )}
      {online !== false && err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {online === null || (online && items === null && !err) ? <p className="muted" aria-busy="true" role="status"><span className="spin" /> {t("Đang tải thư viện…")}</p> : null}

      {items && (
        <>
          {inKit.length ? (
            <div className="row" style={{ margin: "0 0 10px", alignItems: "center" }}>
              <button type="button" className="btn sm" onClick={() => setOpenKit(null)}>← {t("Tất cả mẫu")}</button>
              <b>{kitName(shelve(inKit)[0].rows)}</b><span className="muted" style={{ fontSize: 13 }}>{t("{n} mảnh", { n: inKit.length })}</span>
            </div>
          ) : <p className="muted" style={{ fontSize: 13, margin: "0 0 10px" }}>{cards.length ? (filtered ? t("{n} mẫu khớp bộ lọc", { n: cards.length }) : t("{n} mẫu", { n: cards.length })) : ""}</p>}
          <div className="lib lk-shelf">
            {cards.map(({ kit, rows }) => {
              const it = rows[0];
              if (kit) {
                const name = kitName(rows), see = () => setOpenKit(kit), sent = rows.every((r) => r.status === "Đã xuất");
                return (
                  <ShelfCard key={"bo:" + kit} kit rows={rows} gauges={app.gauges} name={name} label={t("Xem các mảnh của {name}", { name })} onOpen={see}
                    pill={<span className={"pill " + (sent ? "ok" : "info")}>{sent ? t("Đã xuất") : t("Nháp")}</span>}
                    meta={<>{it.customer ? it.customer + " · " : ""}{t("{n} mảnh", { n: rows.length })} · {[...new Set(rows.map((r) => r.gauge))].join(" + ")} · {fmtDate(Math.max(...rows.map((r) => r.updated)), loc)}</>}
                    actions={(own) => <>
                      <button className="btn sm primary" onClick={see}>{t("Xem các mảnh")}</button>
                      {own && shareBtn(rows, name)}
                    </>} />
                );
              }
              return (
                <ShelfCard key={it.id} rows={rows} gauges={app.gauges} name={it.name} disabled={busy === it.id} onOpen={() => open(it, false)}
                  label={it.kind === "garment" ? t("Mở {name} ở Áo 3D", { name: it.name }) : t("Mở {name} trong Studio", { name: it.name })}
                  pill={it.kind === "dat" ? (it.verified ? <span className="pill ok">{t("Đã dệt đạt")}</span> : <span className="pill warn">{t("Chưa dệt thử")}</span>) : <span className={"pill " + (it.status === "Đã xuất" ? "ok" : "info")}>{it.status === "Đã xuất" ? t("Đã xuất") : t("Nháp")}</span>}
                  meta={<>{it.customer ? it.customer + " · " : ""}{it.kind === "dat" ? t("mảnh lớn nhất") : it.kind === "garment" ? t("Cả áo") : t(pieceOf(it.piece).n)} · {it.gauge} · {fmtDate(it.updated, loc)}</>}
                  tags={(it.kind === "dat" || it.tags.some((tg) => shownTag(tg))) && <span className="tags">{it.kind === "dat" && <span className="chip">.DAT</span>}{it.tags.filter((tg) => shownTag(tg) && tg !== ".DAT").map((tg) => <span className="chip" key={tg}>{tg}</span>)}</span>}
                  actions={(own) => <>
                    <button className="btn sm primary" onClick={() => open(it, false)} disabled={busy === it.id}>{busy === it.id ? t("Đang mở…") : t("Mở")}</button>
                    {it.kind !== "dat" && <button className="btn sm" onClick={() => open(it, true)} disabled={busy === it.id}>{t("Biến tấu")}</button>}
                    {own && shareBtn(rows, it.name)}
                    <button className="btn sm quiet" aria-label={t("Xóa {name}", { name: it.name })} title={t("Xóa mẫu")} onClick={() => setDel(it)}><Icon n="trash" /></button>
                  </>} />
              );
            })}
          </div>
          {!items.length && (
            <div className="empty"><span className="ring"><Icon n="search" /></span><h2>{t("Không có mẫu khớp")}</h2>
              <p>{q.trim() ? t("Không có mẫu nào chứa “{q}”. Thử từ khác, bỏ lọc, hoặc tạo mẫu mới.", { q: q.trim() }) : src === "ok" ? t("Chưa có mẫu đã dệt đạt ở cỡ kim này. Nạp .DAT của xưởng và tick “File này đã dệt đạt ở xưởng”, hoặc xem tất cả mẫu.") : src === "dat" && gf === "all" ? t("Chưa có .DAT nào trong kho. Bấm “Nạp .DAT có sẵn” để đưa bản vẽ cũ vào.") : src === "garment" && gf === "all" ? t("Chưa có áo 3D nào. Vẽ ở màn Áo 3D rồi bấm Lưu.") : filtered ? t("Chưa có mẫu ở cỡ kim này. Bỏ lọc hoặc tạo mẫu mới.") : t("Thư viện trống. Tạo mẫu đầu tiên.")}</p>
              <div className="row" style={{ justifyContent: "center" }}>{filtered && <button className="btn" onClick={() => { setQ(""); setGf("all"); setSrc("all"); }}>{src === "ok" && !q.trim() && gf === "all" ? t("Xem tất cả mẫu") : t("Bỏ lọc")}</button>}{src === "ok" ? <button className="btn primary" onClick={() => setImporting(true)} disabled={online !== true}><Icon n="upload" />{t("Nạp .DAT có sẵn")}</button> : <button className="btn primary" onClick={newDesign}>{t("Tạo mẫu mới")}</button>}</div></div>
          )}
        </>
      )}

      </>}

      {view === "kho" && <MotifKho online={online} toast={toast} />}

      {importing && (
        <DatImport
          defaultGauge={gf === "7G" ? "7G" : "12G"}
          onClose={() => setImporting(false)}
          onDone={(rec) => { setImporting(false); toast(t("Đã nạp “{name}” vào kho", { name: rec.name })); go("studio/dat/" + encodeURIComponent(rec.id)); }}
        />
      )}

      {share && <GarmentCard rows={share.rows} name={share.name} gauges={app.gauges} onClose={() => setShare(null)} />}

      {del && (
        <div className="modal-back" role="presentation" onClick={() => setDel(null)}>
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="delT" onClick={(e) => e.stopPropagation()}>
            <h2 id="delT">{t("Xóa “{name}”?", { name: del.name })}</h2>
            <p>{t("Mẫu được chuyển vào thư mục .trash trong thư viện của xưởng, không xóa hẳn. Muốn lấy lại: chép thư mục mẫu từ .trash ra thư viện rồi bấm Quét lại thư viện ở Cài đặt. Gói đã tải về máy vẫn còn.")}</p>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => setDel(null)} autoFocus>{t("Giữ lại")}</button>
              <button className="btn danger" onClick={doDelete}><Icon n="trash" />{t("Xóa mẫu")}</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
