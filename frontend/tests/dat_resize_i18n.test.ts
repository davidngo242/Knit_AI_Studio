/* AG-102: lỗi, lý do bỏ qua size và nhãn bản của đổi khổ, nhảy size phải có bản tiếng Anh. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { datPieces, type DatItemInfo } from "@/lib/api";
import { translate } from "@/lib/i18n";
import { datText } from "@/lib/i18n/dat";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const VI = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

test("AG-102: mọi DatResizeError trong engine có bản tiếng Anh", () => {
  const src = fs.readFileSync(path.join(ROOT, "backend/engine/dat_resize.py"), "utf8");
  const raised = [...src.matchAll(/raise DatResizeError\(\s*((?:f?"[^"]*"\s*)+)\)/g)].map((m) =>
    [...m[1].matchAll(/f?"([^"]*)"/g)].map((x) => x[1]).join("").replace(/\{[^}]*\}/g, "12"));
  const reasons = [...src.matchAll(/(?:None|p), (?:False|True),\s*"([^"]+)"\)/g)].map((m) => m[1]);
  assert.ok(raised.length >= 8 && reasons.length === 3, `${raised.length} lỗi, ${reasons.length} lý do`);
  // tham số sai từ API (không gõ được trên màn hình) thì bỏ qua
  for (const s of [...raised, ...reasons].filter((x) => !/phải là một trong|Không đọc được/.test(x))) assert.ok(!VI.test(datText(s, "en")), s + " -> " + datText(s, "en"));
});

test("AG-102: lý do bỏ qua size và nhãn bản tự sinh", () => {
  assert.equal(datText("Vượt khổ máy (576 kim)", "en"), "Wider than the machine (576 needles)");
  assert.equal(datText("Trùng khổ size L", "en"), "Same width as size L");
  assert.equal(datText("Khổ 302 kim (gốc 286, +4 chu kỳ)", "en"), "302 needles wide (original 286, +4 repeats)");
  assert.equal(datText("Khổ 270 kim (gốc 286, -4 chu kỳ)", "en"), "270 needles wide (original 286, -4 repeats)");
  assert.equal(datText("Size XL · 322 kim (gốc M 286)", "en"), "Size XL · 322 needles (original M 286)");
  assert.equal(datText("Ghi chữ “KIM”", "en"), "Text “KIM”");
  assert.equal(datText("Size S · 270 kim (gốc M 286)", "vi"), "Size S · 270 kim (gốc M 286)");
});

test("bảng cỡ mảnh theo bản đang làm, bản cũ chưa có danh sách mảnh thì theo gốc", () => {
  const p = (index: number, width: number) => ({ index, width, height: 40 }) as DatItemInfo["pieces"][number];
  const d = { pieces: [p(1, 120), p(2, 124)], versions: [{ file: "a", label: "", created: 0 }, { file: "b", label: "", created: 0, piece_list: [p(1, 136)] }] } as unknown as DatItemInfo;
  assert.equal(datPieces(d, 0).length, 2);
  assert.equal(datPieces(d, 1).length, 2);
  assert.deepEqual(datPieces(d, 2).map((x) => x.width), [136]);
});

test("AG-104: tiếng Anh ghi số ít cho đúng 1 ô", () => {
  const vi = "Lớp mũi có {n} ô mã 99 (xử lý links), đầu tiên ở hàng {row}, kim {needle}. Chưa kiểm trên máy xưởng.";
  assert.match(translate("en", vi, { n: 1, row: 1, needle: 1 }), /has 1 cell with/);
  assert.match(translate("en", vi, { n: 21, row: 1, needle: 1 }), /has 21 cells with/);
  assert.equal(translate("en", "{n} cells", { n: "1.001" }), "1.001 cells");
});
