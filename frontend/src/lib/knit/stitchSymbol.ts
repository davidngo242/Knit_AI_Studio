/* Chọn loại ký hiệu vẽ ở chế độ xem "Lớp mũi" từ bảng mã stitch-codes.json (không gõ cứng danh sách mã).
   Nguồn: frontend/src/lib/knit/stitch-codes.json, phiếu BUG-004 (AG-014, AG-015). */
import { CODE_MAP } from "./stitchCodes";

export type StitchSymbolKind =
  | "knit-front"
  | "knit-back"
  | "knit-both"
  | "miss"
  | "tuck"
  | "move-left"
  | "move-right"
  | "transfer"
  | "cable";

export function stitchSymbol(code: number): StitchSymbolKind | null {
  const def = CODE_MAP[code];
  if (!def) return null;
  const en = def.en.toLowerCase();

  if (def.basic) {
    if (def.group === "knit") {
      const front = en.includes("front");
      const back = en.includes("back");
      if (front && back) return "knit-both";
      if (front) return "knit-front";
      if (back) return "knit-back";
    }
    if (def.group === "miss") {
      return en.includes("empty") ? null : "miss";
    }
    if (def.group === "tuck") return "tuck";
  }

  if (def.group === "move") {
    // Dùng nhãn EN ("left"/"right") để tránh nhầm với "Dệt phải" / "Dệt trái" trong nhãn VI.
    if (/\bleft\b/.test(en)) return "move-left";
    if (/\bright\b/.test(en)) return "move-right";
  }

  if (def.group === "transfer") {
    if (en.includes("pure transfer")) return "transfer";
    // 20/30 ("Front/Back knit + transfer"): giữ nguyên dấu chéo (cable) chờ xưởng chốt AG-015.
    if (en.includes("knit + transfer")) return "cable";
  }

  return null;
}
