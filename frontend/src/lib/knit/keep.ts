/* Lưu, mở mẫu cùng hồ sơ bài dệt (program.json, docs/ky-thuat/03 mục 2.9), dùng chung cho Studio và Áo 3D. pattern.json vẫn được ghi đủ
   như trước, nên bản app cũ mở được mẫu lưu ở đây. */
import { ApiError, createProject, createWithProgram, getProgram, saveProgram, updateProject, type Program, type ProgramBody, type ProgramEdit, type ProgramPieceIn, type ProgramView, type ProjectIn } from "@/lib/api";
import type { Kept } from "./types";
import { unpackLayer } from "./program";

const OLD_WAY = "knitai.old-save";
/** Đường lưu và xuất cũ, để lùi lại khi đường mới có lỗi (Cài đặt › Thư mục và máy). Chỉ ở trình duyệt này. */
export function oldWay(): boolean {
  try { return window.localStorage.getItem(OLD_WAY) === "1"; } catch { return false; }
}
export function setOldWay(on: boolean): void {
  if (on) window.localStorage.setItem(OLD_WAY, "1"); else window.localStorage.removeItem(OLD_WAY);
}

/** Size gửi máy chủ khi mẫu không chia size (engine.program.ONE_SIZE). */
export const ONE_SIZE = "one";

export const keptOf = (v: ProgramView): Kept => ({
  rev: v.program?.rev ?? 0, hash: v.pattern_hash, differs: undefined,
  carriers: v.program && !v.program.pieces.some((p) => Object.values(p.sizes).some((e) => e.carriers)) ? "table" : "old",
});

/** Mẫu trong thư viện đã đổi sau khi mở ở đây: không đè. */
export class StaleError extends ApiError {
  constructor() { super("Mẫu này đã được lưu ở nơi khác sau khi mở ở đây, nên chưa ghi đè.", 409); }
}

/** Ghi mẫu và hồ sơ. `id` null = mẫu mới. `edits`: chỗ sửa tay so với thiết kế đã lưu lần trước. */
export async function putPattern(id: string | null, kept: Kept, record: ProjectIn, program: Pick<ProgramBody, "pins" | "pieces" | "ground">, edits: (was: unknown) => ProgramEdit[]): Promise<{ id: string } & Kept> {
  if (oldWay()) return { id: (id ? await updateProject(id, record) : await createProject(record)).id, rev: undefined, hash: undefined, differs: undefined, carriers: kept.carriers };
  if (!id) {
    const v = await createWithProgram(record, { ...program, carriers: kept.carriers ?? "table", edits: edits(null) });
    return { id: v.id, ...keptOf(v) };
  }
  const v = await getProgram(id), at = keptOf(v);
  if (kept.hash !== undefined && (kept.hash !== at.hash || kept.rev !== at.rev)) throw new StaleError();
  try {
    return { id, ...keptOf(await saveProgram(id, { base_rev: at.rev!, pattern_hash: at.hash, record, ...program, carriers: kept.carriers ?? at.carriers, edits: edits(v.program?.design ?? null) })) };
  } catch (e) {
    throw e instanceof ApiError && e.status === 409 ? new StaleError() : e;
  }
}

/** Thêm hoặc thay bản dệt của size khác vào hồ sơ đã lưu (nhảy size). Thiết kế, pattern.json và size không gửi giữ nguyên. */
export async function putSizes(id: string, kept: Kept, pieces: ProgramPieceIn[]): Promise<Kept> {
  const v = await getProgram(id), at = keptOf(v);
  if (kept.hash !== at.hash || kept.rev !== at.rev) throw new StaleError();
  try {
    return keptOf(await saveProgram(id, { base_rev: at.rev!, pattern_hash: at.hash, pieces, carriers: kept.carriers ?? at.carriers }));
  } catch (e) {
    throw e instanceof ApiError && e.status === 409 ? new StaleError() : e;
  }
}

/** Bản dệt đã lưu có đúng là lưới app vừa tính lại không. Khác khi app đổi cách tính: bản đã lưu vẫn là bản gốc. */
export function sameFabric(program: Program, pieces: ProgramPieceIn[]): boolean {
  return pieces.every((p) => {
    const e = program.pieces.find((x) => x.id === p.id)?.sizes[p.size || ONE_SIZE];
    if (!e || e.form !== "layers" || !e.color || !e.stitch) return false;
    const eq = (a: number[][], b: number[][]) => a.length === b.length && a.every((r, y) => r.length === b[y].length && r.every((v, x) => v === b[y][x]));
    return eq(unpackLayer(e.color), p.grid) && eq(unpackLayer(e.stitch), p.stitches);
  });
}
