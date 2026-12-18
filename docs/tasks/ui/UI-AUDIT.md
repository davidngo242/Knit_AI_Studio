# UI-AUDIT Rà soát giao diện app Studio trước khi test

- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md` (không bịa, mỗi lỗi có ảnh chụp hoặc file:dòng; không chắc thì ghi "không kiểm được").
- **Vì sao:** David (17/12/2026) muốn biết giao diện cần cải tiến gì trước khi test với xưởng (buổi xưởng 19/12). Phiếu chỉ ghi lỗi và đề xuất, Claude chọn việc sửa sau.
- **Luật:** theo `docs/tasks/antigravity-ui-prompt.md` mục 2 đến 4 và `antigravity-test-log-prompt.md` mục 3 (mẫu ghi `ISSUES.md`). Phần chuẩn bị theo `START.md`. Đọc `frontend/AGENTS.md`.
- **Nguồn:** `frontend/src/`, spec mục về giao diện (`python scripts/spec_section.py <mục>`), phiếu UI-001 đến UI-008 (để không báo lại lỗi đã sửa), `docs/test-log/ISSUES.md` (trùng thì thêm "Gặp lại ngày ...").
- **Phạm vi (nhánh `ag/ui-audit`, 1 PR, chỉ file báo cáo, ảnh và `ISSUES.md`; không sửa code):**
  - Chạy app (`scripts\start.ps1`), đi luồng chính ở 1366x768 và 1920x1080, tiếng Việt và English: Menu, tạo mẫu, Studio (cả hai chế độ Cơ bản/Chuyên sâu), Thư viện, Xuất xưởng gồm màn ghi chữ bo cổ (UI-008).
  - Soát: tràn/cắt chữ, chữ dưới 11px, tương phản, trạng thái rỗng/đang tải/lỗi, nhãn chưa bọc `t()` hoặc thiếu trong `en.ts`, thứ tự thao tác khó hiểu cho người không thạo vẽ, thông báo lỗi khó hiểu, cảnh báo trước khi mất dữ liệu, độ rõ của bước dẫn tới xuất file.
  - Mỗi lỗi: một mục AG mới trong `ISSUES.md` (trạng thái "Mới", ảnh trong `docs/test-log/img/`), mức độ theo mẫu; ảnh hưởng tới buổi xưởng 19/12 thì ghi rõ.
  - Báo cáo `docs/test-log/ra-soat-ui-2026-12-17.md`: bảng mã AG | màn | mô tả | mức độ | ảnh/file:dòng, cuối file 3 đến 5 dòng tóm tắt (lỗi nào nên sửa trước buổi xưởng).
- **KHÔNG làm:** không sửa code, spec, `docs/tasks/`, `CLAUDE.md`; không đổi trạng thái mục AG cũ; không dùng ảnh hay file khách (chỉ mẫu tự vẽ trong `samples/`); không đụng `customer/`.
- **Tiêu chí đạt:** đủ các màn trong phạm vi ở cả hai cỡ màn và hai ngôn ngữ; mỗi lỗi có bằng chứng; PR ghi số lỗi theo mức độ và các mã AG mới; diff chỉ gồm báo cáo, ảnh và `ISSUES.md` (chỉ thêm).
- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
