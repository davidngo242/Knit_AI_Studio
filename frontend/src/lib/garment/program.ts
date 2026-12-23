/* Cả áo thành hồ sơ bài dệt: một dự án đủ 5 mảnh, mỗi mảnh xuất một file .DAT riêng. */
import type { ProgramIn } from "@/lib/api";
import { programPiece, programPins } from "@/lib/knit/program";
import type { GaugeInfo } from "@/lib/knit/types";
import { packageOf, type Fabric, type PartKey } from "./fabric";
import type { Garment } from "./types";

/** Hai tay là hai mảnh có mã riêng, để sau này sửa riêng từng tay được. */
const PARTS: [id: string, key: PartKey, name?: string][] = [["front", "front"], ["back", "back"], ["sleeve_l", "sleeve", "Tay trái"], ["sleeve_r", "sleeve", "Tay phải"], ["collar", "collar"]];

/** `parts`: các mảnh đã tính ở size đang xem. Áo mới phải gửi thêm `carriers: "table"` (cò theo bảng sợi). */
export function programOfGarment(g: Garment, parts: Fabric[], now: GaugeInfo): Pick<ProgramIn, "pins" | "pieces" | "ground"> {
  const pieces = PARTS.flatMap(([id, key, name]) => parts.filter((f) => f.key === key).map((f) => programPiece(packageOf(f, g, "", "apex3", 1), { id, kind: key, size: g.size, ...(name ? { name } : {}) })));
  return { pins: programPins(now, g.pins), pieces, ground: g.ground };
}
