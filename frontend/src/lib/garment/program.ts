/* Cả áo thành hồ sơ bài dệt: một dự án đủ mảnh (5, thêm bo gấu và bo tay khi dệt rời), mỗi mảnh xuất một file .DAT riêng. */
import type { ProgramBody } from "@/lib/api";
import { programPiece, programPins } from "@/lib/knit/program";
import type { GaugeInfo } from "@/lib/knit/types";
import { packageOf, type Fabric, type PartKey } from "./fabric";
import type { Garment } from "./types";

/** Hai tay, hai bo gấu, hai bo tay là các mảnh có mã riêng, để sau này sửa riêng từng mảnh được. */
export const PARTS: [id: string, key: PartKey, name?: string][] = [["front", "front"], ["back", "back"], ["sleeve_l", "sleeve", "Tay trái"], ["sleeve_r", "sleeve", "Tay phải"], ["collar", "collar"],
  ["hem_f", "hem", "Bo gấu trước"], ["hem_b", "hem", "Bo gấu sau"], ["cuff_l", "cuff", "Bo tay trái"], ["cuff_r", "cuff", "Bo tay phải"]];

/** `parts`: các mảnh đã tính ở size đang xem. Áo mới phải gửi thêm `carriers: "table"` (cò theo bảng sợi). */
export function programOfGarment(g: Garment, parts: Fabric[], now: GaugeInfo): Required<Pick<ProgramBody, "pins" | "pieces" | "ground">> {
  const pieces = PARTS.flatMap(([id, key, name]) => parts.filter((f) => f.key === key).map((f) => programPiece(packageOf(f, g, "", "apex3", 1), { id, kind: key, size: g.size, ...(name ? { name } : {}) })));
  return { pins: programPins(now, g.pins), pieces, ground: g.ground };
}
