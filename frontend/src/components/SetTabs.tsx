"use client";

/* Bốn mục Cài đặt. Rail đã có liên kết; thanh này chỉ hiện ở màn hẹp, nơi rail ẩn. */
import { useLang } from "@/lib/i18n";
import type { Route } from "./store";

export const SETTINGS: [Route, string, string][] = [["cai-dat", "plug", "Kết nối AI"], ["bang-size", "panel", "Bảng size xưởng"], ["ma-no-canh", "person", "Số đo ma nơ canh"], ["thu-muc", "save", "Thư mục và máy"]];

export default function SetTabs({ on }: { on: Route }) {
  const { t } = useLang();
  return (
    <nav className="seg settabs" aria-label={t("Cài đặt")}>
      {SETTINGS.map(([r, , label]) => <a key={r} href={"#" + r} aria-current={r === on ? "page" : undefined}>{t(label)}</a>)}
    </nav>
  );
}
