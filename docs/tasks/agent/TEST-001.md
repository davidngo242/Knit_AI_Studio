# TEST-001 Rà issue trên main hiện tại: mục AG còn mở và lỗi mới

- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md` (không bịa, mỗi kết luận có nguồn file:dòng, lệnh hoặc output; không chắc thì ghi "không kiểm được" và lý do).
- **Vì sao:** David hỏi (14/12/2026, 17:01) "có issue gì không" và giao cho Antigravity. Cần một bảng trả lời ngắn: trên `main` hôm nay còn những lỗi nào, lỗi nào mới.
- **Luật:** theo `docs/tasks/antigravity-test-log-prompt.md` mục 1 (luật) và mục 3 (mẫu ghi `ISSUES.md`). Phần chuẩn bị và chọn nhánh theo `START.md`.
- **Thứ tự:** làm sau khi PR G1-EVAL Bước 2 đã merge; được làm trước BUG-004.
- **Phạm vi (nhánh `ag/test-001`, 1 PR, chỉ tài liệu và test):**
  - **Việc 1, mục AG còn mở:** tạo `docs/test-log/ra-soat-2026-12-14.md`, bảng mỗi mục một dòng cho mọi mục AG trong `docs/test-log/ISSUES.md` có trạng thái KHÁC "Đã sửa ..." (lúc giao: AG-011, 014, 015, 017, 018, 019, 020, 021, 022, 023, 037, 047, 048, 050, 057, 058, 060; đếm lại theo file trên `main` khi làm). Cột: mã AG | trạng thái đang ghi | kiểm trên `main` (đọc đúng file:dòng ở mục "Vị trí", chạy lại "Cách tái hiện" nếu làm được) | kết luận: `Còn nguyên`, `Sửa một phần` (nói phần còn thiếu), `Đã sửa` (ghi PR/commit), `Chờ xưởng`, `Cần David chọn` | nguồn.
  - **Việc 2, lỗi mới:** chạy `cd backend && pytest -q` và `cd frontend && npm run lint && npm test && npm run build`, ghi số pass/fail. Chạy app (`scripts\start.ps1`), đi luồng chính: tạo mẫu, kiểm lỗi mũi, xuất BMP 7G và 12G, ở 1366x768, cả tiếng Việt lẫn English. Lỗi mới ghi thành mục `AG-061` trở đi trong `ISSUES.md` theo mẫu mục 3, trạng thái "Mới"; trùng mục cũ thì chỉ thêm dòng "Gặp lại ngày ...".
  - **Cuối file rà soát:** 3–5 dòng tóm tắt cho David: bao nhiêu mục còn mở theo từng kết luận, các mã AG mới và mức độ, mục nào nặng nhất.
- **KHÔNG làm:** không sửa code app, spec, `CLAUDE.md`, `docs/tasks/`, `stitch-codes.json`, `option-lines.json`; không đổi trạng thái mục AG cũ (Claude đổi sau khi duyệt); không đụng `customer/`.
- **Tiêu chí đạt:** bảng Việc 1 đủ mọi mục còn mở, mỗi dòng có bằng chứng; mô tả PR ghi kết quả test, số mục theo từng kết luận và các mã AG mới; diff chỉ là file rà soát, `ISSUES.md` (chỉ thêm) và ảnh trong `docs/test-log/img/` nếu có.
