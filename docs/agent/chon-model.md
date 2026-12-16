# Chọn model và mức suy luận khi giao việc

Đọc khi giao việc cho luồng Claude, giao phiếu Antigravity hoặc chọn mức suy luận (David chốt 16/12/2026). Chat điều phối và luồng mặc định dùng Sonnet.

| Mức việc | Model | Ví dụ |
|---|---|---|
| Khó | Opus | lõi `backend/engine/`, ghi `.DAT`, kiểm máy; kỹ thuật dệt; dịch ngược `/rea`; rà kiến trúc hoặc quy tắc |
| Vừa/dễ | Sonnet | sửa issue nhỏ, tài liệu, cập nhật thông số máy, tra cứu, liệt kê, dựng lại tài liệu |
| Đồng bộ/republish Dash Knit | Haiku | `claude --model haiku "/dash-sync"` (công cụ giao luồng không chọn được Haiku, nên chạy bằng lệnh này) |

## Mức suy luận
- Việc khó hoặc mơ hồ: suy luận sâu. Việc nhỏ, rõ: suy luận nhanh.

## Giao Antigravity
- Phiếu ghi mục "Mức khó / model đề xuất" (Khó, Vừa hoặc Dễ, kèm model gợi ý và một câu lý do). David chọn model thật; phiếu không bắt buộc ghi model.
- Việc đụng lõi engine vẫn không giao Antigravity (xem `docs/agent/pr-va-antigravity.md`).

## Khi giao
- Ghi model đề xuất và lý do vào brief của luồng hoặc phiếu. Không rõ mức khó thì hỏi 1 lượt kèm đề xuất.
