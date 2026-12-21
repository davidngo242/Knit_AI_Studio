/* Bảng mã mũi KnitPaint 0–255 có tên và nhóm (TẠM, chờ đối chiếu file .dat thật của xưởng).
   Dữ liệu ở stitch-codes.json và option-lines.json (nguồn: docs/tham-khao/knitpaint). Chỉ mã cơ bản
   (0, 1, 2, 3, 11, 12, 16) giữ sạch nhãn; mã nâng cao và Option Line hiển thị nhãn "chưa kiểm chứng". */
import codesJson from "./stitch-codes.json";
import optionJson from "./option-lines.json";

export type CodeGroup = "miss" | "knit" | "tuck" | "transfer" | "move" | "cable" | "feeder" | "control";
export interface CodeDef { code: number; group: CodeGroup; vi: string; en: string; color: string; basic: boolean; note?: string; noteEn?: string }
export interface GroupDef { id: CodeGroup; vi: string; en: string }
export type OptionStatus = "both" | "doc" | "ref" | "conflict";
export interface OptionLine { side: "L" | "R"; n: number; vi: string; en: string; doc: string; ref: string; status: OptionStatus; p1: number }

export const CODE_GROUPS = codesJson.groups as GroupDef[];
export const CODE_LIST = codesJson.codes as CodeDef[];
export const CODE_MAP: Record<number, CodeDef> = Object.fromEntries(CODE_LIST.map((c) => [c.code, c]));
export const OPTION_LINES = optionJson.lines as OptionLine[];

/** Mã cơ bản không gắn nhãn; mã nâng cao đã gán tên vẫn là "chưa kiểm chứng". */
export const isUnverified = (k: number) => !!CODE_MAP[k] && !CODE_MAP[k].basic;

/** Từ điển EN cho en.ts: khóa là câu tiếng Việt gốc. */
export const CODE_EN: Record<string, string> = Object.fromEntries(
  CODE_LIST.flatMap((c) => [[c.vi, c.en], ...(c.note && c.noteEn ? [[c.note, c.noteEn]] : [])]),
);
export const GROUP_EN: Record<string, string> = Object.fromEntries(CODE_GROUPS.map((g) => [g.vi, g.en]));
export const OPTION_EN: Record<string, string> = Object.fromEntries(
  OPTION_LINES.flatMap((o) => [[o.vi, o.en]]),
);
