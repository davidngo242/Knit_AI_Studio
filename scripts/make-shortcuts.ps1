# Tạo lại 2 biểu tượng Desktop ("KnitAI Studio", "Tắt KnitAI Studio") trỏ vào KnitAI-Studio.exe.
# Chưa có exe thì dựng bằng scripts\build-launcher.ps1.
$exe = Join-Path (Split-Path -Parent $PSScriptRoot) "KnitAI-Studio.exe"
if (-not (Test-Path $exe)) { & (Join-Path $PSScriptRoot "build-launcher.ps1"); return }
Start-Process -Wait -FilePath $exe -ArgumentList "--shortcuts"
Write-Host "Đã tạo biểu tượng trên Desktop."