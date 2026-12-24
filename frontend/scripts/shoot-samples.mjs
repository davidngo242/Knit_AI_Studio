/* Chụp lại ảnh áo mẫu của màn mở đầu vào public/mau-ao/. Chạy sau khi hình 3D hoặc lib/garment/samples.ts đổi.
   Cần app đang chạy (frontend cổng 3000, backend cổng 8000) và Playwright có sẵn trên máy chạy lệnh.
     node scripts/shoot-samples.mjs [http://localhost:3000] */
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(import.meta.url)("playwright");
const out = fileURLToPath(new URL("../public/mau-ao/", import.meta.url));
const browser = await chromium.launch(), page = await browser.newPage();
await page.addInitScript(() => localStorage.setItem("knitai.shoot-samples", "1"));
await page.goto((process.argv[2] ?? "http://localhost:3000") + "/#ao-3d/nhanh/1");
await page.waitForSelector(".lk-rack");
await page.waitForFunction(() => document.querySelectorAll(".lk-rack img").length === document.querySelectorAll(".lk-rack button").length, null, { timeout: 600000 });
const shots = await page.$$eval(".lk-rack button", (list) => Promise.all(list.map(async (b) => {
  const img = b.querySelector("img"), cv = document.createElement("canvas");
  await img.decode();
  cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  cv.getContext("2d").drawImage(img, 0, 0);
  return [b.dataset.sample, cv.toDataURL("image/webp", .9)];
})));
mkdirSync(out, { recursive: true });
for (const [key, url] of shots) writeFileSync(out + key + ".webp", Buffer.from(url.split(",")[1], "base64"));
console.log(`${shots.length} ảnh -> ${out}`);
await browser.close();
