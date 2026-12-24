/* Áo mẫu ở màn mở đầu: dựng từ hình và bảng màu có sẵn, bấm vào là thành áo đang làm, sửa được ngay. */
import { BUILTIN, newId } from "./garment";
import { freshQuick, place, withNeckKind, type Quick } from "./quick";
import type { NeckKind, Sex } from "./types";

export interface Sample { key: string; name: string; sex: Sex; neck: NeckKind; motif: string; ground: string; ink: string[] }
export const SAMPLES: Sample[] = [
  { key: "tuyet", name: "Bông tuyết chàm", sex: "nu", neck: "round", motif: "tuyet", ground: "#27406b", ink: ["#efe6d2", "#c4372f", "#d98a2b"] },
  { key: "tim", name: "Trái tim nền kem", sex: "nu", neck: "v", motif: "tim", ground: "#efe6d2", ink: ["#c4372f", "#2f5d46", "#d98a2b"] },
  { key: "tram", name: "Quả trám xanh thông", sex: "nam", neck: "turtle", motif: "tram", ground: "#2f5d46", ink: ["#efe6d2", "#c4372f", "#d98a2b"] },
  { key: "sao", name: "Sao tám cánh đỏ mận", sex: "nu", neck: "mock", motif: "sao", ground: "#8e2430", ink: ["#d9a3a6", "#efe6d2", "#d98a2b"] },
  { key: "tuanloc", name: "Tuần lộc đỏ", sex: "nam", neck: "round", motif: "tuanloc", ground: "#c4372f", ink: ["#efe6d2", "#2f5d46", "#d98a2b"] },
];
const BAND = new Set(["tram", "sao"]);

export function sampleQuick(s: Sample): Quick {
  const q = freshQuick(), { ground, ink } = s, m = BUILTIN.find((b) => b.id === s.motif)!;
  const g = withNeckKind({ ...q.g, id: newId("ao"), sex: s.sex, ground }, s.neck);
  return { ...q, step: 3, src: m.id, ink: [...ink], g: place(g, m, ink, BAND.has(m.id) ? "band" : undefined) };
}
