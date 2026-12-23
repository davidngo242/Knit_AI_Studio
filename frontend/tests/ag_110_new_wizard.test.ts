import assert from "node:assert/strict";
import test from "node:test";
import { askNewWizard, freshWz } from "@/components/store";
import { translate, tvi, type TFn } from "@/lib/i18n";
import { EN } from "@/lib/i18n/en";

const asks = (answers: boolean[]) => {
  const seen: string[] = [];
  const confirm = (m: string) => { seen.push(m); return answers.shift() ?? false; };
  return { seen, confirm };
};

test("AG-110: chưa nhập gì thì mở Tạo mẫu mới ngay, không hỏi", () => {
  const a = asks([]);
  assert.equal(askNewWizard(freshWz(), a.confirm, tvi), "fresh");
  assert.equal(a.seen.length, 0);
});

test("AG-110: bài dở thì hỏi; đồng ý làm tiếp giữ bài", () => {
  const wz = { ...freshWz(), step: 2, name: "Bo cổ An Phát" };
  const a = asks([true]);
  assert.equal(askNewWizard(wz, a.confirm, tvi), "continue");
  assert.equal(a.seen.length, 1);
  assert.match(a.seen[0], /bước 2\/4 · “Bo cổ An Phát”/);
});

test("AG-110: không làm tiếp thì hỏi lần hai; chỉ xóa khi đồng ý làm lại", () => {
  const wz = { ...freshWz(), aiPrompt: "sọc ngang" };
  assert.equal(askNewWizard(wz, asks([false, true]).confirm, tvi), "fresh");
  assert.equal(askNewWizard(wz, asks([false, false]).confirm, tvi), "stay");
});

test("AG-110: câu hỏi có bản tiếng Anh", () => {
  const tEn: TFn = (vi, vars) => translate("en", vi, vars);
  const a = asks([false, false]);
  askNewWizard({ ...freshWz(), step: 3 }, a.confirm, tEn);
  for (const m of a.seen) assert.doesNotMatch(m, /[ạảầẫậắằẳẵặẹẻẽềểễệỉịọỏồổỗộớờởỡợụủứừửữựỳỵỷỹđ]/);
  assert.ok(EN["Mẫu mới đang làm dở (bước {n}/4{name}). Làm tiếp mẫu này?"]);
});
