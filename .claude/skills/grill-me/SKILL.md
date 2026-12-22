---
name: grill-me
description: "Hỏi vặn David từng câu (tiếng Việt) cho rõ yêu cầu trước khi làm: mục tiêu, phạm vi, tiêu chí xong, ràng buộc, trường hợp biên, phần không được đụng. Chỉ chạy khi David gõ /grill-me."
argument-hint: "[yêu cầu hoặc ý tưởng cần làm rõ]"
disable-model-invocation: true
---

# /grill-me: làm rõ yêu cầu trước khi làm

Yêu cầu cần làm rõ: $ARGUMENTS (trống thì hỏi David đúng một câu: anh muốn làm gì).

## Luật
- Chỉ đọc. Không sửa file, không commit, push hay cài gói cho tới khi David duyệt bản chốt ở cuối.
- Mỗi lượt hỏi đúng **một** câu, kèm đáp án đề xuất và lý do 1 dòng. David trả "ok" là nhận đề xuất.
- Tự tra trước, không hỏi David điều repo trả lời được: `docs/STATE.md`, bản đồ Graphify (`graphify def/callers/outline`, hoặc `bash scripts/graphify/gfy.sh`; xem `.claude/CLAUDE.md`), spec theo mục (`python scripts/spec_section.py <mục>`), `docs/test-log/ISSUES.md`. Câu hỏi nêu luôn điều đã tra ("Spec A5 ghi ...; anh vẫn giữ?").
- Hỏi từ gốc xuống: quyết định nào phụ thuộc quyết định khác thì hỏi cái gốc trước.
- Phản biện khi yêu cầu mâu thuẫn spec hoặc quyết định cũ, hoặc khi có cách đơn giản hơn.
- Đủ rõ thì dừng, không hỏi cho đủ danh sách. Thường 3–8 câu.

## Cần chốt
1. Mục tiêu: xong thì David thấy hoặc làm được gì.
2. Phạm vi: file, module, màn hình đụng tới; phần **không được đụng**.
3. Tiêu chí xong: test phải pass (`pytest -q`, `npm run lint`, `npm run build`), kiểm tay gì, ví dụ đầu vào và đầu ra.
4. Ràng buộc: máy 7G–12G, định dạng `.DAT`, hạn, việc phải chờ đồng ý (`CLAUDE.md`).
5. Trường hợp biên và lỗi: dữ liệu rỗng, file hỏng, mẫu khách (chỉ trong `customer/`, Claude không tự thêm vào commit).
6. Tài liệu phải sửa: `docs/STATE.md`, spec (theo `docs/agent/sua-spec.md`).

## Kết thúc
Đưa bản chốt ngắn (tối đa 15 dòng): "Em hiểu là: ...", phạm vi, không đụng, tiêu chí xong, các bước, giả định còn lại. Hỏi "Anh duyệt để em làm?" rồi chờ. Chỉ bắt đầu sửa sau khi David duyệt.
