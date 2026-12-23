/* AG-106: nhảy size mẫu vẽ theo số đo — mỗi size một bản dệt trong cùng hồ sơ, không đụng size đang mở. */
import assert from "node:assert/strict";
import test from "node:test";
import type { ShapePieceOut } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { gradeDoc } from "@/lib/knit/grade";
import { productOf } from "@/lib/knit/kit";
import { blankProject, kitParts, kitShape } from "@/lib/knit/pieceShape";
import { programOfDoc } from "@/lib/knit/program";
import type { Doc } from "@/lib/knit/types";

const out = (W: number, H: number): ShapePieceOut => ({
  piece: "body_front", label: "Thân trước", cast_on: W, total_rows: H, widest: W, stitches_total: W * H, final_needles: 0, sections: [], messages: [],
  hem_rows: 2, neck_line: [], text: "", profile: Array.from({ length: H }, () => [[0, W]]),
});

test("Mỗi size ra một bản dệt cùng mã mảnh, khác khổ; mẫu đang mở giữ nguyên; mũi bị bỏ được đếm", () => {
  const G = FALLBACK_GAUGES["7G"], shape = kitShape(kitParts(null, productOf("round"), "7G"), "front");
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib: "hem", pal: ["#ffffff", "#b3262e"], out: out(20, 20), shape, origin: "" });
  const doc: Doc = { P, set: { colors: 2, clean: 0, fl: 4, ratio: 70 }, edits: [[6, 0, 1]], sedits: [], yarn: [], serverId: null, status: "Nháp", tags: [] };
  const was = JSON.stringify(doc);
  const made = gradeDoc(doc, G, [{ size: 0, out: out(14, 16) }, { size: 2, out: out(26, 24) }]);
  assert.deepEqual(made.map((m) => [m.name, m.doc.P.W, m.doc.P.H, m.dropped]), [["S", 14, 16, 1], ["L", 26, 24, 0]]);
  const pieces = made.map((m) => programOfDoc(m.doc, G).pieces[0]);
  assert.deepEqual(pieces.map((p) => [p.id, p.size, p.grid[0].length, p.grid.length]), [["p1", "S", 14, 16], ["p1", "L", 26, 24]]);
  assert.equal(JSON.stringify(doc), was);
});
