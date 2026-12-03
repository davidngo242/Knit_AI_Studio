"use client";

import { useEffect, useState } from "react";
import Icon from "../Icon";
import { useApp } from "../store";
import { aiDisconnect, aiProviders, aiSaveProvider, aiSetTasks, aiTest, getStorage, reindexStorage, setStorage, type AiModule, type AiProviders, type StorageInfo } from "@/lib/api";

type TestRes = { ok: boolean; ms?: number; sample?: string; error?: string } | "busy";

function ModuleCard({ m, onChange }: { m: AiModule; onChange: (p: AiProviders) => void }) {
  const app = useApp();
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(m.fields.map((f) => [f.key, f.secret ? "" : f.value ?? ""])));
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<TestRes | null>(null);
  const [err, setErr] = useState("");
  const builtin = m.id === "rules";

  const save = async () => {
    setBusy(true); setErr("");
    try {
      const p = await aiSaveProvider(m.id, vals);
      onChange(p);
      setVals((v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, m.fields.find((f) => f.key === k)?.secret ? "" : x])));
      app.toast(`Đã lưu ${m.label}`);
      setOpen(false);
    } catch (e) { setErr(e instanceof Error ? e.message : "Không lưu được"); }
    finally { setBusy(false); }
  };
  const runTest = async () => {
    setTest("busy");
    try { setTest(await aiTest(m.id)); } catch (e) { setTest({ ok: false, error: e instanceof Error ? e.message : "Không gọi được" }); }
  };
  const disconnect = async () => {
    if (!window.confirm(`Ngắt kết nối ${m.label}? Khóa đã lưu trên máy chủ sẽ bị xóa, các việc đang dùng module này quay về Bộ luật tích hợp.`)) return;
    try { onChange(await aiDisconnect(m.id)); app.toast(`Đã ngắt ${m.label}`); setTest(null); }
    catch (e) { setErr(e instanceof Error ? e.message : "Không ngắt được"); }
  };

  return (
    <article className="mod">
      <div className="mod-h">
        <b>{m.label}</b>
        <span className="chip">{m.kind}</span>
        <span className={"pill " + (m.cost.startsWith("Miễn phí") ? "ok" : m.cost.startsWith("Có gói") ? "info" : "warn")}>{m.cost}</span>
        <span className={"pill " + (m.configured ? "ok" : "info")}>{builtin ? "Luôn bật" : !m.configured ? "Chưa kết nối" : m.fields.some((f) => f.secret) ? "Đã kết nối" : "Đã cấu hình, bấm Kiểm tra"}</span>
        {m.used_for.length > 0 && <span className="muted" style={{ fontSize: 12.5 }}>Đang dùng cho: {m.used_for.map((t) => (t === "parse" ? "hiểu mô tả" : "giải thích lỗi")).join(", ")}</span>}
      </div>
      <p className="privacy">{m.privacy}</p>
      {!builtin && open && (
        <>
          <div className="fields">
            {m.fields.map((f) => (
              <div className="field" key={f.key}>
                <label htmlFor={m.id + f.key}>{f.label}</label>
                <input className="input" id={m.id + f.key} type={f.secret ? "password" : "text"} autoComplete="off" maxLength={400} value={vals[f.key] ?? ""}
                  placeholder={f.secret ? (f.has_value ? `Đã lưu ${f.hint}${f.from_env ? " (từ biến môi trường)" : ""}. Để trống để giữ.` : "Dán khóa vào đây") : ""}
                  onChange={(e) => { const v = e.target.value; setVals((s) => ({ ...s, [f.key]: v })); }} />
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>Khóa chỉ lưu trên máy chủ KnitAI của xưởng (backend/data/ai_config.json), không gửi về trình duyệt và không đưa lên git.</p>
        </>
      )}
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {test && test !== "busy" && (
        <div className={"block " + (test.ok ? "ok" : "err")}><Icon n={test.ok ? "check" : "alert"} />
          <span>{test.ok ? <>Kết nối được · {test.ms} ms{test.sample ? <> · thử câu mẫu: {test.sample}</> : null}</> : test.error}</span></div>
      )}
      <div className="row">
        {!builtin && (open
          ? <><button className="btn primary sm" onClick={save} disabled={busy}><Icon n="plug" />{busy ? "Đang lưu…" : m.configured ? "Lưu" : "Kết nối"}</button><button className="btn sm" onClick={() => setOpen(false)}>Đóng</button></>
          : <button className={"btn sm" + (m.configured ? "" : " primary")} onClick={() => setOpen(true)}><Icon n="plug" />{m.configured ? "Sửa cấu hình" : "Kết nối"}</button>)}
        <button className="btn sm" onClick={runTest} disabled={test === "busy" || (!builtin && !m.configured)}>{test === "busy" ? <><span className="spin" />Đang kiểm tra…</> : "Kiểm tra kết nối"}</button>
        {!builtin && m.configured && <button className="btn sm" onClick={disconnect}><Icon n="trash" />Ngắt kết nối</button>}
      </div>
    </article>
  );
}

function StoragePanel() {
  const app = useApp();
  const { online } = app;
  const [info, setInfo] = useState<StorageInfo | null>(null);
  const [dir, setDir] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    getStorage().then((d) => { if (alive) { setInfo(d); setDir(d.library_dir); } }).catch((e) => { if (alive) setErr(e instanceof Error ? e.message : "Không tải được"); });
    return () => { alive = false; };
  }, [online]);

  const run = async (fn: () => Promise<StorageInfo>, ok: string) => {
    setBusy(true); setErr("");
    try { const d = await fn(); setInfo(d); setDir(d.library_dir); app.toast(ok); }
    catch (e) { setErr(e instanceof Error ? e.message : "Không lưu được"); }
    finally { setBusy(false); }
  };

  if (online !== true) return null;
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2>Thư mục thư viện mẫu</h2>
      <p className="muted">Mỗi mẫu là một thư mục (lưới, ảnh thu nhỏ, file xuất, phiếu). Có thể chọn ổ máy, ổ mạng hoặc thư mục Google Drive trên máy để các máy dùng chung. Chỉ mục tìm kiếm và khóa AI vẫn nằm riêng trên từng máy.</p>
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {info && (
        <>
          <div className="field">
            <label htmlFor="libdir">Đường dẫn thư mục</label>
            <input className="input" id="libdir" value={dir} onChange={(e) => setDir(e.target.value)} disabled={busy || info.env_override} spellCheck={false} />
            <small>{info.env_override ? "Đang bị biến môi trường KNITAI_LIBRARY_DIR ghi đè." : `Đang có ${info.count} mẫu. Ví dụ: G:\\My Drive\\KnitAI Library`}</small>
          </div>
          <div className="row" style={{ gap: 8, marginTop: 8 }}>
            <button className="btn primary" disabled={busy || info.env_override || !dir.trim() || dir.trim() === info.library_dir} onClick={() => run(() => setStorage(dir.trim()), "Đã đổi thư mục thư viện")}>Lưu thư mục</button>
            <button className="btn" disabled={busy} onClick={() => run(reindexStorage, "Đã quét lại thư viện")}>Quét lại thư viện</button>
          </div>
        </>
      )}
    </div>
  );
}

export default function SettingsView() {
  const app = useApp();
  const [data, setData] = useState<AiProviders | null>(null);
  const [err, setErr] = useState("");
  const { online, refreshAi } = app;

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    aiProviders().then((d) => { if (alive) { setData(d); setErr(""); } }).catch((e) => { if (alive) setErr(e instanceof Error ? e.message : "Không tải được"); });
    return () => { alive = false; };
  }, [online]);

  const change = (p: AiProviders) => { setData(p); refreshAi(); };
  const setTask = async (task: string, pid: string) => {
    if (!data) return;
    try { change(await aiSetTasks({ ...data.tasks, [task]: pid })); app.toast("Đã đổi module AI"); }
    catch (e) { app.toast(e instanceof Error ? e.message : "Không đổi được"); }
  };

  return (
    <section className="view page">
      <header className="ph"><div><h1 tabIndex={-1}>Kết nối AI</h1>
        <p>AI chỉ hiểu mô tả và giải thích lỗi. Lưới mũi, kiểm lỗi và file BMP luôn do engine tất định làm. Không kết nối gì thì app vẫn chạy bằng bộ luật tích hợp, miễn phí.</p></div></header>
      {online === false && <div className="block warn"><Icon n="alert" /><span>Cần máy chủ KnitAI để xem và đổi kết nối AI.</span></div>}
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {online && !data && !err && <p className="muted"><span className="spin" /> Đang tải…</p>}
      {data && (
        <>
          <div className="panel" style={{ marginBottom: 20 }}>
            <h2>Dùng module nào cho việc gì</h2>
            <div className="tasks">
              {Object.entries(data.task_labels).map(([task, label]) => (
                <div className="field" key={task}>
                  <label htmlFor={"task-" + task}>{label}</label>
                  <select className="input" id={"task-" + task} value={data.tasks[task]} onChange={(e) => setTask(task, e.target.value)}>
                    {data.modules.filter((m) => m.configured).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                  </select>
                  <small>Chỉ hiện module đã kết nối. Module ngoài lỗi hoặc quá giờ thì tự quay về bộ luật.</small>
                </div>
              ))}
            </div>
          </div>
          <div className="mods">{data.modules.map((m) => <ModuleCard key={m.id} m={m} onChange={change} />)}</div>
        </>
      )}
      <StoragePanel />
    </section>
  );
}
