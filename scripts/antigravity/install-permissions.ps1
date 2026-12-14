# Ghi danh sách quyền cho agy vào ~/.gemini/antigravity-cli/settings.json (khóa "permissions"),
# thay chuỗi {{REPO}} bằng đường dẫn repo trên máy này. Sao lưu file cũ thành settings.json.bak-<giờ>.
# Không dùng --dangerously-skip-permissions: lệnh ngoài danh sách allow bị từ chối mềm khi chạy -p.
#   powershell -NoProfile -ExecutionPolicy Bypass -File scripts\antigravity\install-permissions.ps1

$ErrorActionPreference = "Stop"
$Repo = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$Dir = Join-Path $HOME ".gemini\antigravity-cli"
$File = Join-Path $Dir "settings.json"
New-Item -ItemType Directory -Force -Path $Dir | Out-Null

$repoJson = ($Repo | ConvertTo-Json).Trim('"')   # escape dấu \ cho JSON
$tpl = Get-Content (Join-Path $PSScriptRoot "agy-permissions.json") -Raw -Encoding UTF8
$perm = ($tpl.Replace("{{REPO}}", $repoJson) | ConvertFrom-Json).permissions

if (Test-Path $File) {
  Copy-Item $File "$File.bak-$(Get-Date -Format yyyyMMdd-HHmm)"
  $cfg = Get-Content $File -Raw -Encoding UTF8 | ConvertFrom-Json
} else { $cfg = [pscustomobject]@{} }
$cfg | Add-Member -NotePropertyName permissions -NotePropertyValue $perm -Force
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($File, ($cfg | ConvertTo-Json -Depth 10), $utf8)
Write-Host "Đã ghi quyền agy vào $File (repo: $Repo)."
