/* Bước Kiểm tra: 300 mũi cùng một lỗi gom thành vài vùng; bảng mã mũi chỉ hiện ở bước sửa được mũi. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import type { Issue } from "@/lib/knit/checks";
import { regionsOf, spotsOf, type Spot } from "@/lib/knit/spots";
import type { GridResult, Project } from "@/lib/knit/types";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const studio = fs.readFileSync(path.join(SRC, "components/views/StudioView.tsx"), "utf8");
const P = { W: 100, H: 50 } as Project, g = { list: [[3, 10, 30]], adj: [[4, 7]] } as unknown as GridResult;

test("chỗ sát nhau thành một vùng, xa nhau thành vùng riêng, không mất chỗ nào", () => {
  const spots: Spot[] = [];
  for (const r of [0, 1]) for (let c = 0; c < 20; c += 2) spots.push([r, c, c], [r, c + 60, c + 60]);
  const out = regionsOf(spots);
  assert.deepEqual(out, [{ r0: 0, c0: 0, r1: 1, c1: 18, n: 20 }, { r0: 0, c0: 60, r1: 1, c1: 78, n: 20 }]);
  assert.deepEqual(regionsOf([]), []);
});

test("đoạn sợi dài tính là một chỗ dù trải qua nhiều kim", () => {
  assert.deepEqual(regionsOf([[5, 2, 40]]), [{ r0: 5, c0: 2, r1: 5, c1: 40, n: 1 }]);
});

test("mỗi mục lấy đúng chỗ của nó; mục máy chủ lấy theo hàng, kim; mục đạt không có chỗ", () => {
  const it = (x: Partial<Issue>): Issue => ({ l: "warn", t: "x", d: "", ...x });
  assert.deepEqual(spotsOf(it({ rule: "float" }), g, P), [[3, 10, 30]]);
  assert.deepEqual(spotsOf(it({ rule: "tuck_adjacent" }), g, P), [[4, 7, 8]]);
  assert.deepEqual(spotsOf(it({ rule: "float_front", at: [[1, 2]] }), g, P), [[1, 2, 2]]);
  assert.deepEqual(spotsOf(it({ check: "gap", params: { row: 50, needle: 1 } }), g, P), [[0, 0, 0]]);
  assert.deepEqual(spotsOf(it({ check: "gap", params: { row: 51, needle: 1 } }), g, P), []);
  assert.deepEqual(spotsOf(it({ l: "ok", rule: "float" }), g, P), []);
});

test("bảng mã mũi chỉ hiện khi bước đang đứng có bút", () => {
  assert.ok(studio.includes('const editStitch = mode === "expert" && stepTools(sstep).includes("pen");'));
  assert.ok(studio.includes("{editStitch ? <CodePalette"));
  assert.equal(studio.split("<CodePalette").length, 2, "chỉ một chỗ gọi bảng mã");
});
