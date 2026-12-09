# Thử nạp BMP vào KnitPaint xưởng (09/12/2026, tối)

Máy: SDS-ONE KnitPaint A-51, M/C SES122S, Windows XP.

## Kết quả
| Bước | Kết quả | Ảnh |
|---|---|---|
| KnitPaint Open | Chỉ mở .dat/.pak, không mở BMP | — |
| SDS-ONE Paint mở calibration_8bit.bmp | Mở được, đúng khung và màu | 01 |
| Read Color 5 ô | Số màu 1–5 và RGB khớp đúng bảng màu file (1 đen 0/0/0, 2 đỏ 200/16/46, 3 navy 0/40/104, 4 vàng 255/205/0, 5 xanh lá 0/132/61) | 02–06 |
| Paint → Send to KnitPaint | Hộp thoại Type: Intarsia/Jacquard/Structure/Integrate; chọn Intarsia, SPaint tích sẵn | 07 |
| KnitPaint nhận | Khổ 64×32, giữ số màu 1–5; lưu ở D:\My Samples\calibration_8bit Knit(Trans0001) | 08 |

## Kết luận
- Đường dùng được cho G0: BMP 8-bit → SDS-ONE Paint → Send to KnitPaint (Intarsia) → Save .DAT.
- Chỉ số bảng màu được giữ nguyên. Trong KnitPaint số 1–5 là mã mũi dệt, nên app phải xuất đúng số mã.

## Còn làm
- Chép thư mục đã lưu ra USB (file .DAT thật đầu tiên).
- Thử tiếp: jacquard_7g_8bit, polo_collar_12g_8bit, ba file _idx1, ba file 24bit (chụp KnitPaint từng file).

## Select Machine thật (ảnh 10)
SES122S: Bed Length 120, Machine Type S, Gauge 12, Monitor CRT, danh sách chọn "SES 2 cam" (khớp 2 hệ thống đầu đan của máy xưởng). jacquard_7g nhận khổ 110×80. Mẫu 7G thì đổi Gauge 7.

## Đợt 2 (ảnh 11–20)
- calibration_24bit: Paint mở được, RGB đúng, nhưng Read Color KHÔNG có ô "No" (không có số màu) và lệnh Send to KnitPaint bị mờ. => 24-bit không dùng được; app phải xuất BMP 8-bit có bảng màu.
- jacquard_7g_8bit: số màu khớp bảng màu file (0 navy nền, 1 trắng, 2 đỏ, 3 vàng). KnitPaint nhận 110×80.

## Đợt 3 (ảnh 21–34)
- jacquard_7g_8bit → KnitPaint 110×80: nền navy ở số màu 0 hiện thành ô trống (số 0 trong KnitPaint = không có mũi).
- jacquard_7g_8bit_idx1: số màu dời lên 1 navy, 2 trắng, 3 đỏ, 4 vàng; Paint đọc đúng.
- polo_collar_12g_8bit (trắng = 0) và polo_collar_12g_8bit_idx1 (1 trắng, 2 navy, 3 đỏ) → KnitPaint 190×40, bản idx1 hiện đủ mã 1–3.
## KẾT LUẬN G0 (bảng mã)
1. Chỉ BMP 8-bit có bảng màu; 24-bit không có số màu, không Send được.
2. Số màu giữ nguyên qua Paint → KnitPaint.
3. KHÔNG dùng số 0 cho mũi dệt (0 = trống). App phải xuất kiểu idx1 (bắt đầu từ 1).

## Phân tích file `.DAT` lưu ra (cùng ngày)
Giải mã 6 file `.DAT` (LZSS → header → bảng màu → ảnh RLE), đối chiếu từng ô với BMP gốc: xem `ky-thuat/03-dinh-dang-file.md` mục 2.4. Tóm tắt:
- Khung `.DAT` = đúng rộng × cao BMP; không có cột Option Line.
- Mã ô giữ nguyên, trừ hai trường hợp: RGB trùng trong bảng màu BMP bị gộp mã (calibration_8bit_idx1: mã 2 đen thành 0), và Type Jacquard/Miss đổi mã 1–3 thành màu đặc biệt 101–103 (jacquard_7g_8bit; theo file 12, màu 101… cần Dev. mới thành mã mũi).
- `.flg` là XML thông số máy (SES122S, Gage, BedSize 120, NumCams 2, MaxCarrier 8).
- Ảnh và file mẫu gốc: thư mục chia sẻ `thong-so-may/g0/thu-nap-bmp-2026-12-09/` (không commit `.PID` 64 KB).
