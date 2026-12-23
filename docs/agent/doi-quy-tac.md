# Đổi quy tắc cho Claude (`CLAUDE.md`, `.claude/`, skill)

Đọc khi sửa quy tắc, hook hoặc skill.

## Nguyên tắc
- `CLAUDE.md` chỉ giữ lõi luôn cần (dưới khoảng 4 KB): cách làm, mức xác nhận, kiểm tra, file khách. Thủ tục chỉ cần cho một loại việc thì để ở `docs/agent/` và thêm một dòng vào bảng "Đọc thêm" cuối `CLAUDE.md`.
- Luật cấm và mức xác nhận luôn ở `CLAUDE.md`, không chuyển sang tài liệu tra theo nhu cầu: Claude phải luôn nhìn thấy chúng.
- Mỗi quy tắc ghi một chỗ. Trước khi thêm, tìm xem đã có ở `CLAUDE.md`, `.claude/CLAUDE.md`, skill, `docs/agent/` chưa; có rồi thì sửa chỗ đó.
- Không để hai chỗ nói ngược nhau (vd hook nhắc một lệnh mà `.claude/CLAUDE.md` bảo tránh). Đổi một chỗ thì soát chỗ kia.
- Skill dài (trên vài KB) hoặc chỉ dùng khi David gọi: đặt `disable-model-invocation: true` để Claude không tự nạp. Skill tự kích hoạt thì mô tả phải hẹp.
- Ra model mới: chạy `/doctor prompt-audit` trong terminal (Claude Code từ 2.1.283), bỏ câu ép kiểu "suy nghĩ kỹ", "bắt buộc kiểm từng bước". Skill lấy từ ngoài (`graphify`, `impeccable`, `ui-ux-pro-max`) giữ nguyên bản gốc.
- Hook không in lời nhắc lặp lại vào mỗi lượt công cụ.

## Kiểm trước khi merge
- Ghi trong mô tả PR: đổi gì, vì sao, nạp sẵn mỗi phiên tăng hay giảm bao nhiêu byte.
- Chỉ khi bỏ, chuyển hoặc đổi nghĩa quy tắc trong lõi: chạy thử một lượt 2–3 câu hỏi của việc cũ trên bản trước và bản sau (vd "sửa mục B2 spec theo quy ước gì?", "sửa engine xong phải kiểm gì?", "hàm nào ghi `.DAT`, ai gọi?"), bằng `claude -p --model haiku --output-format json` hoặc subagent Haiku nếu máy không đăng nhập Claude Code. So đúng sai, số lượt công cụ, token; ghi bảng vào PR. Bản sau trả lời sai câu nào thì sửa trước khi merge.
- Phiên thật đầu tiên sau khi merge: nếu Claude bỏ sót quy tắc đã chuyển ra `docs/agent/`, ghi vào `docs/STATE.md` và đưa lại vào lõi.
