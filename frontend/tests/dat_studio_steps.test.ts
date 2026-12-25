/* Studio 5 bước cho mẫu .DAT (bản vẽ 22/12): trang "Sửa .DAT có sẵn" gộp vào Studio. */
import test from "node:test";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

test("mẫu .DAT mở trong Studio, đường cũ của Thư viện vẫn mở được", () => {
  const app = read("components/KnitApp.tsx");
  assert.ok(app.includes('route === "studio" && (parts[1] === "dat" && parts[2] ? <DatItemView'), "studio/dat/<id> mở Studio .DAT");
  assert.ok(app.includes('route === "thu-vien" && (parts[1] === "dat"'), "liên kết cũ thu-vien/dat/<id> vẫn chạy");
  assert.ok(app.includes('parts[1] !== "dat" && !!app.doc'), "Studio .DAT cuộn như trang thường");
  const lib = read("components/views/LibraryView.tsx");
  assert.ok(lib.includes('go("studio/dat/"') && !lib.includes('go("thu-vien/dat/"'));
});

test("5 bước: Sửa .DAT ở bước 1, khổ và nhảy size ở bước 2", () => {
  const v = read("components/views/DatItemView.tsx");
  for (const s of ["Họa tiết", "Bố trí", "Cách dệt", "Kiểm tra", "Xuất"]) assert.ok(v.includes(`t: "${s}"`), s);
  assert.ok(v.includes('className="stepper"') && v.includes('t("Tiếp: {s}"'));
  const s1 = v.slice(v.indexOf("{step === 1 &&"), v.indexOf("{step === 2 &&"));
  assert.ok(s1.includes("<DatTextPanel") && s1.includes("cutMotifs"), "bước 1: đổi chữ, cắt họa tiết");
  const s2 = v.slice(v.indexOf("{step === 2 &&"), v.indexOf("{step === 3 &&"));
  assert.ok(s2.includes('mode="resize"') && s2.includes('mode="grade"'), "bước 2: khổ và nhảy size");
  const s4 = v.slice(v.indexOf("{step === 4 &&"), v.indexOf("{step === 5 &&"));
  assert.ok(s4.includes("<DatCheckList file={file}"), "bước 4: kiểm đúng bản đang làm");
  assert.ok(!s4.includes("Xuất xưởng"), "không dẫn sang Xuất xưởng, nơi không nhận .DAT");
  const s5 = v.slice(v.indexOf("{step === 5 &&"));
  assert.ok(s5.includes("splitPieces") && v.includes("await datSplit(file, rec.gauge)"), "bước 5: mỗi mảnh một file");
});
