import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { buildDatImportFormData, isDatRecord, listProjects, type ProjectRecord } from "@/lib/api";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

test("Thư viện: listProjects gửi kind khi chọn nguồn, mặc định chỉ mẫu vẽ trong app", async () => {
  const orig = globalThis.fetch;
  const urls: string[] = [];
  try {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      urls.push(String(input));
      return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;
    await listProjects("", "all", "new");
    await listProjects("", "all", "new", "dat");
    await listProjects("bo", "12G", "name", "all");
  } finally {
    globalThis.fetch = orig;
  }
  assert.ok(!urls[0].includes("kind="), "mặc định không gửi kind: Tạo mẫu mới › Từ thư viện chỉ thấy mẫu vẽ");
  assert.ok(urls[1].includes("kind=dat"));
  assert.ok(urls[2].includes("kind=all") && urls[2].includes("gauge=12G") && urls[2].includes("q=bo"));
});

test("Thư viện: form nạp .DAT có cỡ kim, bỏ ô trống", () => {
  const blob = new Blob([new Uint8Array([1, 2, 3])]);
  const fd = buildDatImportFormData(blob, { gauge: "12G", name: "  ", customer: "Khách A", tags: "bo cổ, polo" }, "a.DAT");
  assert.equal(fd.get("gauge"), "12G");
  assert.equal(fd.get("name"), null);
  assert.equal(fd.get("customer"), "Khách A");
  assert.equal(fd.get("tags"), "bo cổ, polo");
  assert.equal(fd.get("verified"), "false");
  assert.ok(fd.get("file") instanceof Blob);
});

test("Thư viện: isDatRecord chỉ nhận mẫu kind dat có dữ liệu .DAT", () => {
  const base = { id: "x", name: "a", customer: "", gauge: "12G", piece: "free", wcm: 1, hcm: 1, needles: 1, rows: 1,
    status: "Nháp", tags: [], origin: "", thumb: "", created: 0, updated: 0 } as const;
  assert.equal(isDatRecord({ ...base, kind: "dat", data: { dat: { pieces: [] } } } as unknown as ProjectRecord), true);
  assert.equal(isDatRecord({ ...base, kind: "app", data: { dat: {} } } as unknown as ProjectRecord), false);
  assert.equal(isDatRecord({ ...base, kind: "dat", data: {} } as unknown as ProjectRecord), false);
});

test("Ghi chữ .DAT chuyển từ Xuất xưởng sang Thư viện; Thư viện có chọn nguồn và thêm họa tiết từ ảnh", () => {
  const exp = read("components/views/ExportView.tsx");
  assert.ok(!exp.includes("CollarTextPanel") && !exp.includes("datWriteText"), "Xuất xưởng không còn panel ghi chữ");
  const lib = read("components/views/LibraryView.tsx");
  assert.ok(lib.includes('t("Chọn nguồn mẫu")') && lib.includes('t("Nạp .DAT có sẵn")'));
  assert.ok(read("components/views/MotifKho.tsx").includes("<MotifUpload"));
  assert.ok(lib.includes('t("Kho họa tiết")') && lib.includes('label: "Vẽ kỹ thuật"') && lib.includes('label: "Vẽ 3D"'));
  const item = read("components/views/DatItemView.tsx");
  for (const tab of ["Ghi chữ bo cổ", "Chỉnh kích thước", "Nhảy size", "Cắt họa tiết"]) assert.ok(item.includes(`"${tab}"`), tab);
  // David chốt 21/12: đổi khổ, nhảy size = lặp/cắt nguyên chu kỳ (DatResizePanel); Tính dáng vẫn khóa
  assert.ok(item.includes('mode="resize"') && item.includes('mode="grade"'), "Chỉnh kích thước, Nhảy size dùng DatResizePanel");
  assert.ok(read("components/views/DatResizePanel.tsx").includes('t("Tính dáng khi nhảy size")'), "Tính dáng khóa Đang phát triển");
  assert.ok(read("components/KnitApp.tsx").includes("<DatItemView"));
});
