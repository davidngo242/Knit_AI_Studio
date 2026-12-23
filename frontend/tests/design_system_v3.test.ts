import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { BMP_INDEX_OFFSET } from "@/lib/knit/constants";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.resolve(THIS_DIR, "../src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

test("DS-v3 #1: Export yarn table 'Mã' column counts from BMP_INDEX_OFFSET, same as BMP and tech sheet", () => {
  assert.equal(BMP_INDEX_OFFSET, 1);
  const src = read("components/views/ExportView.tsx");
  assert.match(src, /<td className="mono">\{i \+ BMP_INDEX_OFFSET\}<\/td>/);
  assert.doesNotMatch(src, /<td className="mono">\{i\}<\/td>/);
});

test("DS-v3 #2: inputs use --line-strong (3:1) defined for light and dark", () => {
  const css = read("app/globals.css");
  assert.match(css, /:root\{[^}]*--line-strong:#8c857b;/);
  assert.match(css, /prefers-color-scheme:dark\)\{:root:not\(\[data-ui="light"\]\)\{[^}]*--line-strong:#877f76;/);
  assert.match(css, /:root\[data-ui="dark"\]\{[^}]*--line-strong:#877f76;/);
  // tỉ lệ thật với nền ô nhập, để đổi màu lần sau không tụt dưới 3:1
  const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
  const cr = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const block of [/:root\{([^}]*)\}/, /:root\[data-ui="dark"\]\{([^}]*)\}/]) {
    const body = block.exec(css)![1], v = (n: string) => new RegExp(`--${n}:(#[0-9a-f]{6})`).exec(body)![1];
    assert.ok(cr(v("line-strong"), v("surface")) >= 3);
    assert.ok(cr(v("muted"), v("bg")) >= 4.5);
    assert.ok(cr(v("accent"), v("surface")) >= 4.5);
  }
  assert.match(css, /\.input,textarea\.input,select\.input\{[^}]*border:1px solid var\(--line-strong\)/);
});

test("DS-v3 #3: active language button is styled via aria-pressed", () => {
  const css = read("app/globals.css");
  assert.match(css, /\.rail-foot \.lang \.btn\[aria-pressed="true"\]\{background:var\(--rail-fg\);color:var\(--rail\)/);
  const app = read("components/KnitApp.tsx");
  assert.match(app, /aria-pressed=\{lang === "vi"\}/);
  assert.match(app, /aria-pressed=\{lang === "en"\}/);
});
