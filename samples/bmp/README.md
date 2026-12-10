# File BMP mẫu để nạp thử (EX4)

Sinh bằng `python -m scripts.make_bmp_samples` (chạy trong `backend/`). Tất cả là BMP **không nén** (`BI_RGB`), header 40 byte, **1 pixel = 1 mũi dệt**.

| Mẫu | Kích thước (kim × hàng) | Số màu | Kiểm tra gì |
|---|---|---|---|
| `calibration_*` | 64 × 32 | 6 | Hướng ảnh (dấu chữ L đỏ phải nằm **góc trên trái**, không bị lật/gương), viền đúng 1 kim, mã màu theo cột |
| `polo_collar_12g_*` | 190 × 40 (~40 cm ở 12G) | 3 | Sọc + chữ nhỏ ở 12G (có 7 đoạn float, dài nhất 11 kim, vượt ngưỡng 7) |
| `jacquard_7g_*` | 110 × 80 (~40 cm ở 7G) | 4 | Jacquard 7G chỉ để thử nạp file. Có 385 đoạn float dài hơn 5 kim (dài nhất 19), KHÔNG dùng để dệt thử (AG-007) |

Mỗi mẫu có 3 biến thể:

| Hậu tố | Định dạng | Ghi chú |
|---|---|---|
| `_8bit` | 8-bit indexed, bảng màu 256 ô, màu đầu tiên = mã **0** | Chỉ để thử: G0 cho thấy KnitPaint coi mã 0 là ô trống |
| `_8bit_idx1` | 8-bit indexed, màu đầu tiên = mã **1** (mã 0 bỏ trống) | **Dạng bộ xuất BMP của app ghi** (G0 10/12/2026) |
| `_24bit` | 24-bit RGB | Không dùng: Paint không có số màu, không Send được sang KnitPaint |

Từ 10/12/2026 mọi biến thể 8-bit ghi **256 mục bảng màu đều khác nhau về RGB** (mục không dùng có màu đệm riêng), vì Paint gộp hai mục cùng RGB về mã thấp hơn. Đã sinh lại các file `_8bit` và `_8bit_idx1`; các file 9 mẫu trong thư mục G0 trên Drive là bản cũ.

Bảng mã màu (8-bit, biến thể `_8bit`; cộng thêm 1 cho `_8bit_idx1`):

- `calibration`: 0 trắng, 1 đen, 2 đỏ, 3 xanh navy, 4 vàng, 5 xanh lá
- `polo_collar_12g`: 0 trắng, 1 xanh navy, 2 đỏ
- `jacquard_7g`: 0 xanh navy, 1 trắng, 2 đỏ, 3 vàng

Độ phân giải ghi trong file: ngang = dọc = cỡ kim (kim/inch), vd 12G → 12 dpi; `calibration` để 72 dpi.

## Cách nạp thử và ghi lại kết quả

Với từng phần mềm (APEX3 / KnitPaint, HQ-PDS, Raynen KnitCAD), nạp 3 biến thể của `calibration` trước, rồi 2 mẫu còn lại. Ghi lại:

1. Biến thể nào mở được, biến thể nào báo lỗi.
2. Kích thước hiển thị có đúng số kim × số hàng ở bảng trên không.
3. Dấu chữ L có ở góc trên trái không.
4. Mã màu/số sợi CAD gán cho từng màu có khớp bảng mã trên không (đặc biệt mã 0).

Kết quả này dùng để chốt profile xuất trong `backend/engine/bmp_export.py` (`EXPORT_PROFILES`) và cập nhật EX4 trong spec.
