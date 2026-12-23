import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { FALLBACK_GAUGES } from "@/lib/knit/constants";
import { buildProject, pieceFrame, type BuildInput } from "@/lib/knit/engine";
import { coverCrop, cropPixels, dragCrop, FULL_CROP, maskText, toColorGrid } from "@/lib/knit/photoGrid";
import { gridFromImage, motifFromImage, previewMotifImage } from "@/lib/api";
import { EN } from "@/lib/i18n/en";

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

test("khung khoanh vùng: kéo ngược vẫn đúng, không ra ngoài ảnh, bấm nhầm thì bỏ qua", () => {
  assert.deepEqual(dragCrop(0.75, 0.5, 0.25, 0.25), { x: 0.25, y: 0.25, w: 0.5, h: 0.25 });
  assert.deepEqual(dragCrop(-0.2, 0.5, 1.3, 2), { x: 0, y: 0.5, w: 1, h: 0.5 });
  assert.equal(dragCrop(0.5, 0.5, 0.505, 0.9), null);
  assert.deepEqual(cropPixels(FULL_CROP, 401, 203), { sx: 0, sy: 0, sw: 401, sh: 203 });
  assert.deepEqual(cropPixels({ x: 0.25, y: 0.5, w: 0.5, h: 0.5 }, 400, 200), { sx: 100, sy: 100, sw: 200, sh: 100 });
  for (const n of [1, 3, 7]) for (const x of [0, 0.4, 0.98]) {
    const c = cropPixels({ x, y: x, w: 0.02, h: 1 - x }, n, n);
    assert.ok(c.sx >= 0 && c.sw >= 1 && c.sx + c.sw <= n && c.sh >= 1 && c.sy + c.sh <= n, JSON.stringify({ n, x, c }));
  }
});

test("họa tiết từ ảnh: xem trước và lưu gửi cùng ảnh, cùng thông số; xem trước hủy được", async () => {
  const old = globalThis.fetch, calls: { url: string; fd: FormData; signal?: AbortSignal | null }[] = [];
  globalThis.fetch = (async (url: string, init: RequestInit) => { calls.push({ url, fd: init.body as FormData, signal: init.signal }); return new Response("{}"); }) as never;
  const o = { needles: 30, n_colors: 3, gauge: "7G" as const }, stop = new AbortController();
  try {
    await previewMotifImage(new Blob(["x"]), o, stop.signal);
    await motifFromImage(new Blob(["x"]), { ...o, name: "tuần lộc" });
  } finally { globalThis.fetch = old; }
  const sent = calls.map(({ fd }) => Object.fromEntries([...fd.entries()].filter(([k]) => k !== "file")));
  assert.match(calls[0].url, /\/api\/motifs\/from-image\/preview$/);
  assert.match(calls[1].url, /\/api\/motifs\/from-image$/);
  assert.equal(calls[0].signal, stop.signal);
  assert.deepEqual(sent, [{ needles: "30", n_colors: "3", gauge: "7G" }, { needles: "30", n_colors: "3", gauge: "7G", name: "tuần lộc", aliases: "" }]);
});

test("màn thêm họa tiết từ ảnh: mọi chữ có bản tiếng Anh", () => {
  const v = fs.readFileSync(path.join(SRC, "components/views/MotifUpload.tsx"), "utf8");
  const keys = [...v.matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1]);
  assert.ok(keys.length > 15);
  assert.deepEqual(keys.filter((k) => EN[k] === undefined), []);
});
