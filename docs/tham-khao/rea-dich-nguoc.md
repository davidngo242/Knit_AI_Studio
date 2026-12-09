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

## Cách chạy
- Đọc thông tin file, không cần cài thêm: `npx rea-agents@latest inspect-artifact /đường/dẫn/PaintLib.dll --json` (chạy từ thư mục tạm, ngoài repo). Chỉ cho metadata (PE x86, mã băm, giới hạn).
- Xem mã thật: cần Ghidra, Hopper hoặc IDA trên máy chạy; cài bằng `npx rea-agents setup` (hỏi duyệt trước khi đổi cấu hình agent). Máy cloud của Claude chưa có sẵn.
- Hướng dẫn đầy đủ: `docs/getting-started/installation.md` trong repo rea.

## Đã thử (09/12)
`inspect-artifact` trên `PaintLib.dll` chạy được, chỉ ra thông tin file; chưa có kết quả về cách ghi bảng màu `.DAT`.
