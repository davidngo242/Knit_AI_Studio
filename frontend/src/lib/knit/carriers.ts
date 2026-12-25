/* Cò sợi ở Studio. Số cò do máy chủ gán lúc ghi file (engine/program.py); ở đây không tự tính số nào. */
import { oldWay } from "./keep";
import { sizeOfDoc } from "./program";
import type { Doc, GridResult } from "./types";

/** Mã không lấy sợi, như NO_YARN ở engine/passes.py. */
const NO_YARN = new Set([0, 16, 80, 90, 99]);

/** Các màu có mũi dệt ở một hàng, theo thứ tự các hàng vẽ của hàng đó trong file .DAT (dưới lên). */
export function rowColors(g: Pick<GridResult, "m" | "S">, r: number): number[] {
  const seen = new Set<number>();
  g.m[r].forEach((v, c) => { if (v >= 0 && !NO_YARN.has(g.S[r][c])) seen.add(v); });
  return [...seen].sort((a, b) => a - b);
}

/** Mọi thứ quyết định cách chia cò: màu đang dùng, màu nhiều mũi nhất, sợi, size và bản đã lưu. Khóa không đổi thì cò không đổi. */
export function carrierKey(doc: Pick<Doc, "P" | "yarn" | "serverId" | "rev" | "carriers">, g: Pick<GridResult, "m" | "k">): string {
  const n = Array<number>(g.k).fill(0);
  for (const row of g.m) for (const v of row) if (v >= 0) n[v]++;
  return JSON.stringify([doc.P.pal.slice(0, g.k), n.map((x) => x > 0), n.indexOf(Math.max(...n)), doc.yarn, sizeOfDoc(doc.P), doc.serverId, doc.rev, doc.carriers, oldWay()]);
}
