/* Chụp ảnh đánh số cho popup Hướng dẫn vào public/huong-dan/. Chạy lại khi giao diện đổi.
   Cần app đang chạy (frontend 3000, backend 8000, thư viện có vài mẫu) và Playwright có sẵn trên máy chạy lệnh.
     node scripts/shoot-guide.mjs [http://localhost:3000] */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = fileURLToPath(new URL("../public/huong-dan/", import.meta.url));
const base = process.argv[2] ?? "http://localhost:3000";
mkdirSync(out, { recursive: true });
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
await page.addInitScript(() => { localStorage.setItem("knitai.opened", "1"); localStorage.setItem("knitai.theme", "light"); });

const nav = (h) => `.rail .nav a[href="#${h}"]`;
const btn = (text) => `button:has-text("${text}"):visible`;
const go = async (hash, wait) => { await page.goto(`${base}/#${hash}`); await page.waitForTimeout(wait); };
/** Khoanh và đánh số theo đúng thứ tự danh sách trong su-dung.md. Mục là [bộ chọn, lấy khung cha?]. */
async function shoot(name, marks) {
  const boxes = [];
  for (const [sel, parent] of marks) {
    let el = page.locator(sel).first();
    if (parent) el = el.locator("xpath=..");
    const b = await el.boundingBox();
    if (!b) throw new Error(`${name}: không thấy ${sel}`);
    boxes.push(b);
  }
  await page.evaluate((list) => list.forEach((b, i) => {
    const box = document.createElement("div"), n = document.createElement("b");
    box.className = "shot-mark";
    box.style.cssText = `position:fixed;z-index:999;left:${b.x - 3}px;top:${b.y - 3}px;width:${b.width + 6}px;height:${b.height + 6}px;border:2px dashed #d9540f;border-radius:8px`;
    n.textContent = i + 1;
    n.style.cssText = "position:absolute;left:-11px;top:-11px;width:24px;height:24px;border-radius:50%;background:#d9540f;color:#fff;font:700 13px/24px system-ui;text-align:center";
    box.append(n); document.body.append(box);
  }), boxes);
  await page.screenshot({ path: `${out}${name}.jpg`, type: "jpeg", quality: 78 });
  await page.evaluate(() => document.querySelectorAll(".shot-mark").forEach((e) => e.remove()));
}

await go("ao-3d/nhanh/1", 9000);
await shoot("bat-dau", [[nav("thu-vien")], [nav("tao-moi")], [nav("studio")], [nav("ao-3d")], [nav("xuat")], [nav("cai-dat")], [".rail-foot button.ghost"]]);
await go("thu-vien", 4000);
await shoot("thu-vien", [['input[type="search"], input[placeholder^="Tìm"]'], [btn("Đã dệt đạt"), true], [btn("Sửa từ mẫu đã dệt đạt") + ', a:has-text("Sửa từ mẫu đã dệt đạt")'], [btn("Nạp .DAT có sẵn") + ', label:has-text("Nạp .DAT có sẵn")'], [':is(button,a):text-is("Kho họa tiết")']]);
await go("tao-moi", 3000);
await shoot("tao-mau", [['h2:has-text("Hôm nay làm gì?")', true], [btn("Tiếp tục")]]);
await go("ao-3d", 8000);
await shoot("ao-3d", [[btn("Từng bước"), true], ['button:text-is("Trước"):visible', true], [btn("Bo cổ"), true], ['[role="tab"]:has-text("Kiểu áo")', true], [btn("Xuất cả áo")]]);
await page.locator('button:text-is("Thân trước"):visible').first().click(); await page.waitForTimeout(1500);
await page.locator(btn("Sửa thân trước ở Studio")).first().click(); await page.waitForTimeout(3000);
const skip = page.locator(btn("Bỏ qua")); // lời chỉ dẫn lần đầu che lưới
if (await skip.count()) { await skip.first().click(); await page.waitForTimeout(500); }
await page.locator(".ssteps-next").click(); await page.waitForTimeout(1500); // bước Bố trí: kệ "Thêm vào vải" mở sẵn
await shoot("studio", [[".cad-top .ssteps-next"], [".toolcard"], [".vpick"], [".cad-dock .prail"], [".cad-dock .yarns"], [".cad-right"]]);
await page.evaluate(() => { location.hash = "#xuat"; }); await page.waitForTimeout(6000);
await shoot("xuat-xuong", [[".xp-checks", true], [".xp-tiles", true], [".xp-view"], [".xp-form"], [btn("Tạo gói .zip")]]);
await go("thu-muc", 3000);
await shoot("cai-dat", [[':is(a,button):text-is("Bảng size xưởng")', true], ['h2:has-text("Thư mục thư viện mẫu")', true], ['h2:has-text("Mật độ từ miếng thử")', true]]);
console.log(`ảnh -> ${out}`);
await browser.close();
