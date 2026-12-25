/* Chuẩn ma nơ canh của từng nước cho size "Phổ thông". Chỉ ghi số có nguồn (và số tính thẳng từ bảng của nguồn đó);
   số nào nguồn không có thì app suy từ ngực, cao theo bảng Việt Nam. Trung Quốc, Hàn Quốc chưa vào: chưa tìm được bảng đủ tin.
   Cách lấy từng số: docs/ky-thuat/17-ao-3d.md mục 2. */
import type { BodySize, Sex } from "./types";

export type StdId = "vn" | "eu" | "jp";
export const STD_IDS: StdId[] = ["vn", "eu", "jp"];
type Rows = Record<Sex, [S: Partial<BodySize>, M: Partial<BodySize>, L: Partial<BodySize>, XL: Partial<BodySize>]>;
export interface Standard { name: string; sources: [label: string, url: string][]; /** null = bảng Việt Nam trong body.ts. */ rows: Rows | null; }

const w = (chest: number, waist: number, hip: number, height?: number): Partial<BodySize> => ({ chest, waist, hip, ...(height ? { height } : {}) });
export const STANDARDS: Record<StdId, Standard> = {
  vn: { name: "Việt Nam", sources: [["TCVN 5782:2009 + bảng size Canifa", ""]], rows: null },
  eu: {
    name: "Châu Âu",
    sources: [["EN 13402-3 (Wikipedia)", "https://en.wikipedia.org/wiki/EN_13402"]],
    rows: {
      nu: [w(86, 70, 94), w(94, 78, 102), w(102.5, 86.5, 110.5), w(113, 97, 119.5)],
      nam: [{ chest: 90, waist: 78, neck: 37.5 }, { chest: 98, waist: 86, neck: 39.5 }, { chest: 106, waist: 94, neck: 41.5 }, { chest: 114, waist: 102, neck: 43.5 }],
    },
  },
  jp: {
    name: "Nhật",
    sources: [["Nữ: cỡ JIS (Wonderwinner)", "https://www.rakuten.ne.jp/gold/wonderwinner/size.html"], ["Nam, chiều cao: Felissimo", "https://www.felissimo.co.jp/int/guide/guidemonthlysize_gl.html?lang=en_US"]],
    rows: {
      nu: [w(76, 61, 86, 158), w(83, 67, 91, 158), w(90, 73, 96, 158), w(97, 81, 101, 158)],
      nam: [{ height: 160, chest: 84, waist: 72 }, { height: 170, chest: 92, waist: 80 }, { height: 180, chest: 100, waist: 89 }, {}],
    },
  },
};
