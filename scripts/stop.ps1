# Tắt KnitAI Studio: dừng các tiến trình đang nghe cổng 8000 (máy chủ) và 3000 (giao diện).
foreach ($p in 8000, 3000) {
  Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue |
    ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}
