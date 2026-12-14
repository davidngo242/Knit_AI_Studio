# Đăng ký lịch Windows Task Scheduler chạy run-agy-task.ps1 lúc 09:00, 12:00, 15:00, 18:00 mỗi ngày,
# chỉ khi David đang đăng nhập (agy dùng phiên đăng nhập đã lưu của tài khoản này).
# Chạy một lần trong PowerShell thường (không cần quyền Admin):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\register-schedule.ps1
# Gỡ lịch: Unregister-ScheduledTask -TaskName "KnitAI-Antigravity" -Confirm:$false

param([string[]]$Times = @("09:00", "12:00", "15:00", "18:00"))

$Script = Join-Path $PSScriptRoot "run-agy-task.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
$triggers = $Times | ForEach-Object { New-ScheduledTaskTrigger -Daily -At $_ }
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2) `
  -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive
Register-ScheduledTask -TaskName "KnitAI-Antigravity" -Action $action -Trigger $triggers `
  -Settings $settings -Principal $principal -Description "Antigravity tự nhận phiếu Giao của KnitAI Studio" -Force | Out-Null
Write-Host "Đã đăng ký lịch KnitAI-Antigravity lúc: $($Times -join ', ')."
