import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { translate } from "@/lib/i18n";
import { EN } from "@/lib/i18n/en";
import { AUTO_TUCK_LABEL, PIECES, PRODUCTS, pieceOf } from "@/lib/knit/constants";

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(THIS_DIR, "../..");

function parseQuotedList(block: string): string[] {
  return [...block.matchAll(/"([^"]+)"/g)].map((m) => m[1]);
}

function parsePyLiteral(relPath: string, symbol: string): string[] {
  const src = fs.readFileSync(path.join(REPO_ROOT, relPath), "utf8");
  const m = src.match(new RegExp(`${symbol}\\s*=\\s*Literal\\[([\\s\\S]*?)\\]`));
  assert.ok(m, `Missing ${symbol} = Literal[...] in ${relPath}`);
  return parseQuotedList(m[1]);
}

test("AG-024: frontend PieceId, PIECES, PROJECTS/PRODUCTS and backend Piece schemas stay in parity (all 13 pieces)", () => {
  const expected = [
    "polo", "cuff", "body", "vest", "uneck", "vneck",
    "front", "back", "sleeve", "placket", "hemband", "scarf", "free",
  ];
  const typesSrc = fs.readFileSync(path.join(REPO_ROOT, "frontend/src/lib/knit/types.ts"), "utf8");
  const typeMatch = typesSrc.match(/export\s+type\s+PieceId\s*=([\s\S]*?);/);
  assert.ok(typeMatch, "Missing PieceId union in frontend/src/lib/knit/types.ts");
  const tsUnion = parseQuotedList(typeMatch[1]);

  const projectsPy = parsePyLiteral("backend/app/api/projects.py", "Piece");
  const intentPy = parsePyLiteral("backend/app/ai/intent.py", "Piece");
  const constantsIds = PIECES.map((p) => p.id);

  assert.deepEqual(tsUnion, expected);
  assert.deepEqual(constantsIds, expected);
  assert.deepEqual(projectsPy, expected);
  assert.deepEqual(intentPy, expected);

  for (const id of expected) {
    assert.equal(pieceOf(id).id, id, `pieceOf(${id}) should resolve to itself`);
  }
  const allowed = new Set(expected);
  for (const product of PRODUCTS) {
    for (const part of product.parts) {
      assert.ok(allowed.has(part.piece), `Unexpected part.piece '${part.piece}' in PRODUCTS.${product.id}`);
    }
  }
});

test("AG-012: StudioView, ExportView, help.ts, and en.ts share unified AUTO_TUCK_LABEL", () => {
  assert.equal(AUTO_TUCK_LABEL, "Tự chèn mũi bắt sợi");
  assert.equal(translate("vi", AUTO_TUCK_LABEL), "Tự chèn mũi bắt sợi");
  assert.equal(translate("en", AUTO_TUCK_LABEL), "Auto-insert tuck stitches");
  assert.equal(EN[AUTO_TUCK_LABEL], "Auto-insert tuck stitches");

  const studioSrc = fs.readFileSync(path.join(REPO_ROOT, "frontend/src/components/views/StudioView.tsx"), "utf8");
  const exportSrc = fs.readFileSync(path.join(REPO_ROOT, "frontend/src/components/views/ExportView.tsx"), "utf8");
  const helpSrc = fs.readFileSync(path.join(REPO_ROOT, "frontend/src/components/help.ts"), "utf8");

  assert.ok(studioSrc.includes("{t(AUTO_TUCK_LABEL)}"), "StudioView must use {t(AUTO_TUCK_LABEL)}");
  assert.ok(exportSrc.includes("{t(AUTO_TUCK_LABEL)}"), "ExportView must use {t(AUTO_TUCK_LABEL)}");
  assert.equal(studioSrc.includes("Để engine chèn mũi bắt sợi"), false);
  assert.equal(exportSrc.includes("Tự bắt sợi"), false);

  const expectedHelpLine = `“${AUTO_TUCK_LABEL}” là luật chia đều của engine, không phải AI.`;
  assert.ok(helpSrc.includes(expectedHelpLine), "help.ts should cite unified AUTO_TUCK_LABEL");
  assert.equal(
    translate("en", expectedHelpLine),
    "“Auto-insert tuck stitches” is the engine's even-spacing rule, not AI.",
  );
});
