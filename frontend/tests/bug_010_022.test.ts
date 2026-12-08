import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { chooseSaveToast } from "@/components/views/VariantsView";
import { ApiError } from "@/lib/api";
import { translate, type TFn } from "@/lib/i18n";
import { EN } from "@/lib/i18n/en";
import { CODE_EN, GROUP_EN, OPTION_EN } from "@/lib/knit/stitchCodes";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const EN_PATH = path.resolve(THIS_DIR, "../src/lib/i18n/en.ts");

const tVi: TFn = (vi, vars) => translate("vi", vi, vars);
const tEn: TFn = (vi, vars) => translate("en", vi, vars);

test("AG-010: chooseSaveToast reports saved state in VI and EN", () => {
  assert.equal(
    chooseSaveToast("Mẫu A", true, true, null, tVi),
    "Đã tạo “Mẫu A” và lưu nháp vào thư viện",
  );
  assert.equal(
    chooseSaveToast("Mẫu A", true, true, null, tEn),
    "Created “Mẫu A” and saved a draft to the library",
  );
});

test("AG-010: chooseSaveToast reports disconnected state when offline or ApiError status 0", () => {
  for (const online of [false, null] as const) {
    assert.equal(
      chooseSaveToast("Mẫu A", online, false, null, tVi),
      "Đã tạo “Mẫu A”. Chưa lưu được vì chưa kết nối máy chủ.",
    );
    assert.equal(
      chooseSaveToast("Mẫu A", online, false, null, tEn),
      "Created “Mẫu A”. Not saved because the server is not connected.",
    );
  }

  const netErr = new ApiError("Chưa kết nối được máy chủ KnitAI. Kiểm tra cửa sổ chạy backend.", 0);
  assert.equal(
    chooseSaveToast("Mẫu A", true, false, netErr, tVi),
    "Đã tạo “Mẫu A”. Chưa lưu được vì chưa kết nối máy chủ.",
  );
  assert.equal(
    chooseSaveToast("Mẫu A", true, false, netErr, tEn),
    "Created “Mẫu A”. Not saved because the server is not connected.",
  );
});

test("AG-010: chooseSaveToast surfaces server/save error instead of offline message when online", () => {
  const err403 = new ApiError("Máy chủ báo lỗi 403", 403);
  const vi403 = chooseSaveToast("Mẫu A", true, false, err403, tVi);
  const en403 = chooseSaveToast("Mẫu A", true, false, err403, tEn);
  assert.equal(vi403, "Đã tạo “Mẫu A”, nhưng chưa lưu được: Máy chủ báo lỗi 403");
  assert.equal(en403, "Created “Mẫu A”, but could not save: Máy chủ báo lỗi 403");
  assert.ok(!vi403.includes("chưa kết nối máy chủ"));
  assert.ok(!en403.includes("not connected"));

  const err422 = new ApiError("Tên mẫu quá dài", 422);
  assert.equal(
    chooseSaveToast("Mẫu A", true, false, err422, tVi),
    "Đã tạo “Mẫu A”, nhưng chưa lưu được: Tên mẫu quá dài",
  );

  const genericErr = new Error("Disk full");
  assert.equal(
    chooseSaveToast("Mẫu A", true, false, genericErr, tEn),
    "Created “Mẫu A”, but could not save: Disk full",
  );
});

test("AG-010: chooseSaveToast falls back to generic save error on blank or non-Error", () => {
  for (const blank of [new Error("   "), null, "unknown"]) {
    assert.equal(
      chooseSaveToast("Mẫu A", true, false, blank, tVi),
      "Đã tạo “Mẫu A”, nhưng chưa lưu được: Không lưu được",
    );
    assert.equal(
      chooseSaveToast("Mẫu A", true, false, blank, tEn),
      "Created “Mẫu A”, but could not save: Could not save",
    );
  }
});

test("AG-022: en.ts has no duplicate manual keys or keys overridden by stitch/group/option spreads", () => {
  const src = fs.readFileSync(EN_PATH, "utf8");
  const seen = new Map<string, number>();
  const duplicates: string[] = [];
  const overridden: string[] = [];

  const spreadKeys = new Set([
    ...Object.keys(CODE_EN),
    ...Object.keys(GROUP_EN),
    ...Object.keys(OPTION_EN),
  ]);

  src.split("\n").forEach((line, idx) => {
    const m = line.match(/^\s*"((?:[^"\\]|\\.)+)":\s*"((?:[^"\\]|\\.)*)"/);
    if (!m) return;
    const key = JSON.parse(`"${m[1]}"`) as string;
    if (seen.has(key)) duplicates.push(`${key} (lines ${seen.get(key)} & ${idx + 1})`);
    seen.set(key, idx + 1);
    if (spreadKeys.has(key)) overridden.push(`${key} (line ${idx + 1})`);
  });

  assert.deepEqual(duplicates, []);
  assert.deepEqual(overridden, []);
  assert.equal(seen.size > 500, true);
});

test("AG-022: stale unused stitch keys are removed while CODE_EN and AG-010 keys remain present", () => {
  assert.equal("Dệt phải + chuyển sang phải" in EN, false);
  assert.equal("Dệt phải + chuyển sang trái" in EN, false);

  assert.equal(EN["Đã tạo “{name}”, nhưng chưa lưu được: {err}"], "Created “{name}”, but could not save: {err}");
  for (const key of [
    "Dệt mặt phải",
    "Dệt mặt trái",
    "Dệt hai mặt",
    "Bắt sợi mặt trước",
    "Bắt sợi mặt sau",
    "Bỏ mũi (sợi chạy qua)",
    "Trống (không dệt)",
  ]) {
    assert.equal(EN[key], CODE_EN[key]);
  }
});
