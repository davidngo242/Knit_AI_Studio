/* Dữ liệu nền dùng chung. Số liệu máy lấy từ backend (/api/machines); bản dự phòng bên dưới
   chỉ dùng khi chưa kết nối máy chủ và trùng với presets/machines.json. */
import type { GaugeInfo, PieceId, Motif } from "./types";

export const PIECES: {
  id: PieceId; n: string; g: "7G" | "12G"; w: number; h: number;
  shape: "rect" | "round" | "vest" | "u" | "v"; rib: "edge" | "hem"; svg: string;
}[] = [
  { id: "polo", n: "Bo cổ polo", g: "12G", w: 40, h: 8, shape: "rect", rib: "edge", svg: '<rect x="6" y="22" width="48" height="16" rx="3"/><path d="M6 26h48M6 34h48"/>' },
  { id: "cuff", n: "Bo tay", g: "12G", w: 22, h: 6, shape: "rect", rib: "edge", svg: '<path d="M14 18h32l-3 26H17z"/><path d="M15 24h30"/>' },
  { id: "body", n: "Thân áo cổ tròn", g: "7G", w: 50, h: 62, shape: "round", rib: "hem", svg: '<path d="M18 8c4 6 20 6 24 0l10 6v42H8V14z"/><path d="M8 50h44"/>' },
  { id: "vest", n: "Áo sát nách", g: "7G", w: 46, h: 60, shape: "vest", rib: "hem", svg: '<path d="M20 8c3 7 17 7 20 0l4 2c-2 10 2 16 6 18v28H10V28c4-2 8-8 6-18z"/><path d="M10 50h40"/>' },
  { id: "uneck", n: "Thân cổ U", g: "7G", w: 50, h: 62, shape: "u", rib: "hem", svg: '<path d="M18 8l-10 6v42h44V14l-10-6c0 14-24 14-24 0z"/><path d="M8 50h44"/>' },
  { id: "vneck", n: "Thân cổ V", g: "7G", w: 50, h: 62, shape: "v", rib: "hem", svg: '<path d="M18 8l-10 6v42h44V14l-10-6-12 18z"/><path d="M8 50h44"/>' },
];
export const pieceOf = (id: string) => PIECES.find((p) => p.id === id) ?? PIECES[0];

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
];

/* Mã màu lệnh mũi theo quy ước KnitPaint (TẠM, chờ bảng mã của xưởng). */
export const CODES: Record<number, [string, string]> = {
  0: ["Trống (không dệt)", "#ffffff"], 1: ["Dệt mặt phải", "#e5493a"], 2: ["Dệt mặt trái", "#3e9b4f"],
  3: ["Dệt hai mặt", "#e7c43c"], 11: ["Bắt sợi mặt trước", "#8e44ad"], 12: ["Bắt sợi mặt sau", "#c39bd3"],
  16: ["Bỏ mũi (sợi chạy qua)", "#9aa5b1"], 20: ["Chuyển kim trước → sau", "#2e86de"],
  30: ["Chuyển kim sau → trước", "#7fb3e8"], 6: ["Dệt phải + chuyển sang trái", "#f39c6b"],
  7: ["Dệt phải + chuyển sang phải", "#d35400"],
};
export const stitchName = (k: number) => (CODES[k] ? CODES[k][0] : `Mã ${k} (chưa gán)`);
/** Tên mũi theo ngôn ngữ đang chọn (t = hàm dịch). */
export const stitchNameT = (k: number, t: (vi: string, vars?: Record<string, string | number>) => string) => (CODES[k] ? t(CODES[k][0]) : t("Mã {k} (chưa gán)", { k }));

export const SAMPLES = [
  { id: "s1", n: "Ảnh logo trên bo cổ", meta: "chụp điện thoại · 4 màu", spec: { motif: "text" as Motif, pal: PALS.navy, text: "KNIT", photo: true, seed: 3 }, w: 40, h: 8, piece: "polo" as PieceId },
  { id: "s2", n: "Ảnh mảnh len bông tuyết", meta: "chụp mẫu khách gửi", spec: { motif: "snow" as Motif, pal: PALS.noel, photo: true, seed: 5 }, w: 40, h: 30, piece: "body" as PieceId },
  { id: "s3", n: "Phác thảo hoa nhí", meta: "vẽ tay, scan", spec: { motif: "flower" as Motif, pal: PALS.pastel, photo: true, seed: 7 }, w: 40, h: 30, piece: "body" as PieceId },
];

/* 6 mẫu ví dụ để nạp vào thư viện trống (giống prototype). */
export const LIB_SEEDS: { n: string; k: string; piece: PieceId; g: "7G" | "12G"; t: string[]; motif: Motif; pal: string; text?: string; exported: boolean }[] = [
  { n: "Bo cổ polo logo KNIT", k: "Cửa hàng An Phát", piece: "polo", g: "12G", t: ["Bo cổ", "Logo"], motif: "text", pal: "navy", text: "KNIT", exported: true },
  { n: "Bo cổ sọc 2 màu", k: "Cty Hải Âu", piece: "polo", g: "12G", t: ["Bo cổ", "Sọc"], motif: "stripe", pal: "forest", exported: true },
  { n: "Jacquard bông tuyết Noel", k: "Shop Len Xanh", piece: "body", g: "7G", t: ["Jacquard", "Noel"], motif: "snow", pal: "noel", exported: true },
  { n: "Thân áo họa tiết thoi", k: "Shop Len Xanh", piece: "body", g: "7G", t: ["Thân áo", "Thoi"], motif: "diamond", pal: "navy", exported: false },
  { n: "Bo tay kẻ caro nhỏ", k: "Cty Hải Âu", piece: "cuff", g: "12G", t: ["Bo tay", "Caro"], motif: "check", pal: "earth", exported: true },
  { n: "Áo sát nách hoa nhí", k: "Cửa hàng An Phát", piece: "vest", g: "7G", t: ["Sát nách", "Hoa"], motif: "flower", pal: "pastel", exported: false },
];

export const FALLBACK_GAUGES: Record<"7G" | "12G", GaugeInfo> = {
  "7G": { id: "7G", label: "7G · len dày", npc: 2.8, rpc: 4.0, npi: 7, pitch: 3.63, fl: 4, flRange: [3, 5], maxN: 336, maxColors: 4, colorsDefault: 3, minCluster: 3, pending: true, products: ["Áo len dày", "Mảnh thân Jacquard"] },
  "12G": { id: "12G", label: "12G · hàng mỏng, bo cổ", npc: 4.7, rpc: 6.7, npi: 12, pitch: 2.12, fl: 6, flRange: [5, 7], maxN: 576, maxColors: 4, colorsDefault: 3, minCluster: 2, pending: true, products: ["Bo cổ polo", "Bo tay", "Hàng mỏng"] },
};

export const MACHINES = [
  { id: "hq_pds", label: "Hengqiang HQ-PDS" },
  { id: "apex3", label: "Shima Seiki APEX3 / KnitPaint" },
  { id: "raynen", label: "Raynen KnitCAD" },
] as const;
