/* Thử chỉ đọc cả thư viện trên đường hồ sơ bài dệt: mở từng mẫu Studio, Áo 3D như app mở, dựng bản dệt, cho máy chủ kiểm, so với đường kiểm cũ.
   Không ghi gì: mọi lời gọi ngoài danh sách READS bị chặn ngay ở đây.
   Chạy trong frontend/, máy chủ đang bật (đổi địa chỉ bằng NEXT_PUBLIC_API_URL):
     node --import ./tests/register.mjs scripts/check-library.ts */
import { checkPackages, fetchMachines, listProjects, toGauge, tryProgram, type DatCheckFinding, type PackageIn, type ProgramBody } from "../src/lib/api";
import { packageOf } from "../src/lib/garment/fabric";
import { fabricsAt, openGarment } from "../src/lib/garment/kho";
import { programOfGarment } from "../src/lib/garment/program";
import { FALLBACK_GAUGES, MACHINES } from "../src/lib/knit/constants";
import { openDoc } from "../src/lib/knit/docio";
import { computeGrid } from "../src/lib/knit/engine";
import { packageOfDoc } from "../src/lib/knit/package";
import { programOfDoc, sizeOfDoc } from "../src/lib/knit/program";
import type { GaugeId, Kept } from "../src/lib/knit/types";

const READS = [/^\/api\/programs\/check$/, /^\/api\/export\/check$/, /^\/api\/shaping\/(pieces|grade)$/];
const real = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const path = new URL(String(input)).pathname, method = init?.method ?? "GET";
  if (method !== "GET" && !(method === "POST" && READS.some((r) => r.test(path)))) {
    console.log(`Chặn ${method} ${path}: phép thử này chỉ đọc`);
    throw new Error(path);
  }
  return real(input, init);
};

const machine = MACHINES[0].id;
const levels = (f: DatCheckFinding[]) => f.filter((x) => x.level !== "info").map((x) => `${x.level}: ${x.message}`).sort();
interface Case { item: Kept; note: string; name: string; size: string; program: ProgramBody; old: PackageIn[] }

const gauges = { ...FALLBACK_GAUGES };
for (const m of await fetchMachines()) if (m.id in gauges) gauges[m.id as GaugeId] = toGauge(m);

async function read(id: string, kind: "app" | "garment"): Promise<Case> {
  const noteOf = (o: { trouble: unknown; before: unknown; item: Kept }) => [o.trouble && "hồ sơ không đọc được", o.before && "app cũ vừa lưu đè", o.item.differs && "lưới tính lại khác bản đã lưu"].filter(Boolean).join(", ");
  if (kind === "garment") {
    const o = await openGarment(id, gauges), g = o.item, G = gauges[g.gauge], parts = await fabricsAt(g, G);
    return { item: g, note: noteOf(o), name: g.name.trim() || "Áo 3D", size: g.size, program: programOfGarment(g, parts, G), old: parts.map((p) => packageOf(p, g, "", machine)) };
  }
  const o = await openDoc(id, gauges), d = o.item, G = gauges[d.P.gauge], calc = computeGrid(d.P, d.set, d.edits, d.sedits);
  return { item: d, note: noteOf(o), name: d.P.name, size: sizeOfDoc(d.P), program: programOfDoc(d, G, calc), old: [packageOfDoc(d, calc, G, { project_id: null, machine, mockup_png: null })] };
}

let same = 0, bad = 0;
const list = (await Promise.all((["app", "garment"] as const).map(async (kind) => (await listProjects("", undefined, "new", kind)).map((p) => ({ id: p.id, name: p.name, kind }))))).flat();
for (const p of list) {
  try {
    const c = await read(p.id, p.kind);
    const now = await tryProgram({ project_id: p.id, kind: p.kind, name: c.name.slice(0, 120), ...(c.size ? { size: c.size } : {}), program: { ...c.program, carriers: c.item.carriers } });
    const was = await checkPackages(c.old), a = [...new Set(now.pieces.flatMap((x) => levels(x.findings)))].sort(), b = [...new Set(was.pieces.flatMap((x) => levels(x.findings)))].sort();
    const eq = JSON.stringify(a) === JSON.stringify(b);
    if (eq) same++; else bad++;
    console.log(`${eq ? "KHỚP" : "KHÁC"}  ${p.kind}  ${p.name}  ${now.pieces.length} mảnh, cò ${now.pieces[0].carriers.join(",")}, Đỏ ${a.filter((x) => x.startsWith("error")).length}, Vàng ${a.filter((x) => x.startsWith("warning")).length}${c.note ? "  [" + c.note + "]" : ""}`);
    if (!eq) for (const x of [...a.filter((y) => !b.includes(y)).map((y) => "mới " + y), ...b.filter((y) => !a.includes(y)).map((y) => "cũ  " + y)]) console.log("      " + x);
  } catch (e) { bad++; console.log(`LỖI   ${p.kind}  ${p.name}  ${e instanceof Error ? e.message : e}`); }
}
console.log(`\n${list.length} mẫu: ${same} khớp đường cũ, ${bad} khác hoặc lỗi. Không ghi gì.`);
process.exitCode = bad ? 1 : 0;
