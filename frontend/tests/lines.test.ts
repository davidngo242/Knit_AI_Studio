import assert from "node:assert/strict";
import test from "node:test";
import type { CanvasJson, Step } from "@/lib/knit/commands";
import { computeGrid, stitchBase } from "@/lib/knit/engine";
import { shiftLines } from "@/lib/knit/lines";
import { withAnchor } from "@/lib/knit/motif";
import type { Edit, GridResult, PlacedMotif, Project, RGB } from "@/lib/knit/types";

const PAL = ["#efe6d2", "#b3362f", "#1f3a5f", "#d9a441"];
const SET = { colors: 4, clean: 0, fl: 40, ratio: 70 };
const DIA = [[0, 0, 1, 0, 0], [0, 1, 1, 1, 0], [1, 1, 2, 1, 1], [0, 1, 1, 1, 0], [0, 0, 1, 0, 0]];
const dia = (o: Partial<PlacedMotif> = {}): PlacedMotif => ({ id: "a", name: "d", cells: DIA, colors: [0, 1, 2], w: 5, h: 5, r: 6, c: 8, rep: "one", gx: 0, gy: 0, ...o });

function piece(motifs: PlacedMotif[]): Project {
  const W = 30, H = 24, base = Array.from({ length: H }, () => new Array<number>(W).fill(0));
  for (let c = 0; c < W; c++) base[20][c] = 3;
  const mask = Array.from({ length: H }, () => new Array<boolean>(W).fill(true));
  const P: Project = {
    name: "t", customer: "", gauge: "7G", piece: "free", wcm: 10, hcm: 10, W, H, base, rgb: [[239, 230, 210], [179, 54, 47], [31, 58, 95], [217, 164, 65]] as RGB[],
    pal: PAL, names: ["Kem", "Đỏ", "Xanh", "Vàng"], mask, sbase: [], rib: "edge", ribN: 2, inside: W * H, origin: "", motifs,
  };
  P.sbase = stitchBase(P);
  return P;
}

/** Cùng luật với engine/commands.py: chèn lặp = chép dòng sát phía trước. */
function apply(g: GridResult, P: Project, steps: Step[]): CanvasJson {
  let layers = [g.m, g.S, P.mask] as unknown[][][];
  for (const s of steps) {
    const flip = (a: unknown[][]) => (s.axis === "row" ? a : a[0].map((_, c) => a.map((r) => r[c])));
    layers = layers.map((a, k) => {
      const t = flip(a).slice(), at = s.at as number, n = s.count as number;
      if (s.op === "delete") t.splice(at, n);
      else if (s.op === "insert") {
        const src = t[Math.max(at - 1, 0)], line = s.repeat === false ? src.map((v) => (k === 2 || v === -1 ? v : k)) : src;
        t.splice(at, 0, ...Array.from({ length: n }, () => line.slice()));
      }
      return flip(t);
    });
  }
  return { m: layers[0] as number[][], S: layers[1] as number[][], valid: layers[2] as boolean[][] };
}
const reports = (steps: Step[]) => steps.map((s) => ({ op: s.op, changed: s.count as number, blocked: 0, note: "", rows: 0, cols: 0 }));

function run(P: Project, steps: Step[], edits: Edit[] = [], sedits: Edit[] = []) {
  const g = computeGrid(P, SET, edits, sedits), out = apply(g, P, steps);
  const r = shiftLines(P, SET, g, edits, sedits, steps, reports(steps), out);
  const drawn = computeGrid(r.P, r.set, r.edits, r.sedits);
  return { ...r, out, drawn };
}
const ins = (axis: string, at: number, count: number, repeat = true): Step => ({ op: "insert", axis, at, count, repeat });
const del = (axis: string, at: number, count: number): Step => ({ op: "delete", axis, at, count });

test("chèn, xóa dòng ngoài hoa văn: chỉ dời chỗ, lưới đúng như máy chủ, không sinh ô sửa tay", () => {
  for (const [steps, r, c] of [[[ins("row", 2, 4)], 10, 8], [[ins("row", 6, 2)], 8, 8], [[del("row", 0, 3)], 3, 8], [[ins("col", 3, 5)], 6, 13], [[del("col", 0, 2)], 6, 6]] as [Step[], number, number][]) {
    const x = run(piece([dia()]), steps);
    assert.deepEqual(x.drawn.m, x.out.m);
    assert.deepEqual(x.drawn.S, x.out.S);
    assert.deepEqual([x.P.motifs![0].r, x.P.motifs![0].c, x.P.motifs![0].cells], [r, c, DIA]);
    assert.equal(x.edits.length, 0);
  }
});

test("chèn, xóa xuyên qua hoa văn: hoa văn giãn hoặc co, dời đi không để lại vết", () => {
  for (const steps of [[ins("row", 8, 3)], [del("row", 7, 2)], [ins("col", 10, 2)], [del("col", 9, 2)], [ins("row", 8, 2, false)], [ins("row", 11, 1)], [del("row", 4, 4), ins("col", 9, 1)]]) {
    const x = run(piece([dia()]), steps);
    assert.deepEqual(x.drawn.m, x.out.m, JSON.stringify(steps));
    assert.equal(x.P.motifs!.length, 1);
    assert.equal(x.edits.length, 0, JSON.stringify(steps));
    const mo = x.P.motifs![0];
    const moved = computeGrid({ ...x.P, motifs: [withAnchor(mo, 0, 0)] }, x.set, x.edits, []);
    const figure = moved.m.slice(mo.h).flat().filter((v) => v === 1 || v === 2);
    assert.equal(figure.length, 0);
  }
});

test("xóa trọn hoa văn thì bỏ và đếm; ô sửa tay và mũi đặt tay dời theo dòng", () => {
  assert.equal(run(piece([dia()]), [del("row", 5, 8)]).lost, 1);
  const x = run(piece([dia()]), [ins("row", 2, 3)], [[15, 4, 2], [1, 1, 1]], [[15, 6, 11, 1], [16, 6, 11]]);
  assert.deepEqual(x.edits, [[18, 4, 2], [1, 1, 1], [2, 1, 1], [3, 1, 1], [4, 1, 1]]); // dòng chèn lặp chép cả ô sửa
  assert.deepEqual(x.sedits.filter((e) => e[2] === 11), [[18, 6, 11, 1], [19, 6, 11]]);
  assert.deepEqual(x.drawn.m, x.out.m);
});

test("các bản Giữ chỗ cũ: dời cùng thì giữ nhóm, một bản bị chèn xuyên thì tách riêng", () => {
  const orig = () => piece([dia({ rep: "orig", r: 2, c: 2, inst: [[2, 2], [10, 18]] })]);
  const shifted = run(orig(), [ins("row", 0, 2)]);
  assert.deepEqual(shifted.P.motifs!.map((m) => m.inst), [[[4, 2], [12, 18]]]);
  const split = run(orig(), [ins("row", 4, 2)]);
  assert.deepEqual(split.P.motifs!.map((m) => [m.rep, m.r, m.h]), [["one", 2, 7], ["one", 12, 5]]);
  assert.equal(new Set(split.P.motifs!.map((m) => m.id)).size, 2);
  assert.deepEqual(split.drawn.m, split.out.m);
});

test("hoa văn rải kín chạy tiếp qua dòng chèn, không đóng cứng thành ô sửa tay", () => {
  const x = run(piece([dia({ rep: "fill", gx: 2, gy: 2 })]), [ins("row", 8, 3)]);
  assert.equal(x.P.motifs![0].rep, "fill");
  assert.equal(x.edits.length, 0);
  assert.equal(x.P.H, 27);
});

test("chèn, xóa hàng trong bo gấu: số hàng bo đổi theo, lưới vẫn đúng như máy chủ", () => {
  for (const [step, ribN] of [[ins("row", 21, 2), 8], [del("row", 20, 2), 4], [ins("row", 3, 2), 6]] as [Step, number][]) {
    const P: Project = { ...piece([]), rib: "hem", ribN: 6 };
    P.sbase = stitchBase(P);
    const x = run(P, [step]);
    assert.equal(x.P.ribN, ribN);
    assert.deepEqual([x.drawn.m, x.drawn.S], [x.out.m, x.out.S]);
  }
});
