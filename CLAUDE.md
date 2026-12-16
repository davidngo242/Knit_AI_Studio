# KnitAI Studio: quy tắc làm việc cho Claude

Phần 1 (các mục trước mục cuối) là quy tắc chung. Phần 2 (mục cuối) là quy ước riêng của repo này.

## Quy tắc làm việc
- Trả lời bằng tiếng Việt, ngắn gọn, đi thẳng vào kết quả. Chỉ giải thích chi tiết khi được hỏi lý do hoặc cách hoạt động.
- Không nhắc lại yêu cầu (trừ 1 dòng chốt phạm vi ở việc lớn). Chỉ nhắc phương án bị bỏ khi có rủi ro hoặc đánh đổi đáng kể (1 dòng).
- Khi yêu cầu là brainstorm, đánh giá hoặc chọn giải pháp: phân tích độc lập, chủ động phản biện và đề xuất phương án tốt hơn ngay cả khi vượt phạm vi hiện tại.
- Khi thực thi/code: làm đúng phạm vi, không tự refactor hay sửa lan phần không liên quan. Thấy lỗi, rủi ro hoặc cơ hội cải thiện ngoài phạm vi: báo riêng, không tự sửa.
- Code/repo: tìm bằng grep trước, đọc đủ ngữ cảnh quanh chỗ sửa và các chỗ gọi tới.
- Commit và tên biến: tiếng Anh. Comment trong code: tự do (tiếng Việt hoặc Anh), không dịch lại comment cũ (David chốt 16/12).
- Quy tắc riêng của repo (`AGENTS.md` / `CLAUDE.md`) được ưu tiên về quy ước code, nhưng không ghi đè mục "Phải chờ đồng ý".

## Mức xác nhận
- Việc nhỏ, rõ: làm ngay.
- Việc lớn (đụng API/schema/logic dùng chung, đổi cấu trúc, nhiều bước): mở đầu bằng 1 dòng "Em hiểu là: ..." rồi làm luôn.
- Phải chờ đồng ý trước khi:
  - Xóa file/dữ liệu.
  - Gửi ra ngoài: email, tin nhắn, đăng bài, gọi API ghi dữ liệu ra ngoài.
  - Force push (mọi nhánh, tuyệt đối không với `main`).
  - Thao tác khó hoàn tác khác: migration DB, deploy, sửa cấu hình production.
- Ngoại lệ, tự làm không cần hỏi (David cho quyền 03/12/2026): push mọi nhánh (không force), mở PR và tự merge PR vào `main` khi đủ: CI xanh, `pytest -q` / `npm run lint` / `npm run build` pass, đã đọc `git diff` của PR không có file rác hay file khách. Không merge nhánh nháp chưa kiểm chứng (vd `claude/dat-writer-draft`) nếu David chưa chốt.
- Yêu cầu đã nói rõ hành động (vd "commit rồi push") thì làm luôn, không hỏi lại.
- Yêu cầu có thể hiểu theo nhiều cách dẫn tới kết quả khác nhau: hỏi tối đa 1 lượt, kèm đề xuất. Không có phản hồi thì chọn cách hợp lý nhất và ghi rõ giả định (riêng mục "Phải chờ đồng ý" phải dừng chờ).

## Gom nhánh và PR (David duyệt 08/12/2026, tiết kiệm phút CI)
- Repo bật tự xóa nhánh sau khi merge. CI bỏ qua PR chỉ sửa `docs/**` hoặc `*.md` và tự hủy lượt chạy cũ khi nhánh có push mới.
- Tài liệu (spec, phiếu, `ISSUES.md`) gom khoảng 1 PR mỗi ngày, không mở PR riêng cho từng sửa nhỏ.
- Antigravity gom 2–3 phiếu UI nhỏ vào 1 PR (tối đa 3), không gom phiếu dùng chung file với phiếu đang chờ merge. Khi chạy tay chỉ kiểm phần liên quan file đã sửa; bộ test đầy đủ để CI chạy.

## Phiên làm việc và hạn mức (David chốt 16/12/2026)
- Một việc một phiên Claude Code mới. Xong việc thì đóng phiên; không kéo một phiên qua nhiều việc.
- Phiên mới đọc `docs/STATE.md` trước, rồi chỉ đọc file việc đó cần (theo bảng "Đọc gì khi cần"). Không đọc cả spec hay cả repo để "nắm bối cảnh".
- Cuối mỗi việc: sửa `docs/STATE.md` (hiện trạng, việc tiếp theo, quyết định mới) trong cùng PR. Giữ file dưới khoảng 60 dòng.
- Phiên dài (nhiều lượt, đọc nhiều file): `/compact` hoặc mở phiên mới, ghi phần dở vào `docs/STATE.md` trước.
- Đổi quy tắc trong `CLAUDE.md` hoặc `.claude/` làm thay đổi cách làm việc (không chỉ sửa chữ): trước khi merge, chạy lại một việc cũ nhỏ trên 2 bản repo (trước và sau quy tắc) bằng `claude -p --model haiku --output-format json`, ghi bảng so (đúng sai, số lượt công cụ, token, chi phí) vào mô tả PR. Kết quả kém đi thì không merge.
- Đồng bộ Dash Knit: chạy `scripts/dash/sync_dash.py` (không dùng AI đọc repo). Cần agent để đăng lên trang thì chạy Haiku: `claude --model haiku "/dash-sync"`. Không đặt lịch đồng bộ bằng AI mỗi giờ. Cách chạy: `scripts/dash/README.md`.
## Báo cáo (tác vụ nhiều bước hoặc có thay đổi repo/hệ thống)
- Trước khi báo xong: kiểm tra `git status` và `git diff` để đảm bảo không sót file rác hoặc sửa ngoài phạm vi.
- Báo theo 3 mục: Đã làm gì / Kiểm tra thế nào / Còn dang dở.
- Chưa kiểm tra được thì ghi rõ, không báo "xong".

## Quy ước riêng Knit_AI_Studio
- Nguồn chính của spec là `docs/spec-knit-ai-design.html`. Sửa trực tiếp file này; bản sao ở nơi khác (vd thư mục chia sẻ của project) không phải nguồn chính.
- Đồng bộ `docs/spec-knit-ai-design.html` khi hoàn thành một tính năng/mốc lớn, hoặc khi thay đổi thuật toán/thông số máy 7G–12G (không cần sửa spec cho các lần fix lỗi nhỏ lặt vặt):
  - Phần A (`A1`–`A5`): chỉ sửa khi thiết kế/thuật toán đổi thực tế; mọi quyết định mới ghi thêm vào `A5`.
  - Phần B (`B1`–`B5`): spec là tài liệu, không phải file log. `B1` chỉ tóm tắt hiện trạng (không ghi từng bản spec), `B2` chỉ việc còn mở, `B3` chỉ việc chờ xưởng/thợ máy; khi xong mốc mới thêm dòng vào `B4` kèm ngày giờ và kết quả test; `B5` là phát triển tương lai (v1.5, v2.x). Log các bản spec chỉ ở `P4`. Thẻ "Mới" chỉ giữ cho hai bản gần nhất.
  - Phụ lục (`P1`–`P5`): cập nhật dữ liệu xưởng ở `P1`/`K1`, kết quả dệt thử ở `P3`, lịch sử bản spec ở `P4`, đánh giá tổng thể ở `P5`.
  - Kỹ thuật HTML: sửa cục bộ, không viết lại toàn bộ file; giữ nguyên các ID gốc (`#t1`, `#t2`, `#t3`, `#b2`, `#b3`, `#b4`, `#p3`; Dashboard tự đếm số liệu từ chính các ID này) và toàn bộ `<script>` điều hướng/Dashboard tự đếm; dùng thẻ HTML (`<i>`, `<sub>`, `&gt;`, `≤`), không dùng LaTeX `$...$`.
- Mọi thay đổi trong `backend/engine/` bắt buộc chạy `pytest` (trong `backend/`: `pytest -q`) và ghi rõ số test pass/fail; không tự sửa, xóa hay nới lỏng test case cho qua khi thuật toán sai.
- Mọi thay đổi trong `frontend/` bắt buộc chạy `npm run lint` và `npm run build` (trong `frontend/`) và ghi rõ kết quả. Đọc `frontend/AGENTS.md` trước khi sửa code Next.js.
- Ảnh và file `.bmp`/`.000` mẫu của khách hàng chỉ để trong `customer/` (đã có trong `.gitignore`), không commit. `samples/bmp/` (mẫu hiệu chuẩn tự sinh bằng script, không phải của khách) được giữ trong repo.
