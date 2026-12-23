import assert from "node:assert/strict";
import test from "node:test";
import type { DatCheckFinding } from "@/lib/api";
import { mustSign, redOf, signOf, yellowOf } from "@/lib/knit/sign";

const f = (level: DatCheckFinding["level"], key?: string): DatCheckFinding => ({ level, check: "float", message: "m", piece: 1, key });
const found = [f("info"), f("warning", "a"), f("error"), f("warning", "b")];

test("sign-off covers exactly the yellow findings on screen", () => {
  assert.equal(yellowOf(found).length, 2);
  assert.equal(redOf(found).length, 1);
  assert.deepEqual(signOf(found, { name: " Lam ", reason: " ok " }), { name: "Lam", reason: "ok", keys: ["a", "b"] });
});

test("no name or no reason: nothing is signed", () => {
  assert.equal(signOf(found, { name: "Lam", reason: " " }), undefined);
  assert.equal(mustSign(found, { name: "", reason: "ok" }), true);
  assert.equal(mustSign(found, { name: "Lam", reason: "ok" }), false);
});

test("no yellow finding: nothing to sign", () => {
  assert.equal(signOf([f("info")], { name: "Lam", reason: "ok" }), undefined);
  assert.equal(mustSign([f("info")], { name: "", reason: "" }), false);
});
