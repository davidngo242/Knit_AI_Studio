/* Nhật ký dệt: đọc các file .DAT đã xuất từ nhật ký của mẫu. */
import type { ProgramLogLine } from "@/lib/api";

export interface KnitForm { sha: string; ok: "" | "yes" | "no"; date: string; machine: string; yarn: string; w: string; h: string; note: string }

const today = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
export const knitForm = (sha: string): KnitForm => ({ sha, ok: "", date: today(), machine: "", yarn: "", w: "", h: "", note: "" });

/** Mỗi file một dòng, mới xuất đứng đầu. Hai mảnh giống hệt nhau (hai tay) chung một dòng; xuất lại y hệt thì lấy lần sau cùng. */
export function madeFiles(log: ProgramLogLine[]): { sha: string; names: string[]; at: number; rev: number; size: string }[] {
  const out = new Map<string, { sha: string; names: string[]; at: number; rev: number; size: string }>();
  for (const e of [...log].reverse()) {
    if (e.event !== "export") continue;
    const here = new Set<string>();
    for (const [path, sha] of Object.entries(e.files)) {
      const name = path.split("/").at(-1)!;
      if (here.has(sha)) out.get(sha)!.names.push(name);
      else if (!out.has(sha)) { out.set(sha, { sha, names: [name], at: e.at, rev: e.rev, size: e.size }); here.add(sha); }
    }
  }
  return [...out.values()];
}
