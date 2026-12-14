# Đăng ký lịch Windows Task Scheduler chạy run-agy-task.ps1 lặp lại mỗi N phút (mặc định 10 phút) từ 09:00 tới 22:00,
# im lặng hoàn toàn khi không có phiếu Giao hay đang chờ review. Chỉ chạy khi David đang đăng nhập.
# Chạy một lần trong PowerShell thường (không cần quyền Admin):
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\register-schedule.ps1
# Đổi chu kỳ (vd mỗi 5 phút): ... -IntervalMinutes 5; đổi khung giờ: -StartAt "09:30" -EndAt "21:00" (không trước 09:00)
# Gỡ lịch: Unregister-ScheduledTask -TaskName "KnitAI-Antigravity" -Confirm:$false

param(
  [int]$IntervalMinutes = 10,
  [string]$StartAt = "09:00",
  [string]$EndAt = "22:00"
)

$ErrorActionPreference = "Stop"
if ($IntervalMinutes -lt 1 -or $IntervalMinutes -gt 1440) {
  throw "IntervalMinutes phải nằm trong khoảng 1..1440."
}
$startTime = [datetime]::ParseExact($StartAt, "HH:mm", $null)
$endTime = [datetime]::ParseExact($EndAt, "HH:mm", $null)
if ($startTime.TimeOfDay -lt [timespan]"09:00") { throw "Không đặt giờ bắt đầu trước 09:00." }
if ($endTime -le $startTime) { throw "EndAt phải sau StartAt." }
$Duration = [System.Xml.XmlConvert]::ToString($endTime - $startTime)   # vd PT13H

$Script = Join-Path $PSScriptRoot "run-agy-task.ps1"
$action = New-ScheduledTaskAction -Execute "powershell.exe" `
  -Argument "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$Script`""
$trigger = New-ScheduledTaskTrigger -Daily -At $startTime
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Hours 2) `
  -DontStopIfGoingOnBatteries -AllowStartIfOnBatteries -StartWhenAvailable
$principal = New-ScheduledTaskPrincipal -UserId $env:USERNAME -LogonType Interactive
$task = Register-ScheduledTask -TaskName "KnitAI-Antigravity" -Action $action -Trigger $trigger `
  -Settings $settings -Principal $principal `
  -Description "Antigravity tự nhận phiếu Giao KnitAI Studio (quét mỗi $IntervalMinutes phút, im lặng khi rảnh)" -Force
$task.Triggers[0].Repetition.Interval = "PT${IntervalMinutes}M"
$task.Triggers[0].Repetition.Duration = $Duration
$task | Set-ScheduledTask | Out-Null
Write-Host "Đã đăng ký lịch KnitAI-Antigravity: quét mỗi $IntervalMinutes phút từ $StartAt tới $EndAt, im lặng khi không có phiếu Giao."
