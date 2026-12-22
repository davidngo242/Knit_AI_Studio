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
  assert.match(css, /:root\{[^}]*--line-strong:#7a8ca8;/);
  assert.match(css, /prefers-color-scheme:dark\)\{:root:not\(\[data-ui="light"\]\)\{[^}]*--line-strong:#6a7fa0;/);
  assert.match(css, /:root\[data-ui="dark"\]\{[^}]*--line-strong:#6a7fa0;/);
  assert.match(css, /\.input,textarea\.input,select\.input\{[^}]*border:1px solid var\(--line-strong\)/);
});

test("DS-v3 #3: active language button is styled via aria-pressed", () => {
  const css = read("app/globals.css");
  assert.match(css, /\.rail-foot \.lang \.btn\[aria-pressed="true"\]\{background:var\(--rail-fg\);color:var\(--rail\)/);
  const app = read("components/KnitApp.tsx");
  assert.match(app, /aria-pressed=\{lang === "vi"\}/);
  assert.match(app, /aria-pressed=\{lang === "en"\}/);
});
