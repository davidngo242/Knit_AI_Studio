/* Áo mẫu ở màn mở đầu: dựng từ hình và bảng màu có sẵn, bấm vào là thành áo đang làm, sửa được ngay. */
import { BUILTIN, newId } from "./garment";
import type { GaugeId, GaugeInfo } from "@/lib/knit/types";
import { setOf } from "./look";
import { drawn, freshQuick, place, withNeckKind, type Quick } from "./quick";
import type { NeckKind, Sex } from "./types";

export interface Sample { key: string; name: string; sex: Sex; neck: NeckKind; motif: string; ground: string; ink: string[]; /** Hình không có sẵn: nhờ máy vẽ từ tên (không gọi model). */ draw?: string }
export const SAMPLES: Sample[] = [
  { key: "thong", name: "Cây thông chàm", sex: "nu", neck: "round", motif: "thong", ground: "#27406b", ink: ["#efe6d2", "#c4372f", "#d98a2b"] },
  { key: "tim", name: "Trái tim nền kem", sex: "nu", neck: "v", motif: "tim", ground: "#efe6d2", ink: ["#c4372f", "#2f5d46", "#d98a2b"] },
  { key: "tram", name: "Quả trám xanh thông", sex: "nam", neck: "turtle", motif: "tram", ground: "#2f5d46", ink: ["#efe6d2", "#c4372f", "#d98a2b"] },
  { key: "sao", name: "Sao tám cánh đỏ mận", sex: "nu", neck: "mock", motif: "sao", ground: "#8e2430", ink: ["#d9a3a6", "#efe6d2", "#d98a2b"] },
  { key: "tuanloc", name: "Tuần lộc đỏ", sex: "nam", neck: "round", motif: "tuanloc", draw: "tuần lộc", ground: "#c4372f", ink: ["#efe6d2", "#2f5d46", "#d98a2b"] },
  { key: "ziczac", name: "Zíc zắc đen vàng", sex: "nu", neck: "u", motif: "zigzag", ground: "#2b2523", ink: ["#d98a2b", "#efe6d2", "#c4372f"] },
];
const BAND = new Set(["tram", "sao"]);

/** Áo mẫu thành áo đang làm; null = máy chưa vẽ được hình của áo này. */
export async function sampleQuick(s: Sample, gauges: Record<GaugeId, GaugeInfo>): Promise<Quick | null> {
  const q = freshQuick(), { ground, ink } = s;
  const g = withNeckKind({ ...q.g, id: newId("ao"), sex: s.sex, ground }, s.neck);
  const got = s.draw ? await drawn(s.draw, g, await setOf(g, gauges)) : { m: BUILTIN.find((b) => b.id === s.motif)!, unsaved: undefined };
  return got && { ...q, step: 2, src: s.draw ? "draw:" + s.draw : s.motif, ink: [...ink], unsaved: got.unsaved, g: place(g, got.m, ink, BAND.has(s.motif) ? "band" : undefined) };
}
