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
  assert.ok(studio.includes(".filter(([tb]) => tabsOf(sstep, mode).includes(tb))") && studio.includes("const tabsOf = (n: SStep, md: Mode): Tab[] => SSTEPS[n - 1].tabs.filter("), "tab theo bước");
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

test("đặt mẫu con ở bước 1 thì sang Bố trí; kệ Mẫu dệt chỉ có ở một nơi, bước có công cụ đó (AG-100)", () => {
  const at = studio.indexOf("const stampAt = "), body = studio.slice(at, studio.indexOf("const act = ", at));
  assert.ok(body.includes("if (sstep === 1) goStep(2, true);"));
  assert.ok(studio.includes("const has = (tl: Tool) => stepTools(sstep).includes(tl)"));
  assert.match(studio, /\{has\("stamp"\) && <><i className="cut" \/>\s*<button [^\n]*onClick=\{openShelf\}[^\n]*t\("Thêm"\)/, "ẩn nút Thêm ở bước 3, 4");
  assert.equal(studio.split("Object.entries(STAMPS)").length, 2, "Mẫu dệt chỉ nằm ở kệ của bước Bố trí");
  assert.match(studio, /\{pane === "motif" && \([\s\S]{0,700}stamps=\{<div className="stamps">\s*\{Object\.entries\(STAMPS\)/, "kệ nằm trong bảng của bước Bố trí");
  assert.ok(studio.includes('inb(p) && stepTools(sstep).includes("stamp")) stampAt(id, p)'), "không thả được ở bước 3, 4");
});

test("quay lại từ Xuất xưởng thì giữ bước đang đứng và các bước đã mở", () => {
  assert.ok(studio.includes("STEP_MEM.set(stepKey, [sstep, smax])"));
  assert.ok(studio.includes("STEP_MEM.get(stepKey)?.[1] ?? 1"));
});

test("mọi công cụ của bước hiện thẳng ở cột trái, không giấu trong nút Thêm", () => {
  assert.ok(studio.includes("{TOOLS.filter(([tl]) => stepTools(sstep).includes(tl)).map(toolBtn)}"));
  assert.match(studio, /n: 1, [^\n]*tools: \["pen", "bucket", "pick", "hand", "ruler", "stamp"\]/);
});

test("nút Thêm mở kệ của bước Bố trí; hoa văn không bày ở nơi thứ hai", () => {
  const at = studio.indexOf("const openShelf = "), body = studio.slice(at, at + 260);
  assert.ok(body.includes("goStep(2, true)") && body.includes("setRclosed(false)"));
  assert.ok(!studio.includes("<MotifShelf"), "kho hoa văn chỉ nằm trong MotifPanel");
});

test("lấy màu xong thì cuộn len được chọn và quay về nét vẽ; giữ chuột không vẽ lây", () => {
  const at = studio.indexOf('tool === "pick" && first'), body = studio.slice(at, at + 700);
  assert.ok(body.includes("setPaint(v); setHit(") && body.includes("setTool(drawWith.current); down.current = false;"));
});

test("nhãn mặt sau chỉ hiện khi có sợi dài hoặc khi đang xem Sợi dài; bag đặc không được báo là ổn", () => {
  assert.ok(studio.includes('{g.list.length > 0 && <button type="button" className="pill warn"'));
  assert.ok(studio.includes('set.back === "bag" ? t("Mặt sau bag đặc: chưa kiểm sợi dài")'));
});
