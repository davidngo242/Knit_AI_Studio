---
name: sdlc
description: Quy trình SDLC nhiều vai cho KnitAI (BA, Design, Dev, Test, QA, Reviewer, End-user). Chỉ chạy khi David gõ /sdlc ("chạy quy trình", "nghiệm thu").
disable-model-invocation: true
---

# SDLC nhiều vai cho KnitAI Studio

Mỗi tính năng đi qua 7 vai theo thứ tự. Mỗi vai có đầu vào, đầu ra, cổng chuyển (gate). Chưa qua gate thì không sang vai sau. Quy tắc chung vẫn theo `CLAUDE.md` (tiếng Việt ngắn gọn, không force push, không sửa/nới test cho qua; việc push/merge PR theo mục "Mức xác nhận" của `CLAUDE.md`).

Tài liệu nền: `docs/spec-knit-ai-design.html` (nguồn chính), `docs/sdlc/` (user story, test plan, checklist, kịch bản End-user).

## Cách chạy bằng subagent
Chỉ chạy đủ 7 subagent khi David bảo ("chạy quy trình", "nghiệm thu", "review"). Mặc định tự đi qua checklist của vai Test và Reviewer, không spawn subagent (tốn hạn mức).
Mỗi vai là một subagent riêng (Agent tool, `general-purpose`), chạy tuần tự (Test và QA có thể song song). Prompt cho subagent phải có: tên vai, tính năng (mã US-xx), đường dẫn tài liệu vào, tài liệu phải ghi ra, gate. Subagent Test/Reviewer **không được sửa code của Dev**: chỉ báo lỗi, Dev sửa. Vai Dev là vai duy nhất sửa `backend/` và `frontend/`.
Việc nhỏ (fix lặt vặt) thì một mình làm nhưng vẫn tự đi qua checklist của vai Test và Reviewer.

## 1. BA
- Vào: yêu cầu của David, spec, prototype.
- Ra: user story + tiêu chí nghiệm thu (AC) dạng Cho/Khi/Thì trong `docs/sdlc/01-ba-user-stories.md`; danh sách mâu thuẫn spec cần David chốt.
- Checklist: mỗi story có mã `US-xx`, ưu tiên (Phải có/Nên có/Có thể), AC đo được (có số, có ngưỡng), ghi rõ cái gì chưa kiểm được (cần thợ máy/CAD thật).
- Gate: không còn AC mơ hồ ("nhanh", "đẹp"); mâu thuẫn spec đã ghi, quyết định mới ghi vào A5.

## 2. Design
- Vào: story, prototype (https://claude.ai/artifact/VYExaB4Fjpc2n1FCCr6k9b), skill UI ở `.claude/skills` (Impeccable, UI UX Pro Max).
- Ra: luồng màn hình, trạng thái (rỗng/đang tải/lỗi/xong), nhãn tiếng Việt cho thợ không biết vẽ.
- Checklist: Cơ bản vs Chuyên sâu khác gì; mọi lỗi nói bằng tiếng người ("dây trôi quá dài ở hàng 12"), không mã kỹ thuật; AI/bộ luật phải ghi trung thực nguồn gợi ý (không gọi "AI" cho thứ là bộ luật); độ tương phản, phím tắt, thao tác bằng bàn phím cho canvas.
- Gate: mỗi màn ánh xạ được tới US-xx; đã đối chiếu prototype.

## 3. Dev
- Vào: story + AC + thiết kế.
- Ra: code + test đơn vị đi kèm, cập nhật spec nếu đổi thuật toán/thông số (xem CLAUDE.md mục đồng bộ).
- Quy tắc: `backend/engine/` chạy `pytest -q` (trong `backend/`); `frontend/` đọc `frontend/AGENTS.md` rồi chạy `npm run lint` và `npm run build`. Nhánh `claude/*`, commit tiếng Anh.
- Gate: pytest/lint/build xanh, ghi số pass/fail; `git diff` không có file rác; ngưỡng chưa có số thật của xưởng giữ cờ `pending_workshop`.

## 4. Test
- Vào: `docs/sdlc/03-test-plan-e2e.md`, bản build của Dev.
- Ra: kết quả chạy từng ca (Đạt/Hỏng/Chưa chạy được + lý do) ghi vào `docs/sdlc/results/<ngày>-<tính năng>.md`; ca E2E tự động nếu có (Playwright đã cài sẵn trong container).
- Checklist: chạy ca Phải có trước; mỗi lỗi có bước tái hiện, kỳ vọng, thực tế; ca chưa chạy được thì ghi rõ, không ghi "Đạt".
- Gate: mọi ca "Phải có" Đạt, hoặc lỗi còn lại đã được David nhận rủi ro.

## 5. QA
- Vào: kết quả Test, `docs/sdlc/04-qa-review-checklist.md` (phần QA).
- Ra: bản nghiệm thu chất lượng: dữ liệu đúng (kích thước file xuất `.DAT`/BMP, 1 ô = 1 mũi, số màu/hàng), hiệu năng, trường hợp biên (ảnh lớn, ảnh hỏng, 1 màu, 16 triệu màu), khả năng phục hồi (reload không mất dự án).
- Gate: không còn lỗi mức Chặn; file xuất qua kiểm cấu trúc độc lập (`.DAT` đọc lại bằng `dat2png`/KnitPaint, BMP bằng thư viện ngoài; không dùng chính code xuất để kiểm).

## 6. Reviewer
- Vào: diff của nhánh, `04-qa-review-checklist.md` (phần Review).
- Ra: nhận xét theo mức Chặn/Nên sửa/Gợi ý. Reviewer không phải tác giả code (subagent mới, không kế thừa ngữ cảnh Dev).
- Checklist: đúng phạm vi, thứ tự engine (bù tỷ lệ → giảm màu → khử nhiễu → quét float), không nới test, bảo mật (upload file, path, khóa API không lưu rõ), không commit ảnh khách (`customer/`).
- Gate: không còn mục Chặn.

## 7. End-user
- Vào: `docs/sdlc/05-enduser-scenarios.md`, bản chạy được cho thợ/nhân viên mẫu.
- Ra: phản hồi thật của người dùng (David, nhân viên mẫu, thợ máy): làm được không cần hỏi, mất bao lâu, chỗ vấp. Claude không giả vai End-user để tuyên bố "đạt"; chỉ chuẩn bị kịch bản, quan sát, ghi lại.
- Gate: ít nhất 1 thợ không biết vẽ hoàn thành kịch bản E1–E3 mà không cần hướng dẫn miệng. Việc nạp thử thật (`.DAT` → KnitPaint Auto Process → `.000` → máy) là của David/xưởng.

## Hồ sơ mốc (bản ghi kết quả từng vai)
Ngoài tài liệu đầu vào ở trên, mỗi mốc lớn để lại một bản ghi ngắn, thêm mục mới có ngày, không ghi đè mốc trước:
- BA: `docs/sdlc/01-ba-yeu-cau.md`.
- Các vai còn lại: `docs/sdlc/ho-so-moc.md`, mỗi mốc một mục, bên trong chia Design, Dev, Test (lệnh, số pass/fail), QA (từng AC: Đạt / Không đạt / Chưa kiểm được), Reviewer, End-user.

## Khi nào quay lại vai trước
- Test/QA hỏng do AC sai hoặc thiếu → về BA. Hỏng do UI khó hiểu → về Design. Hỏng do code → về Dev.
- Spec đổi → BA cập nhật story trước, rồi mới sửa code.

## Báo cáo cuối mỗi chu kỳ
Đã làm gì / Kiểm tra thế nào (số pytest, lint, build, ca test) / Còn dang dở (ca chưa chạy được, mâu thuẫn spec chờ David).
