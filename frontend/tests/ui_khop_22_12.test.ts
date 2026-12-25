import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { freshWz } from "@/components/store";
import { listProjects } from "@/lib/api";
import { EN } from "@/lib/i18n/en";
import { MACHINES, PRODUCTS, locatePiece } from "@/lib/knit/constants";
import { productOf } from "@/lib/knit/kit";
import { FILL_MAX, floodFill, lineCells } from "@/lib/knit/paint";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const read = (rel: string) => fs.readFileSync(path.join(SRC, rel), "utf8");

test("25/12: Thư viện gom ba cách bắt đầu vào một nút Tạo mẫu mới, nguồn mặc định Đã dệt đạt", () => {
  const lib = read("components/views/LibraryView.tsx");
  assert.match(lib, /<Pop cls="btn primary"[^>]*label=\{t\("Tạo mẫu mới"\)\}/);
  for (const act of ["newDesign()", "editKnitted()", "setImporting(true)"]) assert.ok(lib.includes(`close(); ${act}; }}`), act);
  assert.doesNotMatch(read("components/KnitApp.tsx"), /\["tao-moi", "plus"/, "thanh bên không còn mục Tạo mẫu mới");
  assert.match(lib, /useState<LibSource>\(ao \? "garment" : "ok"\)/);
  assert.ok(lib.indexOf('{ id: "ok", label: "Đã dệt đạt" }') < lib.indexOf('{ id: "all", label: "Tất cả" }'));
});

test("22/12: listProjects gửi kind=ok cho nguồn Đã dệt đạt", async () => {
  const orig = globalThis.fetch;
  const urls: string[] = [];
  try {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      urls.push(String(input));
      return new Response("[]", { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;
    await listProjects("", "all", "new", "ok");
  } finally {
    globalThis.fetch = orig;
  }
  assert.ok(urls[0].includes("kind=ok"));
});

test("22/12: máy mặc định là KnitPaint → .000 (Weihuan, Jinhao); HQ-PDS vẫn còn nhưng không mặc định", () => {
  assert.equal(MACHINES[0].id, "apex3");
  assert.match(MACHINES[0].label, /^KnitPaint → \.000 \(Weihuan .*Jinhao /);
  assert.ok(MACHINES.some((m) => m.id === "hq_pds"));
  assert.ok(EN[MACHINES[0].label] !== undefined);
});

test("22/12: chữ dễ hiểu, không còn 'float' hay 'Độ sạch nhiễu' trong chữ giao diện tiếng Việt", () => {
  const files = ["components/views/StudioView.tsx", "components/views/WizardView.tsx", "components/views/VariantsView.tsx", "components/views/MotifKho.tsx",
    "components/views/MotifUpload.tsx", "components/views/SegmentPanel.tsx", "components/views/SettingsView.tsx", "components/views/ProcessingView.tsx",
    "lib/knit/checks.ts", "lib/knit/variants.ts", "components/help.ts"];
  for (const f of files) {
    const keys = [...read(f).matchAll(/\bt\(\s*"([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(keys.filter((k) => /float/i.test(k)), [], f);
  }
  assert.ok(read("components/views/StudioView.tsx").includes('t("Xóa chấm lẻ")'));
  assert.ok(read("components/views/StudioView.tsx").includes('t("Sợi dài mặt sau tối đa")'));
  assert.equal(EN["Độ sạch nhiễu"], undefined);
});

test("22/12: Tạo mẫu mới bước 1 hỏi Hôm nay làm gì, mặc định bo cổ polo 12G", () => {
  const wz = read("components/views/WizardView.tsx");
  assert.ok(wz.includes('t("Hôm nay làm gì?")'));
  for (const id of ["fix", "collar", "round", "other"]) assert.ok(wz.includes(`{ id: "${id}", n: `), id);
  const w = freshWz();
  assert.equal(w.product, "collar");
  assert.equal(w.gauge, "12G");
  assert.equal(w.task, null);
  const collar = productOf("collar");
  assert.equal(collar.parts.length, 1);
  assert.equal(collar.parts[0].piece, "polo");
  assert.equal(PRODUCTS[0].id, "collar");
  assert.equal(locatePiece("polo").product.id, "collar");
  // bảng số đo thu gọn: chỉ mảnh vẽ trước ở size gốc, nút Xem đủ
  assert.match(wz, /measFull \|\| !act \? visibleParts\(kit, prod\) : \[act\.pt\]/);
  assert.ok(wz.includes('"Xem đủ {n} mảnh, size S–XL ({c} ô)"'));
});

test("22/12: bút nối nét liền khi rê nhanh", () => {
  assert.deepEqual(lineCells([0, 0], [0, 3]), [[0, 0], [0, 1], [0, 2], [0, 3]]);
  assert.deepEqual(lineCells([2, 2], [0, 0]), [[2, 2], [1, 1], [0, 0]]);
  const l = lineCells([0, 0], [3, 7]);
  assert.deepEqual(l[0], [0, 0]);
  assert.deepEqual(l[l.length - 1], [3, 7]);
  for (let i = 1; i < l.length; i++) assert.ok(Math.abs(l[i][0] - l[i - 1][0]) <= 1 && Math.abs(l[i][1] - l[i - 1][1]) <= 1, "không hở ô");
  const studio = read("components/views/StudioView.tsx");
  assert.ok(studio.includes("lineCells(last, p)"), "bút dùng lineCells");
  assert.ok(studio.includes("st.h.n = st.add.length"), "cả nét là một bước hoàn tác");
});

test("22/12: tô loang đổ hết vùng, chạm giới hạn thì báo", () => {
  const H = 3, W = 4, g = [[0, 0, 1, 0], [0, 1, 1, 0], [0, 0, 0, 0]];
  const all = floodFill([0, 0], H, W, (r, c) => g[r][c], () => true, 2);
  assert.equal(all.capped, false);
  assert.equal(all.edits.length, 9);
  const cut = floodFill([0, 0], H, W, (r, c) => g[r][c], () => true, 2, 4);
  assert.equal(cut.capped, true);
  assert.equal(cut.edits.length, 4);
  assert.equal(floodFill([0, 0], H, W, (r, c) => g[r][c], () => true, 0).edits.length, 0, "cùng màu thì không tô");
  assert.equal(floodFill([0, 0], H, W, (r, c) => g[r][c], (r, c) => c < 1, 2).edits.length, 3, "chỉ ô trong mảnh");
  assert.ok(FILL_MAX >= 576 * 1000);
  assert.ok(read("components/views/StudioView.tsx").includes('"Tô vùng dừng ở {n} ô (giới hạn mỗi lần tô). Bấm tô tiếp vào phần còn lại."'));
});
