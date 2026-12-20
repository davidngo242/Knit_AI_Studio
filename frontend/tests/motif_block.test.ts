import assert from "node:assert/strict";
import test from "node:test";
import { tileBlock } from "@/lib/knit/engine";

test("Kho họa tiết: khối lặp đúng từng mũi, căn giữa ngang, ô ngoài mảnh là nền", () => {
  const cells = [[0, 1, 0], [1, 1, 1]];
  const W = 7, H = 4;
  const mask = Array.from({ length: H }, (_, r) => Array.from({ length: W }, (_, c) => !(r === 0 && c === 0)));
  const q = tileBlock(cells, W, H, mask, ["#efe6d2", "#b3362f", "#1f3a5f", "#d9a441"], 4);
  assert.equal(q.pal.length, 2); // khối 2 màu chỉ dùng 2 màu đầu bảng
  assert.deepEqual(q.pal[1], [0xb3, 0x36, 0x2f]);
  // off = floor((7-3)/2) % 3 = 2: cột 2 là cột đầu của khối
  assert.deepEqual(q.base[1], [1, 1, 1, 1, 1, 1, 1]);
  assert.deepEqual(q.base[2].slice(2, 5), [0, 1, 0]);
  assert.equal(q.base[0][0], 0);
  assert.deepEqual(q.base[2], q.base[0].map((v, c) => (c === 0 ? q.base[2][0] : v)));
});

test("Kho họa tiết: khối nhiều màu hơn số cò bị gộp về màu cuối cho phép", () => {
  const q = tileBlock([[0, 1, 2, 3]], 4, 1, [[true, true, true, true]], ["#000000", "#111111", "#222222", "#333333"], 3);
  assert.equal(q.pal.length, 3);
  assert.deepEqual(q.base[0].slice().sort(), [0, 1, 2, 2]);
});
