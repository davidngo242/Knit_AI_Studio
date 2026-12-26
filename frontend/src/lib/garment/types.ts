/* Cái áo là bản gốc: hoa văn vector đặt bằng cm. Lưới mũi của từng mảnh được tính ra theo size và cỡ kim. */
import type { RibWay, Seam, Trim } from "@/lib/knit/seam";
import type { BackStyle, Edit, GaugeId, Kept, KitPart, Pins } from "@/lib/knit/types";

export type Pt = [number, number];
export type PieceKey = "front" | "back" | "sleeve";
export type Sex = "nu" | "nam";
/** Cổ tròn, cổ tim, cổ chữ U, cổ cao ôm sát, cổ lọ gập ra ngoài. */
export type NeckKind = "round" | "v" | "u" | "mock" | "turtle";

/** color "" = màu nền của áo (dùng cho chỗ xóa về nền trong phần sửa tay). */
export interface VecLayer { color: string; loops: Pt[][] }
/** Tâm ở giữa, cm, trục y hướng xuống. */
export interface VecMotif {
  id: string; name: string; w: number; h: number; layers: VecLayer[]; kind?: "photo" | "studio" | "patch" | "kho";
  /** Hoa văn vẽ từng mũi ở Studio: mỗi ký tự một mũi (0 = trong suốt, k = lớp k, hệ 36). Có thì không dùng loops. */
  rows?: string[];
}

export interface Item {
  id: string;
  /** Khóa trong `lib` của áo, hoặc mã hoa văn có sẵn. */
  src: string;
  /** one: đặt trên một mảnh (có thể nhiều bản, xem inst); band: lặp vòng quanh thân và hai tay. */
  mode: "one" | "band";
  piece: PieceKey;
  /** one: x = lệch tâm mảnh, y = từ mép trên, tính theo cm ở size gốc. band: y = cách ngang nách. */
  x: number; y: number;
  scale: number;
  gap: number;
  /** Phóng theo áo khi đổi size. */
  grow: boolean;
  colors: string[];
  /** Các bản giống nhau: độ lệch (cm) so với bản đầu. */
  inst?: Pt[];
  /** Mảnh đã tách khỏi vòng lặp vì sửa riêng ở Studio. */
  off?: PieceKey[];
}

/** Bộ mảnh: việc tính hình cho từng size, cùng kiểu với bộ mảnh của Studio. */
export interface GarmentSpec { gauge: GaugeId; sizes: string[]; parts: KitPart[] }

/** Số đo người, cm. back = từ đốt cổ 7 xuống eo; neck = vòng chân cổ. */
export interface BodySize { height: number; chest: number; waist: number; hip: number; back: number; shoulder: number; neck: number; arm: number; wrist: number; armLen: number }
/** Số đo áo tính từ người mặc (fit.ts). */
export type FitKey = "chest_width" | "body_length" | "armhole_depth" | "shoulder_width" | "upper_arm_width" | "cap_top_width" | "cap_height" | "cap_block" | "sleeve_length" | "cuff_width";
/** Áo may theo người: dư quanh ngực bao nhiêu cm, và số đo áo đã tính (cm, khổ phẳng). cap_block = cao mũ tay khi tạo dáng khối (12G). */
export interface Fit { ease: number; m: Record<FitKey, number> }
/** Một người cụ thể: chỉ giữ số đã nhập, số còn thiếu suy từ chiều cao và vòng ngực (body.ts). */
export interface Person { name?: string; size: Partial<BodySize> }

export interface Garment extends Kept {
  v: 1;
  id: string;
  name: string;
  size: string;
  sex: Sex;
  /** Size người mặc (S–XL). */
  body: string;
  /** Số đo riêng của người mặc; có thì dùng thay size ở trên. */
  person?: Person;
  /** May theo người mặc: thêm size "Đo riêng" vào bảng size của áo. */
  fit?: Fit;
  gauge: GaugeId;
  ground: string;
  /** Bo cổ: cao nhìn thấy (cm), màu sợi. Thiếu = bo cổ thấp, cùng màu nền. `kind` thiếu = kiểu cổ sẵn có của số đo. */
  neck?: { cm?: number; color?: string; kind?: NeckKind };
  /** Kiểu mặt sau của cả áo; thiếu = sợi nổi. Chỉ để xem và ghi phiếu: file .DAT vẫn vẽ sợi nổi. */
  back?: BackStyle;
  /** Cách làm bo gấu, bo tay khi khác với số đo của áo; thiếu = theo số đo. */
  ribs?: Partial<Record<Trim, RibWay>>;
  items: Item[];
  lib: Record<string, VecMotif>;
  /** Chừa đường may của cả áo; thiếu = không chừa (áo lưu trước 25/12/2026). */
  seam?: Seam;
  /** Số đo lấy từ mẫu ở Studio; thiếu = bảng size mặc định của máy chủ. */
  spec?: GarmentSpec;
  /** Mật độ và ngưỡng của áo ở từng cỡ kim (lib/knit/pins.ts); thiếu = áo vừa vẽ khi chưa kết nối máy chủ. */
  pins?: Pins;
  /** Mũi riêng (bắt sợi...) đã đặt ở Studio, chỉ dùng lại khi lưới màu của mảnh còn y nguyên. */
  stitch?: Partial<Record<PieceKey, { key: string; sedits: Edit[] }>>;
  /** false = không tự chèn mũi đỡ sợi. */
  tuck?: boolean;
  /** Mã mẫu trong Thư viện, và dấu của bản đã lưu gần nhất (xem kho.ts). */
  sid?: string; saved?: string;
}
