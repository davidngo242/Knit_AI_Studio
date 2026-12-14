# Antigravity tự nhận phiếu theo lịch (laptop Windows)

Task Scheduler gọi `run-agy-task.ps1` mỗi 10 phút từ 09:00 tới 22:00 (viết cho Windows PowerShell 5.1). Mỗi lượt kiểm điều kiện trước, đủ mới gọi Antigravity CLI (`agy -p`) làm phiếu **Giao** đầu tiên trong `docs/tasks/agent/README.md` theo `docs/tasks/START.md`, rồi đẩy nhánh `ag/*` và mở PR. Claude review và merge như cũ.

Lượt tự bỏ qua (không tốn hạn mức) khi: đang có lượt khác chạy, repo có file sửa dở hoặc không ở `main`, trên origin còn nhánh `ag/*` chưa merge (PR đang chờ Claude), hoặc không còn phiếu Giao. Vì vậy mỗi lúc chỉ có một PR của Antigravity, và PR vừa merge thì tối đa 10 phút sau phiếu kế được nhận. Lượt gọi agy mà không ra PR thì nghỉ 3 tiếng (`-CooldownMinutes`) để không đốt hạn mức.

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

Laptop phải bật và đang đăng nhập Windows vào giờ chạy. Đổi nhịp hoặc khung giờ: chạy lại bước 6 với `-EveryMinutes 5` hoặc `-Start "09:30" -End "21:00"` (không đặt trước 09:00). Gỡ lịch: `Unregister-ScheduledTask -TaskName "KnitAI-Antigravity" -Confirm:$false`.

## Xem kết quả

Log theo ngày ở `%LOCALAPPDATA%\KnitAI\agy-logs\<ngày>.log` (lượt bỏ qua vì PR đang chờ, hết phiếu hoặc đang nghỉ thì không ghi): lý do dừng, đầu ra JSON của agy (`status` là `SUCCESS` khi xong), và các lệnh bị từ chối mềm. Lệnh hợp lý mà bị từ chối thì thêm vào `allow` trong `agy-permissions.json` rồi chạy lại bước 3.

Đang nghỉ sau lượt không ra PR mà muốn chạy lại ngay: xóa `cooldown-until.txt` trong thư mục log.

Không sửa tay các file trong `scripts/antigravity/` trên laptop: repo bẩn thì mọi lượt tự bỏ qua. Cần sửa thì báo Claude sửa qua PR rồi `git pull`.

Nếu một lượt để lại file sửa dở, các lượt sau tự bỏ qua tới khi dọn tay (`git status`).
