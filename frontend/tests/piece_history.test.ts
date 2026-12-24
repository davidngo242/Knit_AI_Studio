import assert from "node:assert/strict";
import test from "node:test";
import type { ProjectSummary } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { deserialize, serialize } from "@/lib/knit/engine";
import { kitTags, shelve } from "@/lib/knit/kitSet";
import { historyShelf } from "@/lib/knit/pieceHistory";
import { productOf } from "@/lib/knit/kit";
import { blankProject, kitParts, kitShape } from "@/lib/knit/pieceShape";
import type { Doc } from "@/lib/knit/types";

const out = { piece: "", label: "", cast_on: 8, total_rows: 6, widest: 8, stitches_total: 48, final_needles: 0, sections: [], messages: [], hem_rows: 0, neck_line: [], text: "", profile: Array.from({ length: 6 }, () => [[0, 8]] as [number, number][]) };
const doc = (): Doc => ({
  P: blankProject({ name: "Áo · Thân", customer: "", gauge: FALLBACK_GAUGES["7G"], piece: "front", rib: "hem", pal: ["#ffffff", "#000000"], out, shape: kitShape(kitParts(null, productOf("cardigan"), "7G"), "front"), origin: "" }),
  set: { colors: 2, clean: 0, fl: 4, ratio: 70 }, edits: [[1, 1, 1]], sedits: [], yarn: [], serverId: "a", status: "Nháp", tags: [],
});

test("Lịch sử mảnh: bản lưu rồi mở lại vẫn dùng tiếp được, bản đã khác thì bỏ", () => {
  const shelf = historyShelf<string, string>(), was = doc();
  shelf.put("k:front:0", 3, was, ["e"], []);
  const reopened = { ...was, ...deserialize(JSON.parse(JSON.stringify(serialize(was)))) };
  assert.deepEqual(shelf.take("k:front:0", reopened)?.hist, ["e"]);
  assert.equal(shelf.take("k:back:0", reopened), null);
  assert.equal(shelf.take("k:front:0", { ...reopened, edits: [...reopened.edits, [2, 2, 1]] }), null);
});

test("Thư viện gom các mảnh cùng áo, giữ nguyên mẫu thường và mọi bản đã lưu", () => {
  const row = (id: string, kit?: string, part = "front") => ({ id, name: id, tags: kit ? kitTags([], { kit, part, size: 0 }) : ["Noel"] }) as ProjectSummary;
  const got = shelve([row("s", "aa", "sleeve"), row("x"), row("f", "aa"), row("lone", "bb"), row("f2", "aa")]);
  assert.deepEqual(got.map((s) => [s.kit, s.rows.map((r) => r.id)]), [["aa", ["f", "f2", "s"]], [null, ["x"]], [null, ["lone"]]]);
});
