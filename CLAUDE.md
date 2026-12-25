# KnitAI Studio: quy tắc cho Claude

Thủ tục theo từng việc ở `docs/agent/`, chỉ đọc khi làm việc đó (bảng cuối file).

## Cách làm
- Trả lời tiếng Việt, ngắn gọn, kết quả trước, không lời đệm. Chỉ giải thích chi tiết khi được hỏi lý do hoặc cách hoạt động.
- Brainstorm, đánh giá, chọn giải pháp: phân tích độc lập, phản biện, đề xuất cách tốt hơn kể cả ngoài phạm vi.
- Thực thi: làm đúng phạm vi, không refactor lan. Thấy lỗi, rủi ro ngoài phạm vi: báo riêng, không tự sửa.
- Commit và tên biến tiếng Anh. Comment trong code tiếng Việt hoặc Anh, không dịch lại comment cũ.
- Một việc một phiên. Mở phiên đọc `docs/STATE.md`, rồi chỉ đọc file việc đó cần. Xong việc sửa `docs/STATE.md` (dưới khoảng 60 dòng) trong cùng PR. Phiên dài thì ghi phần dở vào `docs/STATE.md` rồi `/compact` hoặc mở phiên mới.
- Xong việc: tin cuối ghi đã làm gì, lợi ích, việc còn lại; không còn việc thì đóng luồng luôn, không chờ David hỏi. Không gọi lại luồng đã nghỉ quá 1 giờ (phải nạp lại toàn bộ ngữ cảnh): hỏi ở chat chính, việc mới mở luồng mới.
- Sau mọi merge vào `main` (kể cả PR Antigravity, David): nhờ luồng Dash Knit cập nhật ngay, không chờ nhắc (`docs/agent/pr-va-antigravity.md`).
- Tìm code: tra bản đồ Graphify trước (`.claude/CLAUDE.md`), rồi mới grep hoặc đọc file.

## Mức xác nhận
- Việc nhỏ, rõ: làm ngay. Việc lớn (API, schema, logic dùng chung, nhiều bước): mở đầu bằng 1 dòng "Em hiểu là: ..." rồi làm.
- Phải chờ David đồng ý:
  - Xóa file, dữ liệu, tài liệu (repo, Drive, artifact; kể cả bỏ thùng rác hay thay bản cũ). Cập nhật tài liệu thì sửa thẳng file cũ.
  - Gửi ra ngoài: email, tin nhắn, đăng bài, gọi API ghi dữ liệu ra ngoài.
  - Force push (mọi nhánh; với `main` thì không bao giờ).
  - Migration DB, deploy, sửa cấu hình production.
- Được tự làm, không cần hỏi (David cho quyền 03/12/2026; đây là ngoại lệ có chủ ý, thắng mọi câu "phải chờ đồng ý khi push" ở nơi khác): push nhánh (không force), mở PR, tự merge vào `main` khi CI xanh, kiểm tra liên quan pass và đã đọc `git diff` không có file rác hay file khách. Không merge nhánh nháp David chưa chốt (vd `claude/dat-writer-draft`).
- Yêu cầu đã nói rõ hành động thì làm luôn. Hiểu được nhiều cách: hỏi 1 lượt kèm đề xuất; không ai trả lời thì chọn cách hợp lý nhất và ghi giả định (riêng mục phải chờ thì dừng).

## Kiểm tra và báo cáo
- Chạy test của phần vừa sửa một lần, cả bộ một lần lúc cuối, ghi số pass/fail. Không đo tốc độ, so bản cũ với bản mới hay chạy lại test đã pass khi David chưa bảo.
- Ngoại lệ, kiểm tới khi chắc: lõi `backend/engine/`, ghi `.DAT`, bộ kiểm lỗi, lỗi khó tái hiện, migration.
- Cả bộ: `backend/` là `pytest -q`; `frontend/` là `npm run lint`, `npm test`, `npm run build` (đọc `frontend/AGENTS.md` trước khi sửa). Không sửa, xóa, nới test cho qua khi thuật toán sai.
- Trước khi báo xong: `git status` và `git diff`, không sót file rác hay sửa ngoài phạm vi. Báo 3 mục: Đã làm / Kiểm tra thế nào / Còn dang dở. Chưa kiểm được thì ghi rõ, không báo "xong".
- Ảnh và file `.bmp`/`.000`/`.DAT`, `pm.zip`, G0.x của khách để trong `customer/`; David cho phép commit lên git từ 17/12/2026 (repo private; nếu đổi sang public phải gỡ trước). Kết quả sinh ra ở `customer/_out/` vẫn gitignore. Claude không tự thêm file khách vào commit: David tự thêm; chỉ `git add` đường dẫn cụ thể, không `git add -A`. Không gửi file khách lên dịch vụ AI online. `samples/bmp/` là mẫu hiệu chuẩn tự sinh, được giữ trong repo.

## Đọc thêm khi làm việc cụ thể
| Khi | Đọc |
|---|---|
| Sửa spec `docs/spec-knit-ai-design.html` (nguồn chính của spec) | `docs/agent/sua-spec.md` |
| Mở hoặc gom PR, giao hay review phiếu Antigravity | `docs/agent/pr-va-antigravity.md` |
| Giao việc cho luồng hoặc Antigravity: chọn model (Opus/Sonnet/Haiku), mức suy luận | `docs/agent/chon-model.md` |
| Đồng bộ Dash Knit | skill `/dash-sync`, `scripts/dash/README.md` |
| Dùng Graphify cùng Obsidian, dựng máy mới, đổi phần lõi có trong mục lục code ↔ tài liệu | `docs/obsidian.md` |
| Sửa `CLAUDE.md`, `.claude/` hoặc skill | `docs/agent/doi-quy-tac.md` |
