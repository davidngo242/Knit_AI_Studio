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
2. Chạy: `python scripts/dash/sync_dash.py --fetch --prev .dash/in`. Script in số dòng từng file và các việc đổi trạng thái.
3. Đọc `.dash/out/publish.json` (danh sách `{as, path}`), gọi `publish_files` một lần với slug trên, `files` = danh sách đó, giữ mode mặc định (patch), `base_version` là bản vừa đọc ở bước 1. Bị từ chối vì xung đột phiên bản thì đọc lại phiên bản (get_artifact) và đăng lại một lần.
4. Báo David 2–3 dòng: commit main, các việc đổi trạng thái (in ở bước 2), cảnh báo nếu có (ví dụ không gọi được GitHub).

Lỗi ở bước 2 (script báo lỗi Python): dừng, báo nguyên văn dòng lỗi cuối, không tự sửa script.
