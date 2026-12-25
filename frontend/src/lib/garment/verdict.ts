/* Kết luận của cả áo: bộ kiểm trên màn hình ghép với kết quả máy chủ đo trên file sẽ xuất.
   Tab Cách dệt, Từng bước và màn Xuất cả áo cùng đọc ở đây nên luôn báo giống nhau. */
import type { CheckedProgramPiece } from "@/lib/api";
import type { Lang, TFn } from "@/lib/i18n";
import { mergeServer } from "@/lib/knit/serverIssues";
import type { Fabric, Finding, PartKey } from "./fabric";
import { PARTS } from "./program";

/** Kết quả máy chủ của một mảnh; khuôn gói cũ (`old`) không có mã mảnh nên đi theo thứ tự. */
export const checkedOf = (p: Fabric, i: number, out: CheckedProgramPiece[], old = false) =>
  (old ? out[i] : out.find((c) => PARTS.some(([id, key]) => id === c.id && key === p.key)))?.findings;

export function mergeParts(parts: Fabric[], out: CheckedProgramPiece[], t: TFn, lang: Lang, old = false): Fabric[] {
  return parts.map((p, i) => {
    const got = checkedOf(p, i, out, old), H = p.doc.P.H;
    return got ? { ...p, found: mergeServer(p.found, got, t, lang).map((f): Finding => ("at" in f && f.at ? f as Finding
      : { ...f, at: f.params?.row ? [[H - f.params.row, (f.params.needle ?? 1) - 1]] : [] })) } : p;
  });
}

/** Một nguyên nhân, gặp ở một hay nhiều mảnh. */
export interface Cause { id: string; l: Finding["l"]; rule: string; t: string; at: { key: PartKey; f: Finding }[] }
const RANK = { err: 0, warn: 1, info: 2, ok: 3 } as const;

export function causesOf(parts: Fabric[]): Cause[] {
  const by = new Map<string, Cause>();
  for (const p of parts) for (const f of p.found) {
    const rule = f.rule ?? f.check ?? "", id = `${f.l}|${rule || f.t}`, had = by.get(id);
    if (had) had.at.push({ key: p.key, f }); else by.set(id, { id, l: f.l, rule, t: f.t, at: [{ key: p.key, f }] });
  }
  return [...by.values()].sort((a, b) => RANK[a.l] - RANK[b.l]);
}

/** Số mục Đỏ, Vàng của cả áo; mũi sửa tay không dùng được cũng tính là Vàng. */
export function tally(parts: Fabric[] | null) {
  const all = causesOf(parts ?? []);
  return { bad: all.filter((c) => c.l === "err").length, look: all.filter((c) => c.l === "warn").length + (parts ?? []).filter((p) => p.stray).length };
}
