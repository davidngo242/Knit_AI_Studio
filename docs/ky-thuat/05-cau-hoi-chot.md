# 05. Câu hỏi chờ chốt

Bản 1.0, 07/12/2026 19:40 (giờ VN). Mọi câu hỏi kỹ thuật còn mở của bộ tài liệu dồn về đây, để cuối cùng. David và thợ trả lời trên Phiếu chốt KnitAI (artifact của project); mã câu trong ngoặc là mã trên phiếu. Spec BA có danh sách tương ứng ở P1 (cuối spec).

> **Ý chính**
> - Mọi câu hỏi kỹ thuật còn mở dồn về đây; mã trong ngoặc là mã câu trên Phiếu chốt KnitAI.
> - 9 câu về máy, chủ yếu chờ **thợ máy** trả lời.
> - 5 câu về bảng mã và file, phần lớn chờ **David nạp thử ở G0**.
> - 3 câu về phần mềm chờ **David quyết**.

## 1. Kỹ thuật dệt và máy

| # | Câu hỏi | Ai trả lời |
|---|---|---|
| N1 (x24) | Chiều racking dương trên WSG122SV và GD-H122S | Thợ máy |
| N2 (x23) | Thư mục KnitPaint ở xưởng có `.999` không; một đơn gồm những file nào | David/thợ |
| N3 (x8) | Kiểu mặt sau Jacquard hay dùng cho 7G/12G; float tối đa theo kiểu và loại sợi | Thợ máy |
| N4 (x25) | Độ co sau giặt/hơ theo từng sợi | Thợ máy |
| N5 (x23) | Giới hạn bộ nhớ/số hàng của bo Weihuan | Thợ máy |
| N6 (x7, x36) | Số đầu dẫn sợi thực dùng (8 hay 16) và số màu/hàng dệt ổn định | Thợ máy |
| N7 (x2) | Bo mạch thật của GD-H122S (để biết bảng mã nào áp dụng). WSG122SV đã rõ là bộ điều khiển Weihuan qua ảnh khởi động 03/12 | David |
| N8 (d10) | BMP nạp vào KnitPaint/Paint giữ chỉ số màu hay gán lại | David làm thử |
| x5, x6 | Mật độ w × c trên 10 cm theo sợi | Dệt miếng thử |

Đã đóng 07/12: N9 (SDS-ONE KnitPaint, help A-56, bộ cài A-51).

## 2. Bảng mã, Option Line và định dạng file

| # | Câu hỏi | Ai trả lời |
|---|---|---|
| x39 | KnitPaint ở xưởng chọn loại máy nào trong Select Machine; Gauge, Bed Length đang chọn gì. Loại máy quyết định bảng mã và nghĩa Option Line nào áp dụng (file 02 mục 1) | David/thợ |
| x35 | KnitPaint mở được `.DAT` rời (không kèm `.fif`, `.pid`, `.fls`, `.grp`) và `.DAT` không nén không | David làm thử ở G0 |
| d13 | Kết quả nạp thử 9 BMP và 1 `.DAT`: biến thể nào mở đúng, hướng ảnh, cách hiểu mã 0, 1, 2 | David làm thử ở G0 |
| P1 câu 15 | `.DAT` thật **7G** để kiểm R3, R6, L10 (12 file `.DAT` 12G của `pm.zip` đã kiểm 07/12, file 02 mục 4) | David |
| Chưa biết | Nghĩa các mã chỉ thấy trong `.PAK` (125, 155–159, 167–169, 179, 190, 199, 229, 230, 242, 247, 248) và R6 = 255, R11 = 99 | Không có nguồn; chỉ cần nếu dùng `.PAK` |

## 3. Phần mềm

| # | Câu hỏi | Ai trả lời |
|---|---|---|
| c17 | MVP xuất BMP, `.DAT` hay cả hai: quyết sau kết quả G0 | David |
| c19 | Ảnh, logo khách có được gửi sang Gemini không | David |
| x38 | Cấu hình máy tính xưởng (CPU, RAM, GPU) để biết chạy được AI cục bộ không | David |
