"use client";

import { useEffect, useState } from "react";
import Icon from "../Icon";
import InfoTip from "../InfoTip";
import SetTabs from "../SetTabs";
import { useApp } from "../store";
import { useT } from "@/lib/i18n";
import {
  aiDisconnect, aiProviders, aiSaveProvider, aiSetTasks, aiTest, imageAi, imageDisconnect, imageSaveProvider, imageSetActive, imageSetLimit, imageTest,
  type AiModule, type AiProviders, type ImageAi, errorText } from "@/lib/api";

type TestOut = { ok: boolean; ms?: number; sample?: string; error?: string };
type TestRes = TestOut | "busy";
type Ops<P> = {
  save: (id: string, v: Record<string, string | null>) => Promise<P>;
  disconnect: (id: string) => Promise<P>;
  test: (id: string) => Promise<TestOut>;
  disconnectNote: string;
};
const TEXT_OPS: Ops<AiProviders> = {
  save: aiSaveProvider, disconnect: aiDisconnect, test: aiTest,
  disconnectNote: "các việc đang dùng module này quay về Bộ luật tích hợp",
};
const IMAGE_OPS: Ops<ImageAi> = {
  save: imageSaveProvider, disconnect: imageDisconnect, test: imageTest,
  disconnectNote: "nếu đang dùng để tạo hình thì Image AI về Không dùng",
};
const USE_LABEL: Record<string, string> = { parse: "hiểu mô tả", explain: "giải thích lỗi", image: "tạo hình từ mô tả" };

function ModuleCard<P>({ m, onChange, ops }: { m: AiModule; onChange: (p: P) => void; ops: Ops<P> }) {
  const app = useApp();
  const t = useT();
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(m.fields.map((f) => [f.key, f.secret ? "" : f.value ?? ""])));
  const [busy, setBusy] = useState(false);
  const [test, setTest] = useState<TestRes | null>(null);
  const [err, setErr] = useState("");
  const builtin = m.id === "rules";

  const save = async () => {
    setBusy(true); setErr("");
    try {
      const p = await ops.save(m.id, vals);
      onChange(p);
      setVals((v) => Object.fromEntries(Object.entries(v).map(([k, x]) => [k, m.fields.find((f) => f.key === k)?.secret ? "" : x])));
      app.toast(t("Đã lưu {name}", { name: t(m.label) }));
      setOpen(false);
    } catch (e) { setErr(errorText(e, t, t("Không lưu được"))); }
    finally { setBusy(false); }
  };
  const runTest = async () => {
    setTest("busy");
    try { setTest(await ops.test(m.id)); } catch (e) { setTest({ ok: false, error: errorText(e, t, t("Không gọi được")) }); }
  };
  const disconnect = async () => {
    if (!window.confirm(t("Ngắt kết nối {name}? Khóa đã lưu trên máy chủ sẽ bị xóa, {note}.", { name: t(m.label), note: t(ops.disconnectNote) }))) return;
    try { onChange(await ops.disconnect(m.id)); app.toast(t("Đã ngắt {name}", { name: t(m.label) })); setTest(null); }
    catch (e) { setErr(errorText(e, t, t("Không ngắt được"))); }
  };

  return (
    <article className="mod">
      <div className="mod-h">
        <b>{t(m.label)}</b>
        <span className="chip">{t(m.kind)}</span>
        <span className={"pill " + (m.cost.startsWith("Miễn phí") ? "ok" : m.cost.startsWith("Có gói") ? "info" : m.cost === "TRẢ PHÍ" ? "err" : "warn")}>{t(m.cost)}</span>
        <span className={"pill " + (m.configured ? "ok" : "info")}>{builtin ? t("Luôn bật") : !m.configured ? t("Chưa kết nối") : m.fields.some((f) => f.secret) ? t("Đã kết nối") : t("Đã cấu hình, bấm Kiểm tra")}</span>
        {m.used_for.length > 0 && <span className="muted" style={{ fontSize: 12.5 }}>{t("Đang dùng cho")}: {m.used_for.map((u) => t(USE_LABEL[u] ?? u)).join(", ")}</span>}
      </div>
      <p className="privacy">{t(m.privacy)}</p>
      {!builtin && open && (
        <>
          <div className="fields">
            {m.fields.map((f) => (
              <div className="field" key={f.key}>
                <label htmlFor={m.id + f.key}>{t(f.label)}</label>
                <input className="input" id={m.id + f.key} type={f.secret ? "password" : "text"} autoComplete="off" maxLength={400} value={vals[f.key] ?? ""}
                  placeholder={f.secret ? (f.has_value ? t("Đã lưu {hint}{env}. Để trống để giữ.", { hint: f.hint ?? "", env: f.from_env ? t(" (từ biến môi trường)") : "" }) : t("Dán khóa vào đây")) : ""}
                  onChange={(e) => { const v = e.target.value; setVals((s) => ({ ...s, [f.key]: v })); }} />
              </div>
            ))}
          </div>
          <p className="muted" style={{ fontSize: 12.5, margin: 0 }}>{t("Khóa chỉ lưu trên máy chạy KnitAI (thư mục %AppData%\\KnitAI), không gửi về trình duyệt, không đồng bộ và không đưa lên git.")}</p>
        </>
      )}
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {test && test !== "busy" && (
        <div className={"block " + (test.ok ? "ok" : "err")}><Icon n={test.ok ? "check" : "alert"} />
          <span>{test.ok ? <>{t("Kết nối được")} · {test.ms} ms{test.sample ? <> · {t("thử câu mẫu")}: {test.sample}</> : null}</> : test.error}</span></div>
      )}
      <div className="row">
        {!builtin && (open
          ? <><button className="btn primary sm" onClick={save} disabled={busy}><Icon n="plug" />{busy ? t("Đang lưu…") : m.configured ? t("Lưu") : t("Kết nối")}</button><button className="btn sm" onClick={() => setOpen(false)}>{t("Đóng")}</button></>
          : <button className={"btn sm" + (m.configured ? "" : " primary")} onClick={() => setOpen(true)}><Icon n="plug" />{m.configured ? t("Sửa cấu hình") : t("Kết nối")}</button>)}
        <button className="btn sm" onClick={runTest} disabled={test === "busy" || (!builtin && !m.configured)}>{test === "busy" ? <><span className="spin" />{t("Đang kiểm tra…")}</> : t("Kiểm tra kết nối")}</button>
        {!builtin && m.configured && <button className="btn sm" onClick={disconnect}><Icon n="trash" />{t("Ngắt kết nối")}</button>}
      </div>
    </article>
  );
}

function ImagePanel({ part }: { part: "use" | "list" }) {
  const app = useApp();
  const t = useT();
  const { online } = app;
  const [data, setData] = useState<ImageAi | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    imageAi().then((d) => { if (alive) { setData(d); setErr(""); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
  }, [online, t]);

  const act = async (fn: () => Promise<ImageAi>, ok: string) => {
    try { setData(await fn()); app.toast(ok); } catch (e) { app.toast(errorText(e, t, t("Không đổi được"))); }
  };

  if (online !== true) return null;
  if (part === "list") return data ? <div className="mods" style={{ marginTop: 12 }}>{data.modules.map((m) => <ModuleCard key={m.id} m={m} onChange={setData} ops={IMAGE_OPS} />)}</div> : null;
  return (
    <div className="panel" style={{ marginTop: 20 }}>
      <h2>{t("Image AI: tạo hình từ mô tả")} <InfoTip text={t("Khe cắm riêng, không ảnh hưởng phần hiểu mô tả ở trên. Ảnh AI vẽ luôn đi qua engine lưới (giảm màu về số cò sợi, khử nhiễu, kiểm sợi dài mặt sau) rồi mới thành phương án. Không dùng thì 3 phương án là biến thể tự động của bộ luật.")} /></h2>
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {data && (
        <>
          <div className="tasks" style={{ marginBottom: 14 }}>
            <div className="field">
              <label htmlFor="img-active">{t("Image AI đang dùng")}</label>
              <select className="input" id="img-active" value={data.active} onChange={(e) => { const v = e.target.value; act(() => imageSetActive(v), v === "none" ? t("Đã tắt Image AI") : t("Đã đổi Image AI")); }}>
                <option value="none">{t("Không dùng (biến thể tự động của bộ luật)")}</option>
                {data.modules.filter((m) => m.configured).map((m) => <option key={m.id} value={m.id}>{t(m.label)}{m.paid ? " · " + t("TRẢ PHÍ") : ""}</option>)}
              </select>
              <small>{t("Chỉ hiện module đã kết nối.")}</small>
            </div>
            <div className="field">
              <label htmlFor="img-limit">{t("Giới hạn lượt tạo mỗi ngày")}</label>
              <input className="input" id="img-limit" type="number" min={1} max={500} defaultValue={data.daily_limit} key={data.daily_limit}
                onBlur={(e) => { const n = Math.round(Number(e.target.value)); if (n >= 1 && n <= 500 && n !== data.daily_limit) act(() => imageSetLimit(n), t("Đã đổi giới hạn")); }} />
              <small>{t("Hôm nay đã dùng {used}/{limit} lượt.", { used: data.used_today, limit: data.daily_limit })}</small>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default function SettingsView() {
  const app = useApp();
  const t = useT();
  const [data, setData] = useState<AiProviders | null>(null);
  const [err, setErr] = useState("");
  const [tab, setTab] = useState<"use" | "list">("use");
  const [kind, setKind] = useState<"all" | "text" | "img">("all");
  const { online, refreshAi } = app;

  useEffect(() => {
    if (online !== true) return;
    let alive = true;
    aiProviders().then((d) => { if (alive) { setData(d); setErr(""); } }).catch((e) => { if (alive) setErr(errorText(e, t, t("Không tải được"))); });
    return () => { alive = false; };
  }, [online, t]);

  const change = (p: AiProviders) => { setData(p); refreshAi(); };
  const setTask = async (task: string, pid: string) => {
    if (!data) return;
    try { change(await aiSetTasks({ ...data.tasks, [task]: pid })); app.toast(t("Đã đổi module AI")); }
    catch (e) { app.toast(errorText(e, t, t("Không đổi được"))); }
  };

  return (
    <section className="view page">
      <SetTabs on="cai-dat" />
      <header className="ph"><div><h1 tabIndex={-1}>{t("Kết nối AI")}</h1>
        <p>{t("Không kết nối gì thì app vẫn chạy bằng bộ luật tích hợp, miễn phí.")} <InfoTip text={t("AI chỉ hiểu mô tả và giải thích lỗi. Lưới mũi, kiểm lỗi và file BMP luôn do engine tất định làm.")} /></p></div></header>
      {online === false && <div className="block warn"><Icon n="alert" /><span>{t("Cần máy chủ KnitAI để xem và đổi kết nối AI.")}</span></div>}
      {err && <div className="block err"><Icon n="alert" /><span>{err}</span></div>}
      {online && !data && !err && <p className="muted" role="status" aria-busy="true"><span className="spin" /> {t("Đang tải…")}</p>}
      <div className="seg" role="tablist" aria-label={t("Phần của Kết nối AI")} style={{ marginBottom: 12 }}>
        <button role="tab" aria-selected={tab === "use"} onClick={() => setTab("use")}>{t("Đang dùng")}</button>
        <button role="tab" aria-selected={tab === "list"} onClick={() => setTab("list")}>{t("Danh sách module")} {data && <span className="chip">{data.modules.length}</span>}</button>
      </div>
      {data && tab === "use" && (
        <>
          <div className="panel" style={{ marginBottom: 20 }}>
            <h2>{t("Dùng module nào cho việc gì")}</h2>
            <div className="tasks">
              {Object.entries(data.task_labels).map(([task, label]) => (
                <div className="field" key={task}>
                  <label htmlFor={"task-" + task}>{t(label)}</label>
                  <select className="input" id={"task-" + task} value={data.tasks[task]} onChange={(e) => setTask(task, e.target.value)}>
                    {data.modules.filter((m) => m.configured).map((m) => <option key={m.id} value={m.id}>{t(m.label)}</option>)}
                  </select>
                  <small>{t("Chỉ hiện module đã kết nối. Module ngoài lỗi hoặc quá giờ thì tự quay về bộ luật.")}</small>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      {data && tab === "list" && (
        <>
          <div className="seg" role="group" aria-label={t("Lọc loại module")} style={{ display: "flex", width: "fit-content" }}>
            {([["all", "Tất cả"], ["text", "Chữ"], ["img", "Hình"]] as const).map(([k, n]) => <button key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(n)}</button>)}
          </div>
          {kind !== "img" && <div className="mods" style={{ marginTop: 12 }}>{data.modules.map((m) => <ModuleCard key={m.id} m={m} onChange={change} ops={TEXT_OPS} />)}</div>}
          {kind !== "text" && <ImagePanel part="list" />}
        </>
      )}
      {tab === "use" && <ImagePanel part="use" />}
    </section>
  );
}
