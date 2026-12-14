# Chạy Antigravity CLI (agy) một lượt, không có người: tự nhận phiếu Giao đầu tiên trong
# docs/tasks/agent/README.md và mở PR nhánh ag/*. Task Scheduler gọi file này (register-schedule.ps1).
# Viết cho Windows PowerShell 5.1. Tự bỏ qua lượt (không tốn hạn mức) khi: đang có lượt khác chạy,
# đang trong thời gian chờ sau một lượt không ra PR, repo không sạch hoặc không ở main, trên origin
# còn nhánh ag/* chưa merge (đang chờ Claude review), hoặc không còn phiếu Giao.
# Chạy tay để thử: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\run-agy-task.ps1 -DryRun

param(
  [switch]$DryRun,              # chỉ kiểm điều kiện, không gọi agy
  [string]$Timeout = "90m",     # thời gian tối đa một lượt agy
  [int]$CooldownMinutes = 180   # lượt gọi agy mà không ra nhánh ag/* thì nghỉ chừng này phút
)

# PowerShell 5.1: lệnh ngoài (git, agy) ghi ra stderr bị coi là lỗi nếu để Stop, nên dùng Continue
# và tự kiểm $LASTEXITCODE. Đọc/ghi UTF-8 để tiếng Việt trong đầu ra agy không bị lỗi mã.
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$OutputEncoding = [System.Text.Encoding]::UTF8

$Repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$LogDir = Join-Path $env:LOCALAPPDATA "KnitAI\agy-logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Log = Join-Path $LogDir ("{0}.log" -f (Get-Date -Format "yyyyMMdd"))
$CooldownFile = Join-Path $LogDir "cooldown-until.txt"

function Write-Log([string]$msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg"
  Add-Content -Path $Log -Value $line -Encoding UTF8
  Write-Host $line
}

function Get-AgBranches {
  $r = git ls-remote --heads origin "refs/heads/ag/*" 2>$null
  if ($LASTEXITCODE -ne 0) { return $null }
  return ($r | Out-String).Trim()
}

# Một lượt mỗi lúc (luật chung của phiếu: mỗi lúc chỉ chạy MỘT việc).
$mutex = New-Object System.Threading.Mutex($false, "Global\KnitAI-agy-task")
if (-not $mutex.WaitOne(0)) { Write-Log "Bỏ qua: đang có lượt agy khác chạy."; exit 0 }

try {
  if (Test-Path $CooldownFile) {
    $until = [datetime]::Parse((Get-Content $CooldownFile -Raw).Trim())
    if ((Get-Date) -lt $until) { exit 0 }   # đang nghỉ, không ghi log để log khỏi dài
    Remove-Item $CooldownFile
  }

  Set-Location $Repo
  if (-not (Get-Command agy -ErrorAction SilentlyContinue)) { Write-Log "Dừng: không tìm thấy lệnh agy trong PATH."; exit 1 }

  $dirty = (git status --porcelain | Out-String).Trim()
  if ($dirty) { Write-Log "Bỏ qua: repo có file sửa dở chưa commit:`n$dirty"; exit 0 }
  $branch = (git rev-parse --abbrev-ref HEAD | Out-String).Trim()
  if ($branch -ne "main") { Write-Log "Bỏ qua: repo đang ở nhánh $branch, không phải main."; exit 0 }

  git fetch --quiet origin 2>$null
  git pull --ff-only --quiet origin main 2>$null
  if ($LASTEXITCODE -ne 0) { Write-Log "Dừng: git pull --ff-only lỗi (mạng hoặc main lệch)."; exit 1 }

  # Repo tự xóa nhánh sau khi merge, nên còn nhánh ag/* trên origin nghĩa là PR đang chờ Claude.
  $pending = Get-AgBranches
  if ($null -eq $pending) { Write-Log "Dừng: không đọc được nhánh trên origin."; exit 1 }
  if ($pending) { exit 0 }   # PR đang chờ Claude: bỏ qua lặng lẽ

  # Còn phiếu có chữ giao ở cột Trạng thái (cột 3 của bảng) không.
  $readme = Get-Content (Join-Path $Repo "docs\tasks\agent\README.md") -Encoding UTF8
  $open = @($readme | Where-Object {
    $cols = $_ -split '\|'
    $_ -match '^\| \[' -and $cols.Count -ge 5 -and $cols[3] -match '(?i)\bgiao\b'
  })
  if ($open.Count -eq 0) { exit 0 }   # hết phiếu: bỏ qua lặng lẽ
  Write-Log "Phiếu đang Giao:`n$($open -join "`n")"

  if ($DryRun) { Write-Log "DryRun: đủ điều kiện, không gọi agy."; exit 0 }

  # Không dùng dấu ngoặc kép trong prompt: PowerShell 5.1 làm mất dấu ngoặc kép bên trong
  # tham số truyền cho chương trình ngoài.
  $prompt = @"
Đọc docs/tasks/START.md và làm theo, với các điều chỉnh cho lượt chạy tự động này:
- Chọn phiếu: phiếu ĐẦU TIÊN trong bảng docs/tasks/agent/README.md có chữ giao ở cột Trạng thái, tôn trọng mục Thứ tự ghi trong phiếu (phiếu phải làm sau một phiếu khác chưa xong thì bỏ, xét phiếu kế). Chỉ làm đúng bước đang giao của phiếu.
- Không có người trả lời: không hỏi lại. Gặp chỗ cần Claude hoặc David quyết thì làm phần chắc chắn, ghi câu hỏi vào mục Không chắc / cần Claude hoặc David của mô tả PR. Không làm được gì thì không push, in lý do rồi dừng.
- Làm ngay trong thư mục repo này (đã sạch, đang ở main), không tạo worktree. Không sửa file nào trong scripts/antigravity/.
- Kết thúc: git push -u origin ag/<mã-phiếu-viết-thường>, mở PR vào main bằng gh pr create (ghi tên máy trong mô tả), rồi git checkout main. Không push main, không force push, không merge, không xóa file ngoài phạm vi phiếu.
"@

  Write-Log "Gọi agy (timeout $Timeout)."
  $all = & agy -p $prompt --output-format json --print-timeout $Timeout 2>&1
  $code = $LASTEXITCODE
  $err = @($all | Where-Object { $_ -is [System.Management.Automation.ErrorRecord] } | ForEach-Object { $_.ToString() })
  $out = @($all | Where-Object { $_ -isnot [System.Management.Automation.ErrorRecord] } | ForEach-Object { "$_" })
  if ($out.Count) { Add-Content -Path $Log -Value $out -Encoding UTF8 }
  if ($err.Count) { Add-Content -Path $Log -Value ("[stderr]`n" + ($err -join "`n")) -Encoding UTF8 }
  $status = $null
  try { $status = (($out -join "`n") | ConvertFrom-Json).status } catch { }
  Write-Log "agy kết thúc: mã thoát $code, status $status."

  # Trả repo về main nếu agent để lại nhánh nhưng không còn file dở.
  $after = (git rev-parse --abbrev-ref HEAD | Out-String).Trim()
  if ($after -ne "main" -and -not (git status --porcelain | Out-String).Trim()) {
    git checkout --quiet main 2>$null; Write-Log "Đã trả repo về main từ $after."
  } elseif ($after -ne "main") {
    Write-Log "Chú ý: repo còn ở nhánh $after với file dở; các lượt sau tự bỏ qua tới khi dọn."
  }

  # Không ra nhánh ag/* nghĩa là lượt này không mở được PR: nghỉ để không đốt hạn mức mỗi 10 phút.
  if (-not (Get-AgBranches)) {
    $until = (Get-Date).AddMinutes($CooldownMinutes)
    Set-Content -Path $CooldownFile -Value $until.ToString("o") -Encoding UTF8
    Write-Log "Không có PR mới: nghỉ tới $($until.ToString('HH:mm')). Xóa $CooldownFile để chạy lại sớm."
  }
}
finally {
  $mutex.ReleaseMutex()
}
