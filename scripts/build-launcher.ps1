# Dựng KnitAI-Studio.exe (launcher nhỏ, ~10 KB) ở thư mục gốc dự án và tạo biểu tượng Desktop trỏ vào nó.
# Dùng trình biên dịch C# có sẵn trong Windows (.NET Framework 4), không cần cài thêm.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $PSScriptRoot "launcher"
$ico = Join-Path $src "knitai.ico"

# Biểu tượng: scripts/launcher/knitai.ico (logo chính thức: chữ K + ngôi sao AI, 16–256 px), đã có sẵn trong repo.
$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$exe = Join-Path $root "KnitAI-Studio.exe"
& $csc /nologo /target:winexe /optimize+ /codepage:65001 "/win32icon:$ico" "/out:$exe" /r:System.Windows.Forms.dll (Join-Path $src "KnitAILauncher.cs")
if ($LASTEXITCODE -ne 0) { throw "Biên dịch launcher lỗi" }

# Biểu tượng Desktop trỏ vào exe (exe tự tạo, vì WScript không nhận đường dẫn có dấu)
Start-Process -Wait -FilePath $exe -ArgumentList "--shortcuts"
Write-Host "Đã tạo $exe và biểu tượng trên Desktop."
