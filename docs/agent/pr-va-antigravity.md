# PR, gom nhánh và phiếu Antigravity

Đọc khi mở hoặc gom PR, giao phiếu hay review PR của Antigravity. Quyền push/merge ở `CLAUDE.md`, mục Mức xác nhận.

## Gom nhánh và PR (David duyệt 08/12/2026, tiết kiệm phút CI)
- Repo tự xóa nhánh sau khi merge. CI bỏ qua PR chỉ sửa `docs/**` hoặc `*.md` và tự hủy lượt chạy cũ khi nhánh có push mới.
- Tài liệu (spec, phiếu, `ISSUES.md`) gom khoảng 1 PR mỗi ngày, không mở PR riêng cho từng sửa nhỏ.
- Antigravity gom 2–3 phiếu UI nhỏ vào 1 PR (tối đa 3), không gom phiếu dùng chung file với phiếu đang chờ merge. Khi chạy tay chỉ kiểm phần liên quan file đã sửa; bộ test đầy đủ để CI chạy.

## Phiếu Antigravity
- Antigravity nhận việc bằng câu cố định "Đọc docs/tasks/START.md, làm phiếu <MÃ>."; luật của nó ở `docs/tasks/START.md`.
- Phiếu phải chuẩn, có nguồn (file:dòng hoặc mục tài liệu), cấm thêu dệt. Việc đụng lõi `backend/engine/` không giao Antigravity, Claude tự làm.
- Review PR `ag/*`: kiểm hết mọi mục của phiếu, pass toàn bộ mới merge.
- Danh mục phiếu: `docs/tasks/agent/README.md`, `docs/tasks/ui/README.md`. Issue còn mở: `docs/test-log/ISSUES.md`; đã đóng: `docs/test-log/ISSUES-da-dong.md` (đóng mục nào thì chuyển cả dòng bảng và khối chi tiết sang đó trong cùng PR).

## Dash Knit sau merge và nút "Gửi lại Claude" (David 17/12)
- Sau mỗi merge vào `main`, nhờ luồng Dash Knit cập nhật (`sync_dash.py` + Haiku, xem `scripts/dash/README.md`). Nút Đồng bộ trên trang do chat Duet lo tới 9/1/2027.
- Trạng thái: PR đã merge = Hoàn thành; "Chờ duyệt" chỉ cho PR đang mở (luật `pm.json` ở `scripts/dash/README.md`).
- Nút "Gửi lại Claude": luồng Dash Knit nhắn coordinator 1 dòng (mã việc, phụ trách). Coordinator xử lý: Claude → mở luồng; Antigravity → viết phiếu `docs/tasks`, đặt trạng thái "Giao" rồi báo David; David → bỏ qua.
- Antigravity chỉ nhận phiếu ở trạng thái "Giao" (`docs/tasks/START.md`).

## Brief giao luồng
- Giao cả bài toán kèm cách chấm (test, số đo, ảnh đích), để luồng tự chọn cách làm. Đưa thẳng ảnh, bản vẽ, không tả lại bằng chữ.
- Văn phong: ngắn, kết quả trước, không lời đệm, không ngữ cảnh cảm xúc.
- Ghi: "tự chọn Graphify (cấu trúc, quan hệ code) hay grep (tìm chữ, `.md`/`.html`) tuỳ việc, không cần hỏi".
