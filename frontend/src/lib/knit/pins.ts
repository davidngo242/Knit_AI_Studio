/* Mật độ và ngưỡng đã dùng để tính lưới, ghi theo từng mẫu. Đổi presets/machines.json thì mẫu đã lưu giữ nguyên lưới; muốn theo
   số mới phải bấm tính lại. Giới hạn máy (khổ kim, số cò, khoảng ngưỡng) không ghi theo mẫu: luôn kiểm bằng hồ sơ máy hiện tại. */
import type { TFn } from "@/lib/i18n";
import type { GaugeId, GaugeInfo, Pin, Pins, Project } from "./types";

/** Số của preset từ 02/12/2026 tới buổi xưởng 26–27/12. Mẫu lưu trước khi có phần ghi này đều tính theo đúng số đó: KHÔNG sửa theo preset mới. */
export const OLD_PINS: Pins = {
  "7G": { wales: 28, courses: 40, fl: 4, min: 3, pending: true },
  "12G": { wales: 47, courses: 67, fl: 6, min: 2, pending: true },
};

const per10 = (v: number) => Math.round(v * 1e4) / 1e3;
/** Kim và hàng trên 10 cm, kiểu máy chủ nhận. */
export const densityOf = (G: GaugeInfo) => ({ wales: per10(G.npc), courses: per10(G.rpc) });
const pin = (G: GaugeInfo): Pin => ({ ...densityOf(G), fl: G.fl, min: G.minCluster, pending: G.pending });
export const pinOf = (G: GaugeInfo): Pins => ({ [G.id]: pin(G) });
/** Số hiện tại của mọi cỡ kim. */
export const pinsOf = (gs: Record<GaugeId, GaugeInfo>): Pins => ({ "7G": pin(gs["7G"]), "12G": pin(gs["12G"]) });
/** Ghi số hiện tại cho cỡ kim nào mẫu chưa có. */
export const fillPins = <T extends { pins?: Pins }>(x: T, gs: Record<GaugeId, GaugeInfo>): T => (x.pins?.["7G"] && x.pins["12G"] ? x : { ...x, pins: { ...pinsOf(gs), ...x.pins } });

/** Mẫu đọc từ thư viện hoặc nháp: chưa ghi số thì mang số cũ. */
export const withOldPins = <T extends { pins?: Pins }>(x: T): T => (x.pins ? x : { ...x, pins: OLD_PINS });
export function oldProject(P: Project): Project {
  const Q = withOldPins(P);
  return Q.garment && !Q.garment.pins ? { ...Q, garment: withOldPins(Q.garment) } : Q;
}

/** Hồ sơ máy hiện tại nhưng mang mật độ, ngưỡng của mẫu. Mẫu chưa ghi hoặc trùng số thì trả đúng hồ sơ hiện tại. */
export function pinned(G: GaugeInfo, pins?: Pins): GaugeInfo {
  const p = pins?.[G.id], d = densityOf(G);
  if (!p) return G;
  const same = p.wales === d.wales && p.courses === d.courses;
  if (same && p.fl === G.fl && p.min === G.minCluster) return G;
  return { ...G, ...(same ? {} : { npc: p.wales / 10, rpc: p.courses / 10, pending: p.pending }), fl: p.fl, minCluster: p.min };
}

/** Hồ sơ máy với mật độ riêng của một mảnh (đo trên vải thật); không có thì giữ nguyên. */
export function dense(G: GaugeInfo, d?: { wales: number; courses: number }): GaugeInfo {
  const own = densityOf(G);
  return !d || (d.wales === own.wales && d.courses === own.courses) ? G : { ...G, npc: d.wales / 10, rpc: d.courses / 10, pending: false };
}

/** Chỗ số của mẫu (`own`) khác số hiện tại (`now`), viết ra cho người dùng; null = không khác. */
export function pinDiff(own: GaugeInfo, now: GaugeInfo, t: TFn): { own: string; now: string } | null {
  const a = densityOf(own), b = densityOf(now), out: [string, string][] = [];
  if (a.wales !== b.wales || a.courses !== b.courses) out.push([t("{wales} kim × {courses} hàng / 10 cm", a), t("{wales} kim × {courses} hàng / 10 cm", b)]);
  if (own.fl !== now.fl) out.push([t("sợi dài tối đa {n} mũi", { n: own.fl }), t("sợi dài tối đa {n} mũi", { n: now.fl })]);
  if (own.minCluster !== now.minCluster) out.push([t("cụm màu từ {n} mũi", { n: own.minCluster }), t("cụm màu từ {n} mũi", { n: now.minCluster })]);
  return out.length ? { own: out.map((x) => x[0]).join(", "), now: out.map((x) => x[1]).join(", ") } : null;
}
