# REA: công cụ dịch ngược dùng khi đánh giá

Bản 1.0, 09/12/2026 22:56 (giờ VN). Nguồn: repo `github.com/davidngo242/rea` (MIT), đã thêm vào danh sách repo của dự án.

> **Ý chính**
> - REA ("Reverse Engineer Anything") cho agent đọc file chạy (exe, dll), app Electron, .NET, web; cần Ghidra, Hopper hoặc IDA để xem mã máy.
> - David cho dùng **khi cần đánh giá** (09/12), không dùng thường xuyên. Mặc định vẫn ưu tiên đọc file dữ liệu (`.DAT`, `.flg`) và bài thử hộp đen.
> - Giá trị hiện tại thấp: điều cần là mã ô chuyển qua đúng, màu không ưu tiên (David 09/12).

## Điều kiện dùng
- Chỉ trên bản KnitPaint David có bản quyền, để hiểu cách đọc/ghi file phục vụ tương thích. Không đưa file exe/dll vào git, không gửi ra ngoài.
- Giải nén bộ cài vào thư mục tạm, không đưa vào repo. File bộ cài ở thư mục chia sẻ của project (`KnitPaint.zip`).
- Kết quả ghi vào `docs/ky-thuat/` kèm nhãn tin cậy; không chép mã dịch ngược vào repo.

## Cách chạy nhanh: `scripts/rea.sh` (Linux x64, máy cloud)
Một script gói JDK 25 + Ghidra 12.2 + REA; công cụ cài vào `~/.cache/knitai-rea` (ngoài repo, đổi bằng `REA_TOOLS_DIR`).
```
scripts/rea.sh setup                      # cài một lần (~1 phút)
scripts/rea.sh info <file>                # thông tin file, không cần Ghidra
scripts/rea.sh search <file> <regex>      # tìm chuỗi (lần đầu phân tích ~2 phút, sau dùng snapshot)
scripts/rea.sh procs|xrefs|decompile <file> <regex|địa chỉ>
scripts/rea.sh run <lệnh rea khác...>
```
Đã thử `setup` từ đầu và `search` trên `slogica.dll` (09/12). Windows: chưa có bản script, cài Ghidra tay theo hướng dẫn REA.

## Cách chạy từng bước
- Đọc thông tin file, không cần cài thêm: `npx rea-agents@latest inspect-artifact /đường/dẫn/PaintLib.dll --json` (chạy từ thư mục tạm, ngoài repo). Chỉ cho metadata (PE x86, mã băm, giới hạn).
- Xem mã thật: cần Ghidra, Hopper hoặc IDA trên máy chạy; cài bằng `npx rea-agents setup` (hỏi duyệt trước khi đổi cấu hình agent). Máy cloud của Claude chưa có sẵn.
- Hướng dẫn đầy đủ: `docs/getting-started/installation.md` trong repo rea.

## Đã thử (09/12, tối)
- Dựng trên máy cloud: JDK 25 (Temurin, tải từ GitHub releases) + Ghidra 12.2 (zip release; sau giải nén phải `chmod +x` cho `support/*` và `Ghidra/Features/Decompiler/os/linux_x86_64/*`), đặt `JAVA_HOME`, `GHIDRA_INSTALL_DIR`, `GHIDRA_HEADLESS_MAXMEM=3G`; `rea doctor --provider ghidra` xanh. Chạy `rea search|xrefs|decompile <file> --provider ghidra --snapshot <file>`; lần phân tích đầu `slogica.dll` (3,6 MB) mất khoảng 2 phút, các lệnh sau dùng snapshot.
- Chuỗi `LZSS`/`SDS LZSS COMPRESS` **không có** dạng chữ trong bất kỳ exe/dll nào của `KnitPaint.zip` (chuỗi chữ ký có thể được ghép lúc chạy).
- `slogica.dll` (thư viện ảnh, Delphi) có bộ lọc mở/lưu `Bitmap Windows (*.BMP) | Dat 8Bpp (*.DAT) | Dat 7Bpp (*.DAT) | PCX`: Paint có hai kiểu `.DAT` (8 bit và **7 bit**, nghi mã ô 0–127). [Nguồn: chuỗi tại 0x5F0E30, 0x5F1DD0, 0x5F1DE8; ý nghĩa 7Bpp chưa kiểm chứng]
- Chưa tìm ra hàm đọc/ghi LZSS và bảng màu.

## Đã thử (23/12): mũi bắt sợi 11 hay 12 (AG-023)
- Tra Help trước, nhanh hơn REA: file `.chm` trong bộ cài giải nén bằng `extract_chmLib FILE.chm THƯ_MỤC` (gói `libchm-bin`), ra HTML để grep.
- Đọc được `LIntarsia.dll`: hàm `Global::BolCodiceLinks` (mã nào cần vòng ở giường nào) và `Global::GetCodeIntarsiaTack` (chọn mã bắt sợi). Kết quả ở `../ky-thuat/02-bang-ma-va-option-line.md` mục 2.1.
- Bị đóng gói, không gỡ: `KnitPaint.exe`, `AutoDevelop.dll`, `AutoIntarsiaDevelop.dll`, `AutoIntegratedDevelop.dll`, `AmapLib.dll`. Phần jacquard chính nằm ở các file này, nên chỉ kiểm được bằng Help và bài thử trong KnitPaint.
