import assert from "node:assert/strict";
import test from "node:test";
import { API_URL, unlockProject } from "@/lib/api";
import { PRODUCTS, type PartDef } from "@/lib/knit/constants";
import { unlockTargetOnDocChange } from "@/components/store";

test("BUG-005 AG-050: chi tiết 'Bo cổ rời' (neckband) có cỡ kim mặc định 12G", () => {
  const other = PRODUCTS.find((p) => p.id === "other");
  if (!other) throw new Error("Thiếu nhóm 'Khăn, khác'");
  const parts: PartDef[] = other.parts;
  const neckband = parts.find((pt) => pt.id === "neckband");
  if (!neckband) throw new Error("Thiếu chi tiết 'Bo cổ rời'");
  assert.equal(neckband.g, "12G");
  assert.equal(neckband.piece, "polo");
  assert.equal(neckband.w, 40);
  assert.equal(neckband.h, 8);

  // Các chi tiết khác trong nhóm 'Khăn, khác' giữ nguyên cỡ 7G của nhóm (không gắn g đè)
  for (const siblingId of ["scarf", "free"]) {
    const sibling: PartDef | undefined = parts.find((pt) => pt.id === siblingId);
    if (!sibling) throw new Error(`Thiếu ${siblingId}`);
    assert.equal(sibling.g, undefined);
  }
});

test("BUG-005 AG-048: unlockProject gọi đúng URL /api/projects/{id}/lock với method DELETE", async () => {
  const origFetch = globalThis.fetch;
  const calls: { url: string; init?: RequestInit }[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ url: String(input), init });
    return new Response(null, { status: 204 });
  }) as typeof fetch;

  try {
    await unlockProject("proj-1");
    await unlockProject("proj/1 a", { keepalive: true });
    assert.deepEqual(calls, [
      { url: `${API_URL}/api/projects/proj-1/lock`, init: { method: "DELETE" } },
      { url: `${API_URL}/api/projects/proj%2F1%20a/lock`, init: { method: "DELETE", keepalive: true } },
    ]);
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("BUG-005 AG-048: unlockProject bỏ qua im lặng khi lỗi mạng hoặc HTTP lỗi", async () => {
  const origFetch = globalThis.fetch;
  globalThis.fetch = (async () => {
    throw new Error("Network down");
  }) as typeof fetch;

  try {
    await assert.doesNotReject(() => unlockProject("proj-err"));
  } finally {
    globalThis.fetch = origFetch;
  }

  globalThis.fetch = (async () => new Response(null, { status: 404 })) as typeof fetch;
  try {
    await assert.doesNotReject(() => unlockProject("proj-404"));
  } finally {
    globalThis.fetch = origFetch;
  }
});

test("BUG-005 AG-048: unlockTargetOnDocChange chỉ nhả khóa mẫu cũ khi đổi sang mẫu khác hoặc đóng mẫu", () => {
  assert.equal(unlockTargetOnDocChange("a", "b"), "a");
  assert.equal(unlockTargetOnDocChange("a", null), "a");
  assert.equal(unlockTargetOnDocChange(null, "a"), null);
  assert.equal(unlockTargetOnDocChange("a", "a"), null);
  assert.equal(unlockTargetOnDocChange(null, null), null);
});
