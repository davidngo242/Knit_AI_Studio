/* Một bộ luật (spec A5 23/12): mức trên màn hình khớp presets/check_rules.json của máy chủ. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { RULE_LEVELS } from "@/lib/knit/checks";

const { levels } = JSON.parse(fs.readFileSync(new URL("../../presets/check_rules.json", import.meta.url), "utf8")) as { levels: Record<string, string> };
const SHORT: Record<string, string> = { error: "err", warning: "warn", info: "info" };

test("Mức Đỏ, Vàng, Tin trên màn hình giống máy chủ", () => {
  for (const [rule, level] of Object.entries(RULE_LEVELS)) assert.equal(level, SHORT[levels[rule]], rule);
});
