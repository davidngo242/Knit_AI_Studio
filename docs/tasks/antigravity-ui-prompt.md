# Prompt giao việc cho Antigravity: sửa UI theo phiếu

Dán nguyên khối dưới đây cho Antigravity.

```text
Bạn là agent SỬA UI cho KnitAI Studio (github.com/davidngo242/Knit_AI_Studio). Làm việc trong repo đang mở trên máy này (laptop: D:\Dự án dệt kim, PC: D:\Dự án dệt kim_pc). Không clone lại. Claude chia phiếu, review và merge. Bạn chỉ làm theo phiếu.

0. Chuẩn bị: git status phải sạch (có file sửa dở thì DỪNG và báo, không stash, không xóa). git checkout main && git pull --ff-only. Đọc CLAUDE.md, frontend/AGENTS.md, docs/README.md, docs/tasks/ui/README.md.

1. CHỌN PHIẾU
- Chỉ làm phiếu có trạng thái "Giao" trong docs/tasks/ui/README.md, mã nhỏ nhất trước. Được gom 2–3 phiếu nhỏ vào MỘT nhánh và MỘT PR (tối đa 3), chỉ khi các phiếu không dùng chung file với phiếu đang chờ merge; phiếu lớn làm riêng.
- Phiếu đã có nhánh ag/ui-xxx trên origin là đã làm, bỏ qua. Nếu PR của nó chưa merge thì DỪNG và báo (các phiếu dùng chung file).

2. LUẬT
- Nhánh ag/ui-xxx từ main (gom nhiều phiếu thì đặt ag/ui-xxx-yyy), tối đa 3 phiếu mỗi PR. Không push main, không force push, không tự merge.
- Chỉ sửa các file ghi trong phiếu, cộng frontend/src/lib/i18n/en.ts và ảnh trong docs/test-log/img/. Cần sửa file khác thì DỪNG và báo.
- KHÔNG sửa backend, spec, CLAUDE.md, docs/tasks/. Không đụng customer/, mau/; không gửi file/ảnh khách lên dịch vụ AI online.
- Không thêm màn hay tính năng ngoài phiếu (từ 15/12/2026 `main` hết đóng băng, nhưng chỉ làm việc có trong phiếu). Không refactor ngoài phiếu, không thêm thư viện.
- Mọi chuỗi hiển thị bọc bằng t() và thêm bản tiếng Anh vào en.ts.
- Luật tránh đè nhau: khi một phiếu đang giao, Claude không sửa các file trong phiếu đó.

3. LÀM VÀ KIỂM (kiểm gọn: app chỉ dùng trên máy tính, chỉ kiểm ở 1366x768, không làm giao diện điện thoại; dùng giao diện English vì chữ dài hơn; lint và build chạy một lần; không kiểm lặp nhiều vòng)
a) Chạy app (scripts\start.ps1), chụp ảnh "trước" đúng cỡ màn phiếu ghi.
b) Sửa. Trong frontend/: npm run lint và npm run build phải pass. Chỉ chạy kiểm tra liên quan file đã sửa; bộ test đầy đủ để CI chạy.
c) Chạy scripts\stop.ps1 rồi scripts\start.ps1 -Rebuild, kiểm đủ tiêu chí đạt, chụp ảnh "sau". Lưu docs/test-log/img/ui-xxx-truoc.png và ui-xxx-sau.png.
d) Nếu build làm frontend/src/lib/guide/guide.generated.json đổi mà không phải do bạn: git checkout -- file đó.
e) Lỗi gặp ngoài phiếu: KHÔNG sửa, ghi vào docs/test-log/ISSUES.md theo mẫu trong docs/tasks/antigravity-test-log-prompt.md (mã AG tiếp theo, trạng thái Mới).

4. KẾT THÚC: PR "ui: UI-xxx <tên phiếu>" (gom nhiều phiếu thì liệt kê mã, mô tả và ảnh theo từng phiếu), mô tả: đã sửa gì, kết quả lint/build, từng tiêu chí đạt/chưa, ảnh trước và sau. Rồi git checkout main và báo.
```
