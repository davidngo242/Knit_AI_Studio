import assert from "node:assert/strict";
import test from "node:test";
import { freshWz } from "@/components/store";
import { packWizard, unpackWizard, wizardStarted } from "@/lib/knit/drafts";

test("Nháp Tạo mẫu mới: chỉ giữ khi đã chọn hoặc nhập gì đó", () => {
  assert.equal(wizardStarted(freshWz(), freshWz()), false);
  assert.equal(wizardStarted({ ...freshWz(), step: 2 }, freshWz()), true);
  assert.equal(wizardStarted({ ...freshWz(), aiPrompt: "sọc" }, freshWz()), true);
});

test("Nháp Tạo mẫu mới: ảnh được cất riêng và dựng lại, ảnh tải lên giữ file gốc", async () => {
  const file = new Blob(["x"], { type: "image/png" }) as File;
  const canvas = { toDataURL: () => "data:canvas" } as unknown as HTMLCanvasElement;
  const load = async (s: string | Blob) => ({ from: s }) as unknown as HTMLImageElement;

  const up = packWizard({ ...freshWz(), step: 4, src: "image", img: canvas, imgFile: file });
  assert.deepEqual(up.pics, {});
  const back = await unpackWizard(structuredClone(up), freshWz(), load);
  assert.equal(back.step, 4);
  assert.ok((back.img as unknown as { from: Blob }).from instanceof Blob);

  const sample = packWizard({ ...freshWz(), src: "image", img: canvas });
  assert.equal(sample.pics.img, "data:canvas");
  assert.equal(((await unpackWizard(sample, freshWz(), load)).img as unknown as { from: string }).from, "data:canvas");
});
