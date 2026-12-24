/* Số đo những người đã lưu, để thử nhiều áo trên cùng một người. Chỉ nằm trong trình duyệt của máy này, không gửi đi đâu. */
import { LIMITS } from "./body";
import type { BodySize, Person, Sex } from "./types";

export interface Known { name: string; sex: Sex; size: Person["size"] }
const KEY = "knitai.people", MAX = 40;

/** Đọc từ chuỗi đã lưu; mục hỏng hay số ngoài khoảng thì bỏ. */
export function parsePeople(s: string | null): Known[] {
  let a: unknown;
  try { a = JSON.parse(s ?? "[]"); } catch { return []; }
  if (!Array.isArray(a)) return [];
  return a.flatMap((q): Known[] => {
    if (!q || typeof q.name !== "string" || !q.name.trim() || (q.sex !== "nu" && q.sex !== "nam") || !q.size || typeof q.size !== "object") return [];
    const size = Object.fromEntries((Object.keys(LIMITS) as (keyof BodySize)[]).flatMap((k) => { const v = q.size[k]; return typeof v === "number" && v >= LIMITS[k][0] && v <= LIMITS[k][1] ? [[k, v]] : []; }));
    return [{ name: q.name.trim(), sex: q.sex, size }];
  }).slice(0, MAX);
}
export function readPeople(): Known[] { try { return parsePeople(window.localStorage.getItem(KEY)); } catch { return []; } }
const write = (l: Known[]) => { try { window.localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* trình duyệt chặn lưu: vẫn dùng được trong phiên này */ } return l; };
export const remember = (p: Known) => write([p, ...readPeople().filter((q) => q.name !== p.name)].slice(0, MAX));
export const forget = (name: string) => write(readPeople().filter((q) => q.name !== name));
