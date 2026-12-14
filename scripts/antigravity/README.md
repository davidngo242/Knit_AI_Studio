# Antigravity tự nhận phiếu theo lịch (laptop Windows)

Task Scheduler gọi `run-agy-task.ps1` lúc 09:00, 12:00, 15:00, 18:00. Mỗi lượt kiểm điều kiện trước, đủ mới gọi Antigravity CLI (`agy -p`) làm phiếu **Giao** đầu tiên trong `docs/tasks/agent/README.md` theo `docs/tasks/START.md`, rồi đẩy nhánh `ag/*` và mở PR. Claude review và merge như cũ.

Lượt tự bỏ qua (không tốn hạn mức) khi: đang có lượt khác chạy, repo có file sửa dở hoặc không ở `main`, trên origin còn nhánh `ag/*` chưa merge (PR đang chờ Claude), hoặc không còn phiếu Giao. Vì vậy mỗi lúc chỉ có một PR của Antigravity.

Quyền theo danh sách cho phép trong `agy-permissions.json`; không dùng `--dangerously-skip-permissions`. Lệnh ngoài danh sách bị từ chối mềm (agy vẫn chạy tiếp, ghi thông báo vào log). Bị cấm hẳn: push `main`, force push, xóa nhánh, `git reset --hard`/`clean`/`stash`, `gh pr merge`, `gh api`, lệnh xóa file, đọc/ghi `customer/`.

## Cài một lần (David làm trên laptop HUNG-NGO)

Mở PowerShell trong thư mục repo (`D:\Dự án dệt kim`), repo sạch và ở `main`.

1. Cài Antigravity CLI theo hướng dẫn chính thức, rồi chạy `agy` một lần (chế độ tương tác) để đăng nhập. Lượt chạy theo lịch dùng phiên đăng nhập đã lưu này.
2. Cài GitHub CLI (`winget install GitHub.cli`) rồi `gh auth login` một lần, để agent mở được PR.
3. Ghi quyền cho agy (có sao lưu file cũ):
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\install-permissions.ps1`
4. Thử điều kiện, không gọi agy:
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\run-agy-task.ps1 -DryRun`
5. Thử một lượt thật bằng lệnh trên bỏ `-DryRun`, xem PR mới trên GitHub.
6. Đăng ký lịch:
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\register-schedule.ps1`

Laptop phải bật và đang đăng nhập Windows vào giờ chạy. Đổi giờ: chạy lại bước 6 với `-Times "09:00","14:00"` (không đặt trước 09:00). Gỡ lịch: `Unregister-ScheduledTask -TaskName "KnitAI-Antigravity" -Confirm:$false`.

## Xem kết quả

Log mỗi lượt ở `%LOCALAPPDATA%\KnitAI\agy-logs\<ngày-giờ>.log`: lý do bỏ qua, đầu ra JSON của agy (`status` là `SUCCESS` khi xong), và các lệnh bị từ chối mềm. Lệnh hợp lý mà bị từ chối thì thêm vào `allow` trong `agy-permissions.json` rồi chạy lại bước 3.

Nếu một lượt để lại file sửa dở, các lượt sau tự bỏ qua tới khi dọn tay (`git status`).
