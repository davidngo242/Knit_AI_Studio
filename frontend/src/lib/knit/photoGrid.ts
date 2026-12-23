/* Ảnh nguồn → lưới màu bằng engine máy chủ: cắt ảnh theo tỷ lệ mảnh ở đây, tách màu ở máy chủ. */
import { gridFromImage } from "../api";
import { hex2, mk, pieceFrame, type BuildInput, type ColorGrid, type Source } from "./engine";

type ImageSource = Extract<Source, { kind: "image" }>;
const MAX_PIXELS = 3_000_000; // đủ hơn 4×4 điểm mỗi mũi cho lưới lớn nhất hay dùng, PNG vẫn dưới 10 MB

/** Phần ảnh phủ kín mảnh (cắt giữa), tính bằng điểm ảnh. aspect = rộng/cao thật của cả ảnh, thiếu thì điểm ảnh vuông. */
export function coverCrop(width: number, height: number, target: number, aspect = width / height) {
  const k = target / aspect; // k < 1: ảnh rộng hơn mảnh, cắt hai bên; k > 1: cắt trên dưới
  const sw = Math.max(1, Math.round(width * Math.min(1, k))), sh = Math.max(1, Math.round(height * Math.min(1, 1 / k)));
  return { sx: Math.floor((width - sw) / 2), sy: Math.floor((height - sh) / 2), sw, sh };
}

/** Khung khoanh vùng trên ảnh, tính theo tỉ lệ 0..1 của cả ảnh. */
export interface Crop { x: number; y: number; w: number; h: number }
export const FULL_CROP: Crop = { x: 0, y: 0, w: 1, h: 1 };
const MIN_CROP = 0.02; // nhỏ hơn 2% mỗi chiều là bấm nhầm, không phải kéo khung

/** Khung từ hai góc kéo (0..1, có thể ra ngoài ảnh hoặc kéo ngược); quá nhỏ thì null. */
export function dragCrop(ax: number, ay: number, bx: number, by: number): Crop | null {
  const [x0, x1] = [ax, bx].map((v) => Math.min(1, Math.max(0, v))).sort((a, b) => a - b);
  const [y0, y1] = [ay, by].map((v) => Math.min(1, Math.max(0, v))).sort((a, b) => a - b);
  return x1 - x0 < MIN_CROP || y1 - y0 < MIN_CROP ? null : { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Khung 0..1 → điểm ảnh nguyên, luôn nằm trong ảnh. */
export function cropPixels(c: Crop, width: number, height: number) {
  const sx = Math.min(width - 1, Math.round(c.x * width)), sy = Math.min(height - 1, Math.round(c.y * height));
  return { sx, sy, sw: Math.max(1, Math.min(width - sx, Math.round(c.w * width))), sh: Math.max(1, Math.min(height - sy, Math.round(c.h * height))) };
}

/** Chuỗi 0/1 của hình mảnh, từ hàng trên cùng. */
export const maskText = (mask: boolean[][]) => mask.map((row) => row.map((v) => (v ? "1" : "0")).join("")).join("");

/** Kết quả máy chủ → lưới màu của dự án; ô ngoài mảnh về 0 như engine trình duyệt. */
export function toColorGrid(r: { palette: string[]; grid: number[][] }, mask: boolean[][]): ColorGrid {
  if (r.grid.length !== mask.length || r.grid[0]?.length !== mask[0]?.length) throw new Error("Máy chủ trả lưới sai cỡ");
  return { base: r.grid.map((row, y) => row.map((v, x) => (mask[y][x] ? v : 0))), pal: r.palette.map(hex2) };
}

/** Cắt một vùng ảnh ra PNG (nền trong suốt thành trắng, ảnh quá lớn thì thu nhỏ). PNG không còn EXIF nên không bị xoay lần nữa. */
export function cutPng(img: ImageSource["img"], c: { sx: number; sy: number; sw: number; sh: number }): Promise<Blob> {
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (c.sw * c.sh)));
  const cv = mk(c.sw * k, c.sh * k), x = cv.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height);
  x.imageSmoothingEnabled = k < 1; x.imageSmoothingQuality = "high";
  x.drawImage(img, c.sx, c.sy, c.sw, c.sh, 0, 0, cv.width, cv.height);
  return new Promise((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error("Không đọc được ảnh nguồn"))), "image/png"));
}

export async function photoGrid(o: BuildInput, src: ImageSource, signal?: AbortSignal): Promise<ColorGrid> {
  const { W, H, mask } = pieceFrame(o);
  const png = await cutPng(src.img, coverCrop(src.img.width, src.img.height, o.wcm / o.hcm, src.aspect));
  return toColorGrid(await gridFromImage(png, { gauge: o.gauge.id, needles: W, rows: H, mask: maskText(mask), colors: o.maxColors }, signal), mask);
}
