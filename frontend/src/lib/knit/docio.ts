/* Chuyển mẫu đang mở <-> bản ghi thư viện trên máy chủ. */
import { createProject, updateProject, type ProjectIn, type ProjectRecord } from "@/lib/api";
import { buildProject, computeGrid, autoTuck, deserialize, serialize } from "./engine";
import { thumbDataUrl } from "./render";
import { LIB_SEEDS, PALS, MOTN, pieceOf } from "./constants";
import { oldProject } from "./pins";
import type { Doc, GaugeId, GaugeInfo } from "./types";

export function docToInput(doc: Doc, G: GaugeInfo): ProjectIn {
  const g = computeGrid(doc.P, doc.set, doc.edits, doc.sedits);
  const P = doc.P;
  return {
    name: P.name.slice(0, 120), customer: P.customer.slice(0, 120), gauge: P.gauge, piece: P.piece,
    wcm: P.wcm, hcm: P.hcm, needles: P.W, rows: P.H, status: doc.status, tags: doc.tags.slice(0, 12),
    origin: P.origin.slice(0, 300), thumb: thumbDataUrl(P, g, G), data: serialize(doc),
  };
}

/** Lưu mẫu: tạo mới nếu chưa có trên máy chủ, ngược lại cập nhật. Trả về id máy chủ. */
export async function saveDoc(doc: Doc, G: GaugeInfo): Promise<string> {
  const body = docToInput(doc, G);
  if (doc.serverId) {
    await updateProject(doc.serverId, body);
    return doc.serverId;
  }
  const rec = await createProject(body);
  return rec.id;
}

export function docFromRecord(rec: ProjectRecord): Doc {
  const d = deserialize(rec.data);
  return { ...d, P: oldProject(d.P), serverId: rec.id, status: rec.status, tags: rec.tags };
}

/** Nạp 6 mẫu ví dụ khi thư viện còn trống (AC1.3). */
export async function seedLibrary(gauges: Record<GaugeId, GaugeInfo>) {
  for (const s of LIB_SEEDS) {
    const pc = pieceOf(s.piece), G = gauges[s.g];
    const P = buildProject({
      name: s.n, customer: s.k, gauge: G, piece: s.piece, wcm: pc.w, hcm: pc.h, maxColors: G.maxColors,
      src: { kind: "design", label: "Kho mẫu: " + MOTN[s.motif], spec: { motif: s.motif, pal: PALS[s.pal], text: s.text } },
    });
    const set = { colors: Math.min(G.colorsDefault + 1, P.pal.length, G.maxColors), clean: 3, fl: G.fl, ratio: Math.round((G.npc / G.rpc) * 100) };
    const sedits = s.exported ? autoTuck(P, set, [], []) : [];
    const doc: Doc = { P, set, edits: [], sedits, yarn: [], serverId: null, status: s.exported ? "Đã xuất" : "Nháp", tags: s.t };
    await createProject(docToInput(doc, G));
  }
}

export const defaultRatio = (G: GaugeInfo) => Math.round((G.npc / G.rpc) * 100);
