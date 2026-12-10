import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { contrastRatio, readableTextColor } from "@/lib/knit/constants";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const data = JSON.parse(fs.readFileSync(path.join(DIR, "../src/lib/knit/stitch-codes.json"), "utf8")) as { codes: { code: number; color: string }[] };

test("mọi màu nền mã mũi có chữ đọc được (>= 4.5:1)", () => {
  assert.ok(data.codes.length > 0);
  for (const c of data.codes) {
    const fg = readableTextColor(c.color);
    assert.ok(contrastRatio(c.color, fg) >= 4.5, `mã ${c.code} ${c.color}: ${contrastRatio(c.color, fg).toFixed(2)}`);
  }
});

test("chọn trắng trên nền tối, đen trên nền sáng", () => {
  assert.equal(readableTextColor("#7d3c98"), "#ffffff");
  assert.equal(readableTextColor("#ffffff"), "#000000");
});
