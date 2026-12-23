import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { EN } from "@/lib/i18n/en";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(THIS_DIR, "../src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

test("AG-096: active rail sub-line uses the full rail text colour and group badges are >= 11px, no wrap", () => {
  const css = read("app/globals.css");
  assert.match(css, /\.nav a\[aria-current="page"\] small\{color:var\(--rail-fg\)\}/); // rail sáng từ 24/12: chữ phụ của mục đang mở dùng màu chữ chính
  assert.doesNotMatch(css, /aria-current="page"\] small\{color:#d7e3ff\}/);
  assert.match(css, /\.navgrp\{display:flex;flex-wrap:nowrap;/);
  assert.match(css, /\.navgrp em\{flex:none;white-space:nowrap;[^}]*font-size:11px/);
});

test("Dáng & nhảy size screen is gone from rail, routes and bottom nav (David 22/12)", () => {
  const app = read("components/KnitApp.tsx");
  assert.doesNotMatch(app, /tinh-dang|ShapingView/);
  assert.doesNotMatch(read("components/store.tsx"), /tinh-dang/);
});

test("AG-096: machine card is out of the rail and short desktop screens get a compact rail", () => {
  // Thẻ máy chuyển sang Cài đặt › Thư mục và máy (prototype 21/12), chân rail không còn chiếm chỗ.
  assert.doesNotMatch(read("components/KnitApp.tsx"), /className="machine"/);
  assert.match(read("components/views/PlacesView.tsx"), /Weihuan WSG122SV · Jinhao GD-H122S/);
  const css = read("app/globals.css");
  assert.match(css, /@media \(min-width:901px\) and \(max-height:900px\)\{[^@]*\.nav a\{min-height:44px;/);
});

test("AG-097: narrow screens keep app bar inside the viewport and bottom nav uses short labels", () => {
  const css = read("app/globals.css");
  assert.match(css, /@media \(max-width:480px\)\{[^@]*\.appbar \.appbar-name\{position:absolute;[^}]*clip:rect\(0 0 0 0\)/);
  assert.match(css, /@media \(max-width:480px\)\{[^@]*\.appbar button \.i\{display:none\}/);
  const app = read("components/KnitApp.tsx");
  assert.match(app, /"ao-3d": t\("Áo 3D"\), xuat: t\("Xuất"\)/);
  for (const k of ["Thư viện", "Tạo mới", "Xuất"]) assert.ok(EN[k], k);
});
