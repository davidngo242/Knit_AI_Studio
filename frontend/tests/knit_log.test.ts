import assert from "node:assert/strict";
import { test } from "node:test";
import { madeFiles } from "../src/lib/knit/knitLog";

test("mỗi file đã xuất một dòng: mới trước, hai tay giống nhau gộp, xuất lại không lặp", () => {
  const out = madeFiles([
    { event: "save", at: 1, rev: 1, pieces: [] },
    { event: "export", at: 2, rev: 1, size: "M", files: { "a/A.DAT": "x", "b/B.DAT": "y" } },
    { event: "export", at: 3, rev: 2, size: "L", files: { "a/A.DAT": "z", "l/TRAI.DAT": "t", "r/PHAI.DAT": "t" } },
    { event: "export", at: 4, rev: 2, size: "L", files: { "a/A.DAT": "z" } },
  ]);
  assert.deepEqual(out.map((f) => [f.sha, f.names.join(), f.at, f.size]), [["z", "A.DAT", 4, "L"], ["t", "TRAI.DAT,PHAI.DAT", 3, "L"], ["x", "A.DAT", 2, "M"], ["y", "B.DAT", 2, "M"]]);
});
