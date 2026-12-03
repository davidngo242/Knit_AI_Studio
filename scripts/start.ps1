# Chạy KnitAI Studio trên một máy Windows (bản dùng thử nội bộ).
# Lần đầu: tạo môi trường Python, cài thư viện, build giao diện. Các lần sau chỉ khởi động.
# Mở trình duyệt tại http://localhost:3000 . Dừng: đóng hai cửa sổ PowerShell vừa mở.
param([switch]$Rebuild)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$be = Join-Path $root "backend"
$fe = Join-Path $root "frontend"

$py = Join-Path $be ".venv\Scripts\python.exe"
if (-not (Test-Path $py)) {
  Write-Host "Tạo môi trường Python..."
  python -m venv (Join-Path $be ".venv")
  & $py -m pip install -r (Join-Path $be "requirements.txt")
}
if (-not (Test-Path (Join-Path $fe "node_modules"))) {
  Write-Host "Cài thư viện giao diện..."
  Push-Location $fe; npm install; Pop-Location
}
if ($Rebuild -or -not (Test-Path (Join-Path $fe ".next\BUILD_ID"))) {
  Write-Host "Build giao diện..."
  Push-Location $fe; npm run build; Pop-Location
}

Start-Process powershell -WorkingDirectory $be -ArgumentList "-NoExit", "-Command", "& '$py' -m uvicorn app.main:app --host 127.0.0.1 --port 8000"
Start-Process powershell -WorkingDirectory $fe -ArgumentList "-NoExit", "-Command", "npx next start -p 3000"
Start-Sleep -Seconds 4
Start-Process "http://localhost:3000"
Write-Host "KnitAI Studio đang chạy: http://localhost:3000 (máy chủ API: http://127.0.0.1:8000)"
