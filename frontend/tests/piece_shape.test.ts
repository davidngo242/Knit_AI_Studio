import assert from "node:assert/strict";
import test from "node:test";
import type { ShapePieceOut, ShapeReq } from "@/lib/api";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { autoTuck, computeGrid } from "@/lib/knit/engine";
import { freshKit, productOf } from "@/lib/knit/kit";
import { fromBlock } from "@/lib/knit/motif";
import { blankProject, editReq, kitParts, kitShape, maskOf, noDensity, refit, shapeReq } from "@/lib/knit/pieceShape";

const out = (W: number, H: number, cut: number): ShapePieceOut => ({
  piece: "body_front", label: "Thân trước", cast_on: W, total_rows: H, widest: W, stitches_total: W * H - 2 * cut, final_needles: 0, sections: [], messages: [],
  hem_rows: 2, neck_line: [[H - 1, 4, W - 4]], text: "", profile: Array.from({ length: H }, (_, r) => (r === H - 1 ? [[cut, W - cut]] : [[0, W]])),
});

test("Bộ mảnh ra việc tính hình: kiểu cổ, thân sau theo thân trước, tay trừ mũ, bo theo cỡ kim riêng", () => {
  const v = productOf("vneck"), kit = { ...freshKit("vneck"), ov: { "front.ah.1": 25 } };
  const by = Object.fromEntries(kitParts(kit, v, "7G").map((p) => [p.id, p]));
  assert.equal(by.front.reqs[1].neck, "v");
  assert.equal(by.back.reqs[1].measurements!.armhole_depth, 25);
  assert.equal(by.back.reqs[2].measurements!.armhole_depth, 26); // nhảy size theo gia số
  const s = by.sleeve.reqs[1].measurements!;
  assert.equal(s.sleeve_length + s.cap_height, 50);
  assert.deepEqual([by.neck.reqs[1].kind, by.neck.reqs[1].preset_id, by.neck.reqs[1].width_cm], ["band", "12G", 40]);
  const c = productOf("cardigan"), f = shapeReq(null, c, c.parts[0], "7G", 1);
  assert.ok(f.half && f.measurements!.chest_width === 52);
});

test("Hình từ máy chủ lật đúng chiều: hàng dệt cuối nằm trên cùng màn hình", () => {
  const m = maskOf(out(10, 6, 3));
  assert.deepEqual(m[0], [false, false, false, true, true, true, true, false, false, false]);
  assert.ok(m[5].every(Boolean));
});

test("Đổi size: hoa văn giữ chỗ so với tâm và mép trên, bo gấu theo hình mới", () => {
  const G = FALLBACK_GAUGES["7G"], round = productOf("round"), shape = kitShape(kitParts(null, round, "7G"), "front");
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib: "hem", pal: ["#ffffff", "#b3262e"], out: out(20, 20, 3), shape, origin: "" });
  P.motifs = [fromBlock({ name: "t", cells: [[1, 1], [1, 1]] }, 2, { r: 5, c: 9 })];
  const set = { colors: 2, clean: 0, fl: 4, ratio: 70 };
  const R = refit(P, set, [[6, 0, 1]], [[6, 0, 2]], out(26, 24, 3), G, { ...shape, size: 2 });
  assert.deepEqual([R.P.W, R.P.H, R.P.motifs![0].r, R.P.motifs![0].c], [26, 24, 5, 12]);
  assert.deepEqual([R.edits[0], R.sedits[0]], [[6, 3, 1], [6, 3, 2]]);
  assert.deepEqual(R.P.shape!.neck, [[0, 4, 22]]);
  const m = computeGrid(R.P, set, [], []).m;
  assert.equal(m[5][12], 1);
  assert.equal(m[0][0], -1);
  // về size nhỏ lại đúng như ban đầu
  assert.deepEqual(refit(R.P, set, R.edits, R.sedits, out(20, 20, 3), G, shape).P.motifs, P.motifs);
});

test("Đổi size nhỏ hơn: đếm đúng số mũi sửa tay bị bỏ, mỗi ô một lần, mũi bắt sợi máy chèn không tính", () => {
  const G = FALLBACK_GAUGES["7G"], shape = kitShape(kitParts(null, productOf("round"), "7G"), "front"), set = { colors: 2, clean: 0, fl: 4, ratio: 70 };
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib: "hem", pal: ["#ffffff", "#b3262e"], out: out(26, 20, 3), shape, origin: "" });
  // ô màu ở kim 0, 1 và 12; mũi tay ở kim 0 (trùng ô màu), 25; mũi bắt sợi máy chèn ở kim 24, đặt tay ở kim 23
  const R = refit(P, set, [[6, 0, 1], [6, 1, 1], [6, 0, 0], [6, 12, 1]], [[6, 0, 2], [7, 25, 2], [7, 24, 11], [7, 23, 11, 1]], out(20, 20, 3), G, { ...shape, size: 0 });
  assert.equal(R.dropped, 4);
  assert.deepEqual([R.edits, R.sedits], [[[6, 9, 1]], []]);
  const same = refit(P, set, [[6, 0, 1]], [[7, 23, 11, 1]], out(26, 20, 3), G, shape);
  assert.deepEqual([same.dropped, same.sedits], [0, [[7, 23, 11, 1]]]);
});

test("Sửa số đo thân trước: số đo chung sang thân sau cùng size, sâu cổ và tay giữ nguyên", () => {
  const parts = kitParts(null, productOf("round"), "7G");
  const front = parts.find((p) => p.id === "front")!, req = front.reqs[1];
  const next = editReq(parts, "front", 1, { ...req, measurements: { ...req.measurements, chest_width: 56, neck_depth_front: 11 } });
  const of = (l: typeof parts, id: string) => l.find((p) => p.id === id)!.reqs;
  assert.equal(of(next, "back")[1].measurements!.chest_width, 56);
  assert.equal(of(next, "back")[1].measurements!.neck_depth_front, of(parts, "back")[1].measurements!.neck_depth_front);
  assert.deepEqual(of(next, "back")[2], of(parts, "back")[2]);
  assert.deepEqual(of(next, "sleeve"), of(parts, "sleeve"));
});

test("Tính lại theo hồ sơ máy: bỏ mật độ đo riêng ở mọi mảnh, mọi size, số đo giữ nguyên", () => {
  const plain = kitParts(null, productOf("round"), "12G"), density = { wales: 80, courses: 114 };
  const own = plain.map((p) => ({ ...p, reqs: p.reqs.map((r) => ({ ...r, density })) }));
  assert.equal(JSON.stringify(noDensity(own)), JSON.stringify(plain));
  assert.ok(own.every((p) => p.reqs.every((r) => r.density === density))); // không sửa bản đang mở, để hoàn tác được
});

test("Đổi sang size to: hoa văn nền lặp đều được nối tiếp, bo gấu màu riêng bám mép dưới", () => {
  const G = FALLBACK_GAUGES["7G"], shape = kitShape(kitParts(null, productOf("round"), "7G"), "front");
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib: "hem", pal: ["#ffffff", "#000000", "#00aa00"], out: out(40, 48, 0), shape, origin: "" });
  const at = (r: number, c: number, H: number) => (r >= H - 6 ? 2 : r % 12 < 3 && (((c % 10) + 10) % 10) < 3 ? 1 : 0);
  P.base = P.base.map((row, r) => row.map((_, c) => at(r, c, 48)));
  const R = refit(P, { colors: 3, clean: 0, fl: 4, ratio: 70 }, [[46, 0, 1]], [], out(48, 58, 0), G, shape);
  assert.deepEqual(R.edits, [[56, 4, 1]]);
  for (let r = 0; r < 58; r++) if (r < 40 || r >= 52) for (let c = 0; c < 48; c++) assert.equal(R.P.base[r][c], at(r, c - 4, 58), `${r},${c}`);
});

/** Thân có hoa văn lặp thưa phủ cả hàng bo, đã bấm Tự chèn: không còn sợi dài nào. */
function tucked(rib: "hem" | "edge" = "hem") {
  const G = FALLBACK_GAUGES["7G"], shape = kitShape(kitParts(null, productOf("round"), "7G"), "front"), set = { colors: 2, clean: 0, fl: 4, ratio: 70 };
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib, pal: ["#ffffff", "#b3262e"], out: out(60, 48, 3), shape, origin: "" });
  P.base = P.base.map((row, r) => row.map((_, c) => ((r + 2) % 12 < 3 && c % 20 < 3 ? 1 : 0)));
  const sedits = autoTuck(P, set, [], []);
  assert.ok(sedits.length && !computeGrid(P, set, [], sedits).list.length);
  return { G, shape, set, P, sedits };
}

test("Đổi size: mẫu đã tự chèn mũi bắt sợi thì size mới cũng không còn sợi dài, đúng giường", () => {
  for (const rib of ["hem", "edge"] as const) {
    const { G, shape, set, P, sedits } = tucked(rib);
    for (const [w, h] of [[82, 58], [74, 48], [50, 40]]) {  // 82, 50: dời lẻ kim, hàng bo 1×1 đổi giường
      const R = refit(P, set, [], sedits, out(w, h, 3), G, { ...shape, size: 2 }), g = computeGrid(R.P, set, [], R.sedits);
      assert.deepEqual([g.list.length, g.bed.length, g.adj.length], [0, 0, 0], `${rib} ${w}×${h}`);
    }
  }
});

test("Đổi size: mũi bắt sợi đặt tay giữ nguyên; mẫu chưa tự chèn thì không tự thêm; hình không đổi thì mũi không đổi", () => {
  const { G, shape, set, P, sedits } = tucked(), hand: [number, number, number, 1] = [5, 30, 11, 1];
  const R = refit(P, set, [], [hand, ...sedits], out(80, 48, 3), G, shape);
  assert.deepEqual(R.sedits.filter((e) => e[3]), [[5, 40, 11, 1]]);
  assert.equal(R.dropped, 0);
  assert.deepEqual(refit(P, set, [], [hand], out(80, 48, 3), G, shape).sedits, [[5, 40, 11, 1]]);
  assert.deepEqual(refit(P, set, [], sedits, out(60, 48, 3), G, shape).sedits, sedits);
  // kiểu mặt sau bag không đếm sợi dài: giữ mũi đã chèn, chỉ dời theo hình
  assert.equal(refit(P, { ...set, back: "bag" }, [], sedits, out(80, 48, 3), G, shape).sedits.length, sedits.length);
});

/** Thân có bo gấu 10 hàng. */
const body = (W: number, H: number): ShapePieceOut => ({ ...out(W, H, 0), hem_rows: 10 });
/** Cách dệt bo của một hàng: mã từng kim trong mảnh. */
const codesAt = (S: number[][], r: number) => S[r].filter((v) => v > 0).join("");

test("Đổi size: bo gấu sửa tay (vd bo 2×2) đi theo mép dưới, không leo lên thân, không lẫn bo 1×1", () => {
  const G = FALLBACK_GAUGES["12G"], shape = kitShape(kitParts(null, productOf("round"), "12G"), "front"), set = { colors: 2, clean: 0, fl: 6, ratio: 70 };
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib: "hem", pal: ["#ffffff", "#b3262e"], out: body(40, 60), shape, origin: "" });
  const edits: [number, number, number][] = [], sedits: [number, number, number][] = [];
  for (let r = 50; r < 60; r++) for (let c = 0; c < 40; c++) { sedits.push([r, c, c % 4 < 2 ? 1 : 2]); if (r === 55) edits.push([r, c, 1]); }
  for (const [w, h] of [[48, 70], [40, 60], [32, 52]]) {
    const R = refit(P, set, edits, sedits, body(w, h), G, { ...shape, size: 2 }), g = computeGrid(R.P, set, R.edits, R.sedits), at = (w - 40) / 2;
    for (let r = h - 10; r < h; r++) assert.equal(g.S[r].slice(Math.max(0, at), Math.min(w, at + 40)).join(""), g.S[h - 1].slice(Math.max(0, at), Math.min(w, at + 40)).join(""), `${w}×${h} hàng ${r}`);
    assert.match(codesAt(g.S, h - 1), /1122112211/);
    assert.ok(g.S.slice(0, h - 10).every((row) => row.every((v) => v !== 2)), `${w}×${h}: thân phải trơn`);
    assert.deepEqual(g.m.flatMap((row, r) => (row.includes(1) ? [r] : [])), [h - 5], "sọc vẽ tay ở bo đi cùng bo");
  }
});

test("Mảnh ngắn lại: mũi sửa tay sát trên bo bị bỏ và được đếm, không rơi vào bo", () => {
  const G = FALLBACK_GAUGES["12G"], shape = kitShape(kitParts(null, productOf("round"), "12G"), "front"), set = { colors: 2, clean: 0, fl: 6, ratio: 70 };
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "body", rib: "hem", pal: ["#ffffff", "#b3262e"], out: body(40, 60), shape, origin: "" });
  const R = refit(P, set, [], [[45, 20, 3], [20, 20, 3]], body(40, 52), G, { ...shape, size: 0 });
  assert.deepEqual([R.dropped, R.sedits], [1, [[20, 20, 3]]]);
});

test("Bo cổ rời (bo 1×1 cả mảnh) đổi size vẫn là bo 1×1 cả mảnh", () => {
  const G = FALLBACK_GAUGES["12G"], set = { colors: 1, clean: 0, fl: 6, ratio: 70 };
  const band = (w: number): ShapeReq => ({ id: "collar", kind: "band", preset_id: "12G", width_cm: w, height_cm: 5 });
  const shape = { part: "collar", size: 0, sizes: ["S", "M"], parts: [{ id: "collar", n: "Bo cổ", piece: "polo" as const, gauge: "12G" as const, reqs: [band(40), band(44)] }] };
  const P = blankProject({ name: "a", customer: "", gauge: G, piece: "polo", rib: "hem", pal: ["#ffffff"], out: out(40, 12, 0), shape, origin: "" });
  for (const ribN of [12, 11]) { // 11: đã chèn thêm một hàng ở Studio bản trước
    P.ribN = ribN;
    const R = refit(P, set, [], [], out(46, 12, 0), G, { ...shape, size: 1 });
    assert.equal(R.P.ribN, 12);
    assert.ok(computeGrid(R.P, set, [], []).S.every((row) => row.filter((v) => v).every((v, i, a) => !i || v !== a[i - 1])));
  }
});
