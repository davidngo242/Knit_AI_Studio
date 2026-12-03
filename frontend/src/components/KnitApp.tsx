"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { AppProvider, useApp, useHashRoute, type Route } from "./store";
import LibraryView from "./views/LibraryView";
import WizardView from "./views/WizardView";
import ProcessingView from "./views/ProcessingView";
import VariantsView from "./views/VariantsView";
import StudioView from "./views/StudioView";
import ExportView from "./views/ExportView";
import SettingsView from "./views/SettingsView";
import { HELP } from "./help";
import { API_URL } from "@/lib/api";

const TITLES: Record<Route, string> = {
  "thu-vien": "Thư viện", "tao-moi": "Tạo mẫu mới", "dang-tao": "AI đang dựng", "phuong-an": "Chọn phương án",
  studio: "Studio", xuat: "Xuất xưởng", "cai-dat": "Kết nối AI",
};
const NAVMAP: Partial<Record<Route, Route>> = { "dang-tao": "tao-moi", "phuong-an": "tao-moi" };

function Shell() {
  const { route, parts } = useHashRoute();
  const app = useApp();
  const [helpOpen, setHelpOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const navKey = NAVMAP[route] ?? route;

  useEffect(() => {
    document.title = TITLES[route] + " · KnitAI Studio";
    mainRef.current?.scrollTo(0, 0);
  }, [route]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") setHelpOpen(false); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const studioActive = route === "studio" && !!app.doc;
  const aiTask = app.ai?.tasks?.parse;
  const nav: [Route, string, string, string][] = [
    ["thu-vien", "lib", "Thư viện mẫu", "Mẫu của xưởng"],
    ["tao-moi", "plus", "Tạo mẫu mới", app.wz.src ? `Đang ở bước ${app.wz.step}/3` : "3 bước, AI gợi ý"],
    ["studio", "pen", "Studio", app.doc ? app.doc.P.name : "Chưa mở mẫu"],
    ["xuat", "down", "Xuất xưởng", app.exportedAt ? `Đã tạo gói lúc ${app.exportedAt}` : "Kiểm tra và tải gói"],
  ];
  const help = HELP[route];

  return (
    <div className="app">
      <aside className="rail" aria-label="Điều hướng chính">
        <div className="brand"><span className="mark"><Icon n="logo" /></span><span><b>KnitAI Studio</b><small>Bản dùng thử nội bộ</small></span></div>
        <nav className="nav" aria-label="Màn hình">
          {nav.map(([r, ic, t, s]) => (
            <a key={r} href={"#" + r} aria-current={navKey === r ? "page" : undefined}><Icon n={ic} /><span>{t}<small>{s}</small></span></a>
          ))}
          <a href="#cai-dat" aria-current={navKey === "cai-dat" ? "page" : undefined}><Icon n="plug" /><span>Kết nối AI<small>{aiTask ? aiTask.label.split(" (")[0] : "Bộ luật tích hợp"}</small></span></a>
        </nav>
        <div className="rail-foot">
          <div className="machine">Máy mặc định<b>Weihuan HQ-PDS · 7G/12G</b>Số liệu máy là tạm, chờ xưởng</div>
          <button className="ghost" onClick={() => setHelpOpen((v) => !v)}><Icon n="info" />Giải thích màn hình</button>
        </div>
      </aside>
      <header className="appbar">
        <div className="brand"><span className="mark"><Icon n="logo" /></span><b>KnitAI Studio</b></div>
        <span className="sp" />
        <a href="#cai-dat" style={{ color: "inherit" }} aria-label="Kết nối AI"><Icon n="plug" /></a>
        <button onClick={() => setHelpOpen((v) => !v)}><Icon n="info" />Giải thích</button>
      </header>

      <main ref={mainRef} style={studioActive ? { overflow: "hidden", display: "flex", flexDirection: "column" } : undefined}>
        {app.online === false && (
          <div className="offline" role="alert">
            <Icon n="alert" />
            <span>Chưa kết nối máy chủ KnitAI ({API_URL}). Thư viện, lưu và xuất gói cần máy chủ. Mở <code>scripts\start.ps1</code> hoặc chạy backend rồi bấm thử lại.</span>
            <button className="btn sm" onClick={app.recheck}>Thử lại</button>
          </div>
        )}
        {route === "thu-vien" && <LibraryView />}
        {route === "tao-moi" && <WizardView stepParam={parts[1]} />}
        {route === "dang-tao" && <ProcessingView />}
        {route === "phuong-an" && <VariantsView />}
        {route === "studio" && <StudioView />}
        {route === "xuat" && <ExportView />}
        {route === "cai-dat" && <SettingsView />}
      </main>

      <nav className="bnav" aria-label="Màn hình">
        {nav.map(([r, ic, t]) => (
          <a key={r} href={"#" + r} aria-current={navKey === r ? "page" : undefined}><Icon n={ic} />{t.replace(" mẫu", "").replace("Tạo mới", "Tạo mới")}</a>
        ))}
      </nav>

      {helpOpen && help && (
        <aside className="notes" aria-label="Giải thích màn hình">
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}><h2>{help.t}</h2><button className="btn sm" onClick={() => setHelpOpen(false)} autoFocus>Đóng</button></div>
          <h3>Mục đích</h3><p style={{ margin: 0 }}>{help.p}</p>
          <h3>Thành phần</h3><ul>{help.c.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>AI làm gì ở màn này</h3><ul>{help.ai.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Chưa chốt</h3><ul>{help.o.map((x) => <li key={x}>{x}</li>)}</ul>
        </aside>
      )}
      <div className={"toast" + (app.toastMsg ? " on" : "")} role="status" aria-live="polite">{app.toastMsg}</div>
    </div>
  );
}

export default function KnitApp() {
  return <AppProvider><Shell /></AppProvider>;
}
