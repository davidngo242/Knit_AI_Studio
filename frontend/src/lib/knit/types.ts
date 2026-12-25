import type { ShapeReq } from "../api";
import type { Garment } from "../garment/types";

export type GaugeId = "7G" | "12G";
export type PieceId = "polo" | "cuff" | "body" | "vest" | "uneck" | "vneck" | "front" | "back" | "sleeve" | "placket" | "hemband" | "scarf" | "free";
export type Motif = "text" | "snow" | "diamond" | "stripe" | "check" | "heart" | "flower";
export type RGB = [number, number, number];
/** [hàng, kim, giá trị]: hàng 0 là hàng trên cùng trên màn hình. Số 1 thứ tư ở lớp mũi: mũi bắt sợi đặt tay (không có = máy chèn). */
export type Edit = [number, number, number, 1?];

export interface FloatLimit {
  value: number;
  range: [number, number];
}

export interface GaugeInfo {
  id: GaugeId;
  label: string;
  npc: number; // kim/cm
  rpc: number; // hàng/cm
  npi: number; // kim/inch
  pitch: number; // khe kim mm
  fl: number; // ngưỡng float mặc định
  flRange: [number, number];
  floatLimits?: Partial<Record<BackStyle, FloatLimit>>;
  maxN: number; // khổ kim
  maxColors: number; // giới hạn cứng màu/hàng (số cò)
  colorsDefault: number;
  minCluster: number;
  yarnNm?: [number, number, string][]; // chi số sợi Nm gợi ý: từ, đến, nguồn
  pending: boolean;
  products: string[];
}

/** Số đã dùng để tính lưới của một mẫu: kim và hàng trên 10 cm, ngưỡng sợi dài mặt sau, cụm màu nhỏ nhất. pending = lúc đó là số tạm. */
export interface Pin { wales: number; courses: number; fl: number; min: number; pending: boolean }
export type Pins = Partial<Record<GaugeId, Pin>>;

/** Khối hoa văn từ kho (lưới chỉ số màu, 0 = nền), lặp kín mảnh. */
/** `once`: đặt một lần giữa mảnh (chữ), không rải kín. */
export interface BlockGrid { id: string; name: string; w: number; h: number; cells: number[][]; once?: boolean }

/** Hoa văn đặt trên mảnh, còn chỉnh được. `cells`: 0 = trong suốt, v ≥ 1 lấy màu sợi colors[v]. (r, c) là góc trên trái, tính theo mũi. */
export interface PlacedMotif {
  id: string; name: string; cells: number[][]; colors: number[];
  w: number; h: number; r: number; c: number; flipX?: boolean; flipY?: boolean;
  /** Giữ chỗ cũ (orig: từng bản ở `inst`), đặt một lần, lặp một hàng ngang, lặp một cột dọc, hoặc rải kín;
   *  gx, gy = khoảng cách (mũi); stagger = hàng so le. */
  rep: MotifRep; gx: number; gy: number; stagger?: boolean;
  /** Giữ chỗ cũ: góc trên trái của từng bản giống nhau (cùng cỡ w×h). Bản đầu trùng (r, c). */
  inst?: [number, number][];
  /** Ẩn tạm khỏi lưới, vẫn nằm trong danh sách. */
  hidden?: boolean;
  /** Loại engine nhận diện được (đặt tên, gợi ý cách đặt); edge = bản đầu chạm mép mảnh; strokes = số nét đã gộp. */
  kind?: MotifKind; edge?: boolean; strokes?: number;
}

export type MotifRep = "orig" | "one" | "row" | "col" | "fill";
export type MotifKind = "text" | "block" | "dot" | "diamond" | "motif" | "merged";

/** Lớp nền engine tách được khi nhận diện họa tiết: màu nền, các dải sọc (hàng trên màn hình, từ trên xuống),
 *  số đốm lẻ giữ nguyên trên nền, số họa tiết vượt giới hạn danh sách (giữ trên nền). */
export interface Layers { bg: number; bands: { r0: number; r1: number; col: number }[]; kept: number; left: number; /** Số mũi ở mép đã đổi để các bản của nhóm ×N giống hệt nhau. */ evened?: number }

/** Một mảnh trong bộ: việc tính hình cho từng size. */
export interface KitPart { id: string; n: string; piece: PieceId; gauge: GaugeId; reqs: ShapeReq[] }
/** Hình mảnh do máy chủ tính từ số đo; giữ cả bộ để đổi size hoặc mở mảnh khác. neck: [hàng, kim trái, kim phải]; top: số hàng chừa đường may ở mép trên. */
export interface PieceShape { part: string; size: number; sizes: string[]; parts: KitPart[]; neck: number[][]; top?: number; /** Dài bo cổ máy chủ tính theo vòng cổ, cm. */ fit?: number }

export interface DesignSpec {
  motif: Motif;
  pal: string[];
  /** Không hoa văn: nền một màu (pal[0]), pal[1] là cuộn sợi để tự vẽ. */
  plain?: boolean;
  block?: BlockGrid | null;
  text?: string | null;
  photo?: boolean;
  seed?: number;
  wcm?: number;
}

export interface Project {
  name: string;
  customer: string;
  gauge: GaugeId;
  piece: PieceId;
  wcm: number;
  hcm: number;
  W: number;
  H: number;
  base: number[][];
  rgb: RGB[];
  pal: string[];
  names: string[];
  mask: boolean[][];
  sbase: number[][];
  /** hem: bo liền ở mép dưới, `ribN` hàng (0 = bo dệt rời). full: dải bo rời, bo 1×1 cả mảnh. edge: 2 hàng bo ở mép trên, dưới (khăn; bo rời lưu trước 26/12/2026). */
  rib: "hem" | "edge" | "full";
  ribN: number;
  inside: number;
  origin: string;
  motif?: Motif;
  motifs?: PlacedMotif[];
  /** Có sau lần Nhận diện họa tiết đầu tiên. */
  layers?: Layers;
  shape?: PieceShape;
  /** Mật độ và ngưỡng của mẫu này (lib/knit/pins.ts). */
  pins?: Pins;
  /** Cái áo 3D mà mảnh này được mở ra từ đó (bản lúc gửi), để đưa phần đã sửa về đúng áo. */
  garment?: Garment;
}

/** Kiểu mặt sau (spec K8): bag là mặt sau đặc nên không kiểm float. Thiếu = sợi nổi. */
export type BackStyle = "float" | "birdseye" | "ladder" | "bag";
export const BACK_STYLES: [BackStyle, string][] = [["float", "Sợi nổi"], ["birdseye", "Mắt chim"], ["ladder", "Thang"], ["bag", "Bag đặc"]];

export interface Settings {
  colors: number;
  clean: number;
  fl: number;
  ratio: number;
  back?: BackStyle;
}

/** Bản trong thư viện mà mẫu đang mở bắt nguồn từ đó (lib/knit/keep.ts); chỉ có nghĩa khi mẫu đã có mã lưu. */
export interface Kept {
  /** Số lần lưu của hồ sơ bài dệt lúc mở, 0 = chưa có hồ sơ. Thiếu = nháp của bản app cũ. */
  rev?: number;
  /** Dấu của pattern.json lúc mở, để không đè bản lưu ở nơi khác. */
  hash?: string;
  /** table: cò theo bảng sợi. old: mẫu cũ, cò = thứ tự màu + 1, chỉ đổi khi người dùng bấm. */
  carriers?: "table" | "old";
  /** Lưới app tính lại khác bản dệt đã lưu (app đổi cách tính): xuất vẫn theo bản đã lưu tới khi bấm Lưu. */
  differs?: boolean;
}

export interface Doc extends Kept {
  P: Project;
  set: Settings;
  edits: Edit[];
  sedits: Edit[];
  yarn: string[];
  serverId: string | null;
  status: "Nháp" | "Đã xuất";
  tags: string[];
}

export interface GridResult {
  m: number[][]; // -1 = ngoài mảnh
  S: number[][]; // lớp mũi
  list: [number, number, number][]; // float: [hàng, kim đầu, kim cuối]
  maxc: number;
  adj: [number, number][];
  ribBad: number;
  /** Mũi dệt trơn quanh hoa văn trên dải bo rời. */
  ribPlain: number;
  /** Mũi kim dệt dưới mũi bắt sợi, gửi máy chủ làm base_stitches: lớp mũi gốc, hoặc mã sửa tay cùng giường với mũi bắt sợi. */
  U: number[][];
  /** Mũi bắt sợi khác giường với vòng của kim (AG-109). */
  bed: [number, number][];
  /** Mũi bắt sợi máy chèn đè mất mã sửa tay: [hàng, kim, mã đã mất] (AG-108). */
  lost: [number, number, number][];
  /** Sợi màu khác đi qua trước kim chỉ dệt giường sau: [hàng, kim đầu, kim cuối] (AG-107). */
  front: [number, number, number][];
  k: number;
}
