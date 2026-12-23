/* Studio và Áo 3D lưu, mở theo hồ sơ bài dệt (bước 3): không đè bản lưu ở nơi khác, mẫu cũ không tự đổi khi chỉ mở, sửa tay được ghi lại. */
import assert from "node:assert/strict";
import fs from "node:fs";
import test, { afterEach } from "node:test";
import { gunzipSync } from "node:zlib";
import { fakeLibrary, type FakeProject } from "./fixtures/fake_library";
import type { DatCheckFinding, ProjectRecord } from "@/lib/api";
import { FALLBACK_GAUGES as G } from "@/lib/knit/constants";
import { docFromRecord, openDoc, saveDoc, settle } from "@/lib/knit/docio";
import { handEdits, handOf, NO_HAND } from "@/lib/knit/handEdits";
import { StaleError } from "@/lib/knit/keep";
import { signsOf, toSign } from "@/lib/knit/sign";
import type { Doc, Edit } from "@/lib/knit/types";
import { copyGarment, garmentEdits, garmentFromRecord, isSaved } from "@/lib/garment/kho";

const t = (s: string, v?: Record<string, string | number>) => Object.entries(v ?? {}).reduce((x, [k, y]) => x.replaceAll(`{${k}}`, String(y)), s);
const golden = (n: string) => JSON.parse(gunzipSync(fs.readFileSync(new URL(`../../tests/shared/golden/${n}.json.gz`, import.meta.url))).toString()).record as ProjectRecord;
const old = golden("studio_7g_body_snow"), realFetch = globalThis.fetch;
const start = (...p: FakeProject[]) => { const lib = fakeLibrary(p); globalThis.fetch = lib.fetch; return lib; };
afterEach(() => { globalThis.fetch = realFetch; });
Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, toDataURL: () => "data:image/png;base64,", getContext: () => new Proxy({}, { get: (_, k) => (k === "createImageData" || k === "getImageData" ? (w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) }) : () => ({ addColorStop() {} })), set: () => true }) }) } });

test("Mẫu mới gửi cò theo bảng sợi; mẫu cũ giữ cò cũ tới khi người dùng chọn", async () => {
  const lib = start({ id: "cu", record: old });
  const fresh: Doc = { ...docFromRecord(old), serverId: null };
  const a = await saveDoc(fresh, G["7G"]);
  assert.equal(lib.sent.at(-1)!.program.carriers, "table");
  assert.equal(a.carriers, "table");
  const { item } = await openDoc("cu", G);
  assert.deepEqual([item.rev, item.carriers], [0, "old"]);
  assert.equal(lib.writes, 1, "mở không ghi gì");
  const b = await saveDoc(item, G["7G"]);
  assert.deepEqual([lib.sent.at(-1)!.program.carriers, b.rev, b.carriers], ["old", 1, "old"]);
  const c = await saveDoc({ ...item, ...b, carriers: "table" }, G["7G"]);
  assert.deepEqual([c.rev, c.carriers], [2, "table"]);
});

test("Mẫu đã lưu ở nơi khác sau khi mở: báo StaleError và không ghi gì, kể cả mẫu chưa có hồ sơ", async () => {
  const lib = start({ id: "cu", record: old });
  const one = (await openDoc("cu", G)).item, two = (await openDoc("cu", G)).item;
  const saved = await saveDoc(one, G["7G"]), n = lib.writes;
  await assert.rejects(saveDoc(two, G["7G"]), StaleError);
  assert.equal(lib.writes, n);
  lib.oldAppWrites("cu"); // app cũ ghi pattern.json, số lần lưu của hồ sơ không đổi
  await assert.rejects(saveDoc({ ...one, ...saved }, G["7G"]), StaleError);
  assert.equal(lib.writes, n);
  await saveDoc({ ...one, rev: undefined, hash: undefined }, G["7G"]); // nháp của bản app cũ: không có dấu để so
  assert.equal(lib.writes, n + 1);
});

test("App cũ lưu đè sau hồ sơ: hỏi lấy bản nào, chọn xong mẫu phải lưu lại", async () => {
  const lib = start({ id: "cu", record: old });
  const item = (await openDoc("cu", G)).item;
  await saveDoc({ ...item, sedits: [[3, 40, 2]] }, G["7G"]);
  assert.equal(settle(await openDoc("cu", G), () => assert.fail("không được hỏi"), t, "x").mark, false);
  lib.oldAppWrites("cu", old.data);
  const got = await openDoc("cu", G), last = settle(got, () => true, t, "x"), before = settle(got, () => false, t, "x");
  assert.ok(last.mark && before.mark);
  assert.deepEqual([last.item.sedits.length === item.sedits.length, before.item.sedits], [true, [[3, 40, 2]]]);
  assert.equal((await saveDoc(before.item, G["7G"])).rev, 2);
});

test("App đổi cách tính lưới: mở ra báo khác, hồ sơ trên đĩa giữ nguyên; hồ sơ không đọc được thì mẫu vẫn mở", async () => {
  const lib = start({ id: "cu", record: old });
  await saveDoc((await openDoc("cu", G)).item, G["7G"]);
  assert.equal((await openDoc("cu", G)).item.differs, undefined);
  const e = lib.program("cu").pieces[0].sizes, k = Object.keys(e)[0];
  e[k].color = { ...e[k].color!, rows: [[e[k].color!.h, `0*${e[k].color!.w}`]] };
  const disk = JSON.stringify(lib.program("cu")), got = await openDoc("cu", G);
  assert.equal(got.item.differs, true);
  assert.match(settle(got, () => true, t, "x").note, /khác bản dệt đã lưu/);
  assert.equal(JSON.stringify(lib.program("cu")), disk);
  assert.equal((await saveDoc(got.item, G["7G"])).differs, undefined);
  lib.breakProgram("cu");
  const bad = await openDoc("cu", G), n = lib.writes;
  assert.ok(bad.trouble && bad.item.P.W === docFromRecord(old).P.W);
  await assert.rejects(saveDoc(bad.item, G["7G"]));
  assert.equal(lib.writes, n);
});

test("Sửa tay ghi theo chỗ bám; lưu lần sau chỉ ghi phần đổi; mũi bắt sợi máy chèn không tính", async () => {
  const lib = start({ id: "cu", record: old });
  const d = (await openDoc("cu", G)).item, { P } = d, hem = P.H - 1, mid = P.W >> 1;
  const mine: Edit[] = [[hem, mid, 2], [hem, mid + 1, 2], [hem - 1, mid, 2]];
  const one = { ...d, sedits: [...d.sedits, ...mine, [20, mid, 11] as Edit] }, a = await saveDoc(one, G["7G"]);
  const first = lib.sent.at(-1)!.program.edits!;
  assert.ok(first.every((e) => e.by === "user" && e.piece === "p1"));
  assert.deepEqual(first.find((e) => e.anchor?.to === "hem")!.step, { op: "set", layer: "stitch", runs: [[hem - 1, mid, 1, 2], [hem, mid, 2, 2]] });
  assert.ok(!JSON.stringify(first).includes(",11]"));
  await saveDoc({ ...one, ...a, sedits: [...d.sedits, mine[0], mine[1]], edits: [...d.edits, [20, mid, 1]] }, G["7G"]);
  const next = lib.sent.at(-1)!.program.edits!;
  assert.deepEqual(next.map((e) => [e.step.op, e.step.layer]).sort(), [["set", "color"], ["unset", "stitch"]]);
  assert.deepEqual(next.find((e) => e.step.op === "unset")!.step.runs, [[hem - 1, mid, 1]]);
  assert.equal((next.find((e) => e.step.op === "set")!.step.runs as unknown[][])[0][3], P.pal[1].toLowerCase());
  await saveDoc((await openDoc("cu", G)).item, G["7G"]);
  assert.deepEqual(lib.sent.at(-1)!.program.edits, []);
});

test("Sửa khắp hoa văn rải kín: gộp nhóm để không vượt số mục máy chủ nhận", () => {
  const { P } = docFromRecord(old), Q = { ...P, motifs: [{ id: "a", name: "a", cells: [[1]], colors: [0, 1], w: 1, h: 1, r: 0, c: 0, rep: "fill" as const, gx: 1, gy: 1 }] };
  const all: Edit[] = []; for (let r = 0; r < P.H - P.ribN; r += 2) for (let c = 0; c < P.W; c += 2) if (P.mask[r][c]) all.push([r, c, 1]);
  const out = handEdits(Q, handOf(all, [], P.pal), NO_HAND, "p1", "M");
  assert.ok(out.length <= 80, String(out.length));
  assert.equal(out.reduce((n, e) => n + (e.step.runs as number[][]).reduce((s, r) => s + r[2], 0), 0), all.length);
});

test("Áo 3D: chép áo cũ thì giữ cách đặt cò, chỗ lưu không tính là đổi; mũi sửa tay của tay áo ghi cho cả hai tay", () => {
  const g = { ...garmentFromRecord(golden("garment_7g_edited")), rev: 3, hash: "x", carriers: "old" as const };
  assert.ok(isSaved(g));
  const c = copyGarment(g, "b");
  assert.deepEqual([c.sid, c.rev, c.hash, c.carriers], [undefined, undefined, undefined, "old"]);
  const { P } = docFromRecord(old), doc = { P, sedits: [[2, P.W >> 1, 2]] as Edit[] } as Doc, f = { key: "sleeve", doc } as Parameters<typeof garmentEdits>[1][number];
  assert.deepEqual(garmentEdits(g, [f], null).map((e) => e.piece), ["sleeve_l", "sleeve_r"]);
  assert.deepEqual(garmentEdits({ ...g, stitch: { sleeve: { key: "k", sedits: doc.sedits } } }, [f], { garment: { ...g, stitch: { sleeve: { key: "k", sedits: doc.sedits } } } }), []);
});

test("Chỉ mảnh chưa có chữ ký còn hiệu lực mới phải ký", () => {
  const y = (key: string): DatCheckFinding => ({ level: "warning", check: "float", piece: null, message: "m", key });
  const list = [{ id: "a", findings: [y("1")], signed: { name: "x", reason: "y" } }, { id: "b", findings: [y("2")], signed: null }, { id: "c", findings: [], signed: null }];
  assert.deepEqual(toSign(list).map((p) => p.id), ["b"]);
  assert.deepEqual(signsOf(list, { name: "Hùng", reason: "Thử" }), { b: { name: "Hùng", reason: "Thử", keys: ["2"] } });
  assert.deepEqual(signsOf(list, { name: "", reason: "" }), {});
});
