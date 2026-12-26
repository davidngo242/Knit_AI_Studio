import assert from "node:assert/strict";
import test from "node:test";
import { makeBody } from "@/lib/garment/body";
import { soon } from "@/lib/knit/tiles";

test("Việc nặng chia ra nhiều khung hình: làm đủ, đúng thứ tự, bỏ dở được", () => {
  const frames: (() => void)[] = [], real = { r: globalThis.requestAnimationFrame, c: globalThis.cancelAnimationFrame };
  globalThis.requestAnimationFrame = ((f: () => void) => frames.push(f)) as unknown as typeof requestAnimationFrame;
  globalThis.cancelAnimationFrame = ((id: number) => { frames[id - 1] = () => undefined; }) as typeof cancelAnimationFrame;
  try {
    const seen: number[] = [];
    function* slow(n: number) { for (let i = 0; i < n; i++) { const t = performance.now(); while (performance.now() - t < 3); seen.push(i); yield; } }
    let late: boolean | null = null;
    soon(slow(12), (l) => { late = l; });
    assert.ok(seen.length < 12 && late === null, "khung đầu không được làm hết");
    for (let i = 0; i < frames.length; i++) frames[i]();
    assert.deepEqual(seen, Array.from({ length: 12 }, (_, i) => i));
    assert.equal(late, true);

    seen.length = 0; late = null; frames.length = 0;
    soon(slow(12), () => { late = true; })();
    frames.forEach((f) => f());
    assert.ok(seen.length < 12 && late === null, "đã bỏ dở thì không làm tiếp, không báo xong");

    soon([][Symbol.iterator](), (l) => { late = l; });
    assert.equal(late, false, "việc nhỏ xong ngay trong khung đầu");
  } finally { globalThis.requestAnimationFrame = real.r; globalThis.cancelAnimationFrame = real.c; }
});

test("Người cùng số đo được nhớ lại; đổi số đo thì ra người khác", () => {
  const a = makeBody("nu", "M"), size = { ...a.size };
  assert.equal(makeBody("nu", size), a);
  size.chest += 4;
  const b = makeBody("nu", size);
  assert.notEqual(b, a);
  size.chest += 4; // sửa số ở bên ngoài không làm đổi người đã nhớ
  assert.equal(b.size.chest, a.size.chest + 4);
});
