# G0 lần 3: ghi .DAT để KnitPaint mở thử

Script dùng một lần `scripts/g0/write_dat.py` (ngoài lõi ứng dụng, lõi vẫn đóng băng) ghi file .DAT theo cấu trúc đã giải mã ở `docs/ky-thuat/03-dinh-dang-file.md` mục 2.1 đến 2.4.

```
python scripts/g0/write_dat.py <thu-muc-ra>          # 3 file thử lần 3 từ samples/bmp
python scripts/g0/write_dat.py --bmp in.bmp out.DAT  # đổi 1 BMP 8 bit, giữ nguyên mã
```

Mỗi file ghi xong được giải mã lại và so khớp từng ô, bảng màu của các mã đang dùng cũng được so. Không khớp thì script dừng.

| File | Nội dung | Kích thước |
|---|---|---|
| `1_calibration_ma1-5.DAT` | Chỉ mã 1 đến 5, 64x32 | 373 byte |
| `2_calibration_8bit_idx1.DAT` | Giống từng ô `calibration_8bit_idx1.bmp` (mã 1 đến 6) | 387 byte |
| `3_calibration_ma1-5_literal.DAT` | Như file 1 nhưng LZSS không nén, dự phòng | 2354 byte |

Quy ước khi ghi: bảng màu chỉ điền các mã đang dùng (KnitPaint cũng làm vậy, file mẫu 386 byte), màu của mã c ở vị trí c XOR 1, ô mã 0 không dùng.

Chưa kiểm chứng: KnitPaint mở được file này hay không. Phiếu thử nằm ở Drive, thư mục G0, "mẫu thử lần 3". Kết quả ghi vào đây sau khi thử.
