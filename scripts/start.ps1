# Chạy KnitAI Studio trên một máy Windows (bản dùng thử nội bộ).
# Lần đầu: tạo môi trường Python, cài thư viện, build giao diện. Các lần sau chỉ khởi động.
# Đang chạy rồi thì chỉ mở trình duyệt. Tắt app: chạy scripts\stop.ps1 (hoặc biểu tượng "Tắt KnitAI Studio").
param([switch]$Rebuild)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$be = Join-Path $root "backend"
$fe = Join-Path $root "frontend"
$url = "http://localhost:3000"

function Test-Port($p) { [bool](Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue) }

$py = Join-Path $be ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
  Write-Host "Lần đầu: tạo môi trường Python..."
  python -m venv (Join-Path $be ".venv")
  & $py -m pip install -r (Join-Path $be "requirements.txt")
}
if (-not (Test-Path (Join-Path $fe "node_modules"))) {
  Write-Host "Lần đầu: cài thư viện giao diện..."
  Push-Location $fe; npm install; Pop-Location
}
if ($Rebuild -or -not (Test-Path (Join-Path $fe ".next\BUILD_ID"))) {
  Write-Host "Build giao diện..."
  Push-Location $fe; npm run build; Pop-Location
}

# Chạy ẩn ở nền; đã chạy thì bỏ qua
if (-not (Test-Port 8000)) {
  Start-Process -WindowStyle Hidden -FilePath $py -WorkingDirectory $be -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"
}
if (-not (Test-Port 3000)) {
  Start-Process -WindowStyle Hidden -FilePath "cmd.exe" -WorkingDirectory $fe -ArgumentList "/c", "npx next start -p 3000"
}
for ($i = 0; $i -lt 30 -and -not (Test-Port 3000); $i++) { Start-Sleep -Milliseconds 500 }
Start-Process $url
