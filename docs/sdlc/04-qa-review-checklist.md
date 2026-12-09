# Checklist QA và Reviewer

## A. QA (nghiệm thu chất lượng sản phẩm)
**Dữ liệu và đầu ra**
- [ ] BMP đọc lại độc lập: không nén, 1 pixel = 1 mũi, kích thước đúng, hướng dọc đúng, bảng màu 8-bit đúng số màu.
- [ ] Phiếu thông số khớp lưới (số kim × số hàng, số màu, mã màu) và khớp preset (7G khe ~3,63 mm, 12G ~2,12 mm).
- [ ] Mọi thông số "tạm" (`pending_workshop`) hiện rõ là tạm trên UI và phiếu.
- [ ] Gói xuất ghi rõ chưa nạp thử CAD nếu chưa có xác nhận.

**Hành vi**
- [ ] Không mất dữ liệu: reload, đóng tab, lỗi mạng, server khởi động lại.
- [ ] Trường hợp biên: ảnh rất nhỏ (< 10 px), rất lớn, 1 màu, nhiều màu gradient, ảnh trong suốt PNG, ảnh xoay EXIF, tên file tiếng Việt.
- [ ] Hủy giữa chừng (đóng hộp xuất, quay lại) không để lại trạng thái nửa vời.
- [ ] Lỗi server (500) được app báo bằng tiếng Việt, không lộ stack trace.
- [ ] Hiệu năng đạt số trong test plan, ghi số đo.
- [ ] Các nhóm tính năng sau 04/12 (tách vùng, tab Lệnh, bảng mã 0–255, song ngữ, lưu trữ local-first, Tính dáng, Wizard 2 tầng, kiểu mặt sau) đạt các ca ở mục "Nhóm tính năng sau 04/12" của `03-test-plan-e2e.md` (09/12).

**Tính dễ dùng**
- [ ] Thông báo lỗi nói việc cần làm tiếp theo.
- [ ] Màn hình 1366×768 không phải cuộn ngang (chỉ hỗ trợ máy tính, không kiểm điện thoại; spec A5 08/12).
- [ ] Màu trạng thái (xanh/vàng/đỏ) có kèm ký hiệu/chữ, không chỉ dựa màu.

**Quy trình**
- [ ] `pytest -q`, `npm run lint`, `npm run build` đều chạy và số kết quả được ghi.
- [ ] Spec đồng bộ (B4 có dòng mốc kèm ngày giờ và kết quả test; A5 có quyết định mới).

## B. Reviewer (xem diff)
Reviewer là subagent mới, không đọc lịch sử Dev. Mức: Chặn / Nên sửa / Gợi ý.

**Đúng phạm vi và quy ước**
- [ ] Diff chỉ chứa việc được giao; không refactor lan; không file rác (`git status`, `git diff`).
- [ ] Commit/comment/tên biến tiếng Anh; đọc `frontend/AGENTS.md` nếu sửa Next.js.
- [ ] Không commit ảnh khách, `.bmp/.000` của khách, dữ liệu thư viện, `.env`, khóa API.

**Đúng thuật toán**
- [ ] Thứ tự engine: bù tỷ lệ → giảm màu CIELAB → khử nhiễu → quét float. Không đảo.
- [ ] Ngưỡng lấy từ `presets/machines.json`, không hằng số rải rác; có cờ `pending_workshop`.
- [ ] Mỗi hàm engine có test có đáp án cố định; test không bị xóa, bỏ qua (`skip`), hay nới dung sai để qua.
- [ ] Tất định: không dùng ngẫu nhiên không seed trong engine/3 phương án.

**Bảo mật và an toàn**
- [ ] Upload: kiểm loại thật của file, giới hạn kích thước/kích thước ảnh (chống ảnh nén bom), không tin tên file (path traversal, ký tự lạ trong tên gói).
- [ ] Khóa API: không log, không trả về client đầy đủ, không ghi vào repo; mô-đun ngoài chỉ gửi dữ liệu sau khi người dùng đồng ý.
- [ ] CORS giới hạn; backend chỉ nghe localhost trừ khi David cấu hình.
- [ ] Không `eval`/shell từ dữ liệu người dùng; phụ thuộc mới được nêu lý do.

**Chất lượng frontend**
- [ ] Không phát sinh lỗi console; state canvas/undo không rò bộ nhớ (lưới lớn).
- [ ] Trạng thái rỗng/đang tải/lỗi có cho mọi màn.
- [ ] Văn bản tiếng Việt có dấu, nhất quán thuật ngữ với P2 trong spec.

**Trung thực về AI**
- [ ] Mọi chỗ hiện "AI" nêu đúng nguồn (Bộ luật / Ollama / Gemini / Claude). Không mô tả bộ luật như mô hình học.

## C. Khi nào chặn bản dùng thử
Có bất kỳ mục sau thì không giao xưởng: mất dữ liệu thư viện; BMP xuất sai kích thước/màu; lỗi Chặn không được báo ở hộp xuất; khóa API lộ; lỗi dev làm pytest đỏ.
