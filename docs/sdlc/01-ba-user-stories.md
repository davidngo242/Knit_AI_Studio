# BA: user story và tiêu chí nghiệm thu (bản dùng thử nội bộ 04/12)

> **Ghi chú 09/12/2026:** đây là hồ sơ mốc dùng thử 04/12. Phạm vi và trạng thái hiện hành theo spec (`docs/spec-knit-ai-design.html`) và `docs/ky-thuat/04-dac-ta-phan-mem.md`. Các chỗ dưới đây đã sửa cho khớp app trên `main` ngày 09/12 được ghi "(09/12)".

Ưu tiên: **P** = Phải có, **N** = Nên có, **C** = Có thể. Máy: 7G và 12G (preset trong `presets/machines.json`). Ngưỡng còn `pending_workshop` được ghi rõ. Dạng AC: Cho (bối cảnh) / Khi / Thì.
Yêu cầu spec liên quan: IN1–IN6, K1–K9, EX1–EX6.

## US-01 Thư viện mẫu (P) — EX6, IN3
Là nhân viên mẫu, tôi muốn xem, tìm và mở lại các mẫu đã làm để biến tấu cho đơn sau.
- AC1: Cho thư viện trống, Khi mở app, Thì hiện trạng thái rỗng có nút "Tạo mẫu mới" (không trang trắng).
- AC2: Khi lưu một dự án, Thì dự án có tên, cỡ kim, ngày, ảnh nhỏ, thẻ; đóng và mở lại trình duyệt vẫn còn.
- AC3: Tìm theo tên hoặc thẻ (Bo cổ, Jacquard…) ra đúng kết quả; tìm không có kết quả hiện thông báo rõ.
- AC4: Mở mẫu cũ rồi "Biến tấu" tạo dự án mới, mẫu gốc không bị đổi.
- AC5: Xóa mẫu phải hỏi xác nhận.

## US-02 Tạo mới từ ảnh (P) — IN1, IN2, K2
- AC1: Tải PNG/JPG/WEBP/BMP ≤ 15 MB thành công (09/12, theo `WizardView.tsx` `MAX_MB = 15`); định dạng khác hoặc file hỏng hiện lỗi tiếng Việt, không treo.
- AC2: Chọn cỡ kim (7G/12G) và khổ (số kim × số hàng) hoặc khung sẵn; lưới sinh ra có đúng kích thước đó.
- AC3: Ô lưới hiển thị đúng tỷ lệ ngang/dọc của cỡ kim (không vuông cứng).
- AC4: Ảnh dưới 5 s cho lưới tới 300×300 mũi trên máy dev (đo, ghi số thực).
- AC5 (N): kéo 4 góc căn phẳng phối cảnh. AC6 (C): tách nền 1 nút.

## US-03 Tạo mới từ kho mẫu (P) — IN3
- AC1: Chọn mẫu trong thư viện, mở thẳng vào bước 3 phương án với mẫu đó làm gốc.
- AC2: Mẫu gốc không đổi sau khi biến tấu.

## US-04 Tạo mới từ mô tả (N) — IN4
- AC1: Không có kết nối Image AI: ô mô tả vẫn dùng được, bộ luật tích hợp dựng hoa văn từ mô tả (offline), không bịa ảnh. (09/12)
- AC2: Có kết nối Image AI (khe riêng: ComfyUI trên máy, Recraft, Gemini tạo ảnh; không dùng Ollama/Claude cho ảnh): sinh được ảnh nền, đi tiếp như US-02. Module đám mây chỉ nhận mô tả và bảng màu, có hộp xác nhận trước khi gửi. (09/12)
- AC3 (N): thử lỗi mạng/hết hạn mức hiện thông báo và quay về nhập tay.

## US-05 Ba phương án (P) — IN3, K3–K6
Giải quyết mâu thuẫn số 3 trong README: ba phương án là biến thể tất định.
- AC1: Từ một đầu vào, hiện đúng 3 phương án khác nhau rõ (khác bảng màu hoặc số màu hoặc độ sạch), có nhãn ngắn mô tả ("ít màu, chữ rõ", "giữ nhiều chi tiết"…).
- AC2: Mỗi phương án có số màu, số lỗi float, số hàng vượt giới hạn màu/hàng; không phương án nào vi phạm giới hạn cứng nếu có phương án hợp lệ.
- AC3: Chọn một phương án mở Studio với đúng lưới đó.
- AC4: Cùng đầu vào và cùng tham số ra cùng kết quả (tất định, test được).

## US-06 Studio chế độ Cơ bản (P) — EX1, EX2, EX3
- AC1: Canvas có bút, tô vùng, tẩy, gõ chữ pixel, phóng to nhìn rõ từng mũi; Undo/Redo ≥ 30 bước. (09/12: Studio hiện chưa có tẩy và gõ chữ pixel; gõ chữ chỉ có ở Tạo mới "Từ mô tả".)
- AC2: Thanh trượt Số màu / Độ sạch / Ngưỡng float cập nhật lưới trong < 1 s (lưới ≤ 200×200).
- AC3: Chuyển "Lưới màu" ↔ "Vân sợi len" không mất dữ liệu.
- AC4: Chế độ Cơ bản không hiện thao tác từng mũi nâng cao; AI/bộ luật tự kiểm khi người dùng dừng sửa.
- AC5: Danh sách cấu hình hiển thị bằng tiếng dễ hiểu, không ký hiệu toán.

## US-07 Studio chế độ Chuyên sâu (N) — EX1
- AC1: Sửa từng mũi, chọn màu sợi từ bảng, hiện tọa độ (cột, hàng) con trỏ.
- AC2: Chuyển Cơ bản ↔ Chuyên sâu giữ nguyên lưới và lịch sử Undo.
- AC3: Vẫn có tư vấn/kiểm lỗi như Cơ bản.

## US-08 Kiểm lỗi kiểu Locate (P) — K6, K8
- AC1: Quét float: mọi đoạn cùng màu trong hàng có khoảng trôi mặt sau > Lmax của preset được đánh dấu; không đánh dấu đoạn ≤ Lmax (test với lưới cho biết đáp án đúng).
- AC2: Danh sách lỗi liệt kê vị trí (hàng, cột) và nói bằng tiếng người; bấm vào nhảy tới ô trên canvas.
- AC3: Vượt số màu/hàng giới hạn cứng báo mức Chặn (●), float báo Cảnh báo (▲), ngưỡng chưa đo báo "chưa xác nhận" (○); gói chỉ "Sẵn sàng" (◆) khi không còn Chặn.
- AC4: Sau khi sửa tay, kiểm lại cho kết quả mới trong < 1 s.
- AC5: Ngưỡng mang cờ `pending_workshop` được hiển thị trên UI là "tạm, chờ xưởng".

## US-09 Cài đặt: Kết nối AI plugin (P) — quyết định AI 03/12
- AC1: Mặc định dùng "Bộ luật tích hợp", không cần khóa, không gọi mạng.
- AC2: Danh sách module: Bộ luật tích hợp, Ollama (local), Gemini (free tier), Claude API (tùy chọn); mỗi module có nút Kết nối, Kiểm tra, Ngắt.
- AC3: Kết nối lỗi (sai khóa, không có Ollama) hiện lý do rõ, app vẫn dùng bình thường bằng bộ luật.
- AC4: Khóa API không hiển thị lại đầy đủ sau khi lưu, không nằm trong git, không ghi vào log.
- AC5: Không module nào gửi ảnh khách ra ngoài; tạo ảnh bằng module đám mây chỉ gửi mô tả và bảng màu, có hộp xác nhận mỗi lần. (09/12)
- AC6 (Test): Ollama/Gemini/Claude kiểm bằng giả lập (mock) trong CI; kết nối thật là việc David chạy tay.

## US-10 Xuất gói BMP + phiếu thông số (P) — EX4, EX5
- AC1: Hộp xuất hiện checklist xanh/vàng/đỏ (số màu/hàng, float còn lại, kích thước) trước khi tải.
- AC2: Gói gồm: `.bmp` không nén, mockup sợi, phiếu thông số (PDF; lùi về HTML nếu máy chủ thiếu reportlab, 09/12), đóng thành một file zip.
- AC3: BMP: header hợp lệ, không nén (BI_RGB), 1 pixel = 1 mũi, rộng × cao đúng bằng lưới; 8-bit có bảng màu đúng số màu; 24-bit đúng màu từng ô. Kiểm bằng đọc lại độc lập.
- AC4: Phiếu có đủ: tên mẫu, máy/cỡ kim, mật độ Wale×Course, tổng số kim × số hàng, bảng mã màu sợi, danh sách float còn lại, cờ ngưỡng chưa xác nhận.
- AC5: Mặc định chọn định dạng BMP theo chốt ở P1. (09/12: chưa chốt P1, màn Xuất xưởng chỉ cho 8-bit, lựa chọn 24-bit bị khóa "chờ P1".)
- AC6 (không kiểm được trong cloud): nạp được vào APEX3/KnitPaint, HQ-PDS, KnitCAD. David/xưởng xác nhận; ghi vào B4 khi xong.

## Ngoài phạm vi 04/12 (ghi để không bị hiểu nhầm)
Xuất `.000`/`.dat`, mô phỏng máy chạy (v1.5), mũ giày, Saehwa, đăng nhập/nhiều xưởng, thanh toán. (09/12: Auto-Tuck K9 nay có bản thử nghiệm trên trình duyệt, bật sẵn ở Phương án B; xem `docs/ky-thuat/04-dac-ta-phan-mem.md` mục 4.)

## Ma trận truy vết
| Story | Yêu cầu spec | Ca test |
|---|---|---|
| US-01 | EX6 | T-LIB-* |
| US-02 | IN1, IN2, K2 | T-NEW-* |
| US-03 | IN3 | T-NEW-3x |
| US-04 | IN4 | T-AI-* |
| US-05 | IN3, K3–K6 | T-VAR-* |
| US-06/07 | EX1–EX3 | T-STU-* |
| US-08 | K6, K8 | T-CHK-* |
| US-09 | quyết định AI 03/12 | T-SET-* |
| US-10 | EX4, EX5 | T-EXP-* |
