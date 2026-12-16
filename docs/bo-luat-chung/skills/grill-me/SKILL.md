---
name: grill-me
description: "Hỏi vặn người dùng từng câu (tiếng Việt) cho rõ yêu cầu trước khi làm: mục tiêu, phạm vi, tiêu chí xong, ràng buộc, trường hợp biên, phần không được đụng. Chỉ chạy khi người dùng gõ /grill-me."
argument-hint: "[yêu cầu hoặc ý tưởng cần làm rõ]"
disable-model-invocation: true
---

# /grill-me: làm rõ yêu cầu trước khi làm

Yêu cầu cần làm rõ: $ARGUMENTS (trống thì hỏi đúng một câu: anh muốn làm gì).

## Luật
- Chỉ đọc. Không sửa file, không commit, push hay cài gói cho tới khi người dùng duyệt bản chốt ở cuối.
- Mỗi lượt hỏi đúng **một** câu, kèm đáp án đề xuất và lý do 1 dòng. Người dùng trả "ok" là nhận đề xuất.
- Tự tra trước, không hỏi điều repo trả lời được: file trạng thái dự án, bản đồ Graphify (nếu có), tài liệu và test hiện có. Câu hỏi nêu luôn điều đã tra ("Tài liệu X ghi ...; anh vẫn giữ?").
- Hỏi từ gốc xuống: quyết định nào phụ thuộc quyết định khác thì hỏi cái gốc trước.
- Phản biện khi yêu cầu mâu thuẫn tài liệu hoặc quyết định cũ, hoặc khi có cách đơn giản hơn.
- Đủ rõ thì dừng, không hỏi cho đủ danh sách. Thường 3–8 câu.

## Cần chốt
1. Mục tiêu: xong thì người dùng thấy hoặc làm được gì.
2. Phạm vi: file, module, màn hình đụng tới; phần **không được đụng**.
3. Tiêu chí xong: lệnh test, lint, build phải pass, kiểm tay gì, ví dụ đầu vào và đầu ra.
4. Ràng buộc: hạn, phiên bản, định dạng, việc phải chờ đồng ý (theo `CLAUDE.md`).
5. Trường hợp biên và lỗi: dữ liệu rỗng, file hỏng, dữ liệu nhạy cảm.
6. Tài liệu phải sửa theo.

## Kết thúc
Đưa bản chốt ngắn (tối đa 15 dòng): "Em hiểu là: ...", phạm vi, không đụng, tiêu chí xong, các bước, giả định còn lại. Hỏi "Anh duyệt để em làm?" rồi chờ. Chỉ bắt đầu sửa sau khi được duyệt.
