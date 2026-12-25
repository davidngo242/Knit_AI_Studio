import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { HELP } from "@/components/help";
import { EN } from "@/lib/i18n/en";
import { PRODUCTS } from "@/lib/knit/constants";
import { BASE_SIZE, SIZES, activePart, freshKit, gaugeOf, measOf, measValue, productOf } from "@/lib/knit/kit";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");
const has = (vi: string) => EN[vi] !== undefined || EN[vi.trim()] !== undefined;

test("Tạo mẫu mới: 4 bước, chọn áo trước, đúng thứ tự prototype", () => {
  const src = read("components/views/WizardView.tsx");
  assert.match(src, /const STEPS = \["Chọn áo & cỡ kim", "Bộ mảnh & số đo", "Nguồn hoa văn", "Nạp hoa văn"\]/);
  assert.match(read("components/views/LibraryView.tsx"), /Đang ở bước \{n\}\/4/);
  // Sửa đầu vào và Hủy ở màn AI đang dựng quay về bước 4 (nạp hoa văn), không còn bước 3 cũ
  assert.match(read("components/views/VariantsView.tsx"), /href="#tao-moi\/4"/);
  assert.doesNotMatch(read("components/views/ProcessingView.tsx"), /tao-moi\/3/);
  assert.equal(HELP["tao-moi"].t, "Tạo mẫu mới (4 bước)");
});

test("Bộ mảnh: size gốc M, gia số theo size, ô sửa tay thắng gợi ý", () => {
  assert.deepEqual([...SIZES], ["S", "M", "L", "XL"]);
  assert.equal(BASE_SIZE, 1);
  const round = productOf("round"), front = round.parts[0];
  const chest = measOf(front).find((m) => m.k === "w")!;
  assert.equal(measValue({}, front, chest, BASE_SIZE), 50);
  assert.equal(measValue({}, front, chest, 0), 48);
  assert.equal(measValue({}, front, chest, 3), 54);
  // sửa size gốc thì các size khác nhảy theo gia số; sửa một ô thì chỉ ô đó đổi
  assert.equal(measValue({ "front.w.1": 52 }, front, chest, 2), 54);
  assert.equal(measValue({ "front.w.1": 52, "front.w.2": 60 }, front, chest, 2), 60);
});

test("Bộ mảnh: cỡ kim từng mảnh (bo cổ, bo tay 12G khi thân 7G) và mảnh vẽ trước bị ẩn thì lấy mảnh khác", () => {
  const round = productOf("round");
  const neck = round.parts.find((p) => p.id === "neck")!, slv = round.parts.find((p) => p.id === "sleeve")!;
  assert.equal(gaugeOf(neck, "7G"), "12G");
  assert.equal(gaugeOf(slv, "7G"), "7G");
  assert.equal(gaugeOf(slv, "12G"), "12G");
  const kit = { ...freshKit("round"), hidden: { front: true } };
  const act = activePart(kit, round, "front")!;
  assert.notEqual(act.pt.id, "front");
  assert.equal(activePart({ ...freshKit("round"), hidden: Object.fromEntries(round.parts.map((p) => [p.id, true])) }, round, "front"), null);
});

test("Bộ mảnh: mọi tên số đo có bản tiếng Anh", () => {
  const missing = new Set<string>();
  for (const pr of PRODUCTS) for (const pt of pr.parts) for (const m of measOf(pt)) if (!has(m.n)) missing.add(m.n);
  assert.deepEqual([...missing], []);
});

test("Xuất xưởng: BMP 24-bit hiện lại nhưng khóa, ghi Đang phát triển", () => {
  assert.match(read("components/views/ExportView.tsx"), /<option value="24" disabled>\{t\("24-bit · Đang phát triển"\)\}<\/option>/);
});

test("AG-091/AG-092: WizardView đồng bộ URL hash và wz.step khi ghìm bước; Thư viện báo bước đang dở", () => {
  const wz = read("components/views/WizardView.tsx");
  assert.match(wz, /if \(Number\(stepParam\) !== step\) go\("tao-moi\/" \+ step, true\);/);
  assert.match(wz, /if \(wz\.step !== step\) setWz\(\(w\) => \(w\.step === step \? w : \{ \.\.\.w, step \}\)\);/);
  const lib = read("components/views/LibraryView.tsx");
  assert.match(lib, /draft && <small>\{t\("Đang ở bước \{n\}\/4", \{ n: app\.wz\.step \}\)\}/);
});

test("AG-093/AG-094: placeholder bước 4 được dịch, số thập phân theo ngôn ngữ, chip AI xóa blockPick", () => {
  const wz = read("components/views/WizardView.tsx");
  assert.match(wz, /placeholder=\{t\("Ví dụ: \{s\}", \{ s: t\("đổi màu Noel"\) \}\)\}/);
  assert.match(wz, /placeholder=\{t\("Ví dụ: \{s\}", \{ s: t\("sọc ngang xanh navy viền vàng"\) \}\)\}/);
  assert.equal(has("đổi màu Noel"), true);
  assert.equal(has("sọc ngang xanh navy viền vàng"), true);
  assert.match(wz, /const num = \(n: number \| string\) => \(lang === "en" \? String\(n\) : vn\(n\)\);/);
  assert.match(wz, /aiPrompt: s, aiImg: null, aiImgLabel: "", blockPick: undefined, err: \{\}/);
});
