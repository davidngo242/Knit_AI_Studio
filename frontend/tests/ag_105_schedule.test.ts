import assert from "node:assert/strict";
import test from "node:test";
import { translate, type TFn } from "@/lib/i18n";
import { EN } from "@/lib/i18n/en";
import { changeText, rowChanges } from "@/lib/schedule";

const tVi: TFn = (vi, vars) => translate("vi", vi, vars);
const tEn: TFn = (vi, vars) => translate("en", vi, vars);

test("AG-105: straight piece has no change rows", () => {
  assert.deepEqual(rowChanges([[[0, 10]], [[0, 10]], [[0, 10]]]), []);
});

test("AG-105: edge increases and decreases are listed per row, counted from 1", () => {
  const rows = rowChanges([[[2, 8]], [[2, 8]], [[1, 9]], [[1, 9]], [[3, 8]]]);
  assert.deepEqual(rows, [
    { row: 3, needles: 8, delta: 2, left: 1, right: 1, neck: 0 },
    { row: 5, needles: 5, delta: -3, left: -2, right: -1, neck: 0 },
  ]);
  assert.equal(changeText(rows[0], tVi), "trái +1, phải +1");
  assert.equal(changeText(rows[1], tVi), "trái −2, phải −1");
  assert.equal(changeText(rows[1], tEn), "left −2, right −1");
});

test("AG-105: neck split counts as a middle change, last empty row as a bind-off", () => {
  const rows = rowChanges([[[0, 10]], [[0, 4], [6, 10]], [[0, 3], [7, 10]], []]);
  assert.deepEqual(rows.map((c) => [c.row, c.needles, c.left, c.right, c.neck]), [[2, 8, 0, 0, -2], [3, 6, 0, 0, -2], [4, 0, 0, 0, -6]]);
  assert.equal(changeText(rows[0], tVi), "giữa −2");
});

test("AG-105: schedule strings have EN entries", () => {
  for (const s of ["Lịch tăng giảm mũi", "Theo đoạn", "Từng hàng", "Thay đổi", "Hàng {r}: {n} kim", "Cần máy chủ KnitAI để tính lịch tăng giảm.",
    "Mảnh dệt thẳng, không hàng nào tăng giảm.", "Hàng đếm từ hàng dệt đầu tiên (mép dưới mảnh).",
    "Chỉ liệt kê hàng có số kim đổi, đếm từ hàng dệt đầu tiên. Số dương là tăng, số âm là giảm."]) assert.ok(EN[s], s);
});
