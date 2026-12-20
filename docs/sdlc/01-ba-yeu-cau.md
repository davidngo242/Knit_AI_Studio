# 01 · BA: yêu cầu và tiêu chí nghiệm thu, bản dùng thử nội bộ (03/12/2026)

> **Ghi chú 09/12/2026:** đây là hồ sơ mốc dùng thử 04/12. Phạm vi và trạng thái hiện hành theo spec (`docs/spec-knit-ai-design.html`) và `docs/ky-thuat/04-dac-ta-phan-mem.md`. Các chỗ dưới đây đã sửa cho khớp app trên `main` ngày 09/12 được ghi "(09/12)".

Nguồn: spec 2.5 (`docs/spec-knit-ai-design.html`), prototype `docs/ui-ux/mockup.html`, chỉ đạo của David ngày 03/12/2026:
- Code toàn bộ theo prototype.
- AI tích hợp không dùng dịch vụ trả phí.
- Có bản dùng được thực tế.

## Định nghĩa "xong" cho mốc này
Bản **dùng thử nội bộ tại xưởng**, chưa phải bản bán. Vì sao:
- File BMP chưa nạp thử trên APEX3 / HQ-PDS / Raynen.
- Mật độ hàng 7G/12G vẫn là số tạm (P1).

Cần đạt:
1. Chạy trên một máy Windows bằng một lệnh, mở trình duyệt là dùng.
2. Đi hết luồng chính: Thư viện → Tạo mới 4 bước → AI dựng lưới → chọn phương án → Studio → Xuất xưởng (gói .zip).
3. Thư viện lưu bền, tắt máy mở lại vẫn còn. (09/12: mỗi mẫu một thư mục file là dữ liệu gốc, SQLite chỉ là chỉ mục.)
4. Gói xuất có BMP 8-bit do engine Python ghi, có phiếu thông số và ảnh mô phỏng.
5. Toàn bộ test backend pass; frontend `lint` và `build` sạch.

Ngoài phạm vi mốc này:
- Sinh file `.dat` cho KnitPaint (chờ bảng mã của xưởng).
- Đăng nhập nhiều người.
- Triển khai lên Internet.
- Mô phỏng 3D.
- BMP 24-bit mặc định (chờ P1 câu 2).

## Cơ chế AI (đã chốt 03/12/2026)
| Việc | Ai làm | Ghi chú |
|---|---|---|
| Hiểu mô tả tiếng Việt → thông số (họa tiết, màu, chữ, hình mảnh, cỡ kim, kích thước) | **AI**: bộ luật + từ điển tiếng Việt (mặc định, miễn phí, chạy trên máy). Tùy chọn model mở chạy local qua Ollama | Có dấu hoặc không dấu đều hiểu. Từ chưa hỗ trợ thì báo lại, không đoán bừa |
| Ảnh → lưới mũi (resample, quantize, denoise) | **Engine tất định** | Kết quả lặp lại được |
| Kiểm float, số màu/hàng, bo, mũi bắt sợi liền nhau, khổ máy | **Engine tất định** | Không để AI quyết định đúng/sai |
| Gợi ý 3 phương án, tự chèn mũi bắt sợi | **Engine** theo luật, UI gắn nhãn "AI gợi ý" | Người chọn, AI không tự quyết |
| Giải thích lỗi và cách sửa | **AI tư vấn** (bộ luật; tùy chọn Ollama diễn đạt lại) | Chỉ giải thích, không sửa lưới |

Module AI cắm được (Cài đặt › Kết nối AI): Bộ luật tích hợp (mặc định, luôn bật, miễn phí), Ollama trên máy, Google Gemini (gói miễn phí, có thể dùng dữ liệu để huấn luyện), Claude API (trả phí, chỉ bật khi xưởng đồng ý), dịch vụ tương thích OpenAI. Chọn module riêng cho "hiểu mô tả" và "giải thích lỗi". Khóa chỉ lưu ở máy chủ (`%AppData%\KnitAI\ai_config.json` hoặc biến môi trường, 09/12), không gửi về trình duyệt. Module ngoài lỗi thì tự quay về bộ luật và ghi lý do.

## User story và tiêu chí nghiệm thu

### US1 · Thư viện mẫu (EX6, IN3)
Là nhân viên mẫu, tôi muốn tìm lại mẫu cũ trong vài giây để sửa tiếp hoặc biến tấu.
- **AC1.1** Danh sách lấy từ máy chủ (chỉ mục SQLite của thư mục thư viện, 09/12). Mỗi thẻ hiện ảnh lưới thật, tên, khách, cỡ kim, kim×hàng, ngày, trạng thái Nháp/Đã xuất.
- **AC1.2** Tìm theo tên/khách/thẻ, lọc 7G/12G, sắp xếp Mới nhất/Tên A–Z; không khớp thì hiện trạng thái trống có nút Bỏ lọc.
- **AC1.3** Thư viện rỗng lần đầu tự nạp 6 mẫu ví dụ và báo "Đã nạp 6 mẫu ví dụ vào thư viện" (09/12: không có nút bấm).
- **AC1.4** Mở → Studio; Biến tấu → bước 2 Tạo mới, chọn sẵn mẫu gốc; Xóa phải hỏi xác nhận.
- **AC1.5** Máy chủ tắt thì báo rõ "Chưa kết nối máy chủ" kèm cách bật, không hiện danh sách rỗng gây hiểu nhầm.

### US2 · Tạo mẫu mới 4 bước, chọn áo trước (A3-1, IN1–IN5, K1; đổi 20/12/2026 theo prototype, David chốt)
- **AC2.0** Bước 1 chọn áo và cỡ kim cho thân (cỡ khác thói quen của áo thì cảnh báo). Bước 2: bộ mảnh gợi ý theo áo (bỏ tick mảnh không làm, còn ít nhất 1), cỡ kim riêng từng mảnh (bo cổ, bo tay 12G khi thân 7G), bảng số đo S/M/L/XL theo bộ luật (số tạm), sửa tay từng dòng, chọn mảnh vẽ hoa văn trước.
- **AC2.1** Bước 3 chọn 1 trong 3 nguồn; bấm Tiếp tục khi chưa chọn thì báo lỗi cạnh ô.
- **AC2.2** Ảnh: kéo thả hoặc chọn PNG/JPG/WEBP/BMP ≤ 15 MB; sai định dạng, quá dung lượng hoặc ảnh hỏng thì báo lỗi bằng câu cụ thể. Có 3 ảnh mẫu.
- **AC2.3** Mô tả AI: mỗi lần gõ, khung "AI hiểu là" hiện các thông số AI rút ra, nguồn AI (bộ luật hoặc module đã kết nối), từ AI chưa hiểu; ảnh phác cập nhật theo.
- **AC2.4** (bỏ 20/12/2026) Áo, mảnh, cỡ kim, kích thước chọn ở bước 1–2 trước khi mô tả, nên AI không điền đè; khung "AI hiểu là" ở bước 4 không hiện các ý đó.
- **AC2.5** Bước 2: số kim × số hàng của mảnh vẽ trước (size M) tính ngay theo preset máy từ máy chủ, nhãn "số tạm, chờ xưởng"; vượt khổ máy thì chặn.

### US3 · AI dựng lưới và 3 phương án (A3-2, K3, K6, K8)
- **AC3.1** Màn "đang dựng" liệt kê đúng thứ tự engine, mỗi bước có nhãn Engine hoặc AI.
- **AC3.2** 3 phương án (Giữ chi tiết / Cân bằng / Tối giản) với số liệu đếm thật: số màu, float vượt ngưỡng, màu tối đa/hàng, lỗi mũi. Phương án B có nhãn "AI khuyên dùng" và lý do.
- **AC3.3** Chọn phương án → lưu nháp vào thư viện máy chủ và mở Studio.

### US4 · Studio (EX1–EX3, K3, K5, K6, K8)
- **AC4.1** Chế độ Cơ bản/Chuyên sâu; 5 kiểu xem; thu phóng; thước kim/hàng (hàng 1 ở dưới).
- **AC4.2** Bút, tô vùng, hút màu, kéo khung; mẫu con kéo thả; mã mũi 0–255 ở Chuyên sâu (09/12); Undo/Redo ≥ 30 bước; phím tắt P/B/I/H, Ctrl+Z/Y/S.
- **AC4.3** Tab "AI kiểm": danh sách lỗi theo mức, bảng Locate bấm nhảy tới ô; nút "AI giải thích" trả lời vì sao và cách sửa, ghi rõ nguồn trả lời.
- **AC4.4** Lưu → cập nhật bản ghi trên máy chủ; rời trang khi chưa lưu thì trình duyệt hỏi lại.

### US5 · Xuất xưởng (A3-4, EX4, EX5)
- **AC5.1** Checklist xanh/vàng/đỏ tính từ lưới; còn mục đỏ thì khóa nút tạo gói.
- **AC5.2** Máy chủ kiểm lại giới hạn cứng (khổ máy, số màu/hàng, chỉ số màu) trước khi ghi BMP; sai thì trả lỗi tiếng Việt.
- **AC5.3** Gói .zip gồm BMP 8-bit (engine `bmp_export`), ảnh mô phỏng PNG, phiếu thông số PDF, lùi về HTML nếu thiếu reportlab (09/12) (có mã sợi đã nhập, nhãn số tạm), file lưới JSON; mẫu chuyển trạng thái "Đã xuất".

### US6 · Chạy và vận hành
- **AC6.1** `scripts/start.ps1` cài phụ thuộc lần đầu và bật cả backend lẫn frontend.
- **AC6.2** Không có khóa API hay dữ liệu khách trong repo; DB nằm ngoài git.

## Câu hỏi mở (chuyển tiếp từ spec)
- Bảng mã KnitPaint thật của xưởng (để sinh `.dat` và đặt tên mũi).
- BMP 8-bit hay 24-bit, mã màu bắt đầu từ 0 hay 1 (P1 câu 2, 9).
- Mật độ Wale × Course thật của 7G/12G (P1 câu 3).
- Vùng ngoài hình mảnh ghi mã gì trong BMP (tạm: màu trắng, mã cuối bảng màu).
