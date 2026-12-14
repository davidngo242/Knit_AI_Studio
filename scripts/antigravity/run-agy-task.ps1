# Chạy Antigravity CLI (agy) một lượt không cần người: tự nhận phiếu "Giao" đầu tiên trong
# docs/tasks/agent/README.md và mở PR nhánh ag/*. Mặc định im lặng hoàn toàn khi rảnh
# (không tạo file log, không in gì khi không có phiếu hoặc còn PR ag/* chờ Claude review).
# Chạy tay để kiểm thử:
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\run-agy-task.ps1 -DryRun

param(
  [switch]$DryRun,            # chỉ kiểm điều kiện và in kết quả ra console, không gọi agy
  [switch]$VerboseLog,        # in lý do bỏ qua ra console khi kiểm tra tay
  [string]$Timeout = "90m",   # thời gian tối đa một lượt agy
  [int]$CooldownMinutes = 180 # lượt gọi agy mà không ra PR ag/* thì nghỉ chừng này phút để không đốt hạn mức
)

$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding = $utf8NoBom

$Repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$LogDir = Join-Path $env:LOCALAPPDATA "KnitAI\agy-logs"
$LastErrLog = Join-Path $LogDir "last-error.log"
$CooldownFile = Join-Path $LogDir "cooldown-until.txt"

function Skip-Quiet([string]$msg) {
  if ($DryRun -or $VerboseLog) { Write-Host $msg }
}

function Write-ErrorOnce([string]$msg) {
  New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
  $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg`r`n"
  [System.IO.File]::WriteAllText($LastErrLog, $line, $utf8NoBom)
  if ($DryRun -or $VerboseLog) { Write-Host $line.TrimEnd() }
}

function Clear-LastError {
  if (Test-Path $LastErrLog) {
    Remove-Item $LastErrLog -Force -ErrorAction SilentlyContinue
  }
}

function Format-WinArg([string]$a) {
  if ($null -eq $a -or $a -eq "") { return '""' }
  if ($a -notmatch '[\s"]') { return $a }
  $escaped = [regex]::Replace($a, '(\\*)"', '$1$1\"')
  $escaped = [regex]::Replace($escaped, '(\\+)$', '$1$1')
  return '"' + $escaped + '"'
}

function Invoke-Native([string]$Command, [string[]]$ArgsList, [string]$WorkDir) {
  $cmdInfo = Get-Command $Command -ErrorAction Stop
  $exe = $cmdInfo.Source
  $argStr = ($ArgsList | ForEach-Object { Format-WinArg $_ }) -join " "

  $psi = New-Object System.Diagnostics.ProcessStartInfo
  if ($exe -match '\.(cmd|bat)$') {
    $cmdTail = if ($argStr) { " " + $argStr } else { "" }
    $psi.FileName = "cmd.exe"
    $psi.Arguments = '/d /c "' + (Format-WinArg $exe) + $cmdTail + '"'
  } else {
    $psi.FileName = $exe
    $psi.Arguments = $argStr
  }
  $psi.WorkingDirectory = $WorkDir
  $psi.UseShellExecute = $false
  $psi.CreateNoWindow = $true
  $psi.RedirectStandardOutput = $true
  $psi.RedirectStandardError = $true
  $psi.StandardOutputEncoding = $utf8NoBom
  $psi.StandardErrorEncoding = $utf8NoBom

  $proc = New-Object System.Diagnostics.Process
  $proc.StartInfo = $psi
  $proc.Start() | Out-Null
  $outTask = $proc.StandardOutput.ReadToEndAsync()
  $errTask = $proc.StandardError.ReadToEndAsync()
  $proc.WaitForExit()
  return [pscustomobject]@{
    Code = $proc.ExitCode
    Out  = $outTask.GetAwaiter().GetResult()
    Err  = $errTask.GetAwaiter().GetResult()
  }
}

# Một lượt mỗi lúc (luật chung của phiếu: mỗi lúc chỉ chạy MỘT việc).
$mutex = New-Object System.Threading.Mutex($false, "Global\KnitAI-agy-task")
$hasMutex = $false
try {
  try {
    $hasMutex = $mutex.WaitOne(0)
  } catch [System.Threading.AbandonedMutexException] {
    $hasMutex = $true
  }
  if (-not $hasMutex) {
    Skip-Quiet "Bỏ qua: đang có lượt agy khác chạy."
    exit 0
  }

  if ((Test-Path $CooldownFile) -and -not $DryRun) {
    $until = [datetime]::Parse(([System.IO.File]::ReadAllText($CooldownFile)).Trim())
    if ((Get-Date) -lt $until) {
      Skip-Quiet "Bỏ qua: đang nghỉ tới $($until.ToString('HH:mm')) sau lượt không ra PR."
      exit 0
    }
    Remove-Item $CooldownFile -Force -ErrorAction SilentlyContinue
  }

  Set-Location $Repo

  if (-not (Get-Command agy -ErrorAction SilentlyContinue)) {
    Write-ErrorOnce "Dừng: không tìm thấy lệnh agy trong PATH."
    exit 1
  }
  if (-not (Get-Command gh -ErrorAction SilentlyContinue)) {
    Write-ErrorOnce "Dừng: không tìm thấy lệnh gh (GitHub CLI) trong PATH."
    exit 1
  }
  $ghAuth = Invoke-Native "gh" @("auth", "status") $Repo
  if ($ghAuth.Code -ne 0) {
    Write-ErrorOnce "Dừng: gh chưa đăng nhập hoặc hết hạn (chạy: gh auth login)."
    exit 1
  }

  $st = Invoke-Native "git" @("status", "--porcelain") $Repo
  if ($st.Code -ne 0) {
    Write-ErrorOnce "Dừng: git status lỗi: $($st.Err.Trim())"
    exit 1
  }
  if (-not [string]::IsNullOrWhiteSpace($st.Out)) {
    Skip-Quiet "Bỏ qua: repo có file sửa dở chưa commit."
    exit 0
  }

  $brRes = Invoke-Native "git" @("rev-parse", "--abbrev-ref", "HEAD") $Repo
  $branch = $brRes.Out.Trim()
  if ($branch -ne "main") {
    Skip-Quiet "Bỏ qua: repo đang ở nhánh $branch, không phải main."
    exit 0
  }

  $fetchRes = Invoke-Native "git" @("fetch", "--quiet", "origin") $Repo
  if ($fetchRes.Code -ne 0) {
    Write-ErrorOnce "Dừng: git fetch origin lỗi: $($fetchRes.Err.Trim())"
    exit 1
  }
  $pullRes = Invoke-Native "git" @("pull", "--ff-only", "--quiet", "origin", "main") $Repo
  if ($pullRes.Code -ne 0) {
    Write-ErrorOnce "Dừng: git pull --ff-only lỗi: $($pullRes.Err.Trim())"
    exit 1
  }

  Clear-LastError

  # Kiểm PR đang mở thuộc nhánh ag/* (tránh bị kẹt khi nhánh phụ còn sót chưa có PR mở).
  $prRes = Invoke-Native "gh" @("pr", "list", "--state", "open", "--json", "headRefName,number,title") $Repo
  if ($prRes.Code -eq 0) {
    $prs = @()
    if (-not [string]::IsNullOrWhiteSpace($prRes.Out)) {
      $prs = @($prRes.Out | ConvertFrom-Json)
    }
    $openAg = @($prs | Where-Object { $_.headRefName -like "ag/*" })
    if ($openAg.Count -gt 0) {
      Skip-Quiet "Bỏ qua: còn PR nhánh ag/* đang chờ review (#$($openAg[0].number) $($openAg[0].headRefName))."
      exit 0
    }
  } else {
    $lsRes = Invoke-Native "git" @("ls-remote", "--heads", "origin", "refs/heads/ag/*") $Repo
    if (-not [string]::IsNullOrWhiteSpace($lsRes.Out)) {
      Skip-Quiet "Bỏ qua: còn nhánh ag/* trên origin chưa merge."
      exit 0
    }
  }

  # Còn phiếu có chữ "giao" ở cột Trạng thái (cột 4 của bảng) không.
  $readmePath = Join-Path $Repo "docs\tasks\agent\README.md"
  $readme = [System.IO.File]::ReadAllLines($readmePath, $utf8NoBom)
  $open = @($readme | Where-Object {
    $cols = $_ -split '\|'
    $_ -match '^\| \[' -and $cols.Count -ge 5 -and $cols[3] -match '(?i)\bgiao\b'
  })
  if ($open.Count -eq 0) {
    Skip-Quiet "Bỏ qua: không còn phiếu Giao."
    exit 0
  }

  if ($DryRun) {
    Write-Host "Phiếu đang Giao:`n$($open -join "`n")"
    Write-Host "DryRun: đủ điều kiện, không gọi agy."
    exit 0
  }

  New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
  $Stamp = Get-Date -Format "yyyyMMdd-HHmm"
  $Log = Join-Path $LogDir "$Stamp.log"
  function Write-RunLog([string]$msg) {
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $msg`r`n"
    [System.IO.File]::AppendAllText($Log, $line, $utf8NoBom)
    Write-Host $line.TrimEnd()
  }

  Write-RunLog "Phiếu đang Giao: $($open -join '; ')"

  # Một dòng, không dùng dấu ngoặc kép ASCII (") hay ký tự chuyển hướng (<, >) để an toàn khi gọi CLI trên Windows.
  $promptParts = @(
    "Đọc docs/tasks/START.md và làm theo, với các điều chỉnh cho lượt chạy tự động này:",
    "(1) Chọn phiếu ĐẦU TIÊN trong bảng docs/tasks/agent/README.md có chữ 'giao' ở cột Trạng thái, tôn trọng mục 'Thứ tự' ghi trong phiếu (phiếu phải làm sau phiếu khác chưa xong thì bỏ, xét phiếu kế); chỉ làm đúng bước đang giao của phiếu.",
    "(2) Không có người trả lời nên không hỏi lại; gặp chỗ cần Claude hoặc David quyết thì làm phần chắc chắn và ghi câu hỏi vào mục 'Không chắc / cần Claude hoặc David' trong mô tả PR; không làm được gì thì không push, in lý do rồi dừng.",
    "(3) Làm ngay trong thư mục repo này (đã sạch, đang ở main), không tạo worktree, không sửa file trong scripts/antigravity; trên Windows chạy từng lệnh riêng lẻ, tránh nối lệnh bằng && hoặc ;.",
    "(4) Kết thúc: đẩy lên nhánh ag/ma-phieu-viet-thuong (ví dụ ag/bug-004 hoặc ag/g1-eval), mở PR vào main bằng gh pr create (ghi tên máy trong mô tả), rồi chạy git checkout main; không push main, không force push, không merge, không xóa file ngoài phạm vi phiếu."
  )
  $prompt = ($promptParts -join " ")

  Write-RunLog "Gọi agy (timeout $Timeout)."
  $agyRes = Invoke-Native "agy" @("-p", $prompt, "--output-format", "json", "--print-timeout", $Timeout) $Repo
  if (-not [string]::IsNullOrWhiteSpace($agyRes.Out)) {
    [System.IO.File]::AppendAllText($Log, $agyRes.Out.TrimEnd() + "`r`n", $utf8NoBom)
  }
  if (-not [string]::IsNullOrWhiteSpace($agyRes.Err)) {
    [System.IO.File]::AppendAllText($Log, "[stderr]`r`n" + $agyRes.Err.TrimEnd() + "`r`n", $utf8NoBom)
  }

  $status = $null
  try {
    if (-not [string]::IsNullOrWhiteSpace($agyRes.Out)) {
      $status = ($agyRes.Out | ConvertFrom-Json).status
    }
  } catch { }
  Write-RunLog "agy kết thúc: mã thoát $($agyRes.Code), status $status."

  # Trả repo về main nếu agent để lại nhánh nhưng không còn file dở.
  $afterRes = Invoke-Native "git" @("rev-parse", "--abbrev-ref", "HEAD") $Repo
  $after = $afterRes.Out.Trim()
  $afterSt = Invoke-Native "git" @("status", "--porcelain") $Repo
  if ($after -ne "main" -and [string]::IsNullOrWhiteSpace($afterSt.Out)) {
    $coRes = Invoke-Native "git" @("checkout", "--quiet", "main") $Repo
    if ($coRes.Code -eq 0) {
      Write-RunLog "Đã trả repo về main từ $after."
    } else {
      Write-RunLog "Không trả được về main từ ${after}: $($coRes.Err.Trim())"
    }
  } elseif ($after -ne "main") {
    Write-RunLog "Chú ý: repo còn ở nhánh $after với file dở; lượt sau sẽ tự bỏ qua tới khi dọn."
  }

  # Lượt gọi agy mà không ra PR ag/* đang mở: nghỉ để 10 phút sau không gọi lại cùng phiếu, tốn hạn mức.
  $prAfter = Invoke-Native "gh" @("pr", "list", "--state", "open", "--json", "headRefName") $Repo
  $madePr = $false
  if ($prAfter.Code -eq 0 -and -not [string]::IsNullOrWhiteSpace($prAfter.Out)) {
    $madePr = @(@($prAfter.Out | ConvertFrom-Json) | Where-Object { $_.headRefName -like "ag/*" }).Count -gt 0
  }
  if (-not $madePr) {
    $until = (Get-Date).AddMinutes($CooldownMinutes)
    [System.IO.File]::WriteAllText($CooldownFile, $until.ToString("o"), $utf8NoBom)
    Write-RunLog "Không thấy PR ag/* mới: nghỉ tới $($until.ToString('HH:mm')). Xóa $CooldownFile để chạy lại sớm."
  }
}
finally {
  if ($hasMutex) {
    try { $mutex.ReleaseMutex() } catch { }
  }
  $mutex.Dispose()
}
