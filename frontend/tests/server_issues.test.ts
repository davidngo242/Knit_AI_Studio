import assert from "node:assert/strict";
import test from "node:test";
import type { DatCheckFinding } from "@/lib/api";
import { tvi } from "@/lib/i18n";
import type { Issue } from "@/lib/knit/checks";
import { mergeServer } from "@/lib/knit/serverIssues";

const f = (check: string, message: string, level: DatCheckFinding["level"] = "warning"): DatCheckFinding => ({ level, check, message, piece: null });
const count = (l: Issue[], v: Issue["l"]) => l.filter((i) => i.l === v).length;
const okFloat: Issue = { l: "ok", rule: "float", t: "Sợi dài mặt sau", d: "" };
const float: Issue = { l: "warn", rule: "float", server: true, act: "apply", t: "Sợi dài mặt sau", d: "2 đoạn" };

test("Khe cổ chỉ máy chủ thấy: bước Kiểm tra báo đủ mục Vàng, kèm chỗ trên lưới", () => {
  const out = mergeServer([okFloat], [
    f("gap", "Một sợi đi qua khe trống rộng hơn 13 kim: 3 chỗ trên 3 hàng, dài nhất 28 kim, ở hàng 250, kim 60"),
    f("k11", "Cò kéo sợi qua khe trống từ 30 kim trở lên (K11, ngưỡng sổ tay Hengqiang): 40 chỗ trên 40 hàng, dài nhất 50 kim, ở hàng 264, kim 48"),
    f("small_cluster", "x", "info"),
  ], tvi, "vi");
  assert.deepEqual([count(out, "warn"), out.length], [2, 3]);
  assert.deepEqual(out.map((i) => i.params), [{ row: 250, needle: 60 }, { row: 264, needle: 48 }, undefined]);
});

test("Mục hai bên cùng báo chỉ hiện một lần và còn nút sửa; máy chủ không thấy thì bỏ", () => {
  const msg = "Sợi dài quá 4 kim ở mặt sau (ngưỡng 7G tạm): 2 chỗ trên 1 hàng, dài nhất 9 kim, ở hàng 3, kim 4";
  assert.deepEqual(mergeServer([float], [f("float", msg)], tvi, "vi"), [float]);
  assert.deepEqual(mergeServer([float], [], tvi, "vi"), []);
  assert.deepEqual(mergeServer([okFloat], [f("float", msg)], tvi, "vi").map((i) => i.l), ["warn"]);
});

test("So với mẫu đã dệt đạt: nhiều chỗ khác gộp một mục Tin, không thêm mục Vàng, có bản tiếng Anh", () => {
  const far = [f("baseline", "870 mũi bắt sợi: chưa mẫu đạt nào có", "info"), f("baseline", "Nấc giảm nhiều kim cách 8 hàng: mẫu đạt cách từ 16 hàng", "info")];
  const out = mergeServer([okFloat], far, tvi, "vi");
  assert.deepEqual(out.map((i) => [i.l, i.check ?? i.rule]), [["ok", "float"], ["info", "baseline"]]);
  assert.equal(out[1].d, "870 mũi bắt sợi: chưa mẫu đạt nào có. Nấc giảm nhiều kim cách 8 hàng: mẫu đạt cách từ 16 hàng. Khác chưa phải là lỗi.");
  assert.match(mergeServer([], far, tvi, "en")[0].d, /^870 catch tucks: .+\. Bigger decrease steps are 8 rows apart: at least 16 /);
  const body = "Thân đi thẳng từ nách lên vai: mẫu đạt tăng lại 20–36 kim mỗi bên ở 41–51 hàng cuối, hỏi thợ lý do";
  assert.match(mergeServer([], [f("baseline", body, "info")], tvi, "en")[0].d, /add 20–36 needles per side again over the last 41–51 rows/);
});

test("Lỗi Đỏ của màn hình luôn giữ, không đếm thêm câu 'không xuất được' của máy chủ", () => {
  const red: Issue = { l: "err", rule: "codes", t: "Mã điều khiển", d: "" };
  assert.deepEqual(mergeServer([red], [f("export", "Lớp mũi có mã điều khiển 101", "error")], tvi, "vi"), [red]);
  assert.equal(count(mergeServer([], [f("export", "x", "error")], tvi, "vi"), "err"), 1);
});

test("Ba luật từ nguồn ngoài: câu tiếng Anh khớp câu máy chủ; chi số sợi là Tin, không mất khi ghép", () => {
  const says = (check: string, message: string) => mergeServer([], [f(check, message)], tvi, "en")[0].d;
  assert.match(says("narrow_fast", "Giảm kim cách nhau dưới 4 hàng, mép dễ bị rút ngắn: 34 chỗ trên 17 hàng, ở hàng 181, kim 8"), /^Decreases less than 4 rows apart, .+: 34 place\(s\) on 17 row\(s\), at row 181, needle 8$/);
  assert.match(says("narrow_fast", "Giảm kim cách nhau dưới 4 hàng, mép dễ bị rút ngắn, có chỗ giảm 6 kim một lần (nên tối đa 2): 2 chỗ trên 1 hàng, ở hàng 243, kim 45"), /some take 6 needles at once \(at most 2 advised\): 2 place/);
  assert.match(says("rib_multiple", "Bo 2×2 rộng 41 kim, không chia hết cho 4 nên hai mép lệch gân: đổi thành 40 hoặc 44 kim"), /change it to 40 or 44 needles$/);
  assert.match(says("rib_multiple", "Bo 2×1 rộng 40 kim, không phải bội của 3 cộng 2 nên hai mép lệch gân: đổi thành 38 hoặc 41 kim"), /change it to 38 or 41 needles$/);
  const yarn: Issue = { l: "info", rule: "yarn_count", server: true, t: "Chi số sợi", d: "" };
  assert.deepEqual(mergeServer([yarn], [f("yarn_count", "x", "info")], tvi, "vi"), [yarn]);
});
