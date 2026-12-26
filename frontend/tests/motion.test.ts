import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { ease } from "@/lib/garment/scene";
import { between, same } from "@/lib/motion";

const css = fs.readFileSync(fileURLToPath(new URL("../src/app/globals.css", import.meta.url)), "utf8");
const own = css.slice(css.indexOf("---------- Chuyển động ----------"));

test("Vải lướt: khung đầu nằm đúng chỗ và cỡ cũ", () => {
  const a = { left: 100, top: 40, width: 400, height: 600 }, b = { left: 20, top: 50, width: 200, height: 300 };
  assert.equal(between(a, b), "translate(80px,-10px) scale(2,2)");
  assert.ok(same(a, { ...a, left: 100.4 }));
  assert.ok(!same(a, b));
});

test("Xoay áo: đi êm lúc đầu, không vượt quá đích, dừng hẳn; máy chậm hay nhanh đều tới nơi", () => {
  for (const dt of [1 / 144, 1 / 60, .1]) {
    let x = 0, v = 0, first = 0, top = 0, t = 0;
    while (t < 1.5) { [x, v] = ease(x, v, 180, dt); if (!first) first = x; top = Math.max(top, x); t += dt; }
    assert.ok(top <= 180.001, `vượt đích ở dt ${dt}`);
    assert.ok(Math.abs(x - 180) < .1 && Math.abs(v) < .5, `chưa dừng ở dt ${dt}: ${x}`);
    if (dt < .02) assert.ok(first < 4, `khung đầu nhảy ${first} độ`);
  }
});

test("Phần Chuyển động không cho width, height, top, left chạy", () => {
  for (const [, list] of own.matchAll(/transition:([^;}]*)/g)) assert.doesNotMatch(list, /\b(all|width|height|top|left|right|bottom|margin|padding)\b/);
});
