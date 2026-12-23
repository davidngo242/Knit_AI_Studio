# Miếng đo mật độ 12G

Dùng để thay mật độ tạm 47 kim × 67 hàng / 10 cm của preset `12G` (`presets/machines.json`). Trạng thái: thử nghiệm, chưa mở trong KnitPaint, chưa dệt.

```
python scripts/g0/make_swatch.py "MAU 10.DAT" <thư-mục-ra>
```

- **Mẫu nguồn:** `MAU 10` mảnh 3 (tay) trong `customer/pm.zip`. 12G theo file `.fls` đi kèm (`Gage` 12, `SES122Si`; cả 12 mẫu đều vậy); David xác nhận 22/12 cả 12 mẫu đã dệt đạt. Chọn mảnh này vì nền trơn mặt phải (mã 1), đã khai triển, đáy và đỉnh cùng 134 kim ở cùng vị trí, và phần trơn không có số ở R1/R2.
- **Miếng:** 134 kim × 269 hàng, gồm bo 1×1, 190 hàng trơn và phần kết. Mỗi hàng chép nguyên một hàng của mảnh nguồn, kể cả Option Line; chỉ các hàng có lỗ là khác, và chỉ khác ở vị trí lỗ. Hướng chạy (nhãn L1/R1 6, 7) vẫn xen kẽ.
- **Khung đo:** lỗ mã 6 cách nhau 10 kim hoặc 10 hàng, khung đúng 100 kim × 100 hàng. Mẫu nguồn cũng chỉ đặt lỗ trên các hàng nhãn 7.
- **Tính:** kim / 10 cm = 1000 ÷ số cm ngang; hàng / 10 cm = 1000 ÷ số cm dọc. Lấy số đo sau khi giặt, ủi.
- **Đổi preset:** sửa `density_per_10cm` của `12G` trong `presets/machines.json` và `FALLBACK_GAUGES` trong `frontend/src/lib/knit/constants.ts`. Mẫu đã lưu giữ lưới cũ, muốn theo số mới thì mở mẫu, bấm "Tính lại theo số hiện tại". Không sửa `OLD_PINS` (`docs/ky-thuat/17-ao-3d.md` mục 3.4).
- **Phạm vi:** số đo chỉ đúng cho nền trơn mã 1 với sợi và độ chặt đã dệt. Nền mã 3 (MAU 1, 5, 9, 11, 12) cần miếng riêng.

File `.DAT` và phiếu ghi số cho thợ nằm ở thư mục chung `buoi-xuong-2026-12-26/MIENG-DO-12G/`, không commit vì dựng từ file khách.
