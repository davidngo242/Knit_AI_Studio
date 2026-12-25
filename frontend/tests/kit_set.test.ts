import assert from "node:assert/strict";
import test from "node:test";
import type { ProjectSummary, ShapePieceOut } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { computeGrid } from "@/lib/knit/engine";
import { freshKit, productOf } from "@/lib/knit/kit";
import { isKitTag, kitOf, kitTags, newKitId, newPiece, noKit, savedParts } from "@/lib/knit/kitSet";
import { fromBlock } from "@/lib/knit/motif";
import { blankProject, kitParts, kitShape } from "@/lib/knit/pieceShape";

const out = (W: number, H: number): ShapePieceOut => ({
  piece: "", label: "", cast_on: W, total_rows: H, widest: W, stitches_total: W * H, final_needles: 0, sections: [], messages: [],
  hem_rows: 6, neck_line: [], text: "", profile: Array.from({ length: H }, () => [[0, W]]),
});
const G7 = FALLBACK_GAUGES["7G"], set = { colors: 3, clean: 0, fl: 4, ratio: 70 };
const parts = kitParts({ ...freshKit("cardigan"), apart: true }, productOf("cardigan"), "7G"), part = (id: string) => parts.find((p) => p.id === id)!;
/** Thân trước cardigan 40 × 60: chấm lặp 10 kim × 12 hàng, bo gấu xanh. */
const at = (r: number, c: number, H: number) => (r >= H - 6 ? 2 : r % 12 < 3 && (((c % 10) + 10) % 10) < 3 ? 1 : 0);
function front(dots: boolean) {
  const P = blankProject({ name: "Áo · Thân trước", customer: "K", gauge: G7, piece: "front", rib: "hem", pal: ["#ffffff", "#000000", "#00aa00"], out: out(40, 60), shape: kitShape(parts, "front"), origin: "" });
  P.base = P.base.map((row, r) => row.map((_, c) => (dots ? at(r, c, 60) : r >= 54 ? 2 : 0)));
  return P;
}

test("Nhãn áo: đọc lại đúng mảnh và size, đứng đầu danh sách, thay nhãn cũ chứ không thêm", () => {
  const ref = { kit: newKitId(), part: "sleeve", size: 2 }, tags = kitTags(["Áo cardigan", "Noel"], ref);
  assert.deepEqual(kitOf(tags), ref);
  assert.ok(isKitTag(tags[0]));
  assert.deepEqual(kitTags(tags, { ...ref, part: "back" }).length, 3);
  assert.deepEqual(noKit(tags), ["Áo cardigan", "Noel"]);
  assert.equal(kitOf(["Áo cardigan"]), null); // mẫu cũ
});

test("Mảnh đã lưu: đúng áo, đúng size, trùng mảnh thì lấy bản mới nhất", () => {
  const row = (id: string, kit: string, p: string, size: number) => ({ id, tags: kitTags([], { kit, part: p, size }) }) as ProjectSummary;
  const got = savedParts([row("1", "aa", "back", 1), row("2", "aa", "back", 1), row("3", "aa", "sleeve", 2), row("4", "bb", "cuff", 1)], "aa", 1);
  assert.deepEqual([...got].map(([k, v]) => [k, v.id]), [["back", "1"]]);
});

test("Thân sau mở từ thân trước: hoa văn lặp nối tiếp hết khổ, bo gấu giữ màu, giữ bộ mảnh", () => {
  const { P, edits, sedits } = newPiece({ P: front(true), set, sedits: [], k: 3 }, part("back"), out(80, 60), G7, "Áo · Thân sau");
  assert.deepEqual([P.W, P.piece, P.name, P.customer, P.shape!.part, P.shape!.parts.length], [80, "back", "Áo · Thân sau", "K", "back", 7]);
  for (let r = 0; r < 60; r++) if (r < 45 || r >= 54) for (let c = 0; c < 80; c++) assert.equal(P.base[r][c], at(r, c - 20, 60), `${r},${c}`);
  assert.deepEqual([edits, sedits], [[], []]);
});

test("Hình bị cắt dở ở mép thân trước không lặp lại trên thân sau", () => {
  const P = front(true);
  for (let r = 0; r < 54; r++) for (let c = 0; c < 4; c++) P.base[r][c] = 0; // thiếu cột chấm sát mép trái, như hình vẽ bắt đầu lệch
  P.base[53] = P.base[53].map((_, c) => (c % 6 < 2 ? 1 : 0)); // viền chấm sát trên bo
  const made = newPiece({ P, set, sedits: [], k: 3 }, part("back"), out(80, 60), G7, "").P;
  for (let r = 0; r < 45; r++) for (let c = 0; c < 80; c++) assert.equal(made.base[r][c], at(r, c - 20, 60), `${r},${c}`);
  for (let c = 0; c < 80; c++) assert.equal(made.base[53][c], (((c - 20) % 6) + 6) % 6 < 2 ? 1 : 0, `viền ${c}`);
});

test("Hình đặt một chỗ không chép sang mảnh khác; hoa văn rải kín thì theo sang và vẫn chỉnh được", () => {
  const P = front(false), logo = fromBlock({ name: "logo", cells: [[1, 1], [1, 1]] }, 3, { r: 10, c: 10 });
  P.motifs = [logo, { ...logo, id: "f", rep: "fill", gx: 4, gy: 4 }];
  P.base[20][5] = 1; // một chấm vẽ sẵn trên nền, không lặp
  const made = newPiece({ P, set, sedits: [], k: 3 }, part("sleeve"), out(30, 50), G7, "Tay");
  assert.deepEqual(made.P.motifs!.map((m) => m.id), ["f"]);
  assert.deepEqual([...new Set(made.P.base.slice(0, 44).flat())], [0]);
  assert.ok(computeGrid(made.P, set, [], []).m.slice(0, 44).flat().includes(1));
});

test("Bo tay 12G mở từ thân 7G: mảnh trơn đúng cỡ kim của bo; mở thân từ bo cũng trơn", () => {
  const G12 = FALLBACK_GAUGES["12G"], cuff = newPiece({ P: front(true), set, sedits: [], k: 3 }, part("cuff"), out(50, 40), G12, "Bo tay");
  assert.deepEqual([cuff.P.gauge, cuff.set.fl, cuff.P.rib], ["12G", G12.fl, "full"]);
  assert.deepEqual([...new Set(cuff.P.base.flat())], [0]);
  const back = newPiece({ P: cuff.P, set: cuff.set, sedits: [], k: 3 }, part("back"), out(80, 60), G7, "Thân sau");
  assert.deepEqual([back.P.gauge, [...new Set(back.P.base.flat())]], ["7G", [0]]);
});

test("Mảnh nguồn đã tự chèn mũi bắt sợi thì mảnh mở ra cũng hết sợi dài", () => {
  const P = front(true), src = { P, set: { ...set, fl: 3 }, k: 3 };
  assert.ok(computeGrid(newPiece({ ...src, sedits: [] }, part("back"), out(80, 60), G7, "").P, src.set, [], []).list.length > 0);
  const made = newPiece({ ...src, sedits: [[5, 5, 11]] }, part("back"), out(80, 60), G7, "");
  assert.equal(computeGrid(made.P, made.set, [], made.sedits).list.length, 0);
});
