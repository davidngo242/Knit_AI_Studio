# G0 lần 3: ghi .DAT để KnitPaint mở thử

Script dùng một lần `scripts/g0/write_dat.py` (ngoài lõi ứng dụng, lõi vẫn đóng băng) ghi file .DAT theo cấu trúc đã giải mã ở `docs/ky-thuat/03-dinh-dang-file.md` mục 2.1 đến 2.4.

```
python scripts/g0/write_dat.py <thu-muc-ra>          # 3 file thử lần 3 từ samples/bmp
python scripts/g0/write_dat.py --bmp in.bmp out.DAT  # đổi 1 BMP 8 bit, giữ nguyên mã
```

Mỗi file ghi xong được giải mã lại và so khớp từng byte phần thân (header, bảng màu, ảnh) và từng ô. Không khớp thì script dừng.

Bộ nén LZSS (12/12/2026) là bản Okumura LZSS.C với vòng đệm khởi tạo 0, ra luồng nén giống từng byte KnitPaint A-51 (test `backend/tests/test_g0_write_dat.py`). Bản trước ghi sai khi khớp chồng lấn: file 1 và 2 giải ra 334 byte lạc ở header và bảng màu, các ô không ảnh hưởng.

| File | Nội dung | Kích thước |
|---|---|---|
| `1_calibration_ma1-5.DAT` | Chỉ mã 1 đến 5, 64x32 | 372 byte (bản lỗi cũ 373) |
| `2_calibration_8bit_idx1.DAT` | Giống từng ô `calibration_8bit_idx1.bmp` (mã 1 đến 6) | 386 byte (bản lỗi cũ 387) |
| `3_calibration_ma1-5_literal.DAT` | Như file 1 nhưng LZSS không nén, dự phòng | 2354 byte |

Quy ước khi ghi: bảng màu chỉ điền các mã đang dùng (KnitPaint cũng làm vậy, file mẫu 386 byte), màu của mã c ở vị trí c XOR 1, ô mã 0 không dùng.

Kết quả (G0 lần 3, 12/12/2026): KnitPaint A-51 mở đúng cả 3 file (64x32, mã 1 đến 5, file 2 mã 1 đến 6). File KnitPaint lưu lại khớp từng ô; file literal lưu lại giống từng byte phần thân. Chi tiết: `docs/ky-thuat/03-dinh-dang-file.md` mục 2.4a. Phiếu thử nằm ở Drive, thư mục G0, "mẫu thử lần 3".
