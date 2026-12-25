"use client";

/* Giao diện hai ngôn ngữ Việt + Anh (David chọn ở phiếu khảo sát c8, 03/12/2026).
   Tiếng Việt là ngôn ngữ gốc: t("câu tiếng Việt") trả về chính câu đó, hoặc bản tiếng Anh khi đang chọn English.
   Chưa có bản dịch thì hiện tiếng Việt, không bao giờ vỡ giao diện. Chỗ có biến dùng {tên} trong câu gốc:
   t("Đã tạo gói lúc {t}", { t: "09:30" }). */
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { EN } from "./en";

export type Lang = "vi" | "en";
const KEY = "knitai.lang";

export function translate(lang: Lang, vi: string, vars?: Record<string, string | number>): string {
  let s = vi;
  if (lang === "en") {
    const core = vi.trim(), hit = EN[vi] ?? EN[core];
    if (hit !== undefined) s = EN[vi] !== undefined ? hit : vi.slice(0, vi.indexOf(core)) + hit + vi.slice(vi.indexOf(core) + core.length);
  }
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  // AG-104: tiếng Anh số ít ("1 cells" -> "1 cell"); không đụng 21 hay 1.001 cells
  return lang === "en" ? s.replace(/(?<![\w.,])1 cells\b/g, "1 cell") : s;
}

export type TFn = (vi: string, vars?: Record<string, string | number>) => string;
/** Hàm dịch cố định tiếng Việt, dùng cho văn bản gửi máy chủ hoặc chạy ngoài React. */
export const tvi: TFn = (vi, vars) => translate("vi", vi, vars);

/** Nguồn mẫu (P.origin) lưu bằng tiếng Việt qua tvi("Ảnh: {s}" …); dịch phần cố định khi hiển thị. */
export function originText(origin: string, t: TFn): string {
  const one = (pre: string, post = "") =>
    origin.startsWith(pre) && origin.endsWith(post) && origin.length >= pre.length + post.length
      ? origin.slice(pre.length, origin.length - post.length) : null;
  const img = one("Ảnh: ");
  if (img !== null) {
    const at = img.lastIndexOf(" · vùng ");
    const name = (s: string) => (s === "ảnh tải lên" ? t(s) : s);
    const s = at < 0 ? name(img) : t("{s} · vùng {r}", { s: name(img.slice(0, at)), r: t(img.slice(at + 8)) });
    return t("Ảnh: {s}", { s });
  }
  const lib = one("Biến tấu từ: ");
  if (lib !== null) return t("Biến tấu từ: {s}", { s: lib });
  const ai = one("AI vẽ: “", "”");
  if (ai !== null) return t("AI vẽ: “{s}”", { s: ai });
  if (origin === "Áo 3D" || origin === "Tự vẽ") return t(origin);
  return origin;
}

interface LangCtx { lang: Lang; setLang: (l: Lang) => void; t: (vi: string, vars?: Record<string, string | number>) => string }
const C = createContext<LangCtx>({ lang: "vi", setLang: () => {}, t: (vi, vars) => translate("vi", vi, vars) });

/* Lựa chọn ngôn ngữ nằm ngoài React để đọc an toàn khi hydrate: máy chủ luôn trả "vi", trình duyệt đọc localStorage. */
let mem: Lang | null = null;
const subs = new Set<() => void>();
function readLang(): Lang {
  if (mem) return mem;
  try {
    const v = window.localStorage.getItem(KEY);
    if (v === "en" || v === "vi") return v;
  } catch { /* trình duyệt chặn lưu: dùng mặc định */ }
  return "vi";
}
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export function LangProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribe, readLang, () => "vi" as Lang);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((l: Lang) => {
    mem = l;
    try { window.localStorage.setItem(KEY, l); } catch { /* bỏ qua */ }
    subs.forEach((f) => f());
  }, []);
  const value = useMemo<LangCtx>(() => ({ lang, setLang, t: (vi, vars) => translate(lang, vi, vars) }), [lang, setLang]);
  return <C.Provider value={value}>{children}</C.Provider>;
}

export const useLang = () => useContext(C);
export const useT = () => useContext(C).t;
