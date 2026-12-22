/* Bước Cách dệt của Studio .DAT: luật khóa ô, tô, hoàn tác, gom mũi gửi lên máy chủ, bản tiếng Anh. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { datText } from "@/lib/i18n/dat";
import { EN } from "@/lib/i18n/en";
import {
  apply, decodeBed, fillCode, firstNeedle, getDraft, hasDraft, joinPatch, lockOf, paint, putDraft, rectCells, rowsText, stitchKey, toRuns, type Bed,
} from "@/lib/knit/datStitch";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const VI = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
// 4 hàng × 5 kim; hàng 0 khóa
const bed: Bed = { w: 5, h: 4, cells: Uint8Array.from([1, 1, 1, 1, 1, 0, 1, 2, 6, 0, 0, 1, 51, 1, 0, 0, 1, 1, 1, 0]) };
const locked: [number, number][] = [[0, 1]];

test("giải mã lưới, thiếu ô thì báo lỗi", () => {
  const cells = btoa(String.fromCharCode(...bed.cells));
  assert.deepEqual(decodeBed({ cells, width: 5, height: 4 }), bed);
  assert.throws(() => decodeBed({ cells, width: 5, height: 5 }));
});

test("ô khóa: hàng khởi đầu, mã chuyển mũi, mã 51 khi chưa cho phép", () => {
  assert.equal(lockOf(bed, locked, false, 1, 0), "row");
  assert.equal(lockOf(bed, locked, true, 1, 0), "row");
  assert.equal(lockOf(bed, locked, true, 3, 1), "code");
  assert.equal(lockOf(bed, locked, false, 2, 2), "structure");
  assert.equal(lockOf(bed, locked, true, 2, 2), null);
  assert.equal(lockOf(bed, locked, false, 1, 1), null);
});

test("tô cả lưới chỉ đổi ô được sửa, hoàn tác về đúng như cũ", () => {
  const { patch, skipped } = paint(bed, locked, false, rectCells([3, 4], [0, 0]), () => 2);
  assert.equal(skipped, 7, "5 ô hàng khóa, mã 6, mã 51; ô trống không tính");
  const next = apply(bed.cells, patch);
  assert.deepEqual([...next], [1, 1, 1, 1, 1, 0, 2, 2, 6, 0, 0, 2, 51, 2, 0, 0, 2, 2, 2, 0]);
  assert.deepEqual(apply(next, patch, true), bed.cells);
  assert.deepEqual(toRuns(bed.cells, next, 5), { runs: [[1, 1, 1, 2], [1, 2, 1, 2], [3, 2, 1, 2], [1, 3, 3, 2]], changed: 6 });
});

test("một nét qua cùng ô hai lần vẫn hoàn tác đúng", () => {
  const a = paint(bed, locked, false, [[1, 1]], () => 2).patch, mid = apply(bed.cells, a);
  const b = paint({ ...bed, cells: mid }, locked, false, [[1, 1]], () => 1).patch, all = joinPatch(a, b);
  assert.deepEqual(apply(bed.cells, all), bed.cells);
  assert.deepEqual(apply(bed.cells, all, true), bed.cells);
});

test("cách dệt bắt đầu từ kim dệt đầu tiên; hàng đếm từ dưới lên", () => {
  assert.equal(firstNeedle({ ...bed, cells: bed.cells.map((v, i) => (i < 5 ? 0 : v)) }), 1);
  assert.deepEqual([1, 2, 3, 4, 5].map((x) => fillCode("rib11", x, 1)), [1, 2, 1, 2, 1]);
  assert.deepEqual([1, 2, 3, 4, 5].map((x) => fillCode("rib22", x, 1)), [1, 1, 2, 2, 1]);
  assert.deepEqual([fillCode("front", 3, 1), fillCode("back", 3, 1)], [1, 2]);
  assert.deepEqual(rowsText([[0, 4], [6, 7], [8, 10], [12, 20]], 20), { text: "1–8, 11–12, 14", more: 1 });
});

test("phần sửa chưa lưu giữ theo mẫu, bản, mảnh", () => {
  const k = stitchKey("p", 1, 3), patch = { at: [1], prev: [1], next: [2] };
  putDraft(k, { cells: bed.cells, undo: [patch], redo: [], allow: false });
  assert.ok(getDraft(k) && hasDraft("p", 1) && !hasDraft("p", 0) && !hasDraft("p", 11));
  putDraft(k, { cells: bed.cells, undo: [], redo: [patch], allow: false });
  assert.ok(!hasDraft("p", 1), "hoàn tác hết thì không còn gì chưa lưu");
});

test("mọi lỗi và cảnh báo của dat_stitch.py có bản tiếng Anh", () => {
  const src = fs.readFileSync(path.join(ROOT, "backend/engine/dat_stitch.py"), "utf8");
  const where = "kim 12, hàng 34";
  const msgs = [...src.matchAll(/(?:raise DatStitchError|out\.append)\(\s*((?:f?"(?:[^"]*)"\s*)+)/g)].map((m) =>
    [...m[1].matchAll(/f?"([^"]*)"/g)].map((x) => x[1]).join("").replace(/\{_where\([^}]*\)\}/g, where).replace(/\{first\}/g, "Header khác file gốc").replace(/\{(?:new|\()[^}]*\}|\{sorted[^}]*\}|\{missing\}/g, "[7]").replace(/\{[^}]*\}/g, "12"));
  assert.ok(msgs.length >= 14, String(msgs.length));
  for (const s of msgs) assert.ok(!VI.test(datText(s, "en")), s + " -> " + datText(s, "en"));
  assert.equal(datText("Sửa 3 mũi ở mảnh 1", "en"), "3 stitches edited in piece 1");
});

test("mọi câu trên màn có bản tiếng Anh", () => {
  const src = fs.readFileSync(path.join(ROOT, "frontend/src/components/views/DatStitchPanel.tsx"), "utf8");
  for (const [, s] of src.matchAll(/\bt\("([^"]+)"/g)) assert.ok(s in EN, s);
});
