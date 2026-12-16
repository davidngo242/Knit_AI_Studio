# PR, gom nhánh và phiếu Antigravity

Đọc khi mở hoặc gom PR, giao phiếu hay review PR của Antigravity. Quyền push/merge ở `CLAUDE.md`, mục Mức xác nhận.

## Gom nhánh và PR (David duyệt 08/12/2026, tiết kiệm phút CI)
- Repo tự xóa nhánh sau khi merge. CI bỏ qua PR chỉ sửa `docs/**` hoặc `*.md` và tự hủy lượt chạy cũ khi nhánh có push mới.
- Tài liệu (spec, phiếu, `ISSUES.md`) gom khoảng 1 PR mỗi ngày, không mở PR riêng cho từng sửa nhỏ.
- Antigravity gom 2–3 phiếu UI nhỏ vào 1 PR (tối đa 3), không gom phiếu dùng chung file với phiếu đang chờ merge. Khi chạy tay chỉ kiểm phần liên quan file đã sửa; bộ test đầy đủ để CI chạy.

## Phiếu Antigravity
- Antigravity nhận việc bằng câu cố định "Đọc docs/tasks/START.md, làm phiếu <MÃ>."; luật của nó ở `docs/tasks/START.md`.
- Phiếu phải chuẩn, có nguồn (file:dòng hoặc mục tài liệu), cấm thêu dệt. Việc đụng lõi `backend/engine/` không giao Antigravity, Claude tự làm.
- Phiếu ghi mục "Mức khó / model đề xuất" (chi tiết: `docs/agent/chon-model.md`).
- Review PR `ag/*`: kiểm hết mọi mục của phiếu, pass toàn bộ mới merge.
- Danh mục phiếu: `docs/tasks/agent/README.md`, `docs/tasks/ui/README.md`. Issue: `docs/test-log/ISSUES.md`.
