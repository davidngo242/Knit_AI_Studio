import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { buildProject, pieceFrame, type BuildInput } from "@/lib/knit/engine";
import { coverCrop, maskText, toColorGrid } from "@/lib/knit/photoGrid";
import { gridFromImage } from "@/lib/api";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const img = { width: 10, height: 10 } as never;
const input = (over: Partial<BuildInput> = {}): BuildInput => ({
  name: "Thử", customer: "", gauge: FALLBACK_GAUGES["12G"], piece: "free", wcm: 10, hcm: 10,
  src: { kind: "image", img, label: "Ảnh: thử" }, maxColors: 4, ...over,
});

test("cắt ảnh phủ kín mảnh: giữa ảnh, đúng tỷ lệ", () => {
  assert.deepEqual(coverCrop(400, 200, 1), { sx: 100, sy: 0, sw: 200, sh: 200 });
  assert.deepEqual(coverCrop(200, 400, 1), { sx: 0, sy: 100, sw: 200, sh: 200 });
  assert.deepEqual(coverCrop(300, 200, 1.5), { sx: 0, sy: 0, sw: 300, sh: 200 });
});

test("mẫu thư viện 1 điểm mỗi mũi: cùng cỡ mảnh thì không bị cắt dù mũi không vuông", () => {
  // 120 kim × 170 hàng của mảnh 25,5 × 25,4 cm
  const a = 25.5 / 25.4;
  assert.deepEqual(coverCrop(120, 170, a, a), { sx: 0, sy: 0, sw: 120, sh: 170 });
});

test("lưới máy chủ vào dự án: ô ngoài mảnh về 0, bảng màu và tên màu theo máy chủ", () => {
  const mask = [[true, false], [true, true]];
  assert.equal(maskText(mask), "1011");
  const g = toColorGrid({ palette: ["#ffffff", "#c81e1e"], grid: [[1, 1], [0, 1]] }, mask);
  assert.deepEqual(g, { base: [[1, 0], [0, 1]], pal: [[255, 255, 255], [200, 30, 30]] });
  assert.throws(() => toColorGrid({ palette: ["#ffffff"], grid: [[0, 0]] }, mask), /sai cỡ/);

  const o = input(), { W, H, mask: m } = pieceFrame(o);
  const P = buildProject(o, { base: m.map((r) => r.map(() => 0)), pal: [[200, 30, 30]] });
  assert.deepEqual([P.W, P.H, P.pal, P.origin], [W, H, ["#c81e1e"], "Ảnh: thử"]);
  assert.throws(() => buildProject(o), /máy chủ/);
});

test("gọi máy chủ đúng cỡ lưới, hình mảnh, tắt khử nhiễu và ép màu mỗi hàng", async () => {
  const old = globalThis.fetch;
  let url = "", fd = new FormData();
  globalThis.fetch = (async (u: string, init: RequestInit) => { url = u; fd = init.body as FormData; return new Response(JSON.stringify({ palette: [], grid: [] })); }) as never;
  try {
    await gridFromImage(new Blob(["x"]), { gauge: "12G", needles: 2, rows: 2, mask: "1011", colors: 4 });
  } finally { globalThis.fetch = old; }
  assert.match(url, /\/api\/grid\/from-image$/);
  const sent = Object.fromEntries([...fd.entries()].filter(([k]) => k !== "file"));
  assert.deepEqual(sent, { preset_id: "12G", needles: "2", rows: "2", mask: "1011", n_colors: "4", enforce_row_limit: "false", denoise: "false", smooth: "false" });
});

test("màn đang dựng: ảnh đi qua máy chủ, mất kết nối thì không khuyên đổi ảnh", () => {
  const v = fs.readFileSync(path.join(SRC, "components/views/ProcessingView.tsx"), "utf8");
  assert.match(v, /src\.kind === "image" \? photoGrid\(/);
  assert.match(v, /e\.status === 0/);
});
