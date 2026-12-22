"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

// Logo chính thức (chữ K + ngôi sao AI); ảnh tĩnh nhỏ nên dùng <img> thường
function BrandMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="mark"><img src="/brand/knitai-mark.png" alt="" /></span>;
}
import { AppProvider, useApp, useHashRoute, type Route } from "./store";
import LibraryView from "./views/LibraryView";
import DatItemView from "./views/DatItemView";
import WizardView from "./views/WizardView";
import ProcessingView from "./views/ProcessingView";
import VariantsView from "./views/VariantsView";
import StudioView from "./views/StudioView";
import GarmentView from "./views/GarmentView";
import ShapingView from "./views/ShapingView";
import ExportView from "./views/ExportView";
import SettingsView from "./views/SettingsView";
import SizeTableView from "./views/SizeTableView";
import PlacesView from "./views/PlacesView";
import { SETTINGS } from "./SetTabs";
import { HELP } from "./help";
import Guide, { openGuide } from "./Guide";
import { API_URL } from "@/lib/api";
import { LangProvider, useLang } from "@/lib/i18n";
import { setTheme, useTheme, type Theme } from "@/lib/theme";

const TITLES: Record<Route, string> = {
  "thu-vien": "Thư viện", "tao-moi": "Tạo mẫu mới", "dang-tao": "AI đang dựng", "phuong-an": "Chọn phương án",
  studio: "Studio", "ao-3d": "Áo 3D", "tinh-dang": "Tính dáng & nhảy size", xuat: "Xuất xưởng", "cai-dat": "Kết nối AI", "bang-size": "Bảng size xưởng", "thu-muc": "Thư mục và máy",
};
const THEMES: [Theme, string][] = [["auto", "Theo máy"], ["light", "Sáng"], ["dark", "Tối"]];
const NAVMAP: Partial<Record<Route, Route>> = { "dang-tao": "tao-moi", "phuong-an": "tao-moi" };

function Shell() {
  const { route, parts } = useHashRoute();
  const app = useApp();
  const { t, lang, setLang } = useLang();
  const [helpOpen, setHelpOpen] = useState(false);
  const { theme } = useTheme();
  const nextTheme = THEMES[(THEMES.findIndex(([k]) => k === theme) + 1) % THEMES.length][0];
  const mainRef = useRef<HTMLElement>(null);
  const navKey = NAVMAP[route] ?? route;

  useEffect(() => {
    document.title = t(TITLES[route]) + " · KnitAI Studio";
    mainRef.current?.scrollTo(0, 0);
  }, [route, t]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") setHelpOpen(false); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const studioActive = route === "studio" && parts[1] !== "dat" && !!app.doc;
  const aiTask = app.ai?.tasks?.parse;
  const nav: [Route, string, string, string][] = [
    ["thu-vien", "lib", t("Thư viện mẫu"), t("Mẫu của xưởng")],
    ["tao-moi", "plus", t("Tạo mẫu mới"), route === "tao-moi" || app.wz.src || app.wz.step > 1 ? t("Đang ở bước {n}/4", { n: app.wz.step }) : t("4 bước, AI gợi ý")],
    ["studio", "pen", "Studio", app.doc ? app.doc.P.name : t("Chưa mở mẫu")],
    ["ao-3d", "shirt", t("Áo 3D"), t("Đọc ảnh, thử áo, kéo hoa văn")],
    ["tinh-dang", "sel", t("Dáng & nhảy size"), t("Bảng size S–XL, tăng giảm")],
    ["xuat", "down", t("Xuất xưởng"), app.exportedAt ? t("Đã tạo gói lúc {t}", { t: app.exportedAt }) : t("Kiểm tra và tải gói")],
  ];
  const aiSub = aiTask ? t(aiTask.label.split(" (")[0]) : t("Bộ luật tích hợp");
  // Nhóm rail theo prototype: nhãn nhóm hiện trước mục đầu của nhóm.
  const groups: Partial<Record<Route, [string, string?]>> = {
    "thu-vien": ["Thiết kế hoa văn", "MVP"],
    // AG-096: huy hiệu ngắn để nhóm 2 không gập dòng ở rail 236 px
    "tinh-dang": ["Dáng & size", "từ tuần 3"],
    xuat: ["Ra xưởng"],
  };
  const grp = (r: Route, first: boolean) => {
    const g = groups[r];
    return g ? <div className={"navgrp" + (first ? "" : " sep")}>{t(g[0])}{g[1] && <em>{t(g[1])}</em>}</div> : null;
  };
  const help = HELP[route];
  // AG-097: nhãn ngắn cho thanh dưới 6 cột ở màn hẹp (nhãn dài gập 2–3 dòng, bị cắt đáy)
  const bnavLabel: Record<string, string> = {
    "thu-vien": t("Thư viện"), "tao-moi": t("Tạo mới"), studio: "Studio", "ao-3d": t("Áo 3D"), "tinh-dang": t("Nhảy size"), xuat: t("Xuất"),
  };

  return (
    <div className="app">
      <aside className="rail" aria-label={t("Điều hướng chính")}>
        <div className="brand"><BrandMark /><span><b>KnitAI Studio</b><small>{t("Bản dùng thử nội bộ")}</small></span></div>
        <nav className="nav" aria-label={t("Màn hình")}>
          {nav.map(([r, ic, label, sub], i) => (
            <Fragment key={r}>
              {grp(r, i === 0)}
              <a href={"#" + r} aria-current={navKey === r ? "page" : undefined}><Icon n={ic} /><span>{label}<small title={sub}>{sub}</small></span></a>
            </Fragment>
          ))}
          <div className="navgrp sep">{t("Cài đặt")}</div>
          {SETTINGS.map(([r, ic, label]) => (
            <a key={r} href={"#" + r} aria-current={navKey === r ? "page" : undefined}><Icon n={ic} /><span>{t(label)}{r === "cai-dat" && <small title={aiSub}>{aiSub}</small>}{r === "thu-muc" && <small>Weihuan · 7G/12G</small>}</span></a>
          ))}
        </nav>
        <div className="rail-foot">
          <div className="lang" role="group" aria-label={t("Giao diện")}>
            {THEMES.map(([k, l]) => <button key={k} className="btn sm" aria-pressed={theme === k} onClick={() => setTheme(k)}>{t(l)}</button>)}
          </div>
          <div className="lang" role="group" aria-label={t("Ngôn ngữ")}>
            <button className="btn sm" aria-pressed={lang === "vi"} onClick={() => setLang("vi")}>Tiếng Việt</button>
            <button className="btn sm" aria-pressed={lang === "en"} onClick={() => setLang("en")}>English</button>
          </div>
          <button className="ghost" onClick={() => openGuide()}><Icon n="info" />{t("Tài liệu kỹ thuật")}</button>
          <button className="ghost" onClick={() => setHelpOpen((v) => !v)}><Icon n="info" />{t("Giải thích màn hình")}</button>
        </div>
      </aside>
      <header className="appbar">
        <div className="brand"><BrandMark /><b className="appbar-name">KnitAI Studio</b></div>
        <span className="sp" />
        <button onClick={() => setLang(lang === "vi" ? "en" : "vi")} aria-label={t("Ngôn ngữ")}>{lang === "vi" ? "EN" : "VI"}</button>
        <button onClick={() => setTheme(nextTheme)} aria-label={t("Đổi giao diện sáng tối")} title={t("Sáng / tối / theo máy")}>◐</button>
        <a href="#cai-dat" style={{ color: "inherit" }} aria-label={t("Cài đặt")}><Icon n="plug" /></a>
        <button onClick={() => openGuide()}><Icon n="info" />{t("Kỹ thuật")}</button>
        <button onClick={() => setHelpOpen((v) => !v)}><Icon n="info" />{t("Giải thích")}</button>
      </header>

      <main ref={mainRef} style={studioActive ? { overflow: "hidden", display: "flex", flexDirection: "column" } : undefined}>
        {app.online === false && (
          <div className="offline" role="alert">
            <Icon n="alert" />
            <span>{t("Chưa kết nối máy chủ KnitAI ({url}). Thư viện, lưu và xuất gói cần máy chủ. Mở scripts\\start.ps1 hoặc chạy backend rồi bấm thử lại.", { url: API_URL })}</span>
            <button className="btn sm" onClick={app.recheck}>{t("Thử lại")}</button>
          </div>
        )}
        {app.ready && <>
          {route === "thu-vien" && (parts[1] === "dat" && parts[2] ? <DatItemView key={parts[2]} id={decodeURIComponent(parts[2])} /> : <LibraryView key={parts[1] ?? ""} kho={parts[1] === "kho"} />)}
          {route === "tao-moi" && <WizardView stepParam={parts[1]} />}
          {route === "dang-tao" && <ProcessingView />}
          {route === "phuong-an" && <VariantsView />}
          {route === "studio" && (parts[1] === "dat" && parts[2] ? <DatItemView key={parts[2]} id={decodeURIComponent(parts[2])} /> : <StudioView />)}
          {route === "ao-3d" && <GarmentView />}
          {route === "tinh-dang" && <ShapingView />}
          {route === "xuat" && <ExportView />}
          {route === "cai-dat" && <SettingsView />}
          {route === "bang-size" && <SizeTableView />}
          {route === "thu-muc" && <PlacesView />}
        </>}
      </main>

      <nav className="bnav" aria-label={t("Màn hình")}>
        {nav.map(([r, ic, label]) => (
          <a key={r} href={"#" + r} aria-current={navKey === r ? "page" : undefined} title={label}><Icon n={ic} /><span>{bnavLabel[r] ?? label}</span></a>
        ))}
      </nav>

      {helpOpen && help && (
        <aside className="notes" aria-label={t("Giải thích màn hình")}>
          <div className="row" style={{ justifyContent: "space-between", marginBottom: 6 }}><h2>{t(help.t)}</h2><button className="btn sm" onClick={() => setHelpOpen(false)} autoFocus>{t("Đóng")}</button></div>
          <h3>{t("Mục đích")}</h3><p style={{ margin: 0 }}>{t(help.p)}</p>
          <h3>{t("Thành phần")}</h3><ul>{help.c.map((x) => <li key={x}>{t(x)}</li>)}</ul>
          <h3>{t("AI làm gì ở màn này")}</h3><ul>{help.ai.map((x) => <li key={x}>{t(x)}</li>)}</ul>
          <h3>{t("Chưa chốt")}</h3><ul>{help.o.map((x) => <li key={x}>{t(x)}</li>)}</ul>
        </aside>
      )}
      <Guide />
      <div className={"toast" + (app.toastMsg ? " on" : "")} role="status" aria-live="polite">{app.toastMsg}</div>
    </div>
  );
}

export default function KnitApp() {
  return <LangProvider><AppProvider><Shell /></AppProvider></LangProvider>;
}
