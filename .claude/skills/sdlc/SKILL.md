---
name: sdlc
description: Quy trình SDLC 7 vai cho KnitAI Studio (BA, Design, Dev, Test, QA, Reviewer, End-user). Dùng khi build hoặc nghiệm thu một tính năng/mốc lớn của repo này, để mỗi vai để lại sản phẩm kiểm chứng được trong docs/sdlc/.
---

# SDLC 7 vai cho KnitAI Studio

Mỗi mốc lớn đi qua 7 vai theo thứ tự. Mỗi vai ghi kết quả vào `docs/sdlc/` (một file mỗi vai, đánh số), không ghi đè bản của mốc trước mà thêm mục mới có ngày.

| # | Vai | Đầu vào | Việc phải làm | Đầu ra (file) | Điều kiện qua cửa |
|---|-----|---------|---------------|---------------|-------------------|
| 1 | BA | `docs/spec-knit-ai-design.html`, prototype `docs/ui-ux/mockup.html`, yêu cầu mới | Viết user story, phạm vi trong/ngoài, tiêu chí nghiệm thu (AC) đo được, giả định, câu hỏi mở | `01-ba-yeu-cau.md` | Mỗi AC kiểm được bằng thao tác hoặc test |
| 2 | Design | AC của BA, prototype | Chốt design token (màu, chữ, khoảng cách), bố cục từng màn, trạng thái (trống, lỗi, đang chạy), quy tắc hiển thị AI | `02-design.md` | Mọi màn có đủ trạng thái; tương phản đạt WCAG AA |
| 3 | Dev | AC, design | Code theo `CLAUDE.md` (engine Python có test, Next.js đọc `frontend/AGENTS.md` trước) | Mã nguồn + `03-dev.md` (kiến trúc, API, quyết định) | Build chạy được, không có TODO chặn luồng chính |
| 4 | Test | Mã nguồn, AC | Chạy `pytest -q` (backend), `npm run lint` và `npm run build` (frontend), test luồng E2E trên trình duyệt | `04-test.md` (lệnh, số pass/fail, bằng chứng) | 0 test fail; không nới test để qua |
| 5 | QA | Bản chạy được | Đối chiếu từng AC: Đạt / Không đạt / Chưa kiểm được, kèm bước tái hiện | `05-qa.md` | Không còn AC "Không đạt" mức chặn |
| 6 | Reviewer | Diff của mốc | Đọc diff: lỗi logic, bảo mật (upload, path, SQL), hiệu năng, quy ước repo | `06-review.md` | Lỗi mức cao đã sửa hoặc ghi rõ lý do để lại |
| 7 | End-user | Bản chạy được | Đóng vai nhân viên mẫu (không rành vẽ) và thợ máy: làm hết một mẫu từ ảnh tới gói xuất, ghi chỗ vướng | `07-end-user.md` | Làm xong luồng chính không cần hỏi người code |

## Quy tắc chung
- Số liệu máy còn tạm (cờ `pending_workshop`) phải hiện nhãn "chờ xưởng" ở UI và phiếu thông số.
- AI chỉ hiểu mô tả và tư vấn; lưới mũi và kiểm lỗi luôn do engine tất định làm. UI phải ghi rõ bước nào do AI, bước nào do engine.
- AI mặc định chạy miễn phí trên máy (bộ luật tiếng Việt). Model local qua Ollama là tùy chọn. Không dùng API trả phí khi chưa được David đồng ý.
- Xong mốc: cập nhật spec (B2, B4, P4; A5 nếu có quyết định mới) theo `CLAUDE.md`, commit local, chưa push khi chưa được cho phép.
