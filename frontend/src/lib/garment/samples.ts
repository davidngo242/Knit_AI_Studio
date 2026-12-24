/* Áo mẫu ở màn mở đầu: dựng từ hình và bảng màu có sẵn, bấm vào là thành áo đang làm, sửa được ngay. */
import { BUILTIN, newId } from "./garment";
import { PALETTES, freshQuick, place, withNeckKind, type Quick } from "./quick";
import type { NeckKind, Sex } from "./types";

export interface Sample { key: string; name: string; sex: Sex; neck: NeckKind; motif: string; palette: number }
export const SAMPLES: Sample[] = [
  { key: "tuyet", name: "Bông tuyết chàm", sex: "nu", neck: "round", motif: "tuyet", palette: 0 },
  { key: "tim", name: "Trái tim nền kem", sex: "nu", neck: "v", motif: "tim", palette: 2 },
  { key: "tram", name: "Quả trám xanh thông", sex: "nam", neck: "turtle", motif: "tram", palette: 3 },
  { key: "sao", name: "Sao tám cánh đỏ mận", sex: "nu", neck: "mock", motif: "sao", palette: 1 },
  { key: "tuanloc", name: "Tuần lộc đỏ", sex: "nam", neck: "round", motif: "tuanloc", palette: 8 },
];
const BAND = new Set(["tram", "sao"]);

export function sampleQuick(s: Sample): Quick {
  const q = freshQuick(), [, ground, ink] = PALETTES[s.palette], m = BUILTIN.find((b) => b.id === s.motif)!;
  const g = withNeckKind({ ...q.g, id: newId("ao"), sex: s.sex, ground }, s.neck);
  return { ...q, step: 3, src: m.id, ink: [...ink], g: place(g, m, ink, BAND.has(m.id) ? "band" : undefined) };
}
