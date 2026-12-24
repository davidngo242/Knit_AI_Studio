/* Đường cổ cắt mất hình: hình đặt trên thân mà có nét nằm trong lỗ cổ thì áo may xong thiếu phần đó. Kiểu khối (12G) lưới vẫn vẽ đủ
   nhưng cắt bỏ khi may; kiểu khoét sẵn (7G) thì nét đó không có trên lưới. Chỉ xét hình đứng riêng: hoa văn lặp và hình phủ
   gần hết ngang mảnh qua cổ là bình thường. */
import { placements, renderMotif, withAnchor } from "./motif";
import { commonest } from "./pieceShape";
import type { PlacedMotif, Project } from "./types";

/** `down`: số hàng phải dời xuống để hình ra khỏi cổ và cách đường cổ 1 cm; 0 = dưới cổ không đủ chỗ. `at`: các mũi mất còn nằm trong khung lưới. */
export interface NeckCut { id: string; name: string; stitches: number; down: number; at: [number, number][] }
/** `neck`: [hàng từ trên xuống, kim đầu, kim cuối (không gồm)]. `gap`: số hàng của 1 cm. */
export interface NeckFrame { W: number; H: number; ribN: number; rib: Project["rib"]; neck: number[][]; motifs: PlacedMotif[]; gap: number; ground: number; /** Hình chạy vòng quanh áo. */ rings?: string[] }

const REPEATS = 3, ACROSS = .9; // từ 3 bản giống nhau, hoặc rộng từ 90% mảnh: coi là hoa văn nền
const isFigure = (m: PlacedMotif, F: NeckFrame) => !m.hidden && m.w < F.W * ACROSS && !F.rings?.includes(m.id) && (m.rep === "one" || (m.rep === "orig" && (m.inst?.length ?? 1) < REPEATS));

export function neckCuts(F: NeckFrame): NeckCut[] {
  if (!F.neck.length) return [];
  const deep = new Array<number>(F.W).fill(0), bottom = F.rib === "hem" ? F.H - F.ribN : F.H;
  for (const [r, a, b] of F.neck) for (let c = Math.max(0, a); c < Math.min(F.W, b); c++) deep[c] = Math.max(deep[c], r + 1);
  return F.motifs.filter((m) => isFigure(m, F)).flatMap((m): NeckCut[] => {
    const g = renderMotif(m), at: NeckCut["at"] = [];
    let stitches = 0, need = 0, low = 0;
    for (const [r0, c0] of placements(m, F.W, F.H)) g.forEach((row, y) => row.forEach((v, x) => {
      const r = r0 + y, d = deep[c0 + x];
      if (v < 0 || v === F.ground) return;
      low = Math.max(low, r);
      if (!d) return;
      need = Math.max(need, d + F.gap - r);
      if (r < d) { stitches++; if (r >= 0) at.push([r, c0 + x]); }
    }));
    return stitches ? [{ id: m.id, name: m.name, stitches, down: low + need < bottom ? need : 0, at }] : [];
  });
}

/** Mẫu ở Studio. Mẫu mở từ Áo 3D thì biết hình nào chạy vòng quanh áo. */
export function neckCutsOf(P: Project): NeckCut[] {
  const neck = P.shape?.neck ?? [], motifs = P.motifs ?? [];
  if (!neck.length || !motifs.length) return [];
  return neckCuts({ W: P.W, H: P.H, ribN: P.ribN, rib: P.rib, neck, motifs, gap: Math.round(P.H / P.hcm) || 1, ground: commonest(P), rings: P.garment?.items.filter((i) => i.mode === "band").map((i) => i.id) });
}

/** Dời các hình bị cổ cắt xuống dưới cổ; hình không đủ chỗ thì để nguyên. */
export function belowNeck(motifs: PlacedMotif[], cuts: NeckCut[]): PlacedMotif[] {
  const by = new Map(cuts.map((c) => [c.id, c.down]));
  return motifs.map((m) => (by.get(m.id) ? withAnchor(m, m.r + by.get(m.id)!, m.c) : m));
}
