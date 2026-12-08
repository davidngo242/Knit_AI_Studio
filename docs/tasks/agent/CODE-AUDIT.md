# CODE-AUDIT Đối chiếu bảng mã trong code với tài liệu KnitPaint

- **Tài liệu chuẩn:** `docs/ky-thuat/02-bang-ma-va-option-line.md` (nhãn tin cậy ở `docs/ky-thuat/README.md`) và `docs/tham-khao/knitpaint/` nếu cần nguồn gốc.
- **Code cần soát (chỉ ĐỌC):** `frontend/src/lib/knit/stitch-codes.json`, `option-lines.json`, `backend/engine/commands.py`, `backend/engine/bmp_export.py`, `backend/engine/tech_sheet.py`, chỗ UI/AI nhắc tên mã.
- **Việc:** lập danh sách mọi chỗ code lệch tài liệu, tối thiểu kiểm các điểm đã biết: mã 6/7 (move, không phải transfer), 20/30, 80/90 (transfer), 101/102 (split), nghĩa cột Option Line R3, R6, R7, R11; thêm: mã nào code có mà tài liệu không có và ngược lại, nhãn tiếng Việt/Anh lệch nghĩa.
- **Cách ghi:** mỗi chỗ lệch một mục trong `docs/test-log/ISSUES.md` theo mẫu của `antigravity-test-log-prompt.md`: Loại "Tài liệu lệch code", mức độ, Vị trí `file:dòng` trong code và mục trong tài liệu, "Thực tế / Mong đợi" trích số liệu hai bên, Trạng thái "Mới". Gộp các mã cùng bản chất vào một mục. Tài liệu có nhãn [Nghi vấn]/[Giả định] thì mức "Nghi vấn".
- **KHÔNG làm:** không sửa code, JSON bảng mã, spec hay tài liệu `docs/ky-thuat/`; không tự quyết bên nào đúng (Claude quyết sau G0, thợ xưởng đối chiếu bản KnitPaint thật). Không dùng file khách.
- **Nhánh/PR:** `ag/code-audit-20261208`, PR "test: CODE-AUDIT lệch bảng mã", chỉ sửa `docs/test-log/ISSUES.md` (bảng tóm tắt + mục mới). Mã AG tiếp theo, không sửa mục cũ.
- **Tiêu chí đạt:** bảng tóm tắt cập nhật, mỗi điểm lệch đã biết có mục (hoặc ghi "không lệch" kèm bằng chứng), có số liệu hai phía.
