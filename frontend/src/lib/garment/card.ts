/* Thẻ giới thiệu mẫu: một ảnh đứng gồm tên, áo mặc trên người, màu sợi, số đo, để gửi khách. Chỉ ghi số app đang dùng để dựng áo. */
import type { TFn } from "@/lib/i18n";
import { motifOf } from "./garment";
import { neckOf, neckStyle, type PieceSet } from "./pieces";
import type { Garment } from "./types";

export const CARD = { w: 1600, h: 2000 }, SHIRT = { w: 1440, h: 1300 };

/** Màu sợi thật sự nằm trên áo: thân, hình, cổ. */
export function yarnsOf(g: Garment): string[] {
  const used = g.items.flatMap((it) => motifOf(g, it.src)?.layers.map((l, i) => it.colors[i] ?? l.color) ?? []);
  return [...new Set([g.ground, ...used, neckOf(g).color].filter(Boolean).map((c) => c.toLowerCase()))].slice(0, 8);
}
/** Các dòng thông số; số đo thiếu thì bỏ dòng, không đoán. */
export function factsOf(g: Garment, set: PieceSet, t: TFn, num: (v: number) => string): [string, string][] {
  const cm = (label: string, key: string): [string, string][] => (set.m[key] ? [[t(label), num(set.m[key]) + " cm"]] : []);
  return [
    [t("Size áo"), t(g.size)], [t("Kiểu cổ"), t(neckStyle(neckOf(g).kind).name)], [t("Cỡ kim"), g.gauge],
    ...cm("Dài áo", "body_length"), ...cm("Ngang ngực (đo phẳng)", "chest_width"), ...cm("Rộng vai", "shoulder_width"), ...cm("Dài tay", "sleeve_length"),
  ];
}

const load = (src: string) => new Promise<HTMLImageElement>((ok, fail) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => fail(new Error("image")); i.src = src; });

export async function drawCard(name: string, g: Garment, set: PieceSet, shirt: string, t: TFn, num: (v: number) => string): Promise<string> {
  const css = getComputedStyle(document.documentElement), display = css.getPropertyValue("--display") || "Georgia,serif", font = css.getPropertyValue("--font") || "sans-serif";
  await Promise.all([document.fonts.load(`500 76px ${display}`, name), document.fonts.load(`400 32px ${font}`, name), document.fonts.load(`600 36px ${font}`, name)]).catch(() => undefined);
  const cv = document.createElement("canvas"), x = cv.getContext("2d")!, { w: W, h: H } = CARD;
  cv.width = W; cv.height = H;
  x.fillStyle = "#f6f3ee"; x.fillRect(0, 0, W, H); // thẻ luôn nền sáng, không theo giao diện của máy
  const glow = x.createRadialGradient(W / 2, 700, 100, W / 2, 700, 900);
  glow.addColorStop(0, "#ffffff"); glow.addColorStop(1, "#eae5dd");
  x.fillStyle = glow; x.fillRect(80, 230, W - 160, SHIRT.h);
  x.textAlign = "center"; x.fillStyle = "#1b1917";
  let size = 76;
  do { x.font = `500 ${size}px ${display}`; size -= 4; } while (x.measureText(name).width > W - 200 && size > 36);
  x.fillText(name, W / 2, 160);
  x.drawImage(await load(shirt), (W - SHIRT.w) / 2, 230, SHIRT.w, SHIRT.h);

  const yarns = yarnsOf(g), step = 104, x0 = W / 2 - ((yarns.length - 1) * step) / 2;
  yarns.forEach((c, i) => { x.beginPath(); x.arc(x0 + i * step, 1606, 34, 0, Math.PI * 2); x.fillStyle = c; x.fill(); x.lineWidth = 2; x.strokeStyle = "rgba(27,25,23,.18)"; x.stroke(); });

  const facts = factsOf(g, set, t, num), per = 4, colW = (W - 160) / per;
  facts.forEach(([label, value], i) => {
    const row = Math.floor(i / per), inRow = Math.min(per, facts.length - row * per), cx = W / 2 + ((i % per) - (inRow - 1) / 2) * colW, y = 1708 + row * 108;
    x.fillStyle = "#69635b"; x.font = `400 28px ${font}`; x.fillText(label, cx, y);
    x.fillStyle = "#1b1917"; x.font = `600 36px ${font}`; x.fillText(value, cx, y + 46);
  });
  x.fillStyle = "#69635b"; x.font = `400 25px ${font}`;
  x.fillText(t("Hình và số đo thiết kế dựng trên KnitAI Studio. Áo dệt thật có thể khác đôi chút."), W / 2, H - 48);
  return cv.toDataURL("image/png");
}
