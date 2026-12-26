/* 3 phương án đánh đổi chi tiết <-> dễ dệt (luật tất định, số liệu đếm thật trên lưới). */
import { autoTuck, computeGrid } from "./engine";
import type { Edit, GaugeInfo, GridResult, Project, Settings } from "./types";

export interface Variant { id: string; n: string; d: string; why: string; set: Settings; sedits: Edit[]; g: GridResult; rawFloats: number; rec?: boolean; tuck?: boolean }

const score = (v: Variant, G: GaugeInfo) =>
  // lỗi chặn nặng nhất, rồi float, rồi ưu tiên giữ nhiều màu
  (v.g.adj.length + (v.g.maxc > G.maxColors ? 1 : 0)) * 1000 + v.g.list.length * 10 - v.g.k;

export function makeVariants(P: Project, G: GaugeInfo, regen: number, ratio: number): Variant[] {
  const n = P.pal.length, alt = regen % 2, fl = G.fl;
  const V: Variant[] = [
    { id: "A", n: "Giữ chi tiết", d: "Đủ màu, giữ nét nhỏ, giống nguồn nhất. Thợ cần xem lại sợi dài mặt sau.", why: "", set: { colors: n, clean: alt ? 2 : 1, fl, ratio }, sedits: [], g: null!, rawFloats: 0 },
    { id: "B", n: "Cân bằng, dễ dệt", d: "Gộp tối đa 3 màu, xóa chấm lẻ, phần mềm tự chèn mũi bắt sợi cho sợi dài mặt sau.", why: "", set: { colors: Math.min(3, n), clean: alt ? 5 : 4, fl, ratio }, tuck: true, sedits: [], g: null!, rawFloats: 0 },
    { id: "C", n: "Tối giản 2 màu", d: "Hai màu tương phản, dệt nhanh, phần mềm tự chèn mũi bắt sợi. Mất bớt chi tiết.", why: "", set: { colors: Math.min(2, n), clean: alt ? 8 : 6, fl, ratio }, tuck: true, sedits: [], g: null!, rawFloats: 0 },
  ];
  for (const v of V) {
    let g = computeGrid(P, v.set, [], []);
    v.rawFloats = g.list.length;
    if (v.tuck && g.list.length) { v.sedits = autoTuck(P, v.set, [], []); g = computeGrid(P, v.set, [], v.sedits); }
    v.g = g;
  }
  // "AI khuyên dùng": ít lỗi nhất, hòa thì giữ nhiều màu nhất (luật, không phải mô hình)
  const best = V.slice().sort((a, b) => score(a, G) - score(b, G))[0];
  best.rec = true;
  best.why = `Ít lỗi nhất (${best.g.list.length} chỗ sợi dài mặt sau, ${best.g.adj.length} lỗi mũi) mà vẫn giữ ${best.g.k} màu.`;
  return V;
}
