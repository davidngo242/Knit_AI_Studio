"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import Icon from "./Icon";

// Logo chính thức (chữ K + ngôi sao AI); ảnh tĩnh nhỏ nên dùng <img> thường
function BrandMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <span className="mark"><img src="/brand/knitai-mark.png" alt="" /></span>;
}
import { AppProvider, go, useApp, useHashRoute, type Route } from "./store";
import LibraryView from "./views/LibraryView";
import DatItemView from "./views/DatItemView";
import WizardView from "./views/WizardView";
import ProcessingView from "./views/ProcessingView";
import VariantsView from "./views/VariantsView";
import StudioView from "./views/StudioView";
import GarmentView from "./views/GarmentView";
import QuickView from "./views/QuickView";
import ExportView from "./views/ExportView";
import SettingsView from "./views/SettingsView";
import SizeTableView from "./views/SizeTableView";
import PlacesView from "./views/PlacesView";
import { SETTINGS } from "./SetTabs";
import { HELP, QUICK_HELP } from "./help";
import Guide, { openGuide } from "./Guide";
import { API_URL } from "@/lib/api";
import { LangProvider, useLang } from "@/lib/i18n";
import { setTheme, useTheme, type Theme } from "@/lib/theme";

const TITLES: Record<Route, string> = {
  "thu-vien": "Thư viện", "tao-moi": "Tạo mẫu mới", "dang-tao": "AI đang dựng", "phuong-an": "Chọn phương án",
  studio: "Studio", "ao-3d": "Áo 3D", xuat: "Xuất xưởng", "cai-dat": "Kết nối AI", "bang-size": "Bảng size xưởng", "thu-muc": "Thư mục và máy",
};
const THEMES: [Theme, string][] = [["auto", "Theo máy"], ["light", "Sáng"], ["dark", "Tối"]];
const THEME_ICON: Record<Theme, string> = { auto: "screen", light: "sun", dark: "moon" };
const NAVMAP: Partial<Record<Route, Route>> = { "dang-tao": "tao-moi", "phuong-an": "tao-moi" };

const AO_WAY = "knitai.ao3d";
const garmentHome = () => { try { return window.localStorage.getItem(AO_WAY) === "chi-tiet" ? "ao-3d" : "ao-3d/nhanh"; } catch { return "ao-3d/nhanh"; } };

/** Lần đầu mở app trên máy này (chưa có gì dở): vào thẳng Áo 3D, cách Từng bước. */
function firstOpen(): boolean {
  try {
    const k = "knitai.opened", first = !window.localStorage.getItem(k);
    window.localStorage.setItem(k, "1");
    return first && !window.location.hash;
  } catch { return false; }
}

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

  const landed = useRef(false), empty = !app.doc && !app.garment;
  useEffect(() => {
    if (!app.ready || landed.current) return;
    landed.current = true;
    if (firstOpen() && empty) go("ao-3d/nhanh/1", true);
  }, [app.ready, empty]);

  // Áo 3D có hai cách làm; bấm mục Áo 3D thì về cách dùng lần trước, lần đầu là Từng bước.
  const quick = route === "ao-3d" && parts[1] === "nhanh";
  useEffect(() => { if (route === "ao-3d") try { window.localStorage.setItem(AO_WAY, quick ? "nhanh" : "chi-tiet"); } catch { /* trình duyệt chặn lưu */ } }, [route, quick]);
  const toGarment = (e: React.MouseEvent) => { e.preventDefault(); if (route !== "ao-3d") go(garmentHome()); };

  const studioActive = route === "studio" && parts[1] !== "dat" && !!app.doc;
  const nav: [Route, string, string, string][] = [
    ["thu-vien", "hanger", t("Thư viện mẫu"), t("Mẫu của xưởng")],
    ["tao-moi", "plus", t("Tạo mẫu mới"), route === "tao-moi" || app.wz.src || app.wz.step > 1 ? t("Đang ở bước {n}/4", { n: app.wz.step }) : t("4 bước, AI gợi ý")],
    ["studio", "yarn", "Studio", app.doc ? app.doc.P.name : t("Chưa mở mẫu")],
    ["ao-3d", "shirt", t("Áo 3D"), t("Thử áo, kéo hoa văn")],
    ["xuat", "down", t("Xuất xưởng"), app.exportedAt ? t("Đã tạo gói lúc {t}", { t: app.exportedAt }) : t("Kiểm tra và tải gói")],
  ];
  // Dòng phụ chỉ hiện khi có việc đang làm (mẫu đang mở, bước đang dở, gói vừa tạo); lời giới thiệu nằm ở chú thích khi rê chuột.
  const live: Partial<Record<Route, boolean>> = { "tao-moi": route === "tao-moi" || !!app.wz.src || app.wz.step > 1, studio: !!app.doc, xuat: !!app.exportedAt };
  // Nhóm rail theo prototype: nhãn nhóm hiện trước mục đầu của nhóm.
  const groups: Partial<Record<Route, string>> = {
    xuat: "Ra xưởng",
  };
  const grp = (r: Route, first: boolean) => {
    const g = groups[r];
    return g ? <div className={"navgrp" + (first ? "" : " sep")}>{t(g)}</div> : null;
  };
  const help = quick ? QUICK_HELP : HELP[route];
  // AG-097: nhãn ngắn cho thanh dưới 6 cột ở màn hẹp (nhãn dài gập 2–3 dòng, bị cắt đáy)
  const bnavLabel: Record<string, string> = {
    "thu-vien": t("Thư viện"), "tao-moi": t("Tạo mới"), studio: "Studio", "ao-3d": t("Áo 3D"), xuat: t("Xuất"),
  };

  return (
    <div className={"app" + (studioActive ? " slim" : "")}>
      <aside className="rail" aria-label={t("Điều hướng chính")}>
        <div className="brand"><BrandMark /><span><b>KnitAI Studio</b></span></div>
        <nav className="nav" aria-label={t("Màn hình")}>
          {nav.map(([r, ic, label, sub], i) => (
            <Fragment key={r}>
              {grp(r, i === 0)}
              <a href={"#" + r} onClick={r === "ao-3d" ? toGarment : undefined} title={sub} aria-current={navKey === r ? "page" : undefined}><Icon n={ic} /><span>{studioActive ? bnavLabel[r] : label}{live[r] && !studioActive && <small>{sub}</small>}</span></a>
            </Fragment>
          ))}
          <div className="navgrp sep" aria-hidden="true" />
          <a href="#cai-dat" title={SETTINGS.map((s) => t(s[2])).join(" · ")} aria-current={SETTINGS.some((s) => s[0] === navKey) ? "page" : undefined}><Icon n="gear" /><span>{t("Cài đặt")}</span></a>
        </nav>
        <div className="rail-foot">
          <button className="ghost" title={t("Tài liệu kỹ thuật")} aria-label={t("Tài liệu kỹ thuật")} onClick={() => openGuide()}><Icon n="book" /><span>{t("Tài liệu kỹ thuật")}</span></button>
          <button className="ghost" title={t("Giải thích màn hình")} aria-label={t("Giải thích màn hình")} onClick={() => setHelpOpen((v) => !v)}><Icon n="info" /><span>{t("Giải thích màn hình")}</span></button>
          {studioActive ? <>
            <button className="ghost" title={t("Đổi giao diện sáng tối")} aria-label={t("Đổi giao diện sáng tối")} onClick={() => setTheme(nextTheme)}><Icon n={THEME_ICON[theme]} /></button>
            <button className="ghost" title={t("Ngôn ngữ")} aria-label={t("Ngôn ngữ")} onClick={() => setLang(lang === "vi" ? "en" : "vi")}>{lang === "vi" ? "VI" : "EN"}</button>
          </> : <div className="rail-set">
            <div className="lang" role="group" aria-label={t("Giao diện")}>
              {THEMES.map(([k, l]) => <button key={k} className="btn sm" aria-pressed={theme === k} aria-label={t(l)} title={t(l)} onClick={() => setTheme(k)}><Icon n={THEME_ICON[k]} /></button>)}
            </div>
            <div className="lang" role="group" aria-label={t("Ngôn ngữ")}>
              <button className="btn sm" aria-pressed={lang === "vi"} aria-label="Tiếng Việt" title="Tiếng Việt" onClick={() => setLang("vi")}>VI</button>
              <button className="btn sm" aria-pressed={lang === "en"} aria-label="English" title="English" onClick={() => setLang("en")}>EN</button>
            </div>
          </div>}
        </div>
      </aside>
      <header className="appbar">
        <div className="brand"><BrandMark /><b className="appbar-name">KnitAI Studio</b></div>
        <span className="sp" />
        <button onClick={() => setLang(lang === "vi" ? "en" : "vi")} aria-label={t("Ngôn ngữ")}>{lang === "vi" ? "EN" : "VI"}</button>
        <button onClick={() => setTheme(nextTheme)} aria-label={t("Đổi giao diện sáng tối")} title={t("Sáng / tối / theo máy")}><Icon n="contrast" /></button>
        <a href="#cai-dat" style={{ color: "inherit" }} aria-label={t("Cài đặt")}><Icon n="plug" /></a>
        <button onClick={() => openGuide()}><Icon n="info" />{t("Kỹ thuật")}</button>
        <button onClick={() => setHelpOpen((v) => !v)}><Icon n="info" />{t("Giải thích")}</button>
      </header>

      <main ref={mainRef} style={studioActive ? { overflow: "hidden", display: "flex", flexDirection: "column" } : undefined}>
        {app.online === false && (
          <div className="offline" role="alert">
            <Icon n="alert" />
            <span>{t("Chưa kết nối máy chủ KnitAI ({url}). Thư viện, lưu và xuất gói cần máy chủ. Mở lại KnitAI Studio trên máy này rồi bấm thử lại.", { url: API_URL })}</span>
            <button className="btn sm" onClick={app.recheck}>{t("Thử lại")}</button>
          </div>
        )}
        {app.ready && <>
          {route === "thu-vien" && (parts[1] === "dat" && parts[2] ? <DatItemView key={parts[2]} id={decodeURIComponent(parts[2])} /> : <LibraryView key={parts[1] ?? ""} kho={parts[1] === "kho"} ao={parts[1] === "ao"} />)}
          {route === "tao-moi" && <WizardView stepParam={parts[1]} />}
          {route === "dang-tao" && <ProcessingView />}
          {route === "phuong-an" && <VariantsView />}
          {route === "studio" && (parts[1] === "dat" && parts[2] ? <DatItemView key={parts[2]} id={decodeURIComponent(parts[2])} /> : <StudioView />)}
          {route === "ao-3d" && (quick ? <QuickView stepParam={parts[2]} /> : <GarmentView />)}
          {route === "xuat" && <ExportView />}
          {route === "cai-dat" && <SettingsView />}
          {route === "bang-size" && <SizeTableView />}
          {route === "thu-muc" && <PlacesView />}
        </>}
      </main>

      <nav className="bnav" aria-label={t("Màn hình")}>
        {nav.map(([r, ic, label]) => (
          <a key={r} href={"#" + r} onClick={r === "ao-3d" ? toGarment : undefined} aria-current={navKey === r ? "page" : undefined} title={label}><Icon n={ic} /><span>{bnavLabel[r] ?? label}</span></a>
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
