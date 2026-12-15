import assert from "node:assert/strict";
import test from "node:test";
import { HELP } from "@/components/help";
import { ApiError, errorText } from "@/lib/api";
import { originText, translate, tvi, type TFn } from "@/lib/i18n";
import { EN } from "@/lib/i18n/en";
import { PIECES, PRODUCTS } from "@/lib/knit/constants";

const has = (vi: string) => EN[vi] !== undefined || EN[vi.trim()] !== undefined;
const tEn: TFn = (vi, vars) => translate("en", vi, vars);

test("AG-065: every HELP string has an EN entry", () => {
  const missing: string[] = [];
  for (const h of Object.values(HELP)) for (const s of [h.t, h.p, ...h.c, ...h.ai, ...h.o]) if (!has(s)) missing.push(s);
  assert.deepEqual(missing, []);
});

test("AG-065: every product, part, piece and 'product · part' default name has an EN entry", () => {
  const missing: string[] = [];
  for (const p of PRODUCTS) {
    if (!has(p.n)) missing.push(p.n);
    for (const pt of p.parts) {
      if (!has(pt.n)) missing.push(pt.n);
      if (!has(`${p.n} · ${pt.n}`)) missing.push(`${p.n} · ${pt.n}`);
    }
  }
  for (const p of PIECES) if (!has(p.n)) missing.push(p.n);
  assert.deepEqual(missing, []);
});

test("AG-065: stored origin labels stay Vietnamese and are translated for display", () => {
  const seg = tvi("Ảnh: {s}", { s: tvi("{s} · vùng {r}", { s: "ảnh tải lên", r: "Áo" }) });
  assert.equal(seg, "Ảnh: ảnh tải lên · vùng Áo");
  assert.equal(originText(seg, tEn), "Photo: uploaded photo · region Áo");
  assert.equal(originText(tvi("Ảnh: {s}", { s: "a.png" }), tEn), "Photo: a.png");
  assert.equal(originText(tvi("Biến tấu từ: {s}", { s: "Mẫu A" }), tEn), "Variation of: Mẫu A");
  assert.equal(originText(tvi("AI vẽ: “{s}”", { s: "bông tuyết" }), tEn), "AI design: “bông tuyết”");
  assert.equal(originText("Image AI (Gemini): “x”", tEn), "Image AI (Gemini): “x”");
});

test("AG-065: ApiError keeps the Vietnamese message and translates via errorText", () => {
  const e = new ApiError("Máy chủ báo lỗi {status}", 500, { status: 500 });
  assert.equal(e.message, "Máy chủ báo lỗi 500");
  assert.equal(errorText(e, tEn, "x"), "Server error 500");
  const off = new ApiError("Chưa kết nối được máy chủ KnitAI. Kiểm tra cửa sổ chạy backend.", 0);
  assert.equal(errorText(off, tEn, "x"), "Cannot reach the KnitAI server. Check the backend window.");
  assert.equal(errorText("boom", tEn, "fallback"), "fallback");
});

test("AG-065: count strings do not hard-code plural for n = 1", () => {
  assert.equal(tEn("Cần sửa {n} lỗi", { n: 1 }), "1 error(s) to fix");
  assert.equal(tEn("{n} mục cần xem", { n: 1 }), "1 item(s) to review");
});
