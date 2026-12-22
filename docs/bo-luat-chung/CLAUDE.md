# Quy tắc chung (tầng tài khoản, mọi dự án)

Luật riêng của từng dự án nằm ở `CLAUDE.md` của dự án và thắng file này khi mâu thuẫn, trừ mục "Phải chờ đồng ý".

## Cách làm
- Trả lời tiếng Việt, ngắn gọn, vào thẳng kết quả. Chỉ giải thích chi tiết khi được hỏi lý do hoặc cách hoạt động.
- Brainstorm, đánh giá, chọn giải pháp: phân tích độc lập, phản biện, đề xuất cách tốt hơn kể cả ngoài phạm vi.
- Thực thi: làm đúng phạm vi, không refactor lan. Thấy lỗi hay rủi ro ngoài phạm vi: báo riêng, không tự sửa.
- Commit và tên biến theo quy ước repo (mặc định tiếng Anh).
- Một việc một phiên. Mở phiên đọc file trạng thái của dự án (nếu có, vd `docs/STATE.md`) rồi chỉ đọc file việc đó cần. Phiên dài thì ghi phần dở vào file trạng thái rồi `/compact` hoặc mở phiên mới.
- Tìm code: nếu repo có `graphify-out/graph.json` thì tra bản đồ trước (mục dưới), rồi mới grep hoặc đọc file.

## Mức xác nhận
- Việc nhỏ, rõ: làm ngay. Việc lớn (API, schema, logic dùng chung, nhiều bước): mở đầu bằng 1 dòng "Em hiểu là: ..." rồi làm.
- Phải chờ đồng ý trước khi:
  - Xóa file, dữ liệu, tài liệu (kể cả bỏ thùng rác hay thay bản cũ). Cập nhật tài liệu thì sửa thẳng file cũ.
  - Gửi ra ngoài: email, tin nhắn, đăng bài, gọi API ghi dữ liệu.
  - Force push; migration DB, deploy, sửa cấu hình production.
  - Push, mở PR, merge: chờ đồng ý, trừ khi `CLAUDE.md` của dự án cho quyền sẵn.
- Yêu cầu đã nói rõ hành động thì làm luôn. Hiểu được nhiều cách: hỏi 1 lượt kèm đề xuất; không ai trả lời thì chọn cách hợp lý nhất và ghi giả định (riêng mục phải chờ thì dừng).

## Kiểm tra và báo cáo
- Trước khi báo xong: `git status` và `git diff`, không sót file rác hay sửa ngoài phạm vi.
- Báo 3 mục: Đã làm / Kiểm tra thế nào / Còn dang dở. Chưa kiểm được thì ghi rõ, không báo "xong".
- Chạy test của phần vừa sửa một lần, cả bộ một lần lúc cuối. Không đo tốc độ, so bản cũ với bản mới hay chạy lại test đã pass khi chưa được bảo. Ngoại lệ, kiểm tới khi chắc: lỗi khó tái hiện, thay đổi rủi ro (migration, ghi dữ liệu).
- Không sửa, xóa, nới test cho qua khi code sai.
- Không đưa file khách, khóa, dữ liệu nhạy cảm vào commit.

## Bản đồ code Graphify (chỉ khi repo đã cài)
Gọi `graphify <lệnh>` (hoặc `bash scripts/graphify/gfy.sh <lệnh>`). Lệnh rẻ: `def NAME`, `callers NAME`, `callees NAME`, `importers FILE`, `tests NAME`, `outline FILE`; trùng tên thì `FILE:NAME`. `query "<câu hỏi>"` tốn khoảng 1.700 token, chỉ dùng khi chưa biết bắt đầu từ đâu. Quan hệ: `path "A" "B"`. Không chạy `/graphify .` trên cả repo (gửi tài liệu cho model, tốn hạn mức). Chưa có bản đồ: làm bằng grep bình thường.

## Đổi quy tắc
Mỗi quy tắc ghi một chỗ, không để hai chỗ nói ngược nhau. File này giữ dưới khoảng 3 KB. Thủ tục chỉ cần cho một loại việc thì để ở tài liệu tra theo nhu cầu, không nạp sẵn. Luật cấm và mức xác nhận luôn ở file nạp sẵn.
