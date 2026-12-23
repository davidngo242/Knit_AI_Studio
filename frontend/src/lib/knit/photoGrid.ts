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

/** Chuỗi 0/1 của hình mảnh, từ hàng trên cùng. */
export const maskText = (mask: boolean[][]) => mask.map((row) => row.map((v) => (v ? "1" : "0")).join("")).join("");

/** Kết quả máy chủ → lưới màu của dự án; ô ngoài mảnh về 0 như engine trình duyệt. */
export function toColorGrid(r: { palette: string[]; grid: number[][] }, mask: boolean[][]): ColorGrid {
  if (r.grid.length !== mask.length || r.grid[0]?.length !== mask[0]?.length) throw new Error("Máy chủ trả lưới sai cỡ");
  return { base: r.grid.map((row, y) => row.map((v, x) => (mask[y][x] ? v : 0))), pal: r.palette.map(hex2) };
}

function cropped(src: ImageSource, target: number): Promise<Blob> {
  const c = coverCrop(src.img.width, src.img.height, target, src.aspect);
  const k = Math.min(1, Math.sqrt(MAX_PIXELS / (c.sw * c.sh)));
  const cv = mk(c.sw * k, c.sh * k), x = cv.getContext("2d")!;
  x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height);
  x.imageSmoothingEnabled = k < 1; x.imageSmoothingQuality = "high";
  x.drawImage(src.img, c.sx, c.sy, c.sw, c.sh, 0, 0, cv.width, cv.height);
  return new Promise((ok, fail) => cv.toBlob((b) => (b ? ok(b) : fail(new Error("Không đọc được ảnh nguồn"))), "image/png"));
}

export async function photoGrid(o: BuildInput, src: ImageSource, signal?: AbortSignal): Promise<ColorGrid> {
  const { W, H, mask } = pieceFrame(o);
  const png = await cropped(src, o.wcm / o.hcm);
  return toColorGrid(await gridFromImage(png, { gauge: o.gauge.id, needles: W, rows: H, mask: maskText(mask), colors: o.maxColors }, signal), mask);
}
