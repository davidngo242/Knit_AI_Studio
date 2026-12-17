# Rà soát Dash Knit — 17/12/2026 (DASH-AUDIT)

- **Ngày giờ (giờ VN):** 17/12/2026 15:50 (UTC+7)
- **Máy kiểm:** `devbox` · nhánh `ag/dash-audit` từ `main` (`ea5e2b7`)
- **Snapshot trang kiểm tra:** `docs/test-log/dash-snapshot/` (artifact version `1797495506-1403`, chụp 17/12/2026 tại `main` `e677d29`, không kèm `base.css`, `kd.css`, `kd2.css`, `doclinks.json` theo `docs/test-log/dash-snapshot/README.md:3`)
- **Kết quả `pytest` hiện có:** `(cd backend && pytest -q tests/test_sync_dash.py)` → **`13 passed in 1.56s`** (13/13 pass)
- **Tổng số lỗi phát hiện:** **10 mục** (`AG-075`..`AG-084`) gồm **3 Cao**, **5 Trung bình**, **2 Thấp** (chi tiết ghi tại `docs/test-log/ISSUES.md`).

## Bảng tổng hợp lỗi

| Mã AG | Việc | Vị trí / Lệnh + output | Thực tế | Mong đợi | Mức độ |
|---|---|---|---|---|---|
| `AG-075` | 1, 3 | `scripts/dash/sync_dash.py:204-207`, `docs/test-log/dash-snapshot/kd2.js:187-188` | Regex `pytest -q (\d+) pass` bỏ dấu `:` nên `milestones[0]` (`main 16/12 (3)`: `pytest -q: 781 pass`) và 15 mốc khác ra `pytest_pass: null`; KPI `pytest pass` trên tab `Source code` hiện `—`. | Đọc đúng số pass từ `pytest -q:?\s*(\d+)\s*pass`, KPI hiện `781` (hoặc lấy mốc gần nhất có số). | Cao |
| `AG-076` | 1, 2 | `scripts/dash/sync_dash.py:148-151, 247-251, 290-294, 303-315, 327` | `card_done("Chưa xong") -> True`, `"Đợt 1 xong..., đợt 2 đang làm" -> True`, `"Hoãn, không làm" -> Hoàn thành`; `parse_issues("Không sửa") -> Còn mở`, `"Đã sửa một phần" -> Xong`; `derive_pm` bỏ sót PR không ngoặc `(Pn)` và `Nháp -> Đang làm`; `fetch_prs` chỉ lấy 100 PR đóng gần nhất (repo đã > 200 PR). | Phân loại đúng ranh giới từ (`Chưa xong` là mở, `Không sửa` là đóng, `Đã sửa một phần` giữ nhóm `Sửa một phần`), khớp draft/PR chuẩn và phân trang đủ PR đóng. | Cao |
| `AG-077` | 2, 3 | `scripts/dash/sync_dash.py:426-442`, `.claude/skills/dash-sync/SKILL.md:15-18`, `scripts/dash/README.md:52-54` | Skill `/dash-sync` không gọi `db_list`/`--overlay`/`db_write`; thêm nữa `derive_overlay()` không trộn bản gốc từ `pm.json` nên doc sửa tay dạng `merge` thiếu `ref`/`title` bị bỏ qua. | `/dash-sync` chạy đủ luồng `--overlay` và `derive_overlay()` hợp nhất thông tin từ `pm.json` trước khi xét tiến trạng thái. | Cao |
| `AG-078` | 1, 2 | `docs/test-log/dash-snapshot/data/pm.json`, đối chiếu `docs/STATE.md`, `ISSUES.md`, `agtasks.json` | `T-d8` (`"AG-060 cần anh chọn"`, `ref=""`) vẫn `Chờ duyệt` dù `AG-060` đã sửa 16/12; `T-b8` gán `due=2026-12-16` bị báo quá hạn trái `STATE.md`; `T-d12` chưa phản ánh chốt 17/12; 3 phiếu `Giao` (`TEST-002`, `DASH-AUDIT`, `UI-AUDIT`) chưa có trong `pm.json`; mảng `decisions` (12), `blockers` (10) thừa không nạp bởi `rt.js`. | Việc có `ref` rõ ràng để đóng tự động, hạn khớp `STATE.md`, các phiếu `Giao` theo dõi đồng nhất, bỏ/hiển thị rõ `decisions`/`blockers`. | Trung bình |
| `AG-079` | 3 | `docs/test-log/dash-snapshot/kd2.js:134-142, 201, 275, 393`, `rt.js:34`, `index.html:61, 86, 225` | `urgentAll()` thiếu nguồn `work` dù `u-plan` đếm `work` cấp bách; `AGENT_AS` thiếu `Claude Code` (`a3`); bấm KPI `Đang làm` (`k-doing`) mở `#tasks` nhưng giữ bộ lọc `Đang mở` (12) thay vì `Đang làm` (0); `t-stats` thiếu `Đã hủy`; `l-sev`/bộ đếm issue thiếu mức `Nghiêm trọng`. | Badge tab và bảng Tổng quan khớp nguồn; thẻ KPI lọc đúng trạng thái khi bấm; đủ bộ lọc `Đã hủy` và `Nghiêm trọng`. | Trung bình |
| `AG-080` | 3, 4 | `docs/test-log/dash-snapshot/kd2.js:254-268`, `docs/test-log/dash-snapshot/rt.js:66, 82` | `rt.js` văng `ReferenceError: claude is not defined` (2 lỗi) ngoài runtime Claude làm `drive_docs` treo `"Đang tải…"`; bảng `urgent` khi dữ liệu `error` vẫn hiển thị `"Không có việc nào đang chặn tiến độ."`. | Bảo vệ `typeof claude === 'undefined'` chuyển trạng thái lỗi; bảng `urgent` báo lỗi tải nguồn rõ ràng như `body()`. | Trung bình |
| `AG-081` | 2, 3 | `docs/test-log/dash-snapshot/kd2.js:279-292, 321-339, 646`, `index.html:238` | Nút `Gửi lại Claude` mở cả khi sửa việc của `David`/`Thao`, và `taskPrompt()` gửi kèm hướng dẫn ghi `data/pm/tasks/<id>` lệch quy trình `--overlay`; `#week-strip` (`pState`) gán PR `Nháp` thành `chờ duyệt` (`bad`) và PR đã merge chưa đóng task thành `làm tiếp`. | Ẩn `.tresend` cho việc không phải Claude/Antigravity, thống nhất quy trình `--overlay`, tách trạng thái `Nháp` và PR đã merge. | Trung bình |
| `AG-082` | 1, 2, 3 | `scripts/dash/sync_dash.py:105-107, 363-365, 463, 476`, `kd2.js:44-57, 84, 90` | `sync_dash.py` dùng giờ `Z` làm 21 dòng `agtasks.json` báo `"đổi"` so với `+00:00` của snapshot; `when()` trả `null` cho 7/13 dòng `work.json` không có `updated`, lùi 1 năm nếu ngày thiếu năm cách `> 60` ngày; `fmtW` bỏ năm; `due` cộng `DAY` (+24h). | Chuẩn hóa ISO múi giờ thống nhất; giữ năm trong `fmtW` khi khác năm hiện tại; thống nhất cách tính hạn `due`. | Trung bình |
| `AG-083` | 3, 4 | `docs/test-log/dash-snapshot/index.html:26, 31, 50-58, 95, 99, 141, 143, 154, 210`, `rt.js:78`, `kd2.js:6, 71-76, 150` | Hardcode lịch sử/cổng G0 trong HTML và `WEEK_DEF` (`KD_WEEKS=9` lệch nhãn `trên 8`), trộn tiếng Anh (`Source code`, `Pull request`, `pytest pass`, `Settings, Usage`, `Docs/Sheets/Slides`) và cắt chuỗi dài (`[:900]`, `[:1500]`) không dấu `…`. | Đọc mốc/cổng từ dữ liệu, thống nhất tiếng Việt và thêm dấu `…` khi cắt ngắn. | Thấp |
| `AG-084` | 4 | `docs/test-log/dash-snapshot/index.html:47, 59-67, 86, 105, 116, 134, 148, 154, 190, 196, 198, 207` | 6 thẻ KPI bấm được là `<div>` không hỗ trợ bàn phím; 9 thẻ `<h3>` lồng trực tiếp nút/input/`.seg`; 2 cột thao tác để `<th></th>` rỗng; thiếu nhãn ngữ cảnh trên nút dòng; bộ lọc `l-ty` thiếu `Hiệu năng`. | Dùng `<button>` (hoặc `role="button"` + keyboard), tách controls khỏi `<h3>`, thêm nhãn trợ năng rõ ràng. | Thấp |

---

## Việc 1: Đối chiếu dữ liệu với `main`

### Lệnh chạy thực tế
1. Offline dry-run:
   `python3 scripts/dash/sync_dash.py --offline --prev docs/test-log/dash-snapshot/data --out /tmp/dash-audit-off --dry-run`
   → `main ea5e2b7`, `issues.json: 74 dòng, không đổi`, `work.json: 13`, `milestones.json: 27`, `spec_status.json: 17`, `uat.json: 5`, `spec_history.json: 67`, `agtasks.json: 23 dòng, thêm 2 (DASH-AUDIT, UI-AUDIT); đổi 21 (...)`, `prs.json: 10 dòng, không đổi`, `branches.json: 5 dòng, không đổi`, `pm.json: 0 việc đổi trạng thái`.
2. Live fetch dry-run & write:
   `python3 scripts/dash/sync_dash.py --fetch --prev docs/test-log/dash-snapshot/data --out /tmp/dash-audit-live --dry-run`
   → cùng 9 snapshot trên, riêng `prs.json: 10 dòng, thêm 3 (218, 217, 216); bớt 3 (209, 208, 207)` và `branches.json: 5 dòng, đổi 1 (main)`.

### Kết quả đối chiếu từng file (tách chênh lệch tự nhiên do snapshot chụp tại `e677d29` và lỗi thật)
- **Chênh lệch tự nhiên do thời điểm chụp snapshot (`e677d29` → `ea5e2b7`):** thêm 2 phiếu mới (`DASH-AUDIT`, `UI-AUDIT` từ PR #216, #218), thêm 3 PR đóng mới (#216, #217, #218) đẩy #207–#209 ra khỏi top 10 hiển thị, và nhánh `main` cập nhật commit mới nhất. Không tính là lỗi.
- **`issues.json` (74 dòng) vs `ISSUES.md` (74 dòng bảng, 74 mục `### AG-`):** khớp 74/74 dòng, `empty when/where/actual = 0`. Tuy nhiên `AG-015, AG-017..021, AG-023` mở (`open=True`, 4 `Sửa một phần`, 3 `Chờ G0/xưởng`); `parse_issues` sẽ phân loại sai nếu có mục `"Không sửa"` hoặc `"Đã sửa một phần"` (`AG-076`).
- **`agtasks.json` (23 dòng) vs `docs/tasks/agent/README.md` + `docs/tasks/ui/README.md`:** khớp 23 phiếu, không sót file `.md` mồ côi nào trong 2 thư mục, `UI-008` chỉ xuất hiện 1 lần. Tuy nhiên toàn bộ 21 dòng cũ bị `diff_rows` báo `"đổi"` vì `updated` trên snapshot kết thúc `+00:00` còn `git log -1 --format=%cI` trên máy trả `Z` (`AG-082`).
- **`work.json` (13), `spec_status.json` (17), `uat.json` (5), `spec_history.json` (67):** khớp 100% số dòng với `spec-knit-ai-design.html` (`b2` 6 dòng + `b3` 7 dòng, `b1` 17 `<li>`, `p3` 5 dòng, `p4` 67 dòng). Lưu ý tại nguồn `spec` mục `B2` dòng 2 vẫn ghi `BUG-005; UI-008` là `"Đã giao"` dù cả hai PR #170, #212 đã merge.
- **`milestones.json` (27) vs `spec` mục `B4` (27 dòng dữ liệu):** khớp số dòng, nhưng **16/27 mốc** có ghi số test pass trong `content` (như `main 16/12 (3)`: `pytest -q: 781 pass`, `main 16/12 (1)`: `pytest -q: 709 pass`, `main 15/12 (5)`: `pytest -q: 684 pass`…) bị gán `pytest_pass: null` vì regex thiếu dấu `:` sau `-q` (`AG-075`).
- **`prs.json` & `branches.json` vs GitHub API:** `gh api` xác nhận repo có **0** PR đang mở, **5** nhánh remote khớp `branches.json` (nhưng `git branch -r` cục bộ chỉ thấy `origin/main` do tracking đơn nhánh), và **trên 200 PR đã đóng** (trang 1: 100, trang 2: 100) nên `fetch_prs` (`per_page=100` 1 trang) bỏ sót các PR cũ hơn như PR #21 (`AG-076`).
- **`pm.json` (snapshot 30 tasks, 12 đang mở):** phát hiện `T-d8` (`"AG-060 cần anh chọn"`, `ref=""`) vẫn `"Chờ duyệt"` dù `AG-060` đã `Đã sửa 16/12`; `T-b8` gán hạn `2026-12-16` bị báo `Quá hạn` trái `STATE.md` ("không có hạn trước đó"); `T-d12` chưa cập nhật việc chữ đã chốt 17/12; 3 phiếu `Giao` (`TEST-002`, `DASH-AUDIT`, `UI-AUDIT`) chưa có trong `pm.json`; 12 `decisions` + 10 `blockers` (gồm `b6, b8, b9, b10` `"Đang mở"`) nằm trong `pm.json` nhưng không được `rt.js` nạp (`AG-078`). Ngoài ra 8 việc mở (`T-d3..T-d9`, `T-b6`) có `ref=""` và 4 việc (`T-b8`, `T-d11`, `T-d12`, `T-xuong`) có `ref` tự do (`Kế hoạch tuần 2`, `Spec 2.58`), nên `sync_dash.py` không bao giờ tự đẩy trạng thái được (chỉ đóng bằng tay hoặc `--overlay`).

---

## Việc 2: Quy tắc trạng thái, hạn và `pytest`

- **Kết quả `pytest` hiện tại:** `(cd backend && pytest -q tests/test_sync_dash.py)` → **`13 passed in 1.56s`**.
- **Việc tay không theo PR & `--overlay`:** khi David sửa tay hoặc dùng `"Gửi lại Claude"`, dữ liệu nằm ở `data/pm/tasks/<id>` và đè lên `pm.json`. `scripts/dash/README.md:52-54` đã thêm `--overlay`, nhưng `.claude/skills/dash-sync/SKILL.md:15-18` chưa gọi `db_list`/`--overlay`/`db_write`, và `derive_overlay()` không trộn doc từ `pm.json` nên nếu doc trên DB là partial merge (`{status: "Đang làm"}` không có `ref`) thì bị bỏ qua (`AG-077`).
- **Quy tắc trạng thái & "không bao giờ lùi":** `derive_pm` giữ đúng nguyên tắc không lùi với task đã `Hoàn thành`/`Đã hủy` hoặc khi thẻ/PR quay lại trạng thái thấp hơn; tuy nhiên các lỗi ở `card_done`, `parse_issues`, `derive_pm` (`P1..P6`, status lạ ngoài `TASK_RANK`, `Nháp` thành `Đang làm`, bỏ qua `AG-xxx` trong `title` hoặc multi-ref) được ghi tại `AG-076`.
- **Hạn, ngày giờ và múi giờ:** `sync_dash.py:463` lấy giờ UTC (`+00:00`), `changed_at()` phụ thuộc định dạng `%cI` từ git, còn `kd2.js:44-57` chuyển về `Asia/Saigon` (UTC+7) nhưng bỏ năm ở `fmtW`, cộng `DAY` (+24h) vào `due` trước khi kiểm `< 0`, và lùi 1 năm nếu ngày thiếu năm ở tương lai `> 60` ngày (`AG-082`).

### Các trường hợp biên `test_sync_dash.py` chưa phủ (kịch bản đề xuất, chỉ ghi trong báo cáo)

```python
def test_edge_cases_for_sync_dash():
    # 1. milestones B4 có "pytest -q: 781 pass" (dấu hai chấm sau -q)
    # Hiện tại sync.parse_spec(...) ra pytest_pass is None (kỳ vọng: 781)

    # 2. card_done / derive_pm với chuỗi chứa "xong" hoặc "không làm" ở giữa
    assert sync.card_done("Chưa xong") is False          # thực tế hiện trả True -> Hoàn thành
    assert sync.card_done("Đợt 1 xong, đợt 2 đang làm") is False  # thực tế hiện trả True

    # 3. parse_issues với trạng thái hợp lệ trong docs/tasks/antigravity-test-log-prompt.md
    rows = sync.parse_issues("| AG-9 | Bug | Cao | Không sửa | x |\n")
    assert rows[0]["open"] is False and rows[0]["group"] == "Xong"  # thực tế open=True

    # 4. derive_overlay với bản ghi partial merge chỉ lưu {status}
    # Kỳ vọng: kế thừa ref từ pm.json để tiến lên Hoàn thành khi PR đã merge.
```

---

## Việc 3: Kiểm tra trang Dash Knit (snapshot `1797495506-1403`)

Mở `docs/test-log/dash-snapshot/index.html` qua HTTP cục bộ bằng Playwright tại `1366×768` và `1920×1080` với toàn bộ dữ liệu trong `dash-snapshot/data/` (phát hiện 4 request 404 dự kiến với bản chụp thiếu `base.css`, `kd.css`, `kd2.css`, `data/doclinks.json` và 2 `ReferenceError: claude is not defined` tại `rt.js:66, 82`):

- **Số liệu Tổng quan so với tab con:**
  - `nb-ov = "3"`, `k-urg = "3"`, `urgent-n = "3 việc"`, `urgent` bảng có 3 dòng (`T-b6`, `T-b8`, `T-d12`), `u-tasks = "3"`, `u-issues = "0"`, `u-code = "0"`, `u-plan = "0"` — khớp trên bộ dữ liệu snapshot, nhưng **về mã**, `u-plan` đếm `work` cấp bách trong khi `urgentAll()` bỏ qua `work` nên sẽ lệch ngay khi `work` có mục cấp bách (`AG-079`).
  - `k-david = "12"`, `mine-n = "12"`, `nb-tasks = "12"`, `tasks` bảng mở mặc định `12` dòng (`T-d3..T-d9`, `T-b6`, `T-b8`, `T-d11`, `T-d12`, `T-xuong`).
  - `k-doing = "0"`: bấm vào thẻ KPI `Đang làm` mở tab Công việc nhưng bộ lọc vẫn ở `Đang mở` (12 dòng) thay vì `Đang làm` (`AG-079`).
  - `k-open = "7"`, `nb-issues = "7"`, `log` mở mặc định `7` dòng (`4 Sửa một phần`, `3 Chờ G0/xưởng`); `k-shop = "7"` (7 dòng `Chờ xưởng (B3)` trong 13 dòng `work`).
  - `k-pr = "0"`, `k-pr2 = "0"`, `nb-pr = "0"` (0 PR mở trong snapshot); `k-br = "5"` (5 nhánh).
  - `k-test = "—"`, `k-test-when = "Mốc main 16/12 (3)"` (`AG-075`).
  - Tab **Nhóm và quy trình**: hàng `Claude Code` (`a3`) không nằm trong `AGENT_AS` nên hiển thị chuỗi cứng cũ `"Đã merge PR #147, #148, #149 ngày 14/12"` thay vì đếm việc (`AG-079`).
- **Lọc, sắp xếp, ngày giờ:**
  - 7/13 dòng `work` (`Chờ xưởng (B3)`) không có `updated` → `c-when` đều hiện `—`; `t-stats` thiếu nút `Đã hủy`; `l-sev` thiếu `Nghiêm trọng`; `l-ty` thiếu `Hiệu năng` (`AG-079`, `AG-082`, `AG-084`).
- **Nút `Đồng bộ` và `Gửi lại Claude` (đọc mã `kd2.js`, không bấm trên trang thật):**
  - `Đồng bộ` (`syncNow`, `kd2.js:360-369`): gọi `claude.use('comments').sendToClaude` gửi thông điệp yêu cầu Claude đọc `/mnt/project-files/dash-knit/dong-bo-runbook.md` và publish `data/*.json` (không ghi log hay gọi trực tiếp script).
  - `Gửi lại Claude` (`resend`, `kd2.js:646-653`, `taskPrompt`, `:321-339`): gửi comment đánh thức Claude kèm chỉ dẫn ghi trực tiếp `data/pm/tasks/<id>`; nút `.tresend` vẫn hiện và bấm được ngay cả trên việc gán cho `David` (`T-d3` / `T-b6`), khi bấm sẽ gán nhầm `who = 'Claude'` (`AG-081`).

---

## Việc 4: Giao diện Dash Knit (`index.html`, `kd2.js`)

- **Kiểm tra cấu trúc HTML, nhãn, hành vi & truy cập (`1366×768` và `1920×1080`):**
  - 6 thẻ KPI trên Tổng quan là `<div class="card kpi go">` thiếu `role="button"`, `tabindex="0"`, handler bàn phím (`AG-084`).
  - 9 thẻ `<h3>` chứa trực tiếp `<button>` / `<input>` / `.seg`; 2 bảng dùng `<th></th>` rỗng; nút hành động từng dòng thiếu `aria-label` gắn mã việc (`AG-084`).
  - Hardcode mốc G0/Tuần 2 (`index.html:31, 50-58, 95, 99`), `KD_WEEKS=9` lệch `"trên 8"` (`kd2.js:6, 150`), và trộn từ tiếng Anh (`Source code`, `Pull request`, `pytest pass`, `Settings, Usage`, `Docs/Sheets/Slides`) (`AG-083`).
  - `rt.js` crash ở dòng 66, 82 khi chạy ngoài môi trường Claude; bảng `urgent` che giấu lỗi nguồn bằng thông báo rỗng (`AG-080`).
- **Hạng mục KHÔNG kiểm được do thiếu file CSS trong snapshot:**
  - Thư mục `docs/test-log/dash-snapshot/` không có `base.css`, `kd.css`, `kd2.css` (`docs/test-log/dash-snapshot/README.md:3`, trả `HTTP 404` khi mở trình duyệt). Vì vậy các chỉ tiêu phụ thuộc CSS tính toán — gồm **tràn/cắt chữ theo layout CSS, cỡ chữ `< 11px`, độ tương phản màu thực tế và thanh cuộn ngang/dọc của `.wrap.tall`** tại `1366×768` và `1920×1080` — **không thể đo và kết luận** trong đợt này.

---

## Tóm tắt cho David

1. **Ba lỗi mức Cao ở đồng bộ dữ liệu (`AG-075`–`AG-077`)**: KPI `pytest pass` trên tab `Source code` đang hiện `—` do regex thiếu dấu `:`; `sync_dash.py` còn lỗ hổng nhận dạng trạng thái biên (`"Chưa xong"`, `"Không sửa"`, `"Đã sửa một phần"`, phân trang PR > 100) và skill `/dash-sync` chưa nối luồng `--overlay`.
2. **Dữ liệu và bộ đếm trang (`AG-078`–`AG-082`)**: `pm.json` còn việc cũ chưa tự đóng (`T-d8` về `AG-060`), hạn `T-b8` lệch `STATE.md`, thiếu 3 phiếu `Giao` mới; trên trang có lệch nguồn giữa badge Kế hoạch và bảng Tổng quan, `AGENT_AS` thiếu `Claude Code`, bấm KPI `Đang làm` không lọc, `Gửi lại Claude` mở cả cho việc của David, và bảng `urgent` giấu lỗi tải dữ liệu.
3. **Giao diện HTML/nhãn (`AG-083`–`AG-084`)**: phát hiện lỗi truy cập bàn phím (KPI `<div>`, lồng control vào `<h3>`), hardcode mốc cũ và nhãn Anh–Việt lẫn; phần **tràn chữ/cỡ chữ `<11px`/tương phản CSS** chưa kiểm được vì snapshot thiếu `base.css`, `kd.css`, `kd2.css`.
