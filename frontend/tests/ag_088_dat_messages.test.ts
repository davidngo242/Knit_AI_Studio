import assert from "node:assert/strict";
import test from "node:test";
import { datText } from "@/lib/i18n/dat";

// AG-088: lỗi và cảnh báo /api/dat/* có số ở giữa câu, dịch theo mẫu và giữ nguyên số.
test("dat messages translate to English with numbers kept", () => {
  assert.equal(datText("File rỗng", "en"), "The file is empty");
  assert.equal(datText("Chữ tối đa 40 ký tự", "en"), "Text can be at most 40 characters");
  assert.equal(datText("Ký tự chưa hỗ trợ: ✓", "en"), "Unsupported character: ✓");
  assert.equal(datText("Không có mảnh số 3 (bản vẽ có mảnh 1 đến 2)", "en"), "There is no piece 3 (the drawing has pieces 1 to 2)");
  assert.equal(
    datText("Chỉ 35% số ô của nét chữ khác nền (nền gân hoặc kẻ), chữ khó đọc. Có thể bật làm nền phẳng quanh chữ hoặc tăng cỡ nét", "en"),
    "Only 35% of the letter cells differ from the background (rib or stripes), so the text is hard to read. Turn on the flat background around the text or increase the stroke size",
  );
  assert.equal(datText("Các hàng của chữ dùng nhiều độ chặt (R6): [3, 4]", "en"), "The text rows use several tension values (R6): [3, 4]");
});

test("dat messages stay as the API sent them in Vietnamese or when unknown", () => {
  assert.equal(datText("File rỗng", "vi"), "File rỗng");
  assert.equal(datText("Câu mới chưa có mẫu", "en"), "Câu mới chưa có mẫu");
});
