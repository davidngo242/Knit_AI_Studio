# Bộ mẫu chuẩn

11 mẫu đã lưu và file xuất của chúng, đóng băng ngày 23/12/2026 bằng mã trước khi ghim mật độ (`35f4333`, xuất lại ở `7924711` vẫn khớp). Thay đổi nào cũng phải để các mẫu này xuất ra file giống hệt thì mới merge.

| File | Nội dung |
|---|---|
| `<mẫu>.json.gz` | `record`: bản ghi trong thư viện; `request`: yêu cầu xuất app gửi máy chủ; `api`: `package` (một mảnh) hoặc `garment` (cả áo) |
| `files.json` | sha256 của từng file `.DAT`, `.bmp`, `-luoi.json` trong gói |
| `shapes.json.gz` | hình mảnh máy chủ trả về ở mật độ lúc lưu (12G 47 × 67, 7G 28 × 40) và mật độ để thử (80 × 114, 40 × 57) |
| `presets.json` | `presets/machines.json` lúc đóng băng |

Mẫu gồm 3 áo 3D (`garment_*`) và 8 mẫu Studio (`studio_*`), tự dựng, không có file khách.

- `frontend/tests/golden_export.test.ts`: từ `record` ra đúng `request` (thêm `density` của mẫu), kể cả khi hồ sơ máy đã đổi mật độ.
- `backend/tests/test_golden_export.py`: từ `request` ra đúng `files.json`.

## Khi phép thử báo khác

- `.DAT` hoặc `.bmp` khác: coi là lỗi, sửa mã. Không ghi lại dấu cho qua.
- Chỉ `-luoi.json` khác: file này chép cả phiếu và câu cảnh báo, nên đổi câu chữ là đổi dấu. So nội dung, đúng là chỉ khác phần cố ý sửa thì mới ghi lại dấu của riêng file đó và nêu trong PR. Lần một: PR 288 đổi câu cảnh báo mũi bắt sợi (`studio_12g_cuff_check`, `studio_12g_front_edited`).
- Lần hai, bộ luật kiểm chung (spec A5 23/12): phiếu của 9 mảnh trong 7 mẫu có thêm mục `sign` và câu của mục Vàng; `request.warnings` của `garment_12g_own_sizes` bỏ 2 câu sợi dài (máy chủ tự ghi), của `studio_12g_cuff_check` bỏ câu "Bo lệch 42 mũi" (đếm nhầm mũi bắt sợi). `.DAT`, `.bmp` giống hệt.
- Lần ba, luật nhịp giảm kim `narrow_fast` (24/12): phiếu của 7 mảnh trong 5 mẫu 7G thêm một mục Vàng đã ký (`sheet.warnings`, `sheet.sign`). `.DAT`, `.bmp` giống hệt; mẫu 12G không đổi.
- Lần bốn, AG-114 (24/12): phiếu thân trước của `garment_7g_edited` thêm mục Vàng “Mũi bắt sợi khác giường” (2 mũi mã 12 đặt tay trên kim mã 1, hàng 44, trước đây máy chủ bỏ sót). `.DAT`, `.bmp` giống hệt.
- Mục Vàng phải ký mới xuất được: phép thử hỏi `/api/export/check` rồi ký thay người dùng (tên "Mẫu chuẩn").
- Đổi `presets/machines.json` không phải lý do để sửa bộ này: mẫu đã lưu mang mật độ riêng.
