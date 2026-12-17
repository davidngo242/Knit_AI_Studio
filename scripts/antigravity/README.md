# Antigravity tự nhận phiếu theo lịch (laptop Windows)

Task Scheduler gọi `run-agy-task.ps1` **mỗi 10 phút từ 09:00 tới 22:00** (đổi bằng `-IntervalMinutes`, `-StartAt`, `-EndAt`; không cho bắt đầu trước 09:00). Mỗi lượt kiểm điều kiện trước, đủ mới gọi Antigravity CLI (`agy -p`) làm phiếu **Giao** đầu tiên trong `docs/tasks/agent/README.md` theo `docs/tasks/START.md`, rồi đẩy nhánh `ag/*` và mở PR. Claude review và merge như cũ.

**Im lặng hoàn toàn khi rảnh (không xả rác log):**
- Không hiện cửa sổ, không in thông báo, và **không tạo file `.log`** khi chưa có phiếu `Giao`, khi còn PR `ag/*` đang mở chờ Claude review, khi đang có lượt khác chạy, hoặc khi repo có file sửa dở.
- Chỉ tạo `<ngày-giờ>.log` khi thật sự gọi `agy` làm phiếu; khi gặp lỗi thiết lập (thiếu `gh`/`agy`, chưa đăng nhập `gh`, rớt mạng `git fetch`) chỉ ghi đè **1 file duy nhất** `last-error.log` và tự xóa file đó ngay khi quét lại bình thường.
- Lượt gọi `agy` mà không ra PR `ag/*` thì nghỉ 3 tiếng (`-CooldownMinutes`) để không đốt hạn mức; muốn chạy lại sớm thì xóa `cooldown-until.txt` trong thư mục log.
- Muốn xem lý do bỏ qua khi kiểm tra bằng tay: thêm `-DryRun` hoặc `-VerboseLog`.

**Các lỗi Windows PowerShell 5.1 đã vá (từ PR #154 của Antigravity):**
- Dùng tiến trình `System.Diagnostics.Process` đọc UTF-8 không BOM cho cả `stdout` và `stderr` (tránh lỗi PowerShell 5.1 văng `NativeCommandError` khi `agy` ghi tiến trình ra `stderr` hoặc vỡ chữ UTF-16 LE).
- Kiểm `gh auth status` trước khi tốn hạn mức gọi `agy`; kiểm PR mở qua `gh pr list --state open` thay vì bị kẹt bởi nhánh `ag/*` cũ; tự phục hồi mutex nếu lượt trước bị tắt ngang (`AbandonedMutexException`).
- Truyền prompt một dòng không chứa ngoặc kép `"` để PowerShell 5.1 không nuốt chữ.
- Mở quyền cho `backend\.venv\Scripts\python.exe`, `.venv\Scripts\pytest.exe`, `npm --prefix frontend ...`, `npx ...`, lệnh `git commit`/`gh pr create` nhiều dòng; chặn thêm `.env`, `backend/data` cả ở tầng lệnh shell (`command`); `customer/` (từ 17/12 được commit lên git) vẫn chỉ được đọc (David 16/12, cho phiếu TEST-002), công cụ `write_file` vào `customer/` vẫn bị chặn.

Quyền theo danh sách cho phép trong `agy-permissions.json`; không dùng `--dangerously-skip-permissions`. Bị cấm hẳn: push `main`, force push, xóa nhánh, `git reset --hard`/`clean`/`stash`, `gh pr merge`, `gh api`, lệnh xóa file, ghi `customer/` bằng công cụ `write_file`, đọc/ghi `.env`.

> **Lưu ý:** Toàn bộ bộ script đã kiểm tra cú pháp và regex trên Linux VM, **chưa chạy thử trực tiếp trên Windows (`HUNG-NGO`)** — cần chạy tay 1 lượt `-DryRun` và 1 lượt thật ở bước 4–5 bên dưới để xác nhận.

## Cài một lần (David làm trên laptop HUNG-NGO)

Mở PowerShell trong thư mục repo (`D:\Dự án dệt kim`), repo sạch và ở `main`.

1. Cài Antigravity CLI theo hướng dẫn chính thức, rồi chạy `agy` một lần (chế độ tương tác) để đăng nhập. Lượt chạy theo lịch dùng phiên đăng nhập đã lưu này.
2. Cài GitHub CLI (`winget install GitHub.cli`) rồi `gh auth login` một lần, để agent mở được PR.
3. Ghi quyền cho `agy` (lưu ý: `~/.gemini/antigravity-cli/settings.json` áp dụng toàn cục cho mọi repo chạy `agy`; có sao lưu file cũ thành `settings.json.bak-*`):
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\install-permissions.ps1`
4. Thử điều kiện (im lặng ở chế độ nền, nhưng khi bật `-DryRun` sẽ in danh sách phiếu `Giao` hoặc lý do bỏ qua):
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\run-agy-task.ps1 -DryRun`
5. Thử một lượt thật bằng lệnh trên bỏ `-DryRun`, xem PR mới trên GitHub.
6. Đăng ký lịch (mặc định quét mỗi 10 phút từ 09:00 tới 22:00, im lặng khi rảnh):
   `powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\register-schedule.ps1`

Laptop phải bật và đang đăng nhập Windows vào giờ quét. Đổi chu kỳ (ví dụ mỗi 5 hoặc 15 phút): chạy lại bước 6 với `-IntervalMinutes 5`. Gỡ lịch: `Unregister-ScheduledTask -TaskName "KnitAI-Antigravity" -Confirm:$false`.

## Xem kết quả

- Log các lượt thật nằm ở `%LOCALAPPDATA%\KnitAI\agy-logs\<ngày-giờ>.log`: phiếu đã nhận, đầu ra JSON của `agy` (`status` là `SUCCESS` khi xong), `stderr` (nếu có) và các lệnh bị từ chối mềm.
- Khi lỗi cấu hình/mạng, xem `%LOCALAPPDATA%\KnitAI\agy-logs\last-error.log`.
- Lệnh hợp lý mà bị từ chối thì thêm vào `allow` trong `agy-permissions.json` rồi chạy lại bước 3.
- Không sửa tay các file trong `scripts/antigravity/` trên laptop: repo bẩn thì mọi lượt tự bỏ qua. Cần sửa thì sửa qua PR rồi `git pull`.
- Nếu một lượt để lại file sửa dở, các lượt sau tự bỏ qua trong im lặng tới khi dọn tay (`git status`).
