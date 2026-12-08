import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const TESTS_DIR = path.dirname(fileURLToPath(import.meta.url));
const SRC_DIR = path.resolve(TESTS_DIR, "../src");
const EXTENSIONS = [".ts", ".tsx", ".mts", ".js", ".mjs", ".json"];

function probeFile(basePath) {
  if (fs.existsSync(basePath) && fs.statSync(basePath).isFile()) return basePath;
  for (const ext of EXTENSIONS) {
    const candidate = basePath + ext;
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  for (const indexName of ["index.ts", "index.tsx", "index.js"]) {
    const candidate = path.join(basePath, indexName);
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const found = probeFile(path.join(SRC_DIR, specifier.slice(2)));
    if (found) return { url: pathToFileURL(found).href, shortCircuit: true };
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
    const parentDir = path.dirname(fileURLToPath(context.parentURL));
    const found = probeFile(path.resolve(parentDir, specifier));
    if (found) return { url: pathToFileURL(found).href, shortCircuit: true };
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  if (!url.startsWith("file:") || url.includes("/node_modules/")) {
    return nextLoad(url, context);
  }
  const filePath = fileURLToPath(url);
  if (filePath.endsWith(".json")) {
    const raw = fs.readFileSync(filePath, "utf8");
    return { format: "module", source: `export default ${raw};`, shortCircuit: true };
  }
  if (filePath.endsWith(".ts") || filePath.endsWith(".tsx") || filePath.endsWith(".mts")) {
    const sourceText = fs.readFileSync(filePath, "utf8");
    const transpiled = ts.transpileModule(sourceText, {
      fileName: filePath,
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
        esModuleInterop: true,
        resolveJsonModule: true,
      },
    });
    return { format: "module", source: transpiled.outputText, shortCircuit: true };
  }
  return nextLoad(url, context);
}
