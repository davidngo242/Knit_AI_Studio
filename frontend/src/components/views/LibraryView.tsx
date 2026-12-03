"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "../Icon";
import { freshWz, go, useApp } from "../store";
import { ApiError, deleteProject, getProject, listProjects, lockProject, type ProjectSummary } from "@/lib/api";
import { docFromRecord, seedLibrary } from "@/lib/knit/docio";
import { pieceOf } from "@/lib/knit/constants";

const fmtDate = (t: number) => new Date(t * 1000).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

export default function LibraryView() {
  const app = useApp();
  const [q, setQ] = useState("");
  const [gf, setGf] = useState<"all" | "7G" | "12G">("all");
  const [sort, setSort] = useState<"new" | "name">("new");
  const [items, setItems] = useState<ProjectSummary[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [del, setDel] = useState<ProjectSummary | null>(null);
  const [reload, setReload] = useState(0);
  const seeded = useRef(false);
  const { online, gauges, toast } = app;

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    const t = setTimeout(async () => {
      try {
        let rows = await listProjects(q.trim(), gf, sort);
        if (!rows.length && !q.trim() && gf === "all" && !seeded.current) {
          seeded.current = true;
          const all = await listProjects();
          if (!all.length) {
            await seedLibrary(gauges);
            rows = await listProjects("", "all", sort);
            if (alive) toast("Đã nạp 6 mẫu ví dụ vào thư viện");
          }
        }
        if (alive) { setItems(rows); setErr(""); }
      } catch (e) {
        if (alive) setErr(e instanceof ApiError ? e.message : "Không tải được thư viện.");
      }
    }, q ? 250 : 0);
    return () => { alive = false; clearTimeout(t); };
  }, [q, gf, sort, online, gauges, toast, reload]);

  const open = async (it: ProjectSummary, vary: boolean) => {
    if (app.dirty && !vary && !window.confirm("Mẫu đang mở có thay đổi chưa lưu. Bỏ thay đổi và mở mẫu khác?")) return;
    setBusy(it.id);
    try {
      const doc = docFromRecord(await getProject(it.id));
      if (vary) {
        app.setWz(() => ({
          ...freshWz(), step: 2, src: "lib", libId: it.id, libName: it.name, libMotif: doc.P.motif ?? null, libP: doc.P,
          piece: doc.P.piece, gauge: doc.P.gauge, wcm: doc.P.wcm, hcm: doc.P.hcm, customer: doc.P.customer,
        }));
        go("tao-moi/2");
      } else {
        const lock = await lockProject(it.id).catch(() => null);
        if (lock && !lock.ok && lock.holder) {
          const who = lock.holder.user ? `${lock.holder.user} trên máy ${lock.holder.machine}` : `máy ${lock.holder.machine}`;
          if (!window.confirm(`Mẫu này đang được mở bởi ${who}. Hai người cùng sửa thì bản lưu sau sẽ đè bản trước. Vẫn mở?`)) return;
          await lockProject(it.id, true).catch(() => null);
        }
        app.setDoc(doc);
        app.setSavedAt(fmtDate(it.updated));
        go("studio");
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Không mở được mẫu");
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
      toast(`Đã xóa “${it.name}”`);
      setReload((n) => n + 1);
    } catch (e) {
      toast(e instanceof Error ? e.message : "Không xóa được");
    }
  };

  const newDesign = () => { app.setWz(() => freshWz()); go("tao-moi/1"); };
  const filtered = !!q.trim() || gf !== "all";

  return (
    <section className="view page">
      <header className="ph">
        <div><h1 tabIndex={-1}>Thư viện mẫu</h1><p>Mẫu của xưởng và mẫu đã xuất. Mở để sửa tiếp, hoặc biến tấu thành mẫu mới.</p></div>
        <div className="ph-act"><button className="btn primary" onClick={newDesign}><Icon n="plus" />Tạo mẫu mới</button></div>
      </header>
      <div className="lib-bar">
        <div className="search"><Icon n="search" /><input className="input" type="search" placeholder="Tìm theo tên mẫu, khách hàng, thẻ" aria-label="Tìm mẫu" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="seg" role="group" aria-label="Lọc cỡ kim">
          {(["all", "7G", "12G"] as const).map((g) => <button key={g} aria-pressed={gf === g} onClick={() => setGf(g)}>{g === "all" ? "Tất cả" : g}</button>)}
        </div>
        <select className="input" aria-label="Sắp xếp" style={{ width: "auto" }} value={sort} onChange={(e) => setSort(e.target.value as "new" | "name")}>
          <option value="new">Mới nhất</option><option value="name">Tên A–Z</option>
        </select>
      </div>

      {online === false && (
        <div className="empty"><span className="ring"><Icon n="alert" /></span><h2>Thư viện cần máy chủ KnitAI</h2>
          <p>Vẫn có thể tạo mẫu mới và chỉnh trong Studio; lưu và xuất gói sẽ mở lại khi máy chủ chạy.</p>
          <div className="row" style={{ justifyContent: "center" }}><button className="btn" onClick={app.recheck}>Thử kết nối lại</button><button className="btn primary" onClick={newDesign}>Tạo mẫu mới</button></div></div>
      )}
      {online !== false && err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {online === null || (online && items === null && !err) ? <p className="muted"><span className="spin" /> Đang tải thư viện…</p> : null}

      {items && (
        <>
          <p className="muted" style={{ fontSize: 13, margin: "0 0 10px" }}>{items.length ? `${items.length} mẫu${filtered ? " khớp bộ lọc" : ""}` : ""}</p>
          <div className="lib">
            {items.map((it) => (
              <article className="card" key={it.id}>
                <button className="thumbbtn" aria-label={`Mở ${it.name} trong Studio`} onClick={() => open(it, false)} disabled={busy === it.id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="thumb" src={it.thumb} alt="" />
                </button>
                <div className="body">
                  <div className="row" style={{ justifyContent: "space-between", gap: 6 }}><b>{it.name}</b><span className={"pill " + (it.status === "Đã xuất" ? "ok" : "info")}>{it.status}</span></div>
                  <span className="meta">{it.customer || "Chưa có khách"} · {it.gauge} · {pieceOf(it.piece).n} · <span className="mono">{it.needles}×{it.rows}</span> · {fmtDate(it.updated)}</span>
                  <span className="tags">{it.tags.map((t) => <span className="chip" key={t}>{t}</span>)}</span>
                  <div className="acts">
                    <button className="btn sm primary" onClick={() => open(it, false)} disabled={busy === it.id}>{busy === it.id ? "Đang mở…" : "Mở"}</button>
                    <button className="btn sm" onClick={() => open(it, true)} disabled={busy === it.id}>Biến tấu</button>
                    <button className="btn sm" aria-label={`Xóa ${it.name}`} title="Xóa mẫu" onClick={() => setDel(it)}><Icon n="trash" /></button>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {!items.length && (
            <div className="empty"><span className="ring"><Icon n="search" /></span><h2>Không có mẫu khớp</h2>
              <p>{q.trim() ? `Không có mẫu nào chứa “${q.trim()}”. Thử từ khác, bỏ lọc, hoặc tạo mẫu mới.` : filtered ? "Chưa có mẫu ở cỡ kim này. Bỏ lọc hoặc tạo mẫu mới." : "Thư viện trống. Tạo mẫu đầu tiên."}</p>
              <div className="row" style={{ justifyContent: "center" }}>{filtered && <button className="btn" onClick={() => { setQ(""); setGf("all"); }}>Bỏ lọc</button>}<button className="btn primary" onClick={newDesign}>Tạo mẫu mới</button></div></div>
          )}
        </>
      )}

      {del && (
        <div className="modal-back" role="presentation" onClick={() => setDel(null)}>
          <div className="modal" role="alertdialog" aria-modal="true" aria-labelledby="delT" onClick={(e) => e.stopPropagation()}>
            <h2 id="delT">Xóa “{del.name}”?</h2>
            <p>Mẫu bị xóa khỏi thư viện của xưởng và không khôi phục được. Gói đã tải về máy vẫn còn.</p>
            <div className="row" style={{ justifyContent: "flex-end" }}>
              <button className="btn" onClick={() => setDel(null)} autoFocus>Giữ lại</button>
              <button className="btn danger" onClick={doDelete}><Icon n="trash" />Xóa mẫu</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
