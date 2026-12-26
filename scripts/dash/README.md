# Đồng bộ Dash Knit bằng script

Dash Knit (trang Claude `QSFsHwgX7TZVf8LoC4qSns`, slug `bdc8f213-6eea-471c-bdc1-88847f68e978`) đọc dữ liệu từ các file `data/*.json` trong chính trang. `sync_dash.py` dựng lại các file đó từ repo, **không dùng AI**. Việc của AI chỉ còn 2 lệnh gọi trang (tải `pm.json`, đăng file), nên chạy bằng Haiku.

Từ 16/12/2026 thay cho cách cũ (Claude Code đọc main, PR, phiếu rồi tự viết JSON, khoảng 7% hạn mức 5 giờ mỗi lần). Không đặt lịch đồng bộ bằng AI mỗi giờ.

## Script làm gì

| File | Nguồn | Cách lấy |
|---|---|---|
| `issues.json` | `docs/test-log/ISSUES.md` (còn mở), `docs/test-log/ISSUES-da-dong.md` (đã đóng) | bảng AG và khối chi tiết `### AG-…` |
| `work.json` | spec mục B2, B3 | |
| `milestones.json` | spec mục B4 | |
| `spec_status.json` | spec mục B1 | |
| `uat.json`, `spec_history.json` | spec mục P3, P4 | |
| `agtasks.json` | `docs/tasks/agent/README.md`, `docs/tasks/ui/README.md` | mỗi phiếu một dòng; `updated` = giờ commit cuối của file phiếu |
| `prs.json`, `branches.json` | GitHub API | `gh` nếu có, không thì HTTPS (repo công khai); lỗi mạng thì giữ bản cũ và ghi rõ trong mục Nguồn |
| `pm.json` | bản đang có trên trang | chỉ **đẩy trạng thái việc lên**, không bao giờ lùi, không đụng việc đã Hoàn thành/Đã hủy |

Luật cho `pm.json` (task có `ref`):

- `ref` là mã phiếu Antigravity (hoặc tiêu đề bắt đầu `MÃ:`): phiếu Xong → Hoàn thành; Không làm/Hoãn/Hủy/Bỏ → Đã hủy; Review → Chờ duyệt; Đang làm → Đang làm. “Chưa xong”, “đợt 1 xong, đợt 2 đang làm” là chưa xong.
- `ref` là một hoặc nhiều `AG-xxx` (“AG-050, AG-048”; `ref` trống thì lấy mã trong tiêu đề): mọi issue Đã sửa (không tính “một phần”) → Hoàn thành; tất cả Không làm/Không sửa → Đã hủy.
- `ref` là `P1`…`P6`: PR tiêu đề có thẻ `(Pn)` hoặc `(Pn/Pm)` (chữ `Pn` trần hay `(Pn tài liệu)` không tính): đang mở → Chờ duyệt; nháp → Đang làm; đã merge → **Hoàn thành** (PR đã merge là xong; phần kiểm trên máy xưởng tách thành việc riêng của David, không để việc code treo “Chờ duyệt”). “Chờ duyệt” chỉ dành cho PR đang mở.
- Việc có trạng thái gõ tay ngoài bộ chuẩn (Cần làm, Đang làm, Chờ duyệt, Hoàn thành, Đã hủy) thì giữ nguyên.
- Giờ ghi theo một dạng UTC (`+00:00`) để `Z` và `+00:00` không bị báo là đổi; chuỗi cắt ngắn có `…`.
- `urgent` không ghi: trang tự tính (Cấp bách khi bị chặn, quá hạn, chờ duyệt…). Các phần khác của `pm.json` (phases, quota, `week`…) giữ nguyên. Mảng `decisions`, `blockers` đã bỏ 18/12 (David duyệt), trang không đọc.
- Trang có lớp cơ sở dữ liệu (`data/pm/...`) đè lên `pm.json`: việc đã sửa tay trên trang thì bản sửa tay thắng.

Meta mỗi file: Nguồn, `main` (commit), Chụp lúc, Script. Không nhúng mã script vào meta nữa (bản cũ nhúng ~10 KB vào mỗi file).

## Chạy

```bash
# 1. Lấy pm.json đang có trên trang về .dash/in/pm.json (bước của Claude, xem dưới)
# 2. Xem trước, không ghi gì
python scripts/dash/sync_dash.py --fetch --prev .dash/in --dry-run
# 3. Ghi ra .dash/out/data/*.json và .dash/out/publish.json
python scripts/dash/sync_dash.py --fetch --prev .dash/in
```

Tham số: `--pm` (mặc định `<prev>/pm.json`), `--prev` (thư mục chứa `data/*.json` hiện tại của trang, để so khác và làm bản dự phòng khi GitHub lỗi), `--out` (mặc định `.dash/out`), `--offline` (không gọi GitHub), `--ref` (mặc định `origin/main`). Thư mục `.dash/` đã có trong `.gitignore`.

## Cách Claude Code chạy (Haiku, phiên mới)

```bash
claude --model haiku "/dash-sync"
```

Skill `.claude/skills/dash-sync/SKILL.md`: tải `data/pm.json` và các việc sửa tay (`db_list` của `data/pm/tasks`) vào `.dash/in/`, chạy script với `--overlay`, đăng các file trong `.dash/out/publish.json` bằng một lần `publish_files` (mode patch), rồi đẩy `.dash/out/overlay_ops.json` bằng một lần `db_write`. Không đọc spec, PR hay phiếu bằng AI.

Test: `backend/tests/test_sync_dash.py` (chạy trong `pytest -q` của `backend/`).

## Việc sửa tay trên trang (overlay)

Việc đã sửa hoặc bấm "Gửi lại Claude" trên trang nằm ở `data/pm/tasks/<id>` và **đè lên** `pm.json`, nên PR đã merge không tự đổi trạng thái của chúng. Thêm `--overlay FILE` (FILE là JSON `[{"id","version","data"}]`, kết quả `db_list` của `data/pm/tasks`): script lấy việc cùng `id` trong `pm.json` làm nền (bản ghi trên trang có thể chỉ giữ các trường đã sửa), áp cùng luật tiến-chứ-không-lùi cho các việc này và ghi `.dash/out/overlay_ops.json` (các lệnh `db_write` merge kèm `ifVersion`). Claude đẩy file đó lên trang bằng một lần `db_write`.

## Tab "Bộ não AI" (làm gọn 22/12/2026)

Phòng thử Bộ não (David 20/12: mọi thứ Bộ não phát triển dựng thử trên tab này trước, rồi mới định hình engine hay fine-tune). Chạy trong trình duyệt, không gọi backend, nhưng **port đúng logic backend**. Ba phần, không thêm thẻ mới khi chưa bỏ thẻ cũ:

- **Ô thử**, một ô gõ cho hai việc. *Tạo hoa văn*: một hình vải và câu kết luận; chỗ Bộ não đọc câu, tìm kho, kiểm, Recipe nằm trong "Bộ não đã nghĩ thế nào" (`app/ai/phrases.py`, `app/ai/rules.py`, `app/ai/freeform.py`, `app/library/motifs.py`). Kho chưa có hình thì `brain-draw.js` tự vẽ (`window.KnitDraw.drawFull`), luôn ghi khóa xuất `.DAT`. Thứ tự: hình đã duyệt trên máy, kho biểu tượng mở, hình dựng sẵn, Claude. *Hỏi kỹ thuật*: dòng bảng hoặc câu khớp nhất kèm nguồn (`app/search/`, `app/knowledge/`); nút "Nhờ Claude trả lời gọn" tóm tắt từ 5 đoạn tìm được. Gõ câu hỏi ở ô hoa văn thì tự chuyển.
- *So với mẫu đạt* (nút thứ ba của Ô thử): thanh cho biết số của một mảnh mẫu nằm đâu so với 12 mẫu xưởng đã dệt đạt, đọc `brain_fit.json` (chỉ có số, không có tên hay ảnh mẫu); cách so ở `docs/ky-thuat/18-mau-da-det-dat.md`.
- **Cần anh** và **Bộ não làm được tới đâu**: đọc `brain.json` (`need`, `able`), số phải lấy từ lượt đo thật.
- Claude (quyền `sample`) chỉ gọi khi người xem bấm; ví dụ mở sẵn không gọi.
- Đã gỡ vì trùng app: duyệt và thêm vào kho, tải ảnh, xác nhận dệt đạt. Hình đã lưu trước đó trên máy người xem (localStorage `dashknit.brain.v2`, `dashknit.brain.drawn`) vẫn được đọc.
- Luật thử, backend chưa có: từ lạ ngay sau họa tiết ("hoa sen") thì hỏi lại; nói đúng một màu ngay sau tên hình ("con rùa đỏ") thì là màu hình, không phải màu nền.
- Đối chiếu 22/12: 26/26 câu cho cùng mảnh, cỡ kim, họa tiết, khối, màu, thiếu như `service.parse`.

Nguồn ở `scripts/dash/page/`: `brain_tab.html` (nút thanh bên + section), `brain.js`, `brain_kb.js`, `brain-draw.js`, `brain.css`, `brain.json` (việc cần David, bảng khả năng), `brain_motifs.json`, `brain_kb.json` và `brain_fit.json` (dữ liệu thật). `sync_dash.py` không đụng các file này.

Xuất lại dữ liệu khi đổi luật, kho hoặc tài liệu kỹ thuật: trong `backend/`, `python ../scripts/dash/page/export_brain_data.py motifs kb fit --out ../scripts/dash/page` (`test_brain_tab.py` báo khi `brain_motifs.json` hoặc `brain_fit.json` lệch code).

Kho biểu tượng (0 token): dùng chung với app, nguồn ở `backend/engine/icons/` (`icons.txt` là danh sách tên và hình giữ lại, `icons.json` là lưới mũi, `LICENSE.txt` là OFL-1.1); `add_brain_tab.py` chép thành `data/brain_icons.json`. Thêm, bớt hình hoặc tên: sửa `icons.txt`, chạy lại `gen_brain_icons.py` theo hướng dẫn đầu file, xem bảng `--sheet`.

Đăng lại tab: tải `index.html` hiện tại của trang (`read_file`), chạy `python scripts/dash/page/add_brain_tab.py INDEX --out .dash/page` (chèn hoặc thay khối giữa dấu `<!-- brain:... -->`, chạy lại không chèn thêm), rồi `publish_files` mode patch với `.dash/page/publish.json`. Chỉ đổi việc cần David hoặc bảng khả năng: sửa `brain.json`, đăng riêng `data/brain.json`.
