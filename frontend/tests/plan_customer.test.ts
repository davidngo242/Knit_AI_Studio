import assert from "node:assert/strict";
import test from "node:test";
import { NO_LOCK, planCommands } from "../src/lib/knit/commands.ts";
import type { GaugeInfo, Project } from "../src/lib/knit/types.ts";

test("Studio AI box tells the server whose pattern it is, so customer patterns stay on this machine", async () => {
  const orig = globalThis.fetch, sent: Record<string, unknown>[] = [];
  try {
    globalThis.fetch = (async (_: RequestInfo | URL, init?: RequestInit) => {
      sent.push(JSON.parse(String(init?.body)));
      return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
    }) as typeof fetch;
    const P = { pal: ["#ffffff"], names: ["Trắng"], rib: "hem", ribN: 2, H: 4, W: 4, customer: "Khách A" } as unknown as Project;
    const G = { rpc: 4, npc: 3, pending: true } as unknown as GaugeInfo;
    const c = { m: [[0]], S: [[1]], valid: [[true]] };
    await planCommands("đổi màu", c, P, G, 1, null, NO_LOCK, "abc123");
    await planCommands("đổi màu", c, { ...P, customer: "" }, G, 1, null, NO_LOCK, null);
  } finally {
    globalThis.fetch = orig;
  }
  assert.deepEqual(sent.map((b) => [b.project_id, b.customer]), [["abc123", "Khách A"], [null, ""]]);
});
