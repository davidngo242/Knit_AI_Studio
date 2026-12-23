/* Thư viện giả trong bộ nhớ cho phép thử lưu, mở: chỉ phần hợp đồng của /api/projects/{id}/program và /api/programs mà trình duyệt dựa vào. */
import type { PackedLayer, Program, ProgramBody, ProjectRecord } from "@/lib/api";

export interface FakeProject { id: string; record: ProjectRecord }
interface Row { rec: ProjectRecord; program: Program | null; hash: string; broken?: boolean }
interface Sent { record: Partial<ProjectRecord>; program: ProgramBody & { base_rev?: number; pattern_hash?: string } }

const pack = (g: number[][]): PackedLayer => ({ w: g[0].length, h: g.length, rows: g.map((r) => [1, r.join()]) });
const reply = (body: unknown, status = 200) => Response.json(body, { status });

export function fakeLibrary(items: FakeProject[]) {
  const mark = (d: unknown) => JSON.stringify(d), copy = <T,>(x: T): T => JSON.parse(JSON.stringify(x));
  const rows = new Map<string, Row>(items.map(({ id, record }) => [id, { rec: { ...copy(record), id }, program: null, hash: "" }]));
  const sent: Sent[] = [], out = { sent, writes: 0 };
  const view = (r: Row) => ({ id: r.rec.id, kind: "app", saved: !!r.program, program: r.program, pattern_hash: mark(r.rec.data), pattern_changed: !!r.program && r.hash !== mark(r.rec.data), external_ai: true });
  const write = (r: Row, record: Partial<ProjectRecord>, p: Sent["program"]) => {
    r.rec = { ...r.rec, ...record };
    const pieces = copy(r.program?.pieces ?? []);
    for (const x of p.pieces!) {
      const at = pieces.find((y) => y.id === x.id) ?? (pieces.push({ id: x.id, kind: x.kind, name: x.name, count: x.count, sizes: {} }), pieces.at(-1)!);
      at.sizes[x.size || "one"] = { form: "layers", color: pack(x.grid), stitch: pack(x.stitches), ...(p.carriers === "old" ? { carriers: x.palette.map((_, i) => i + 1) } : {}) };
    }
    if (p.carriers === "table") for (const x of pieces) for (const e of Object.values(x.sizes)) delete e.carriers;
    r.program = { schema: 1, rev: (r.program?.rev ?? 0) + 1, pins: {}, yarns: [], pieces, design: r.rec.data as Record<string, unknown>, edits: [] };
    r.hash = mark(r.rec.data); out.writes++;
  };
  const fetch = (async (url: string, init?: RequestInit) => {
    const [, kind, id, sub] = new URL(url).pathname.slice(4).split("/"), body = init?.body ? JSON.parse(String(init.body)) : null;
    if (kind === "programs") {
      const r: Row = { rec: { ...body.record, id: `moi${rows.size}` }, program: null, hash: "" };
      sent.push(body); rows.set(r.rec.id, r); write(r, {}, body.program);
      return reply(copy(view(r)), 201);
    }
    const r = rows.get(id);
    if (!r) return reply({ detail: "Không tìm thấy mẫu" }, 404);
    if (sub !== "program") return reply(copy(r.rec));
    if (r.broken) return reply({ detail: "Không đọc được program.json của mẫu này" }, 422);
    if (init?.method === "PUT") {
      const { record, ...program } = body;
      if (program.base_rev !== (r.program?.rev ?? 0) || program.pattern_hash !== mark(r.rec.data)) return reply({ detail: "Đã lưu ở nơi khác" }, 409);
      sent.push({ record, program }); write(r, record, program);
    }
    return reply(copy(view(r)));
  }) as typeof globalThis.fetch;
  return Object.assign(out, {
    fetch,
    program: (id: string) => rows.get(id)!.program!,
    /** Bản app trước bước 3 lưu: chỉ ghi pattern.json. */
    oldAppWrites: (id: string, data: unknown = { ...(rows.get(id)!.rec.data as object), yarn: ["app cũ"] }) => { rows.get(id)!.rec = { ...rows.get(id)!.rec, data: copy(data) }; },
    breakProgram: (id: string) => { rows.get(id)!.broken = true; },
  });
}
