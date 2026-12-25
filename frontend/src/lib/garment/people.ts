/* Số đo những người đã lưu, để thử nhiều áo trên cùng một người. Có máy chủ thì nằm trong thư mục thư viện
   (people.json); không có thì tạm nằm trong trình duyệt và được chuyển sang khi nối lại. */
import { LIMITS } from "./body";
import { adoptPeople, forgetPerson, getPeople, rememberPerson } from "@/lib/api";
import type { BodySize, Person, Sex } from "./types";

export interface Known { name: string; sex: Sex; size: Person["size"] }
const KEY = "knitai.people", MOVED = "knitai.people.moved", MAX = 40;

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
const local = (): Known[] => { try { return parsePeople(window.localStorage.getItem(KEY)); } catch { return []; } };
const write = (l: Known[]) => { try { window.localStorage.setItem(KEY, JSON.stringify(l)); } catch { /* trình duyệt chặn lưu: vẫn dùng được trong phiên này */ } return l; };

export async function loadPeople(online: boolean): Promise<Known[]> {
  if (!online) return local();
  const had = local();
  if (!had.length) return getPeople();
  const all = await adoptPeople(had); // lỗi thì ném ra, bản trong trình duyệt còn nguyên
  try { window.localStorage.setItem(MOVED, window.localStorage.getItem(KEY)!); window.localStorage.removeItem(KEY); } catch { /* lần sau chuyển lại, không sinh bản trùng */ }
  return all;
}
export const remember = async (p: Known, online: boolean) => (online ? rememberPerson(p) : write([p, ...local().filter((q) => q.name !== p.name)].slice(0, MAX)));
export const forget = async (name: string, online: boolean) => (online ? forgetPerson(name) : write(local().filter((q) => q.name !== name)));
