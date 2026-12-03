# Dựng KnitAI-Studio.exe (launcher nhỏ, ~10 KB) ở thư mục gốc dự án và tạo biểu tượng Desktop trỏ vào nó.
# Dùng trình biên dịch C# có sẵn trong Windows (.NET Framework 4), không cần cài thêm.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$src = Join-Path $PSScriptRoot "launcher"
$ico = Join-Path $src "knitai.ico"

# Biểu tượng: ô vuông xanh navy, nét chữ W kem (giống logo trong app)
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 256, 256
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = "AntiAlias"
$g.Clear([System.Drawing.Color]::Transparent)
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$r = 56; $path.AddArc(0, 0, $r, $r, 180, 90); $path.AddArc(256 - $r, 0, $r, $r, 270, 90); $path.AddArc(256 - $r, 256 - $r, $r, $r, 0, 90); $path.AddArc(0, 256 - $r, $r, $r, 90, 90); $path.CloseFigure()
$g.FillPath((New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(31, 58, 95))), $path)
$pen = New-Object System.Drawing.Pen ([System.Drawing.Color]::FromArgb(239, 230, 210)), 22
$pen.LineJoin = "Round"; $pen.StartCap = "Round"; $pen.EndCap = "Round"
$g.DrawLines($pen, [System.Drawing.PointF[]]@((New-Object System.Drawing.PointF 40, 70), (New-Object System.Drawing.PointF 88, 190), (New-Object System.Drawing.PointF 128, 70), (New-Object System.Drawing.PointF 168, 190), (New-Object System.Drawing.PointF 216, 70)))
$g.Dispose()
$ms = New-Object System.IO.MemoryStream
$bmp.Save($ms, [System.Drawing.Imaging.ImageFormat]::Png)
$png = $ms.ToArray()
$fs = [System.IO.File]::Create($ico)
$w = New-Object System.IO.BinaryWriter $fs
$w.Write([UInt16]0); $w.Write([UInt16]1); $w.Write([UInt16]1)          # ICONDIR
$w.Write([byte]0); $w.Write([byte]0); $w.Write([byte]0); $w.Write([byte]0) # 256x256
$w.Write([UInt16]1); $w.Write([UInt16]32); $w.Write([UInt32]$png.Length); $w.Write([UInt32]22)
$w.Write($png); $w.Close()

$csc = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$exe = Join-Path $root "KnitAI-Studio.exe"
& $csc /nologo /target:winexe /optimize+ /codepage:65001 "/win32icon:$ico" "/out:$exe" /r:System.Windows.Forms.dll (Join-Path $src "KnitAILauncher.cs")
if ($LASTEXITCODE -ne 0) { throw "Biên dịch launcher lỗi" }

# Biểu tượng Desktop trỏ vào exe (exe tự tạo, vì WScript không nhận đường dẫn có dấu)
Start-Process -Wait -FilePath $exe -ArgumentList "--shortcuts"
Write-Host "Đã tạo $exe và biểu tượng trên Desktop."
