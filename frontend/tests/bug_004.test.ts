import assert from "node:assert/strict";
import test from "node:test";
import { EN } from "@/lib/i18n/en";
import { CODE_LIST } from "@/lib/knit/stitchCodes";
import { stitchSymbol } from "@/lib/knit/stitchSymbol";

test("BUG-004 AG-014: mã nhóm move (6, 7, 8 và các mã move khác) ra ký hiệu dịch mũi đúng hướng", () => {
  assert.equal(stitchSymbol(6), "move-left");
  assert.equal(stitchSymbol(7), "move-right");
  assert.equal(stitchSymbol(8), "move-left");

  const moveCodes = CODE_LIST.filter((c) => c.group === "move");
  assert.ok(moveCodes.length >= 3);
  for (const c of moveCodes) {
    const sym = stitchSymbol(c.code);
    const expected = /\bleft\b/i.test(c.en) ? "move-left" : "move-right";
    assert.equal(sym, expected, `mã ${c.code} (${c.en})`);
    assert.notEqual(sym, "cable");
    assert.notEqual(sym, "transfer");
  }
});

test("BUG-004 AG-014: mã nhóm transfer thuần (80, 90) ra ký hiệu riêng biệt", () => {
  assert.equal(stitchSymbol(80), "transfer");
  assert.equal(stitchSymbol(90), "transfer");
  assert.notEqual(stitchSymbol(80), stitchSymbol(6));
  assert.notEqual(stitchSymbol(80), stitchSymbol(7));
  assert.notEqual(stitchSymbol(80), stitchSymbol(20));
});

test("BUG-004 AG-015: mã 20 và 30 giữ nguyên ký hiệu vặn thừng (dấu chéo)", () => {
  assert.equal(stitchSymbol(20), "cable");
  assert.equal(stitchSymbol(30), "cable");
});

test("BUG-004: giữ nguyên ký hiệu cho nhóm mã cơ bản", () => {
  assert.equal(stitchSymbol(1), "knit-front");
  assert.equal(stitchSymbol(2), "knit-back");
  assert.equal(stitchSymbol(3), "knit-both");
  assert.equal(stitchSymbol(16), "miss");
  assert.equal(stitchSymbol(11), "tuck");
  assert.equal(stitchSymbol(12), "tuck");
  assert.equal(stitchSymbol(0), null);
});

test("BUG-004: mã chưa gán và mã ngoài phạm vi trả về null", () => {
  for (const code of [-1, 4, 5, 10, 14, 15, 99, 101, 102, 150, 200, 255]) {
    assert.equal(stitchSymbol(code), null, `mã ${code} phải trả null`);
  }
});

test("BUG-004: chuỗi chú giải ký hiệu lớp mũi đã có bản dịch tiếng Anh", () => {
  const key =
    "Ký hiệu lớp mũi: V dệt phải · — dệt trái · · bỏ mũi · U bắt sợi · ←/→ dịch mũi · ◇ chuyển mũi thuần · × vặn thừng (tạm 20/30)";
  assert.equal(typeof EN[key], "string");
  assert.ok(EN[key].length > 0);
});
