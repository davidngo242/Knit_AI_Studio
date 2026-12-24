import assert from "node:assert/strict";
import test from "node:test";
import type { CheckedProgramPiece, DatCheckFinding } from "@/lib/api";
import type { Fabric, PartKey } from "@/lib/garment/fabric";
import { causesOf, mergeParts, tally } from "@/lib/garment/verdict";
import { tvi } from "@/lib/i18n";
import { signsOf, toSign, yellowCauses } from "@/lib/knit/sign";

const FAST = "Giảm kim cách nhau dưới 4 hàng, mép dễ bị rút ngắn: 34 chỗ trên 17 hàng, ở hàng 181, kim 8";
const f = (check: string, message: string, key: string, level: DatCheckFinding["level"] = "warning"): DatCheckFinding => ({ level, check, message, piece: null, key });
const part = (key: PartKey, stray?: number) => ({ key, found: [], stray, doc: { P: { H: 200 } } }) as unknown as Fabric;
const piece = (id: string, findings: DatCheckFinding[]): CheckedProgramPiece => ({ id, piece: id, findings, signed: null, carriers: [] });
const parts = [part("front"), part("back"), part("sleeve"), part("collar")];
const out = [
  piece("front", [f("narrow_fast", FAST, "a"), f("gap", "Khe", "b")]), piece("back", [f("narrow_fast", FAST, "c")]),
  piece("sleeve_l", [f("narrow_fast", FAST, "d")]), piece("sleeve_r", [f("narrow_fast", FAST, "e")]), piece("collar", []),
];

test("Áo 3D: mục chỉ máy chủ thấy có trong tab Cách dệt, cùng nguyên nhân gộp một dòng", () => {
  assert.deepEqual(tally(parts), { bad: 0, look: 0 });
  const got = mergeParts(parts, out, tvi, "vi"), all = causesOf(got);
  assert.deepEqual(all.map((c) => [c.rule, c.at.map((x) => x.key)]), [["narrow_fast", ["front", "back", "sleeve"]], ["gap", ["front"]]]);
  assert.deepEqual(all[0].at[0].f.at, [[19, 7]]); // hàng 181 từ dưới lên, kim 8
  assert.equal(tally(got).look, yellowCauses(out.map((p) => ({ name: p.id, findings: p.findings }))).length); // bằng số dòng phải ký lúc xuất
});

test("Lỗi Đỏ của máy chủ và mũi sửa tay bị bỏ vẫn tính đủ", () => {
  const got = mergeParts([part("front", 3)], [piece("front", [f("export", "Lớp mũi có mã điều khiển 101", "", "error")])], tvi, "vi");
  assert.deepEqual(tally(got), { bad: 1, look: 1 });
});

test("Ký một lần: mỗi mảnh vẫn nhận đủ khóa của riêng nó", () => {
  const signs = signsOf(toSign(out), { name: "Lam", reason: "ok" });
  assert.deepEqual(Object.fromEntries(Object.entries(signs).map(([k, v]) => [k, v.keys])), { front: ["a", "b"], back: ["c"], sleeve_l: ["d"], sleeve_r: ["e"] });
});

test("Một bản vẽ không có tên mảnh: hai câu khác nhau của cùng một luật giữ hai dòng", () => {
  assert.equal(yellowCauses([{ findings: [f("codes", "x", "1"), f("codes", "y", "2")] }]).length, 2);
});
