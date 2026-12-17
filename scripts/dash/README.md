# Đồng bộ Dash Knit bằng script

Dash Knit (trang Claude `QSFsHwgX7TZVf8LoC4qSns`, slug `bdc8f213-6eea-471c-bdc1-88847f68e978`) đọc dữ liệu từ các file `data/*.json` trong chính trang. `sync_dash.py` dựng lại các file đó từ repo, **không dùng AI**. Việc của AI chỉ còn 2 lệnh gọi trang (tải `pm.json`, đăng file), nên chạy bằng Haiku.

Từ 16/12/2026 thay cho cách cũ (Claude Code đọc main, PR, phiếu rồi tự viết JSON, khoảng 7% hạn mức 5 giờ mỗi lần). Không đặt lịch đồng bộ bằng AI mỗi giờ.

## Script làm gì

| File | Nguồn | Cách lấy |
|---|---|---|
| `issues.json` | `docs/test-log/ISSUES.md` | bảng AG và khối chi tiết `### AG-…` |
| `work.json` | spec mục B2, B3 | |
| `milestones.json` | spec mục B4 | |
| `spec_status.json` | spec mục B1 | |
| `uat.json`, `spec_history.json` | spec mục P3, P4 | |
| `agtasks.json` | `docs/tasks/agent/README.md`, `docs/tasks/ui/README.md` | mỗi phiếu một dòng; `updated` = giờ commit cuối của file phiếu |
| `prs.json`, `branches.json` | GitHub API | `gh` nếu có, không thì HTTPS (repo công khai); lỗi mạng thì giữ bản cũ và ghi rõ trong mục Nguồn |
| `pm.json` | bản đang có trên trang | chỉ **đẩy trạng thái việc lên**, không bao giờ lùi, không đụng việc đã Hoàn thành/Đã hủy |

Luật cho `pm.json` (task có `ref`):

- `ref` là mã phiếu Antigravity (hoặc tiêu đề bắt đầu `MÃ:`): phiếu Xong → Hoàn thành; Không làm/Bỏ → Đã hủy; Đang làm/Review → Đang làm.
- `ref` là `AG-xxx`: issue Đã sửa → Hoàn thành; Không làm → Đã hủy.
- `ref` là `P1`…`P6`: có PR tiêu đề chứa `(Pn)` đang mở → Đang làm; đã merge → **Hoàn thành** (PR đã merge là xong; phần kiểm trên máy xưởng tách thành việc riêng của David, không để việc code treo “Chờ duyệt”). “Chờ duyệt” chỉ dành cho PR đang mở.
- `urgent` không ghi: trang tự tính (Cấp bách khi bị chặn, quá hạn, chờ duyệt…). Các phần khác của `pm.json` (decisions, phases, quota, `week`…) giữ nguyên.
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

Skill `.claude/skills/dash-sync/SKILL.md` làm đúng 3 bước: tải `data/pm.json` của trang vào `.dash/in/`, chạy script, đăng các file trong `.dash/out/publish.json` bằng một lần `publish_files` (mode patch). Không đọc spec, PR hay phiếu bằng AI.

Test: `backend/tests/test_sync_dash.py` (chạy trong `pytest -q` của `backend/`).

## Việc sửa tay trên trang (overlay)

Việc đã sửa hoặc bấm "Gửi lại Claude" trên trang nằm ở `data/pm/tasks/<id>` và **đè lên** `pm.json`, nên PR đã merge không tự đổi trạng thái của chúng. Thêm `--overlay FILE` (FILE là JSON `[{"id","version","data"}]`, kết quả `db_list` của `data/pm/tasks`): script áp cùng luật tiến-chứ-không-lùi cho các việc này và ghi `.dash/out/overlay_ops.json` (các lệnh `db_write` merge kèm `ifVersion`). Claude đẩy file đó lên trang bằng một lần `db_write`.
