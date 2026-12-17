---
name: dash-sync
description: Đồng bộ Dash Knit bằng script scripts/dash/sync_dash.py rồi đăng lên trang. Dùng khi David bảo "đồng bộ Dash Knit", "sync dash", "cập nhật dash". Chạy bằng Haiku, không đọc tài liệu bằng AI.
model: haiku
---

# Đồng bộ Dash Knit (không dùng AI để đọc repo)

Chạy trong phiên mới bằng Haiku: `claude --model haiku "/dash-sync"`. Không đọc spec, ISSUES, phiếu hay PR; script đã làm việc đó. Không sửa file nào trong repo.

Trang: Dash Knit, slug `bdc8f213-6eea-471c-bdc1-88847f68e978`.

## Các bước

1. Tải `pm.json` hiện tại của trang: gọi `read_file` của connector claude-artifacts với slug trên và `paths: ["data/pm.json", "data/prs.json", "data/branches.json"]`. Chép từng file được lưu về vào `.dash/in/` cùng tên (`.dash/in/pm.json`, `.dash/in/prs.json`, `.dash/in/branches.json`).
2. Tải các việc đã sửa tay trên trang: gọi `db_list` của connector claude-artifacts với slug trên, đường dẫn `data/pm/tasks`, lấy đủ nội dung từng bản ghi (`id`, `version`, `data`). Ghi thành `.dash/in/overlay.json` dạng `[{"id": ..., "version": ..., "data": {...}}]`. Không có bản ghi nào thì ghi `[]`.
3. Chạy: `python scripts/dash/sync_dash.py --fetch --prev .dash/in --overlay .dash/in/overlay.json`. Script in số dòng từng file, các việc đổi trạng thái và số lệnh overlay.
4. Đọc `.dash/out/publish.json` (danh sách `{as, path}`), gọi `publish_files` một lần với slug trên, `files` = danh sách đó, giữ mode mặc định (patch), `base_version` là bản vừa đọc ở bước 1. Bị từ chối vì xung đột phiên bản thì đọc lại phiên bản (get_artifact) và đăng lại một lần.
5. `.dash/out/overlay_ops.json` có lệnh thì gọi `db_write` một lần với slug trên và các lệnh đó (mỗi lệnh `merge` kèm `ifVersion`). Lệnh nào bị từ chối vì `ifVersion` thì bỏ qua và ghi vào báo cáo: việc đó vừa được sửa trên trang.
6. Báo David 2–3 dòng: commit main, các việc đổi trạng thái (in ở bước 3), cảnh báo nếu có (ví dụ không gọi được GitHub).

Lỗi ở bước 3 (script báo lỗi Python): dừng, báo nguyên văn dòng lỗi cuối, không tự sửa script.
