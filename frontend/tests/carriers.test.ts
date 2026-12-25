/* Cột Cò ở Studio: hiện mọi cò chạy ở hàng, số lấy từ máy chủ; và hai thân của bộ mẫu ráp khớp vai ở mọi size. */
import assert from "node:assert/strict";
import test from "node:test";
import { carrierKey, rowColors } from "@/lib/knit/carriers";
import { PRODUCTS } from "@/lib/knit/constants";
import { kitParts } from "@/lib/knit/pieceShape";
import type { Doc } from "@/lib/knit/types";

test("Mỗi hàng liệt kê đủ các màu có mũi dệt, bỏ ô ngoài hình, ô bỏ mũi và mã chuyển mũi", () => {
  const g = { m: [[-1, 2, 0, 0, 1], [0, 0, 0, 0, 0], [1, 1, 0, 0, 0]], S: [[0, 1, 11, 1, 16], [1, 2, 1, 2, 1], [80, 90, 1, 1, 99]] };
  assert.deepEqual([0, 1, 2].map((r) => rowColors(g, r)), [[0, 2], [0], [0]]);
});

test("Vẽ thêm mũi không hỏi lại máy chủ; đổi màu nền, thêm màu hay lưu bản mới thì hỏi lại", () => {
  const doc = { P: { pal: ["#111111", "#eeeeee", "#ff0000"] }, yarn: [], serverId: "a", rev: 1, carriers: "table" } as unknown as Doc;
  const at = (m: number[][], d = doc) => carrierKey(d, { m, k: 3 }), was = at([[0, 0, 0, 0, 1]]);
  assert.equal(at([[0, 0, 0, 1, 1]]), was);
  assert.notEqual(at([[0, 1, 1, 1, 1]]), was);
  assert.notEqual(at([[0, 0, 0, 2, 1]]), was);
  assert.notEqual(at([[0, 0, 0, 0, 1]], { ...doc, rev: 2 }), was);
  assert.notEqual(at([[0, 0, 0, 0, 1]], { ...doc, carriers: "old" }), was);
});

test("Số đo gợi ý: thân trước và thân sau cùng rộng vai ở mọi size, kể cả thân mở giữa", () => {
  for (const prod of PRODUCTS) for (const g of ["7G", "12G"] as const) {
    const parts = kitParts(null, prod, g), of = (id: string) => parts.find((p) => p.id === id)?.reqs, f = of("front"), b = of("back");
    if (f && b) assert.deepEqual(f.map((r) => r.measurements!.shoulder_width), b.map((r) => r.measurements!.shoulder_width), prod.id);
    if (f && b) assert.equal(new Set(f.map((r, i) => r.measurements!.chest_width - b[i].measurements!.chest_width)).size, 1, `${prod.id}: hai thân nhảy size lệch nhau`);
  }
});
