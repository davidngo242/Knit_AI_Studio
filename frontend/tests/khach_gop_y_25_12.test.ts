import { test } from "node:test";
import assert from "node:assert/strict";
import { freshGarment } from "@/lib/garment/garment";
import { garmentName, nameNew } from "@/lib/garment/kho";
import { LIB_SEEDS } from "@/lib/knit/constants";
import { buildProject, type BuildInput } from "@/lib/knit/engine";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { tvi } from "@/lib/i18n";

test("góp ý 9: áo mới được đặt tên theo hình, màu, size; áo đã lưu giữ tên", () => {
  const g = { ...freshGarment(), items: [], size: "L" };
  assert.equal(garmentName(g, tvi), "Áo trơn, đỏ mận, size L");
  assert.equal(nameNew(g).name, "Áo trơn, đỏ mận, size L");
  assert.equal(nameNew({ ...g, sid: "cu" }).name, "Áo 3D");
  assert.equal(nameNew({ ...g, name: "Áo của Lan" }).name, "Áo của Lan");
});

test("góp ý 10: áo trơn tự vẽ ra lưới một màu nền, có sẵn cuộn thứ hai", () => {
  const o: BuildInput = { name: "x", customer: "", gauge: FALLBACK_GAUGES["12G"], piece: "polo", wcm: 20, hcm: 8, maxColors: 4, src: { kind: "design", label: "Tự vẽ", spec: { motif: "stripe", pal: ["#efe6d2", "#1f3a5f"], plain: true } } };
  const P = buildProject(o);
  assert.deepEqual(P.pal, ["#efe6d2", "#1f3a5f"]);
  assert.ok(P.base.every((r) => r.every((v) => v === 0)));
  assert.deepEqual(P.motifs, []);
  assert.equal(P.motif, undefined);
});

test("góp ý 11: mẫu ví dụ không mang tên khách", () => {
  assert.ok(LIB_SEEDS.every((s) => s.n.startsWith("Ví dụ: ") && !("k" in s)));
});
