import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import {
  API_URL,
  ApiError,
  buildDatTextFormData,
  datInspect,
  datWriteText,
  decodeBase64ToBytes,
  errorText,
} from "@/lib/api";
import { translate } from "@/lib/i18n";
import { EN } from "@/lib/i18n/en";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_ROOT = path.resolve(THIS_DIR, "..");

test("UI-008: buildDatTextFormData serializes required/optional fields and omits unset nullables", () => {
  const blob = new Blob([new Uint8Array([0x53, 0x44, 0x53])], { type: "application/octet-stream" });

  const minimal = buildDatTextFormData(blob, { text: "KIM 12G" }, "bo-co.dat");
  assert.equal(minimal.get("text"), "KIM 12G");
  assert.equal(minimal.get("piece"), null);
  assert.equal(minimal.get("x"), null);
  assert.equal(minimal.get("y"), null);
  assert.equal(minimal.get("ink"), null);
  assert.equal(minimal.get("rotate180"), "false");
  assert.equal(minimal.get("panel"), "false");
  assert.equal(minimal.get("allow_structure_change"), "false");

  const full = buildDatTextFormData(blob, {
    text: "CỔ 12G",
    piece: 2,
    x: 0,
    y: 12,
    ink: 1,
    stroke_x: 3,
    stroke_y: 4,
    spacing: 2,
    rotate180: true,
    panel: true,
    allow_structure_change: true,
  }, "bo-co.dat");
  assert.equal(full.get("text"), "CỔ 12G");
  assert.equal(full.get("piece"), "2");
  assert.equal(full.get("x"), "0");
  assert.equal(full.get("y"), "12");
  assert.equal(full.get("ink"), "1");
  assert.equal(full.get("stroke_x"), "3");
  assert.equal(full.get("stroke_y"), "4");
  assert.equal(full.get("spacing"), "2");
  assert.equal(full.get("rotate180"), "true");
  assert.equal(full.get("panel"), "true");
  assert.equal(full.get("allow_structure_change"), "true");
});

test("UI-008: datInspect and datWriteText call P4 endpoints with FormData and surface Vietnamese detail errors", async () => {
  const origFetch = globalThis.fetch;
  const calls: { url: string; method?: string; isFormData: boolean; headers?: HeadersInit }[] = [];
  const sampleBlob = new Blob([new Uint8Array([1, 2, 3])], { type: "application/octet-stream" });

  try {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, method: init?.method, isFormData: init?.body instanceof FormData, headers: init?.headers });
      if (url.endsWith("/api/dat/inspect")) {
        return new Response(JSON.stringify({
          status: "thử nghiệm, chưa dệt kiểm chứng",
          width: 160,
          height: 54,
          compressed: true,
          pieces: [{ index: 1, x: 40, y: 0, width: 80, height: 54, option_line: true, codes: { "1": 2160, "2": 2160 } }],
        }), { status: 200, headers: { "Content-Type": "application/json" } });
      }
      return new Response(JSON.stringify({
        filename: "bo-co-KNITAI.DAT",
        dat_base64: btoa("ABC"),
        before_png: "data:image/png;base64,AA==",
        after_png: "data:image/png;base64,BB==",
        report: {
          status: "thử nghiệm, chưa dệt kiểm chứng",
          text: "KIM",
          drawing: { width: 160, height: 54, compressed: true },
          piece: { index: 1, x: 40, y: 0, width: 80, height: 54, option_line: true },
          text_box: { x: 60, y: 12, width: 20, height: 15, y_from_bottom: 27 },
          region: { x: 58, y: 10, width: 24, height: 19 },
          panel: true,
          background_codes: [1, 2],
          ink_code: 1,
          letter_cells: 90,
          contrast: 1.0,
          diff: {
            same_size: true,
            header_same: true,
            palette_same: true,
            wrapper_same: true,
            changed: 210,
            bbox: [58, 10, 24, 19],
            by_region: { chu: 210 },
            outside: 0,
            code_changes: { "2->1": 210 },
            only_inside_regions: true,
          },
          warnings: ["Nền quanh chữ đổi thành mã 2: chỗ này mất gân nên kém co giãn hơn phần bo xung quanh"],
        },
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;

    const inspected = await datInspect(sampleBlob, "bo-co.dat");
    assert.equal(inspected.width, 160);
    assert.equal(inspected.pieces[0]?.index, 1);

    const written = await datWriteText(sampleBlob, { text: "KIM", panel: true }, "bo-co.dat");
    assert.equal(written.filename, "bo-co-KNITAI.DAT");
    assert.deepEqual([...decodeBase64ToBytes(written.dat_base64)], [65, 66, 67]);

    assert.equal(calls.length, 2);
    assert.equal(calls[0].url, `${API_URL}/api/dat/inspect`);
    assert.equal(calls[1].url, `${API_URL}/api/dat/text`);
    assert.ok(calls.every((c) => c.method === "POST" && c.isFormData && c.headers === undefined));

    for (const [status, detail] of [
      [400, "File rỗng"],
      [413, "File .DAT quá lớn (tối đa 8 MB)"],
      [422, "Chữ tối đa 40 ký tự"],
    ] as const) {
      globalThis.fetch = (async () => new Response(JSON.stringify({ detail }), {
        status,
        headers: { "Content-Type": "application/json" },
      })) as typeof fetch;
      await assert.rejects(
        () => datWriteText(sampleBlob, { text: "A" }),
        (err: unknown) => err instanceof ApiError
          && err.status === status
          && errorText(err, (vi) => translate("vi", vi), "fallback") === detail
          && errorText(err, (vi) => translate("en", vi), "fallback") === detail,
      );
    }
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("UI-008: DatTextPanel (Thư viện › mẫu .DAT) enforces experimental badge, verbatim warnings, conditional outside warning, and complete i18n", () => {
  // Panel ghi chữ chuyển từ Xuất xưởng sang Thư viện mẫu (21/12): kiểm cùng các yêu cầu trên file mới.
  const src = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/views/DatTextPanel.tsx"), "utf8");
  const item = fs.readFileSync(path.join(FRONTEND_ROOT, "src/components/views/DatItemView.tsx"), "utf8");

  assert.ok(src.includes('t("Thử nghiệm, chưa dệt kiểm chứng")'), "Fixed experimental label missing");
  assert.ok(item.includes('t("Ghi chữ vào bo cổ")'), "Collar text tab missing");
  assert.ok(src.includes("rep.warnings.map((w, idx) =>"), "Must render report.warnings verbatim");
  assert.ok(src.includes("rep.diff.changed") && src.includes("rep.diff.outside"), "Must display diff.changed & diff.outside");
  assert.ok(src.includes("rep.diff.outside !== 0"), "Outside warning must guard on diff.outside !== 0");
  assert.ok(src.includes('href={downloadData.url} download={result.filename}'), "Must expose unlocked download link");
  assert.equal(/id="datText"[^>]*maxLength/.test(src), false, "Text input must not clamp at 40 in HTML so API error shows");

  const tKeys = [...new Set([...src.matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1]))];
  const missingEn = tKeys.filter((k) => !(k in EN));
  assert.deepEqual(missingEn, [], `Missing English translations in en.ts: ${missingEn.join(", ")}`);
});
