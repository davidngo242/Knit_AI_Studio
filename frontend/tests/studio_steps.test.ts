/* Studio 5 bước (bản vẽ 21/12): mỗi bước chỉ hiện bảng và công cụ cần cho bước đó, nút Tiếp mở bước sau. */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../src");
const studio = fs.readFileSync(path.join(SRC, "components/views/StudioView.tsx"), "utf8");

test("5 bước đúng thứ tự, bước 5 sang Xuất xưởng", () => {
  const names = [...studio.matchAll(/\{ n: (\d), t: "([^"]+)"/g)].map((m) => `${m[1]}:${m[2]}`);
  assert.deepEqual(names, ["1:Họa tiết", "2:Bố trí", "3:Cách dệt", "4:Kiểm tra", "5:Xuất xưởng"]);
  assert.ok(studio.includes('if (n === 5) { setSmax(5); go("xuat"); return; }'));
});

test("bảng và công cụ lọc theo bước; bước chưa tới bị khóa", () => {
  assert.ok(studio.includes(".filter(([tb]) => SSTEPS[sstep - 1].tabs.includes(tb))"), "tab theo bước");
  assert.ok(studio.includes(".filter(([tl]) => stepTools(sstep).includes(tl))"), "công cụ theo bước");
  assert.ok(studio.includes("stepTools(sstep).includes(m)) chooseTool(m)"), "phím tắt không chọn công cụ bị ẩn");
  assert.ok(studio.includes("const lockd = st.n > smax;") && studio.includes("disabled={lockd}"));
  assert.ok(studio.includes('t("Tiếp: {s}"'), "nút Tiếp luôn có");
});

test("đặt họa tiết thì sang Bố trí, nơi có công cụ kéo", () => {
  const body = studio.slice(studio.indexOf("const toMove = () => {"), studio.indexOf("const toMove = () => {") + 300);
  assert.ok(body.includes('setSstepS(2)') && body.includes('setTool("move")'));
  assert.ok(!/[^.]setTool\("move"\)/.test(studio.replace(body, "")), "mọi chỗ khác gọi toMove()");
});

test("đặt mẫu con ở bước 1 thì sang Bố trí; dải Mẫu con chỉ hiện ở bước có công cụ đó (AG-100)", () => {
  const at = studio.indexOf("const stampAt = "), body = studio.slice(at, studio.indexOf("const act = ", at));
  assert.ok(body.includes("if (sstep === 1) goStep(2, true);"));
  assert.ok(studio.includes("const has = (tl: Tool) => stepTools(sstep).includes(tl)"));
  assert.match(studio, /\{has\("stamp"\) && <><i className="cut" \/>\s*<Pop [^\n]*t\("Thêm"\)/, "ẩn nút Thêm (có Mẫu dệt) ở bước 3, 4");
  assert.equal(studio.split("Object.entries(STAMPS)").length, 2, "Mẫu dệt chỉ nằm trong nút Thêm");
  assert.ok(studio.includes('inb(p) && stepTools(sstep).includes("stamp")) stampAt(id, p)'), "không thả được ở bước 3, 4");
});

test("quay lại từ Xuất xưởng thì giữ bước đang đứng và các bước đã mở", () => {
  assert.ok(studio.includes("STEP_MEM.set(stepKey, [sstep, smax])"));
  assert.ok(studio.includes("STEP_MEM.get(stepKey)?.[1] ?? 1"));
});

test("Lấy màu, Kéo, làm lại không mất khi cột trái gọn lại: nằm trong nút Thêm, hiện ra khi đang dùng", () => {
  assert.ok(studio.includes('.filter(([tl]) => !tucked(tl) || tool === tl).map(toolBtn)'), "công cụ đang dùng luôn thấy");
  assert.ok(studio.includes('TOOLS.filter(([tl]) => tucked(tl)).map('), "công cụ đã gom có trong nút Thêm");
  assert.ok(studio.includes('mode === "basic" && has("stamp") && (tl === "pick" || tl === "hand")'), "chỉ gom ở bước có nút Thêm");
});
