"use client";

/* Giao diện Theo máy / Sáng / Tối (prototype 21/12). "auto" = không gắn thuộc tính, CSS theo prefers-color-scheme.
   Nhớ lựa chọn trong localStorage; layout.tsx đọc cùng khóa này trước khi vẽ để không chớp màu. */
import { useSyncExternalStore } from "react";

export type Theme = "auto" | "light" | "dark";
export const THEME_KEY = "knitai.theme";
const DARK = "(prefers-color-scheme:dark)";

let mem: Theme | null = null;
const subs = new Set<() => void>();
function read(): Theme {
  if (mem) return mem;
  try {
    const v = window.localStorage.getItem(THEME_KEY);
    if (v === "light" || v === "dark") return v;
  } catch { /* trình duyệt chặn lưu: theo máy */ }
  return "auto";
}
/* Chuỗi "lựa chọn:màu đang hiện" để canvas vẽ lại cả khi máy tự đổi sáng/tối. */
const snapshot = () => { const t = read(); return `${t}:${t === "auto" ? (window.matchMedia(DARK).matches ? "dark" : "light") : t}`; };
const subscribe = (f: () => void) => {
  subs.add(f);
  const m = window.matchMedia(DARK);
  m.addEventListener("change", f);
  return () => { subs.delete(f); m.removeEventListener("change", f); };
};

/** Màu đang hiện, đọc một lần (vd chọn nền lưới ban đầu). */
export const shownTheme = () => snapshot().split(":")[1] as "light" | "dark";

export function setTheme(t: Theme) {
  mem = t;
  try { window.localStorage.setItem(THEME_KEY, t); } catch { /* bỏ qua */ }
  if (t === "auto") delete document.documentElement.dataset.ui; else document.documentElement.dataset.ui = t;
  subs.forEach((f) => f());
}

export function useTheme(): { theme: Theme; shown: "light" | "dark" } {
  const [theme, shown] = useSyncExternalStore(subscribe, snapshot, () => "auto:light").split(":") as [Theme, "light" | "dark"];
  return { theme, shown };
}
