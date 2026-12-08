# G0: tờ in buổi thử nạp file tại xưởng

Bản 1.0, 08/12/2026. Mục đích: biết CAD xưởng (KnitPaint) mở đúng file nào, rồi quyết MVP xuất BMP hay .DAT (d13, x35, c17). Mang theo: laptop có gói file, điện thoại để chụp màn hình, bản in này. Ảnh chụp lưu vào `thong-so-may/<máy>/<đợt-ngày>/` kèm ghi chú.

## 1. Thứ tự nạp

1. `calibration_8bit.bmp` → `calibration_8bit_idx1.bmp` → `calibration_24bit.bmp`. Mẫu có chữ L đỏ phải nằm **góc trên trái**; viền đúng 1 kim.
2. `polo_collar_12g_*` (3 biến thể), rồi `jacquard_7g_*` (3 biến thể). Hai mẫu này chỉ để thử nạp, có float dài, **không dệt** (AG-007).
3. Hai file `.DAT` thử (chữ F xanh lá đứng thẳng trên nền đỏ). Nạp riêng từng file, không kèm `.fif`, `.pid`, `.fls`, `.grp` (x35).
4. Mỗi file: chụp màn hình sau khi mở, ghi kết quả vào bảng dưới. Nếu không mở được, chụp thông báo lỗi.

## 2. Bảng ghi kết quả

Đánh dấu: Mở được (Đ/S), Hướng đúng (L góc trên trái / F đứng thẳng), Màu đúng (Đ/S, mã nào lệch), Ghi chú và tên ảnh.

| # | File | Mở được | Hướng đúng | Màu đúng | Ghi chú / ảnh |
|---|---|---|---|---|---|
| 1 | calibration_8bit.bmp | | | | |
| 2 | calibration_8bit_idx1.bmp | | | | |
| 3 | calibration_24bit.bmp | | | | |
| 4 | polo_collar_12g_8bit.bmp | | | | |
| 5 | polo_collar_12g_8bit_idx1.bmp | | | | |
| 6 | polo_collar_12g_24bit.bmp | | | | |
| 7 | jacquard_7g_8bit.bmp | | | | |
| 8 | jacquard_7g_8bit_idx1.bmp | | | | |
| 9 | jacquard_7g_24bit.bmp | | | | |
| 10 | .DAT thử 1 | | | | |
| 11 | .DAT thử 2 | | | | |

Sau khi mở `calibration`, ghi thêm (d13): mã 0, 1, 2 hiện ra là màu gì, KnitPaint hiểu theo **chỉ số bảng màu** hay theo **màu thật**; biến thể nào hiểu mã 0 là ô trống.

## 3. Câu hỏi tại xưởng

1. Select Machine trong KnitPaint của xưởng chọn loại máy nào (bảng mã và Option Line đổi theo loại máy).
2. Nạp `.DAT` trong KnitPaint rồi ra file `.000` được không; máy nạp file qua đường nào.
3. Hướng chuyển của mã 20/30 (knit + transfer) và 80/90 (transfer thuần): mã nào chuyển từ giường nào sang giường nào.
4. Cột R3: là chỉ mục tổ hợp cò hay số cò thật. Cột R6: giá trị thực dùng ở thân, bo, chuyển mũi.
5. Số kim thực của giường 7G và 12G (hiện tính 336 và 576, chưa đếm), và ngưỡng float xưởng chấp nhận (7G, 12G).
6. Có `.DAT` mẫu thật cần mở thử cho R3, R6, L10 không (P1 câu 15).

Việc chưa thử: dệt 2 miếng 10 × 10 cm mỗi cỡ kim, giặt/hơ, để ổn định 24 giờ rồi đo (nhịp 2 của G0).
