/* Dữ liệu nền dùng chung. Số liệu máy lấy từ backend (/api/machines); bản dự phòng bên dưới
   chỉ dùng khi chưa kết nối máy chủ và trùng với presets/machines.json. */
import type { GaugeInfo, PieceId, Motif } from "./types";
import { CODE_LIST } from "./stitchCodes";

export const PIECES: {
  id: PieceId; n: string; g: "7G" | "12G"; w: number; h: number;
  shape: "rect" | "round" | "vest" | "u" | "v"; rib: "edge" | "hem" | "full"; svg: string;
}[] = [
  { id: "polo", n: "Bo cổ polo", g: "12G", w: 40, h: 8, shape: "rect", rib: "full", svg: '<rect x="6" y="22" width="48" height="16" rx="3"/><path d="M6 26h48M6 34h48"/>' },
  { id: "cuff", n: "Bo tay", g: "12G", w: 22, h: 6, shape: "rect", rib: "full", svg: '<path d="M14 18h32l-3 26H17z"/><path d="M15 24h30"/>' },
  { id: "body", n: "Thân áo cổ tròn", g: "7G", w: 50, h: 62, shape: "round", rib: "hem", svg: '<path d="M18 8c4 6 20 6 24 0l10 6v42H8V14z"/><path d="M8 50h44"/>' },
  { id: "vest", n: "Áo sát nách", g: "7G", w: 46, h: 60, shape: "vest", rib: "hem", svg: '<path d="M20 8c3 7 17 7 20 0l4 2c-2 10 2 16 6 18v28H10V28c4-2 8-8 6-18z"/><path d="M10 50h40"/>' },
  { id: "uneck", n: "Thân cổ U", g: "7G", w: 50, h: 62, shape: "u", rib: "hem", svg: '<path d="M18 8l-10 6v42h44V14l-10-6c0 14-24 14-24 0z"/><path d="M8 50h44"/>' },
  { id: "vneck", n: "Thân cổ V", g: "7G", w: 50, h: 62, shape: "v", rib: "hem", svg: '<path d="M18 8l-10 6v42h44V14l-10-6-12 18z"/><path d="M8 50h44"/>' },
];
/* Chi tiết phẳng thêm cho bước "Sản phẩm → Chi tiết" (MVP chỉ đặt khổ lưới hình chữ nhật, chưa dựng dáng). */
PIECES.push(
  { id: "front", n: "Thân trước", g: "7G", w: 50, h: 62, shape: "rect", rib: "hem", svg: '<path d="M8 14l10-6h24l10 6v42H8z"/><path d="M8 50h44"/>' },
  { id: "back", n: "Thân sau", g: "7G", w: 50, h: 62, shape: "rect", rib: "hem", svg: '<path d="M8 14l10-6h24l10 6v42H8z"/><path d="M8 50h44M18 8v6h24V8"/>' },
  { id: "sleeve", n: "Tay áo", g: "7G", w: 20, h: 50, shape: "rect", rib: "hem", svg: '<path d="M18 6h24l6 48H12z"/><path d="M12 46h36"/>' },
  { id: "placket", n: "Nẹp", g: "12G", w: 5, h: 55, shape: "rect", rib: "full", svg: '<rect x="24" y="6" width="12" height="48" rx="2"/><path d="M24 14h12M24 46h12"/>' },
  { id: "hemband", n: "Bo gấu", g: "12G", w: 50, h: 8, shape: "rect", rib: "full", svg: '<rect x="6" y="22" width="48" height="16" rx="3"/><path d="M6 30h48"/>' },
  { id: "scarf", n: "Khăn quàng", g: "7G", w: 20, h: 90, shape: "rect", rib: "edge", svg: '<rect x="22" y="4" width="16" height="52" rx="2"/><path d="M22 10h16M22 50h16"/>' },
  { id: "free", n: "Tự đặt khổ", g: "7G", w: 30, h: 30, shape: "rect", rib: "edge", svg: '<rect x="10" y="10" width="40" height="40" rx="3" stroke-dasharray="4 3"/>' },
);
export const pieceOf = (id: string) => PIECES.find((p) => p.id === id) ?? PIECES[0];

/** Một chi tiết của sản phẩm: dùng hình/khoét của `piece`, kích thước mặc định riêng (cm, gợi ý, sửa được). */
export interface PartDef { id: string; n: string; piece: PieceId; w: number; h: number; g?: "7G" | "12G"; /** Thân mở giữa: rộng ngực, vai, gia số size tính cho một bên. */ half?: boolean; /** Rộng vai, khi không lấy 0,8 rộng ngực. */ sh?: number; /** Bo thay cho bo liền của thân hoặc tay: chỉ có trong bộ khi áo chọn bo rời. */ trim?: "hem" | "cuff"; /** Bo dệt cao gấp đôi rồi gập khi may. */ folded?: boolean }
export interface ProductDef { id: string; n: string; g: "7G" | "12G"; parts: PartDef[] }
const SLV: PartDef = { id: "sleeve", n: "Tay", piece: "sleeve", w: 18, h: 50 };
const CUFF: PartDef = { id: "cuff", n: "Bo tay", piece: "cuff", w: 22, h: 6, trim: "cuff" };
const NECK: PartDef = { id: "neck", n: "Bo cổ", piece: "polo", w: 40, h: 8 };
const HEM: PartDef = { id: "hem", n: "Bo gấu", piece: "hemband", w: 50, h: 8, trim: "hem" };
/* Hai thân của một áo phải cùng rộng vai ở mọi size thì vai mới ráp khớp. Dài bo cổ máy chủ tính theo vòng cổ thật; số ở đây chỉ dùng khi chưa nối máy chủ. */
const CREW: PartDef = { ...NECK, folded: true };
const BACK: PartDef = { id: "back", n: "Thân sau", piece: "back", w: 50, h: 62 };
/* Kích thước tạm, chưa có số xưởng (câu hỏi trong Phiếu chốt). Bộ mới xếp theo sản phẩm, mỗi sản phẩm nhiều chi tiết. */
export const PRODUCTS: ProductDef[] = [
  { id: "collar", n: "Bo cổ polo", g: "12G", parts: [{ ...NECK }] },
  { id: "round", n: "Áo len cổ tròn", g: "7G", parts: [{ id: "front", n: "Thân trước", piece: "body", w: 50, h: 62 }, BACK, SLV, CUFF, CREW, HEM] },
  { id: "polo", n: "Áo polo", g: "12G", parts: [{ id: "front", n: "Thân trước", piece: "front", w: 48, h: 62, g: "12G" }, { ...BACK, w: 48, g: "12G" }, { ...SLV, g: "12G" }, { ...CUFF }, { ...NECK }, { id: "placket", n: "Nẹp", piece: "placket", w: 5, h: 55 }, { ...HEM, w: 48 }] },
  { id: "vneck", n: "Áo cổ V", g: "7G", parts: [{ id: "front", n: "Thân trước", piece: "vneck", w: 50, h: 62 }, BACK, SLV, CUFF, { ...CREW, w: 56 }, HEM] },
  { id: "uneck", n: "Áo cổ U", g: "7G", parts: [{ id: "front", n: "Thân trước", piece: "uneck", w: 50, h: 62 }, BACK, SLV, CUFF, { ...CREW, w: 50 }, HEM] },
  { id: "vest", n: "Áo sát nách", g: "7G", parts: [{ id: "front", n: "Thân trước", piece: "vest", w: 46, h: 60 }, { ...BACK, w: 46, h: 60 }, CREW, { ...HEM, w: 46 }] },
  { id: "cardigan", n: "Áo cardigan", g: "7G", parts: [{ id: "front", n: "Thân trước (mỗi bên)", piece: "front", w: 26, h: 62, half: true, sh: 20 }, BACK, SLV, CUFF, { id: "placket", n: "Nẹp", piece: "placket", w: 5, h: 62, g: "7G" }, { ...HEM, id: "hemf", n: "Bo gấu trước (mỗi bên)", w: 26, half: true }, { ...HEM, n: "Bo gấu sau" }] },
  { id: "other", n: "Khăn, khác", g: "7G", parts: [{ id: "scarf", n: "Khăn quàng", piece: "scarf", w: 20, h: 90 }, { id: "free", n: "Tự đặt khổ", piece: "free", w: 30, h: 30 }, { id: "neckband", n: "Bo cổ rời", piece: "polo", w: 40, h: 8, g: "12G" }] },
];
/** Sản phẩm và chi tiết đầu tiên khớp một hình mảnh cũ (AI hoặc mẫu cũ chỉ biết `piece`). */
export function locatePiece(piece: string): { product: ProductDef; part: PartDef } {
  for (const product of PRODUCTS) { const part = product.parts.find((p) => p.piece === piece); if (part) return { product, part }; }
  return { product: PRODUCTS[0], part: PRODUCTS[0].parts[0] };
}

export const PALS: Record<string, string[]> = {
  navy: ["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f"],
  noel: ["#b3262e", "#f5f1e6", "#2f6b3a", "#d9a441"],
  sea: ["#1d4e89", "#f2f2ec", "#58a4b0", "#e9c46a"],
  bw: ["#1d1d1f", "#f5f5f0", "#8a8f98", "#4a4a4f"],
  pastel: ["#e9b8c8", "#fdf6e3", "#9cc9c9", "#b9a3dc"],
  forest: ["#2f5d50", "#f0ead8", "#c9a227", "#8a3b2c"],
  earth: ["#6b4226", "#f1e6cf", "#c0392b", "#2c3e50"],
};
export const PALN: Record<string, string> = {
  navy: "xanh navy", noel: "Noel đỏ–trắng–xanh lá", sea: "tông biển", bw: "đen trắng",
  pastel: "pastel nhạt", forest: "xanh rêu", earth: "nâu đất",
};
export const MOTN: Record<Motif, string> = {
  text: "chữ/logo", snow: "bông tuyết", diamond: "họa tiết thoi", stripe: "sọc ngang",
  check: "caro", heart: "trái tim", flower: "hoa nhí",
};
export const NAMED: [string, string][] = [
  ["Xanh navy", "#1f3a5f"], ["Kem", "#efe6d2"], ["Vàng", "#d9a441"], ["Đỏ", "#b3362f"], ["Trắng", "#f6f5ef"],
  ["Đen", "#1d1d1f"], ["Xanh lá", "#2f6b3a"], ["Xanh biển", "#1d4e89"], ["Xanh ngọc", "#58a4b0"], ["Hồng", "#e9b8c8"],
  ["Xám", "#8a8f98"], ["Nâu", "#6b4226"], ["Cam", "#e07b39"], ["Tím", "#9b7fcf"], ["Xanh rêu", "#2f5d50"],
  ["Be", "#d8c3a5"], ["Đỏ đô", "#8a1f2b"],
  ["Xanh bạc hà", "#b9d3c5"], ["Xanh xám", "#7f9a86"], ["Xanh trời", "#7ba0c4"], ["Tím nhạt", "#cbc1de"],
];

/* Mã màu lệnh mũi theo quy ước KnitPaint (TẠM, chờ bảng mã của xưởng): lấy từ stitch-codes.json qua stitchCodes.ts. */
export const CODES: Record<number, [string, string]> = Object.fromEntries(CODE_LIST.map((c) => [c.code, [c.vi, c.color]]));
export const stitchName = (k: number) => (CODES[k] ? CODES[k][0] : `Mã ${k} (chưa gán)`);
/** Tên mũi theo ngôn ngữ đang chọn (t = hàm dịch). */
export const stitchNameT = (k: number, t: (vi: string, vars?: Record<string, string | number>) => string) => (CODES[k] ? t(CODES[k][0]) : t("Mã {k} (chưa gán)", { k }));

export const SAMPLES = [
  { id: "s1", n: "Ảnh logo trên bo cổ", meta: "chụp điện thoại · 4 màu", spec: { motif: "text" as Motif, pal: PALS.navy, text: "KNIT", photo: true, seed: 3 }, w: 40, h: 8, piece: "polo" as PieceId },
  { id: "s2", n: "Ảnh mảnh len bông tuyết", meta: "chụp mẫu khách gửi", spec: { motif: "snow" as Motif, pal: PALS.noel, photo: true, seed: 5 }, w: 40, h: 30, piece: "body" as PieceId },
  { id: "s3", n: "Phác thảo hoa nhí", meta: "vẽ tay, scan", spec: { motif: "flower" as Motif, pal: PALS.pastel, photo: true, seed: 7 }, w: 40, h: 30, piece: "body" as PieceId },
];

/* 6 mẫu ví dụ để nạp vào thư viện trống. Tên bắt đầu bằng "Ví dụ", không mang tên khách để không nhầm với mẫu thật. */
export const LIB_SEEDS: { n: string; piece: PieceId; g: "7G" | "12G"; t: string[]; motif: Motif; pal: string; text?: string; tuck: boolean }[] = [
  { n: "Ví dụ: bo cổ polo logo KNIT", piece: "polo", g: "12G", t: ["Ví dụ", "Bo cổ", "Logo"], motif: "text", pal: "navy", text: "KNIT", tuck: true },
  { n: "Ví dụ: bo cổ sọc 2 màu", piece: "polo", g: "12G", t: ["Ví dụ", "Bo cổ", "Sọc"], motif: "stripe", pal: "forest", tuck: true },
  { n: "Ví dụ: jacquard bông tuyết Noel", piece: "body", g: "7G", t: ["Ví dụ", "Jacquard", "Noel"], motif: "snow", pal: "noel", tuck: true },
  { n: "Ví dụ: thân áo họa tiết thoi", piece: "body", g: "7G", t: ["Ví dụ", "Thân áo", "Thoi"], motif: "diamond", pal: "navy", tuck: false },
  { n: "Ví dụ: bo tay kẻ caro nhỏ", piece: "cuff", g: "12G", t: ["Ví dụ", "Bo tay", "Caro"], motif: "check", pal: "earth", tuck: true },
  { n: "Ví dụ: áo sát nách hoa nhí", piece: "vest", g: "7G", t: ["Ví dụ", "Sát nách", "Hoa"], motif: "flower", pal: "pastel", tuck: false },
];

/** Mã BMP = số thứ tự màu + 1: mã 0 là ô trống trong KnitPaint (G0 09/12; backend `index_offset=1` ở `bmp_export.py`). */
export const BMP_INDEX_OFFSET = 1;

export const FALLBACK_GAUGES: Record<"7G" | "12G", GaugeInfo> = {
  "7G": { id: "7G", label: "7G · len dày", npc: 2.8, rpc: 4.0, npi: 7, pitch: 3.63, fl: 4, flRange: [3, 5], floatLimits: { birdseye: { value: 4, range: [3, 5] }, ladder: { value: 4, range: [3, 5] } }, maxN: 336, maxColors: 4, colorsDefault: 3, minCluster: 3, pending: true, products: ["Áo len dày", "Khăn quàng", "Mũ len", "Mảnh thân Jacquard"] },
  "12G": { id: "12G", label: "12G · hàng mỏng, bo cổ", npc: 4.7, rpc: 6.7, npi: 12, pitch: 2.12, fl: 6, flRange: [5, 7], floatLimits: { birdseye: { value: 6, range: [5, 7] }, ladder: { value: 6, range: [5, 7] } }, maxN: 576, maxColors: 4, colorsDefault: 3, minCluster: 2, pending: true, products: ["Áo dệt kim mỏng", "Bo cổ polo sọc/chữ/logo", "Bo tay"] },
};

/** Nhãn ngắn dùng chung cho nút tự chèn mũi bắt sợi ở Studio và Xuất xưởng (AG-012). */
export const AUTO_TUCK_LABEL = "Tự chèn mũi bắt sợi";

/** Máy xuất file. Mặc định (phần tử đầu) là máy đang dệt thật ở xưởng: Weihuan, Jinhao, nạp `.000` qua KnitPaint
 *  (id `apex3` = hồ sơ BMP KnitPaint ở backend). HQ-PDS, Raynen chưa nạp thử, không còn ở vị trí mặc định (David 22/12). */
export const MACHINES = [
  { id: "apex3", label: "KnitPaint → .000 (Weihuan WSG122SV, Jinhao GD-H122S)" },
  { id: "hq_pds", label: "Hengqiang HQ-PDS" },
  { id: "raynen", label: "Raynen KnitCAD" },
] as const;

/** Độ sáng tương đối WCAG của màu `#rrggbb`. */
const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
/** Tỉ lệ tương phản WCAG giữa hai màu `#rrggbb`. */
export const contrastRatio = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};
/** Màu chữ (trắng hoặc đen #000; #111 không đủ cho mã 41 #a85cc1, chỉ 4,47:1) cho tỉ lệ tương phản cao hơn trên nền `bg` dạng `#rrggbb`. Dữ liệu màu mũi giữ nguyên, chỉ chữ đổi. */
export const readableTextColor = (bg: string) => (contrastRatio(bg, "#ffffff") >= contrastRatio(bg, "#000000") ? "#ffffff" : "#000000");
