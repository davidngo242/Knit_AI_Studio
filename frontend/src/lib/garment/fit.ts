/* May theo người: số đo người cộng độ rộng muốn có ra số đo áo. Tỷ lệ và phần cộng thêm là số tạm, chờ xưởng
   (docs/ky-thuat/17-ao-3d.md mục 2.0a). Số đo áo tính xong được ghi vào áo, nên đổi công thức sau này không đổi áo đã lưu. */
import { sizeOf } from "./body";
import { followEdges } from "@/lib/knit/pieceShape";
import type { BodySize, Fit, FitKey, Garment, GarmentSpec } from "./types";

/** Tên size của áo may theo người, luôn đứng cuối bảng size. */
export const FIT_SIZE = "Đo riêng";
/** Dư quanh ngực (cm). */
export const EASES: [name: string, cm: number][] = [["Ôm", 4], ["Vừa", 10], ["Suông", 18]];
export const EASE_LIMIT: [number, number] = [0, 40];
/** Áo M mặc định của máy chủ (engine/shaping.py, Measurements): mốc để giữ dáng riêng của áo (áo lửng, tay ngắn...). */
export const BASE_M: Record<string, number> = {
  chest_width: 50, body_length: 62, hem_height: 6, armhole_depth: 22, shoulder_width: 42, neck_width: 18, neck_depth_front: 8, neck_depth_back: 2.5,
  shoulder_slope: 3, cuff_width: 9, cuff_height: 6, upper_arm_width: 18, sleeve_length: 44, cap_height: 10, cap_top_width: 9,
};
const HEIGHT = 165; // áo M mặc định dài vừa người cao chừng này (giữa nữ M và nam M)
const half = (v: number) => Math.round(v * 2) / 2, clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Size gốc của bộ: M nếu có, không thì size giữa. Size may theo người không tính. */
export const baseIndex = (all: string[]) => { const sizes = all.filter((s) => s !== FIT_SIZE), i = sizes.indexOf("M"); return i >= 0 ? i : Math.max(0, Math.floor((sizes.length - 1) / 2)); };

/** Số đo áo (cm, khổ phẳng) cho một người. `base` = size gốc của áo đang may. */
export function fitMeasures(b: BodySize, ease: number, base: Record<string, number> = BASE_M): Fit["m"] {
  const chest = half(Math.max(b.chest + ease, minRound(b)) / 2);
  const shoulder = half(clamp(b.shoulder + ease * .15 + base.shoulder_width - BASE_M.shoulder_width, 24, chest - 3));
  const arm = half((b.arm + 5 + ease * .35) / 2), top = half(arm / 2);
  // Mũ tay phải dài bằng đường nách thì ráp mới khớp. Bắp tay to quá so với nách thì hạ nách xuống
  let depth = half(clamp(base.armhole_depth + (chest - BASE_M.chest_width) * .4, 17, 28));
  const inset = (chest - shoulder) / 2, wide = arm - top / 2;
  const capOf = (seam: number) => { const edge = seam - top / 2; return edge > wide ? half(Math.sqrt(edge * edge - wide * wide)) : 0; };
  const soft = () => capOf(Math.hypot(inset, depth - base.shoulder_slope)); // giảm dần: nách dừng ở đầu đường vai xuôi
  while (soft() < 6 && depth < 36) depth += .5;
  const cap = Math.max(soft(), 5), block = Math.max(capOf(depth + 2 * (Math.hypot(inset / 2, 2) - 2)), 5); // khối: hai nấc gập ngang, nách lên thẳng tới vai
  const long = base.sleeve_length / BASE_M.sleeve_length;
  const sleeve = half(Math.max((b.armLen + 1 - (shoulder - b.shoulder) / 2 - cap) * long, base.cuff_height + 3));
  return {
    chest_width: chest, body_length: half(Math.max(base.body_length * b.height / HEIGHT, base.hem_height + depth + 4)), armhole_depth: depth, shoulder_width: shoulder,
    upper_arm_width: arm, cap_top_width: top, cap_height: cap, cap_block: block, sleeve_length: sleeve,
    cuff_width: half(long < .8 ? arm * base.cuff_width / base.upper_arm_width : (b.wrist + 2.8) / 2 + base.cuff_width - BASE_M.cuff_width),
  };
}
/** Vòng áo nhỏ nhất còn kéo qua được mông và eo: thân dệt thẳng từ gấu lên nách. */
export const minRound = (b: BodySize) => Math.max(b.hip * .95, b.waist + 2);

const baseOf = (spec?: GarmentSpec): Record<string, number> => {
  if (!spec) return BASE_M;
  const i = baseIndex(spec.sizes), of = (k: string) => spec.parts.find((p) => p.reqs[0]?.kind === k && !p.reqs[0].half)?.reqs[i]?.measurements ?? {}, sl = of("sleeve");
  return { ...BASE_M, ...of("front"), ...Object.fromEntries(["sleeve_length", "cuff_width", "cuff_height", "upper_arm_width"].flatMap((k) => (sl[k] === undefined ? [] : [[k, sl[k]]]))) };
};

/** Áo có mục may theo người: tính lại số đo áo theo người mặc hiện tại. Không có thì trả nguyên áo. */
export function refit(g: Garment, ease = g.fit?.ease): Garment {
  if (ease === undefined || !g.person) return g;
  return { ...g, fit: { ease, m: fitMeasures(sizeOf(g), ease, baseOf(g.spec)) } };
}

/** Thêm size may theo người vào cuối bảng size. Cổ, bo gấu, độ xuôi vai theo tỷ lệ của size gốc. */
export function withFit(spec: GarmentSpec, fit: Fit | undefined): GarmentSpec {
  if (!fit) return spec;
  const at = spec.sizes.indexOf(FIT_SIZE), i = baseIndex(spec.sizes), drop = <T,>(l: T[]) => (at < 0 ? l : l.filter((_, j) => j !== at)), sizes = drop(spec.sizes);
  const own = (m0: Record<string, number> = {}, block: boolean) => {
    const { cap_block, ...f } = fit.m, cap = block ? cap_block : f.cap_height; // mũ cao hơn thì thân tay ngắn lại, tổng dài tay giữ nguyên
    const m = { ...BASE_M, ...m0 }, to = (k: string, by: FitKey) => Math.round(m[k] * fit.m[by] / m[by] * 10) / 10;
    return { ...m, ...f, cap_height: cap, sleeve_length: Math.max(f.sleeve_length + f.cap_height - cap, m.cuff_height + 3), neck_width: to("neck_width", "shoulder_width"), neck_depth_front: to("neck_depth_front", "armhole_depth") };
  };
  const parts = spec.parts.map((p) => {
    const reqs = drop(p.reqs), r = reqs[i];
    return { ...p, reqs: [...reqs, { ...r, id: `${p.id}.${sizes.length}`, ...(r.kind === "band" ? {} : { measurements: own(r.measurements, (r.rules?.style ?? (spec.gauge === "12G" ? "block" : "gradual")) === "block") }) }] };
  });
  return { ...spec, sizes: [...sizes, FIT_SIZE], parts: followEdges(spec.parts.map((p) => ({ ...p, reqs: drop(p.reqs) })), parts, (j) => (j < sizes.length ? j : i)) };
}

/** Vai rộng hơn size có sẵn thì cổ sau sâu thêm cho đủ hàng giảm kim. Làm sau khi chọn kiểu cổ, vì kiểu cổ đặt lại độ sâu này. */
export function backNeck(spec: GarmentSpec, fit: Fit | undefined): GarmentSpec {
  if (!fit || fit.m.shoulder_width <= 42) return spec;
  return { ...spec, parts: spec.parts.map((p) => ({ ...p, reqs: p.reqs.map((r, i) => (spec.sizes[i] !== FIT_SIZE || !r.measurements ? r : { ...r, measurements: { ...r.measurements, neck_depth_back: Math.max(r.measurements.neck_depth_back ?? 0, 3) } })) })) };
}
