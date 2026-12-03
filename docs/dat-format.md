# Khung bộ ghi .dat (KnitPaint) – bản nháp, CHƯA KIỂM CHỨNG

Trạng thái: khung kỹ thuật cho `engine/dat_format.py` và `presets/dat_codes.json`. **Chưa so với file .dat thật của xưởng.**
Không dùng để chạy máy thật. Hướng đã chốt: xuất .dat → mở trong KnitPaint → ra .000; không tự biên dịch .000.

## Nguồn (chỉ dùng tài liệu công khai)
- Mã nguồn `knitout_to_dat_python` (bản Python của knitout-to-dat, CMU Textiles Lab / MIT / Wesleyan), các trang:
  - https://mhofmann-khoury.github.io/knitout_to_dat_python/_modules/knitout_to_dat_python/dat_file_structure/knitout_to_dat_converter.html
  - .../dat_codes/operation_colors.html
  - .../dat_codes/option_value_colors.html
- Đây là cài đặt của dự án đó, không phải đặc tả chính thức của Shima Seiki. File .dat của KnitPaint đời cũ ở xưởng có thể khác.

## Đã cài đặt theo nguồn
- Header 512 byte (little-endian): x_min, y_min, x_max=width-1, y_max=height-1 ở offset 0..7; giá trị 1000 ở 0x08 và 0x10.
- Palette 768 byte + đệm 0 đến 1024 byte (bắt đầu 0x200). Dữ liệu bắt đầu 0x600, không có trailer.
- Từng hàng nén run-length: cặp byte [màu, độ dài], độ dài ≤ 255, không vắt hàng; tách hàng nhờ width.
- Bảng "lệnh mũi → mã màu" (knit/tuck/miss/xfer/split…, tuỳ chọn hook/carriage/rack…) chép vào `presets/dat_codes.json`.

## Chưa biết (cần file .dat thật + thợ máy)
- Ý nghĩa hai giá trị 1000, các byte header còn lại, cấu trúc palette (RGB hay không).
- `WIDTH_SPECIFIER` và vị trí các dòng tuỳ chọn (option lines): nguồn không có trong trang đã đọc.
- Thứ tự hàng vật lý (trên xuống hay dưới lên), khác biệt giữa KnitPaint đời cũ và biến thể này.
- Bảng mã có khớp máy WSG122SV / GD-H122S của xưởng không.

## Chưa làm
Chưa có bước chuyển lưới màu → raster lệnh mũi. Chỉ có container đọc/ghi và bảng mã.
