# Tạo 2 biểu tượng ngoài Desktop: "KnitAI Studio" (mở app) và "Tắt KnitAI Studio".
$here = $PSScriptRoot
$desk = [Environment]::GetFolderPath("Desktop")
$sh = New-Object -ComObject WScript.Shell
foreach ($it in @(@("KnitAI Studio", "start.ps1"), @("Tắt KnitAI Studio", "stop.ps1"))) {
  $tmp = Join-Path $desk ("knitai-tmp-" + $it[1] + ".lnk")  # WScript không lưu được tên có dấu: tạo tên tạm rồi đổi tên
  $lnk = $sh.CreateShortcut($tmp)
  $lnk.TargetPath = "powershell.exe"
  $lnk.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$(Join-Path $here $it[1])`""
  $lnk.WorkingDirectory = Split-Path -Parent $here
  $lnk.IconLocation = "shell32.dll,13"
  $lnk.Save()
  $dst = Join-Path $desk ($it[0] + ".lnk")
  if (Test-Path $dst) { Remove-Item -Force $dst }
  Move-Item $tmp $dst
}
Write-Host "Đã tạo biểu tượng trên Desktop."
