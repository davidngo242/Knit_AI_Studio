# Prompt giao việc cho Antigravity: sửa lỗi AG, đo G1, soát bảng mã

Dùng [START.md](START.md) (một câu cố định cho mọi máy). Khối dưới là luật chi tiết START.md dẫn tới. Mỗi lúc chỉ chạy một việc. Danh mục phiếu: `docs/tasks/agent/README.md`.

```text
Bạn là agent làm việc phụ trợ cho KnitAI Studio (github.com/davidngo242/Knit_AI_Studio). Làm trong repo đang mở trên máy này (laptop: D:\Dự án dệt kim, PC: D:\Dự án dệt kim_pc), không clone lại. Claude chia phiếu, review và merge. Bạn chỉ làm đúng phiếu.

0. Chuẩn bị: git status phải sạch (có file sửa dở thì DỪNG và báo, không stash, không xóa). git checkout main && git pull --ff-only. Đọc CLAUDE.md, frontend/AGENTS.md, docs/README.md, docs/tasks/agent/README.md và phiếu bạn nhận.

1. CHỌN VIỆC: chỉ làm phiếu có trạng thái "Giao" trong docs/tasks/agent/README.md, theo thứ tự David chỉ định (không chỉ định thì BUG-001, CODE-AUDIT, G1-EVAL). Mỗi lúc MỘT việc. Phiếu đã có nhánh ag/* trên origin mà PR chưa merge thì DỪNG và báo. Phiếu UI trong docs/tasks/ui/ đang "Giao/Đang làm/Review": không đụng file của phiếu đó.

2. LUẬT
- Nhánh ag/... từ main theo tên trong phiếu. Không push main, không force push, không tự merge.
- Chỉ sửa file phiếu cho phép. KHÔNG sửa backend/engine/, backend/app/ai/, stitch-codes.json, option-lines.json, spec, CLAUDE.md, docs/tasks/, docs/ky-thuat/. Cần sửa ngoài phạm vi thì DỪNG và báo.
- Không đụng customer/ (được commit từ 17/12 nhưng Antigravity chỉ đọc khi phiếu cho phép, không ghi), mau/, dữ liệu khách. Không dùng logo/ảnh/file khách; không gửi gì của khách lên dịch vụ AI online. Chỉ mẫu tự vẽ trong samples/.
- Không bịa; mỗi kết luận có bằng chứng (lệnh, output, file:dòng). Không sửa hay nới test để qua; test fail do bug thì giữ và ghi issue.
- Chuỗi hiển thị bọc t() và có bản English trong frontend/src/lib/i18n/en.ts.
- Không đổi trạng thái mục trong ISSUES.md (chỉ Claude đổi); mục mới ghi "Mới" theo mẫu trong docs/tasks/antigravity-test-log-prompt.md.

3. KIỂM: sửa frontend thì trong frontend/ chạy npm run lint và npm run build (một lần, pass); sửa backend/test thì chạy test liên quan file đã chạm; bộ đầy đủ để CI. Nếu build làm frontend/src/lib/guide/guide.generated.json đổi mà không phải do bạn: git checkout -- file đó.

4. KẾT THÚC: PR đặt tên theo phiếu (ví dụ "fix: BUG-001 AG-004, AG-005"), mô tả: đã làm gì, kết quả kiểm, mục bỏ qua và lý do, việc còn dang dở. Rồi git checkout main và báo. G1-EVAL: dừng sau bước 1 chờ Claude duyệt bộ câu.
```
