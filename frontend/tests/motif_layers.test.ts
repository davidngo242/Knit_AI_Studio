import assert from "node:assert/strict";
import test from "node:test";
import { computeGrid, stitchBase } from "@/lib/knit/engine";
import { clashes, detectMotifs, hemDrawn, mergeMotifs, onHem, placeAt, plainHem, setRep, splitMotif, adviceFor } from "@/lib/knit/layout";
import { eachCell, hitPlace, moveInst, placements, renderMotif, resize, withAnchor } from "@/lib/knit/motif";
import type { PlacedMotif, Project, RGB } from "@/lib/knit/types";

const PAL = ["#efe6d2", "#b3362f", "#1f3a5f", "#d9a441"];
const SET = { colors: 4, clean: 0, fl: 40, ratio: 70 };
const DIA = [[0, 0, 1, 0, 0], [0, 1, 1, 1, 0], [1, 1, 2, 1, 1], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]];

/** Mảnh 40×20, bo mép trên dưới 2 hàng: sọc hàng 3, hai hình thoi giống nhau, chữ ba nét, một đốm lẻ. */
function sample(): Project {
  const W = 40, H = 20, base = Array.from({ length: H }, () => new Array<number>(W).fill(0));
  for (let c = 0; c < W; c++) base[3][c] = 3;
  for (const c0 of [5, 25]) DIA.forEach((row, r) => row.forEach((v, c) => { if (v) base[7 + r][c0 + c] = v; }));
  for (const c of [10, 12, 14]) for (let r = 13; r < 17; r++) base[r][c] = 2;
  base[16][35] = 1;
  const mask = Array.from({ length: H }, () => new Array<boolean>(W).fill(true));
  const P: Project = {
    name: "t", customer: "", gauge: "7G", piece: "free", wcm: 10, hcm: 10, W, H, base, rgb: [[239, 230, 210], [179, 54, 47], [31, 58, 95], [217, 164, 65]] as RGB[],
    pal: PAL, names: ["Kem", "Đỏ", "Xanh navy", "Vàng"], mask, sbase: [], rib: "edge", ribN: 2, inside: W * H, origin: "", motifs: [],
  };
  P.sbase = stitchBase(P);
  return P;
}
const detect = (P: Project) => {
  const g = computeGrid(P, SET, [], []);
  return { g, ...detectMotifs(P, g, computeGrid({ ...P, motifs: [] }, SET, [], [])) };
};

test("Bố trí: tách lớp nền, sọc, từng họa tiết; lưới nhìn thấy không đổi", () => {
  const { g, P } = detect(sample());
  const list = P.motifs!;
  assert.equal(list.length, 2);
  const dia = list.find((m) => m.kind === "diamond")!, txt = list.find((m) => m.kind === "text")!;
  assert.deepEqual(dia.inst, [[7, 5], [7, 25]]); // hai hình thoi giống nhau gom thành nhóm ×2
  assert.equal(dia.rep, "orig");
  assert.equal(txt.strokes, 3); // ba nét cách nhau một kim gộp thành một chữ
  assert.equal(txt.name, "Chữ");
  assert.deepEqual(P.layers, { bg: 0, bands: [{ r0: 3, r1: 3, col: 3 }], kept: 1, left: 0 });
  assert.deepEqual(computeGrid(P, SET, [], []).m, g.m);
  assert.equal(P.base[9][7], 0); // chỗ họa tiết trên nền trả về màu nền
  assert.equal(P.base[16][35], 1); // đốm lẻ giữ nguyên trên nền
});

test("Bố trí: ô sửa tay được nướng vào nền rồi nhận diện cùng", () => {
  const P0 = sample(), edits: [number, number, number][] = [[10, 33, 2], [10, 34, 2], [11, 33, 2], [11, 34, 2], [12, 33, 2]];
  const g = computeGrid(P0, SET, edits, []), r = detectMotifs(P0, g, computeGrid({ ...P0, motifs: [] }, SET, [], []));
  assert.deepEqual(r.edits, []);
  assert.equal(r.P.motifs!.length, 3);
  assert.deepEqual(computeGrid(r.P, SET, r.edits, []).m, g.m);
});

test("Bố trí: kéo riêng một bản, dời cả nhóm, đổi cỡ giữ tâm từng bản", () => {
  const { P } = detect(sample()), dia = P.motifs!.find((m) => m.kind === "diamond")!;
  const one = moveInst(dia, 1, 2, -3);
  assert.deepEqual(one.inst, [[7, 5], [9, 22]]);
  assert.deepEqual([one.r, one.c], [7, 5]);
  const all = withAnchor(dia, 8, 6);
  assert.deepEqual(all.inst, [[8, 6], [8, 26]]);
  const big = resize(dia, 7, 7, { center: true });
  assert.deepEqual(big.inst, [[6, 4], [6, 24]]);
  assert.deepEqual(hitPlace({ ...P, motifs: [dia] }, 9, 27), { i: 0, k: 1 });
});

test("Bố trí: 5 cách đặt; lặp một cột theo chiều dọc, ẩn thì không vẽ", () => {
  const { P } = detect(sample()), dia = P.motifs!.find((m) => m.kind === "diamond")!;
  assert.equal(placements(dia, P.W, P.H).length, 2);
  const col = placements({ ...dia, rep: "col", gy: 1 }, P.W, P.H);
  assert.ok(col.length >= 3 && col.every(([, c]) => c === 5));
  assert.ok(placements({ ...dia, rep: "fill" }, P.W, P.H).length > 4);
  let n = 0; eachCell({ ...dia, hidden: true }, P, () => n++);
  assert.equal(n, 0);
  const hid = computeGrid({ ...P, motifs: P.motifs!.map((m) => (m.id === dia.id ? { ...m, hidden: true } : m)) }, SET, [], []);
  assert.equal(hid.m[9][7], 0);
});

test("Bố trí: tách nhóm ×2 rồi gộp lại; tách theo vùng liền; gộp khác số bản thành một", () => {
  const { P } = detect(sample()), dia = P.motifs!.find((m) => m.kind === "diamond")!, txt = P.motifs!.find((m) => m.kind === "text")!;
  const s = splitMotif(P, dia.id)!;
  assert.equal(s.n, 2);
  assert.equal(s.list.length, 3);
  const P2 = { ...P, motifs: s.list }, ids = s.list.filter((m) => m.kind === "diamond").map((m) => m.id);
  const m = mergeMotifs(P2, ids)!;
  assert.equal(m.kept, 1);
  assert.equal(renderMotif(m.mo).flat().filter((v) => v >= 0).length, 26);
  const parts = splitMotif(P, txt.id)!;
  assert.equal(parts.n, 3); // chữ ba nét tách lại thành ba nét
  const mixed = mergeMotifs(P, [dia.id, txt.id])!;
  assert.equal(mixed.list.length, 1);
  assert.equal(mixed.mo.inst!.length, 1);
  assert.deepEqual(computeGrid({ ...P, motifs: mixed.list }, SET, [], []).m, computeGrid(P, SET, [], []).m);
});

test("Bố trí: gộp hai nhóm cùng số bản, lệch như nhau thì giữ ×k", () => {
  const { P } = detect(sample()), dia = P.motifs!.find((m) => m.kind === "diamond")!;
  const dot: PlacedMotif = { ...dia, id: "dot", cells: [[1]], colors: [0, 1], w: 1, h: 1, r: 13, c: 7, inst: [[13, 7], [13, 27]], kind: "dot" };
  const r = mergeMotifs({ ...P, motifs: [dia, dot] }, [dia.id, "dot"])!;
  assert.equal(r.kept, 2);
  assert.deepEqual(r.mo.inst, [[7, 5], [7, 25]]);
});

test("Bố trí: báo chồng lấn, gợi ý cách đặt và vị trí nhanh", () => {
  const { P } = detect(sample()), dia = P.motifs!.find((m) => m.kind === "diamond")!, txt = P.motifs!.find((m) => m.kind === "text")!;
  assert.deepEqual(clashes(P), []);
  const over = { ...P, motifs: [dia, withAnchor(txt, 7, 5)] };
  assert.equal(clashes(over).length, 1);
  assert.equal(clashes(over)[0][1], txt.id);
  assert.equal(adviceFor(P, txt).rep, "one"); // chữ trên bo: đặt một lần ở giữa
  assert.equal(adviceFor(P, dia).rep, "orig");
  assert.deepEqual(placeAt(P, txt, 0.5), { r: txt.r, c: Math.round(20 - txt.w / 2) });
  const r = setRep([dia, { ...txt, name: "Hình thoi (cắt ở mép)" }], dia.id, "fill");
  assert.equal(r.hidden, 1);
});

test("Bố trí: họa tiết đè bo gấu được nhận đủ hình, kéo lên là thấy đủ, làm trơn được bo (AG-099)", () => {
  const P0: Project = { ...sample(), rib: "hem", ribN: 10 }; // bo từ hàng 10: hình thoi (hàng 7 đến 11) nằm một nửa trong bo
  P0.sbase = stitchBase(P0);
  const { g, P } = detect(P0), dia = P.motifs!.find((m) => m.kind === "diamond")!;
  assert.deepEqual([dia.w, dia.h, dia.inst!.length], [5, 5, 2]); // đủ hình, không chỉ phần trên bo
  assert.equal(P.motifs!.length, 1); // hình chỉ nằm trong bo thì để nguyên
  assert.deepEqual(computeGrid(P, SET, [], []).m, g.m); // lưới nhìn thấy không đổi
  assert.deepEqual(onHem(P), [dia.id]);
  const up = { ...P, motifs: [withAnchor(dia, 4, 5)] }, m = computeGrid(up, SET, [], []).m;
  assert.equal(m[8][7], 1); // đáy hình thoi hiện ra trên bo
  assert.deepEqual(onHem(up), []);
  assert.equal(hemDrawn(up), true);
  const r = plainHem(up, m, [[15, 3, 2], [5, 30, 1]]);
  assert.equal(hemDrawn(r.P), false);
  assert.deepEqual(r.edits, [[5, 30, 1]]);
  assert.deepEqual(computeGrid(r.P, SET, [], []).m.slice(0, 10), m.slice(0, 10)); // phần thân giữ nguyên
});

test("Bố trí: bo gấu khác màu thân không bị coi là họa tiết", () => {
  const P0: Project = { ...sample(), rib: "hem", ribN: 4 };
  for (let r = 16; r < 20; r++) P0.base[r].fill(3);
  P0.sbase = stitchBase(P0);
  const { P } = detect(P0);
  assert.ok(P.motifs!.every((m) => m.r + m.h <= 16));
  assert.equal(hemDrawn(P), false);
});

test("Bố trí: hình khác màu hoặc chỉ hơi giống nhau không bị gom và vẽ đè", () => {
  const P0 = sample();
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (DIA[r][c]) P0.base[7 + r][25 + c] = 3; // cùng hình, khác màu
  const a = detect(P0);
  assert.equal(a.P.motifs!.filter((m) => m.inst!.length > 1).length, 0);
  assert.deepEqual(computeGrid(a.P, SET, [], []).m, a.g.m);
  const P1 = sample(); // hai chữ cách xa: O và D, chỉ khác hai góc
  for (let r = 6; r < 18; r++) P1.base[r].fill(0);
  const O = ["01110", "10001", "10001", "10001", "10001", "10001", "01110"];
  O.forEach((row, r) => [...row].forEach((v, c) => { if (+v) { P1.base[8 + r][5 + c] = 2; P1.base[8 + r][20 + c] = 2; } }));
  P1.base[8][20] = 2; P1.base[14][20] = 2;
  const b = detect(P1);
  assert.deepEqual(computeGrid(b.P, SET, [], []).m, b.g.m);
});

test("Bố trí: bản lệch vài mũi ở mép vẫn gom ×N và báo số mũi đã chỉnh", () => {
  const P0: Project = { ...sample() };
  for (let r = 4; r < 18; r++) P0.base[r].fill(0);
  for (const c0 of [4, 22]) for (let r = 5; r < 15; r++) for (let c = 0; c < 10; c++) P0.base[r][c0 + c] = 1;
  P0.base[5][31] = 0;
  const { P } = detect(P0);
  assert.equal(P.motifs![0].inst!.length, 2);
  assert.equal(P.layers!.evened, 1);
});
