# Đăng ký lịch Windows Task Scheduler chạy run-agy-task.ps1 mỗi N phút từ 09:00 tới 22:00 hằng ngày,
# chỉ khi David đang đăng nhập Windows (agy dùng phiên đăng nhập đã lưu của tài khoản này).
# Lượt không đủ điều kiện tự thoát ngay, không gọi agy, nên quét dày không tốn hạn mức.
# Chạy một lần trong PowerShell thường (không cần quyền Admin):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\register-schedule.ps1
#   (đổi nhịp: thêm -EveryMinutes 5; đổi khung giờ: -Start "09:30" -End "21:00", không đặt trước 09:00)
# Gỡ lịch: Unregister-ScheduledTask -TaskName "KnitAI-Antigravity" -Confirm:$false

param(
  [int]$EveryMinutes = 10,
  [string]$Start = "09:00",
  [string]$End = "22:00"
)

$startAt = [datetime]::ParseExact($Start, "HH:mm", $null)
$endAt = [datetime]::ParseExact($End, "HH:mm", $null)
if ($startAt.TimeOfDay -lt [timespan]"09:00") { throw "Không đặt giờ bắt đầu trước 09:00." }
if ($endAt -le $startAt) { throw "Giờ kết thúc phải sau giờ bắt đầu." }

$Script = Join-Path $PSScriptRoot "run-agy-task.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""

# PowerShell 5.1: trigger Daily không nhận -RepetitionInterval, nên mượn phần lặp của trigger Once.
$trigger = New-ScheduledTaskTrigger -Daily -At $startAt
$repeat = New-ScheduledTaskTrigger -Once -At $startAt `
  -RepetitionInterval (New-TimeSpan -Minutes $EveryMinutes) -RepetitionDuration ($endAt - $startAt)
$trigger.Repetition = $repeat.Repetition

$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2) `
  -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive
Register-ScheduledTask -TaskName "KnitAI-Antigravity" -Action $action -Trigger $trigger `
  -Settings $settings -Principal $principal -Description "Antigravity tự nhận phiếu Giao của KnitAI Studio" -Force | Out-Null
Write-Host "Đã đăng ký lịch KnitAI-Antigravity: mỗi $EveryMinutes phút, $Start đến $End."
