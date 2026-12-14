# Chạy Antigravity CLI (agy) một lượt, không có người: tự nhận phiếu "Giao" đầu tiên trong
# docs/tasks/agent/README.md và mở PR nhánh ag/*. Task Scheduler gọi file này (register-schedule.ps1).
# Tự bỏ qua lượt (không tốn hạn mức) khi: đang có lượt khác chạy, repo không sạch hoặc không ở main,
# trên origin còn nhánh ag/* chưa merge (đang chờ Claude review), hoặc không còn phiếu "Giao".
# Chạy tay để thử: powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\run-agy-task.ps1 -DryRun

param(
  [switch]$DryRun,            # chỉ kiểm điều kiện, không gọi agy
  [string]$Timeout = "90m"    # thời gian tối đa một lượt agy
)

$ErrorActionPreference = "Stop"
$Repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$LogDir = Join-Path $env:LOCALAPPDATA "KnitAI\agy-logs"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Stamp = Get-Date -Format "yyyyMMdd-HHmm"
$Log = Join-Path $LogDir "$Stamp.log"

function Write-Log([string]$msg) {
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg"
  Add-Content -Path $Log -Value $line -Encoding UTF8
  Write-Host $line
}

# Một lượt mỗi lúc (luật chung của phiếu: mỗi lúc chỉ chạy MỘT việc).
$mutex = New-Object System.Threading.Mutex($false, "Global\KnitAI-agy-task")
if (-not $mutex.WaitOne(0)) { Write-Log "Bỏ qua: đang có lượt agy khác chạy."; exit 0 }

try {
  Set-Location $Repo
  if (-not (Get-Command agy -ErrorAction SilentlyContinue)) { Write-Log "Dừng: không tìm thấy lệnh agy trong PATH."; exit 1 }

  $dirty = git status --porcelain
  if ($dirty) { Write-Log "Bỏ qua: repo có file sửa dở chưa commit:`n$dirty"; exit 0 }
  $branch = (git rev-parse --abbrev-ref HEAD).Trim()
  if ($branch -ne "main") { Write-Log "Bỏ qua: repo đang ở nhánh $branch, không phải main."; exit 0 }

  git fetch --quiet origin
  git pull --ff-only --quiet origin main
  if ($LASTEXITCODE -ne 0) { Write-Log "Dừng: git pull --ff-only lỗi."; exit 1 }

  # Repo tự xóa nhánh sau khi merge, nên còn nhánh ag/* trên origin nghĩa là PR đang chờ Claude.
  $pending = git ls-remote --heads origin "refs/heads/ag/*"
  if ($pending) { Write-Log "Bỏ qua: còn nhánh ag/* chưa merge:`n$pending"; exit 0 }

  # Còn phiếu có chữ "giao" ở cột Trạng thái (cột 4 của bảng) không.
  $readme = Get-Content (Join-Path $Repo "docs\tasks\agent\README.md") -Encoding UTF8
  $open = $readme | Where-Object {
    $cols = $_ -split '\|'
    $_ -match '^\| \[' -and $cols.Count -ge 5 -and $cols[3] -match '(?i)\bgiao\b'
  }
  if (-not $open) { Write-Log "Bỏ qua: không còn phiếu Giao."; exit 0 }
  Write-Log "Phiếu đang Giao:`n$($open -join "`n")"

  if ($DryRun) { Write-Log "DryRun: đủ điều kiện, không gọi agy."; exit 0 }

  $prompt = @"
Đọc docs/tasks/START.md và làm theo, với các điều chỉnh cho lượt chạy tự động này:
- Chọn phiếu: phiếu ĐẦU TIÊN trong bảng docs/tasks/agent/README.md có chữ "giao" ở cột Trạng thái, tôn trọng mục "Thứ tự" ghi trong phiếu (phiếu phải làm sau phiếu khác chưa xong thì bỏ, xét phiếu kế). Chỉ làm đúng bước đang giao của phiếu.
- Không có người trả lời: không hỏi lại. Gặp chỗ cần Claude hoặc David quyết thì làm phần chắc chắn, ghi câu hỏi vào mục "Không chắc / cần Claude hoặc David" của mô tả PR. Không làm được gì thì không push, in lý do rồi dừng.
- Làm ngay trong thư mục repo này (đã sạch, đang ở main), không tạo worktree.
- Kết thúc: git push -u origin ag/<mã-phiếu-viết-thường>, mở PR vào main bằng gh pr create (ghi tên máy trong mô tả), rồi git checkout main. Không push main, không force push, không merge, không xóa file ngoài phạm vi phiếu.
"@

  Write-Log "Gọi agy (timeout $Timeout)."
  $out = & agy -p $prompt --output-format json --print-timeout $Timeout 2>> $Log
  $code = $LASTEXITCODE
  Add-Content -Path $Log -Value $out -Encoding UTF8
  $status = $null
  try { $status = ($out | Out-String | ConvertFrom-Json).status } catch { }
  Write-Log "agy kết thúc: mã thoát $code, status $status."

  # Trả repo về main nếu agent để lại nhánh nhưng không còn file dở.
  $after = (git rev-parse --abbrev-ref HEAD).Trim()
  if ($after -ne "main" -and -not (git status --porcelain)) { git checkout --quiet main; Write-Log "Đã trả repo về main từ $after." }
  elseif ($after -ne "main") { Write-Log "Chú ý: repo còn ở nhánh $after với file dở; lượt sau sẽ tự bỏ qua tới khi dọn." }
}
finally {
  $mutex.ReleaseMutex()
}
