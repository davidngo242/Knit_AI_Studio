/* 4 lệnh kiểu KnitPaint (lặp mẫu, chèn/xóa dòng, khóa màu, đổi màu). Engine chạy ở backend (engine/commands.py);
   file này chuyển lưới Studio ↔ lưới lệnh và đổi kết quả thành thao tác hoàn tác được. */
import { req } from "../api";
import type { Edit, GaugeInfo, GridResult, Project } from "./types";

export type Layer = "color" | "stitch";
export type Area = [number, number, number, number];
export type Step = { op: string; [k: string]: unknown };
export interface Lock { color: number[]; stitch: number[] }
export interface CanvasJson { m: number[][]; S: number[][]; valid: boolean[][] }
export interface Report { op: string; changed: number; blocked: number; note: string; rows: number; cols: number }
export interface ApplyResult { canvas: CanvasJson; mask: Lock; reports: Report[]; rows: number; cols: number }
export interface PlanResult {
  steps: Step[]; summary: string[]; notes: string[]; unknown: string[]; provider: string; fallback_reason: string;
  preview: Report[]; error: string;
}
export const NO_LOCK: Lock = { color: [], stitch: [] };
export const MAX_CODE = 255;

export const toCanvas = (P: Project, g: GridResult): CanvasJson => ({ m: g.m, S: g.S, valid: P.mask });

export const applyCommands = (c: CanvasJson, steps: Step[], mask: Lock, nColors: number) =>
  req<ApplyResult>("/api/commands/apply", { method: "POST", body: JSON.stringify({ canvas: c, steps, mask, n_colors: nColors }) });

export interface RegionJson { id: string; label: string; areas: number[][] }

/** Vùng bo (hàng bo gấu hoặc hai hàng đầu/cuối bo cổ) và vùng thân. Nhãn tiếng Việt, AI đọc. */
export function regionsOf(P: Project): RegionJson[] {
  const all = [[0, 0, P.H - 1, P.W - 1]];
  const rib: number[][] = P.rib === "full" ? all : P.rib === "hem" ? [[P.H - P.ribN, 0, P.H - 1, P.W - 1]] : [[0, 0, 1, P.W - 1], [P.H - 2, 0, P.H - 1, P.W - 1]];
  const body: number[][] = P.rib === "full" ? all : P.rib === "hem" ? [[0, 0, P.H - P.ribN - 1, P.W - 1]] : [[2, 0, P.H - 3, P.W - 1]];
  const some = (l: number[][]) => l.filter(([r0, , r1]) => r1 >= r0); // bo dệt rời: thân không có hàng bo
  return [{ id: "rib", label: P.rib === "hem" ? "vùng bo gấu" : "vùng bo", areas: some(rib) }, { id: "body", label: "thân", areas: some(body) }];
}

export const planCommands = (text: string, c: CanvasJson, P: Project, G: GaugeInfo, k: number, sel: Area | null, mask: Lock, projectId: string | null) =>
  req<PlanResult>("/api/commands/plan", {
    method: "POST",
    body: JSON.stringify({
      text, canvas: c, mask, project_id: projectId, // máy chủ xét quyền của mẫu trước khi gửi ra AI ngoài máy
      context: {
        colors: P.pal.slice(0, k).map((hex, code) => ({ code, name: P.names[code] ?? `Màu ${code}`, hex })),
        regions: regionsOf(P), rows_per_cm: G.rpc, needles_per_cm: G.npc, density_provisional: G.pending,
        rib: P.rib, rib_rows: P.rib === "hem" ? P.ribN : 2, selection: sel,
      },
    }),
  });

/** Kết quả cùng kích thước → các ô đổi giá trị thành Edit (hoàn tác được). */
export function diffEdits(P: Project, g: GridResult, out: CanvasJson): { e: Edit[]; s: Edit[] } {
  const e: Edit[] = [], s: Edit[] = [];
  for (let r = 0; r < P.H; r++) for (let c = 0; c < P.W; c++) {
    if (!P.mask[r][c]) continue;
    if (out.m[r][c] !== g.m[r][c]) e.push([r, c, out.m[r][c]]);
    if (out.S[r][c] !== g.S[r][c]) s.push([r, c, out.S[r][c]]);
  }
  return { e, s };
}
