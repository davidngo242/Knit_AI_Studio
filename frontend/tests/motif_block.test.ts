import assert from "node:assert/strict";
import test from "node:test";
import { autoTuck, blockBase, computeGrid, deserialize, retuck, serialize, stitchBase } from "@/lib/knit/engine";
import { byHand, handCells, overNote } from "@/lib/knit/handwork";
import { absorbEdits, eachCell, fillFromBlock, fromBlock, hitMotif, lift, pickFigure, renderMotif, resize, rowsOf } from "@/lib/knit/motif";
import type { PlacedMotif, Project, RGB } from "@/lib/knit/types";

const PAL = ["#efe6d2", "#b3362f", "#1f3a5f", "#d9a441"];
function project(W: number, H: number, motifs: PlacedMotif[], o: Partial<Project> = {}): Project {
  const mask = o.mask ?? Array.from({ length: H }, () => new Array<boolean>(W).fill(true));
  const P: Project = {
    name: "t", customer: "", gauge: "7G", piece: "free", wcm: 10, hcm: 10, W, H, base: Array.from({ length: H }, () => new Array<number>(W).fill(0)),
    rgb: [[239, 230, 210], [179, 54, 47], [31, 58, 95], [217, 164, 65]] as RGB[], pal: PAL, names: ["a", "b", "c", "d"], mask, sbase: [], rib: "edge", ribN: 2,
    inside: W * H, origin: "", motifs, ...o,
  };
  P.sbase = stitchBase(P);
  return P;
}
const SET = { colors: 4, clean: 0, fl: 4, ratio: 70 };
const HEART = { name: "tim", cells: [[1, 0, 1], [1, 1, 1], [0, 1, 0]] };

test("Kho họa tiết: khối lặp đúng từng mũi, căn giữa ngang, ô ngoài mảnh là nền", () => {
  const cells = [[0, 1, 0], [1, 1, 1]], W = 7, H = 4;
  const mask = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => !(r === 0 && c === 0)));
  const q = blockBase(cells, W, H, PAL, 4);
  assert.equal(q.pal.length, 2); // khối 2 màu chỉ dùng 2 màu đầu bảng
  assert.deepEqual(q.pal[1], [0xb3, 0x36, 0x2f]);
  const m = computeGrid(project(W, H, [fillFromBlock({ name: "k", cells }, W, 2)], { mask }), SET, [], []).m;
  assert.deepEqual(m[1], [1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(m[2].slice(2, 5), [0, 1, 0]);
  assert.equal(m[0][0], -1);
  assert.deepEqual(m[2].slice(1), m[0].slice(1));
});

test("Kho họa tiết: khối nhiều màu hơn số cò bị gộp về màu cuối cho phép", () => {
  const q = blockBase([[0, 1, 2, 3]], 4, 1, ["#000000", "#111111", "#222222", "#333333"], 3);
  assert.equal(q.pal.length, 3);
  assert.deepEqual(renderMotif(fromBlock({ name: "k", cells: [[0, 1, 2, 3]] }, 3, { r: 0, c: 0 }))[0], [-1, 1, 2, 2]);
});

test("Hoa văn: phóng gấp đôi giữ hình, lật ngang, giữ tâm khi đổi cỡ", () => {
  const mo = fromBlock({ name: "góc", cells: [[1, 0, 0], [1, 0, 0], [1, 1, 1]] }, 2, { r: 4, c: 4 });
  const big = renderMotif(resize(mo, 6, 6));
  assert.equal(big.flat().filter((v) => v === 1).length, 4 * 5);
  assert.deepEqual(renderMotif({ ...mo, flipX: true })[0], [-1, -1, 1]);
  const c = resize(mo, 7, 5, { center: true });
  assert.deepEqual([c.r, c.c], [3, 2]);
  assert.deepEqual([resize(mo, 6, 3, { keep: true }).w, resize(mo, 6, 3, { keep: true }).h], [6, 6]);
  assert.equal(resize(mo, 1, 9999).w, 3); // không nhỏ hơn 3 mũi
});

test("Hoa văn: lặp hàng ngang có khoảng cách, so le, cắt theo mảnh, chừa bo gấu", () => {
  const row = { ...fromBlock(HEART, 2, { r: 1, c: 3 }, "row"), gx: 1 };
  const at = (mo: PlacedMotif, P: Project) => { const s = new Set<string>(); eachCell(mo, P, (r, c) => s.add(r + "," + c)); return s; };
  const P = project(12, 12, []);
  const a = at(row, P);
  assert.ok(a.has("2,3") && a.has("2,7") && !a.has("2,2") && a.has("2,1") && !a.has("5,3"));
  const fill = at({ ...row, rep: "fill", gy: 1, stagger: true }, P);
  assert.ok(fill.has("6,6") && !fill.has("6,4")); // hàng lặp thứ hai lệch nửa bước
  const hem = project(12, 12, [], { rib: "hem", ribN: 4 });
  assert.ok(Math.max(...[...at({ ...row, rep: "fill" }, hem)].map((k) => +k.split(",")[0])) < 8);
});

test("Hoa văn: nhấc hình đã vẽ thành vật thể, nền chỗ cũ sạch, lưới không đổi", () => {
  const P = project(20, 12, []);
  for (const [r, c] of [[3, 4], [3, 6], [4, 4], [4, 5], [4, 6], [5, 5]]) P.base[r][c] = 1;
  P.base[9][15] = 2; // hình khác, không được nhấc theo
  const edits: [number, number, number][] = [[4, 5, 2], [0, 0, 3]];
  const g = computeGrid(P, SET, edits, []);
  const L = lift(P, g, edits, pickFigure(g, 3, 4, 0), 0, "tim");
  assert.deepEqual([L.mo.r, L.mo.c, L.mo.w, L.mo.h], [3, 4, 3, 3]);
  assert.deepEqual(L.edits, [[0, 0, 3]]);
  assert.deepEqual(computeGrid(L.P, SET, L.edits, []).m, g.m);
  assert.equal(hitMotif(L.P, 4, 5), 0);
  assert.equal(hitMotif(L.P, 9, 15), -1);
  const moved = computeGrid({ ...L.P, motifs: [{ ...L.mo, r: 0, c: 10 }] }, SET, L.edits, []).m;
  assert.equal(moved[4][5], 0);
  assert.equal(moved[1][11], 2); // ô sửa tay đi theo hoa văn
});

test("Hoa văn: ô sửa tay trong khung nhập vào vật thể trước khi dời", () => {
  const mo = fromBlock(HEART, 2, { r: 2, c: 2 });
  const a = absorbEdits(mo, [[2, 3, 3], [3, 3, 0], [9, 9, 1]], 0);
  assert.deepEqual(a.edits, [[9, 9, 1]]);
  assert.deepEqual(renderMotif(a.mo), [[1, 3, 1], [1, -1, 1], [-1, 1, -1]]);
});

test("Hoa văn: dời xong chèn lại mũi bắt sợi, chỉ ở hàng bị đụng", () => {
  const bar = (r: number) => fromBlock({ name: "hai cột", cells: [[1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]] }, 2, { r, c: 3 });
  const P = project(24, 8, [bar(1)]);
  const tucks = autoTuck(P, SET, [], []);
  assert.ok(tucks.length > 0);
  const P2 = { ...P, motifs: [bar(4)] };
  const next = retuck(P2, SET, [], tucks, new Set([...rowsOf(bar(1), P), ...rowsOf(bar(4), P2)]));
  assert.ok(next.length > 0 && next.every((e) => e[0] === 4));
  assert.equal(computeGrid(P2, SET, [], next).list.length, 0);
  assert.deepEqual(retuck(P2, SET, [], [], new Set([1, 4])), []); // chưa từng chèn thì không tự chèn
});

test("Mũi bắt sợi đặt tay còn nguyên khi máy chèn lại; máy đè lên mũi sửa tay thì báo số", () => {
  const P = project(24, 8, [fromBlock({ name: "hai cột", cells: [[1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1]] }, 2, { r: 1, c: 3 })]), rows = new Set([1]);
  const mine = byHand([[1, 20, 11], [1, 21, 2]]), auto = autoTuck(P, SET, [], []);
  assert.deepEqual(mine, [[1, 20, 11, 1], [1, 21, 2]]);
  const next = retuck(P, SET, [], [...mine, ...auto], rows);
  assert.deepEqual(next.slice(0, 2), mine);
  assert.equal(handCells([], next).size, 2);
  const t = (s: string, v?: Record<string, string | number>) => s.replace("{n}", String(v?.n)), [r, c] = auto[0];
  assert.equal(overNote(mine, next, t), "");
  assert.equal(overNote([...mine, [r, c, 20]], [...mine, [r, c, 20], ...auto], t), "Đè lên 1 mũi sửa tay");
  assert.equal(overNote([...mine, [r, c, 2]], [...mine, [r, c, 2], [r, c, 12]], t), ""); // cùng giường: kim vẫn dệt mã 2 đã sửa
});

test("Hoa văn: lưu rồi mở lại vẫn chỉnh được", () => {
  const P = project(12, 12, [fromBlock(HEART, 2, { r: 1, c: 1 })]);
  const d = deserialize(JSON.parse(JSON.stringify(serialize({ P, set: SET, edits: [], sedits: [], yarn: [] }))));
  assert.deepEqual(d.P.motifs, P.motifs);
  assert.deepEqual(computeGrid(d.P, SET, [], []).m, computeGrid(P, SET, [], []).m);
});
