import assert from "node:assert/strict";
import test from "node:test";
import { buildDatTextFormData, type DatCheckReport } from "@/lib/api";
import { datText } from "@/lib/i18n/dat";
import { EN } from "@/lib/i18n/en";
import { DAT_CHECK_LABELS, datCheckGate, sortFindings } from "@/lib/knit/datCheck";

const report = (over: Partial<DatCheckReport>): DatCheckReport => ({
  status: "x", file: "a-KNITAI.DAT", source: "a.DAT", ok: true, errors: 0, warnings: 0, not_run: {}, width: 10, height: 10, findings: [], ...over,
});

test("UI-009: a red error locks download and save; warnings and a missing report do not", () => {
  assert.deepEqual(datCheckGate(undefined), { checked: false, blocked: false });
  assert.deepEqual(datCheckGate(report({ warnings: 2, findings: [{ level: "warning", check: "float", message: "m", piece: 1 }] })), { checked: true, blocked: false });
  assert.deepEqual(datCheckGate(report({ ok: false, errors: 1 })), { checked: true, blocked: true });
});

test("UI-009: findings are listed red, then yellow, then info, keeping server order within a level", () => {
  const f = (level: "error" | "warning" | "info", message: string) => ({ level, check: "codes", message, piece: null });
  assert.deepEqual(sortFindings([f("info", "i"), f("warning", "w1"), f("error", "e"), f("warning", "w2")]).map((x) => x.message), ["e", "w1", "w2", "i"]);
});

test("UI-009: the write request sends the pattern gauge only when known", () => {
  const blob = new Blob([new Uint8Array([1])]);
  assert.equal(buildDatTextFormData(blob, { text: "A" }).get("gauge"), null);
  assert.equal(buildDatTextFormData(blob, { text: "A", gauge: "7G" }).get("gauge"), "7G");
});

test("UI-009: check labels and dat_check messages have English", () => {
  for (const vi of Object.values(DAT_CHECK_LABELS)) assert.ok(EN[vi], vi);
  assert.equal(
    datText("Mã điều khiển nằm trong vùng kim (mã: số ô) {150: 3}, ô đầu tiên x=12, y=40. Mã 100 đến 199 chỉ được ở cột chức năng; màu 101 trở lên của Jacquard, Intarsia phải qua Dev. trong KnitPaint trước", "en"),
    "Control codes inside the needle area (code: cells) {150: 3}, first cell x=12, y=40. Codes 100 to 199 belong only in the function columns; Jacquard and Intarsia colours 101 and up must go through Dev. in KnitPaint first",
  );
  assert.equal(datText("Sợi bỏ qua quá 12 kim giữa hai mũi dệt (ngưỡng 12G tạm): 3 hàng, dài nhất 20 kim ở x=5, y=6", "en"),
    "Yarn floats over more than 12 needles between two knit stitches (provisional 12G limit): 3 rows, longest 20 needles at x=5, y=6");
  assert.match(datText("Cò có thể phải kéo sợi từ 30 kim trở lên giữa hai vùng dệt (K11, ngưỡng sổ tay Hengqiang, có chỗ trên 80 kim, chưa tách được cò nào dệt vùng nào): 2 hàng, dài nhất 90 kim ở x=1, y=2", "en"), /^A carrier .*some over 80 needles.*: 2 rows, longest 90 needles at x=1, y=2$/);
  assert.match(datText("Cò có thể phải kéo sợi từ 30 kim trở lên giữa hai vùng dệt (K11, ngưỡng sổ tay Hengqiang, chưa tách được cò nào dệt vùng nào): 2 hàng, dài nhất 40 kim ở x=1, y=2", "en"), /^A carrier .*: 2 rows, longest 40 needles at x=1, y=2$/);
  assert.equal(datText("Option Line khác file gốc ở cột L1, R3 (4 ô)", "en"), "The Option Line differs from the original file in columns L1, R3 (4 cells)");
  assert.equal(datText("không có file gốc để so", "en"), "no original file to compare with");
  // Vietnamese stays exactly what the API returned
  assert.equal(datText("Header khác file gốc", "vi"), "Header khác file gốc");
});
