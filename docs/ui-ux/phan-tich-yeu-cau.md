# KnitAI Studio: Phân tích yêu cầu UI/UX (MVP)

Căn cứ: `docs/spec-knit-ai-design.html` bản 2.3 (cỡ kim 7G/12G, MVP chỉ hoa văn + xuất BMP, mũ giày ngoài MVP).
Đi kèm: `docs/ui-ux/mockup.html` (4 màn hình, dữ liệu giả). Đây là bản để duyệt, chưa code màn hình thật.

> **Ghi chú 09/12/2026: tài liệu lịch sử (đợt duyệt đầu 02/12).** App thật đã khác nhiều: 8 màn (thêm Cài đặt `#cai-dat`, Tính dáng `#tinh-dang`), tab Lệnh, bảng mã 0–255 + Option Line, Wizard 2 tầng Sản phẩm → Chi tiết, tách vùng SegFormer, song ngữ Việt/Anh. App chỉ hỗ trợ máy tính (spec A5 08/12), không thiết kế cho tablet/điện thoại; giao diện tối chỉ tự theo hệ điều hành, không có nút chuyển. `mockup.html` cũng là bản lịch sử. Giao diện hiện hành: code trong `frontend/` và spec A3.

## 1. Người dùng và nguyên tắc

| Vai trò | Việc chính | Ràng buộc giao diện |
| --- | --- | --- |
| Sale / nhân viên mẫu (không thạo vẽ) | Tải ảnh, chỉnh thanh trượt, gửi ảnh mockup cho khách | Không lộ tham số toán học; mọi chỉnh sửa thấy kết quả < 1 giây (EX2) |
| Thợ máy / kỹ thuật viên | Nhận gói BMP + phiếu thông số, nạp APEX3 / HQ-PDS / Raynen | Gói tự đủ, không phải hỏi lại; checklist rõ đạt/không đạt |
| Chủ xưởng | Xem lại mẫu cũ, biến tấu cho đơn mới | Thư viện tìm nhanh |

Nguyên tắc: (1) không có trang trắng; (2) thông số ẩn sau preset và thanh trượt; (3) trạng thái luôn có chữ, không chỉ dựa vào màu; (4) ô bấm ≥ 44 px (dùng được trên tablet ở xưởng); (5) tiếng Việt, thuật ngữ dệt chỉ hiện khi cần và có chú thích ngắn.

## 2. Bản đồ màn hình

| Mã | Màn hình | Mục đích | Spec |
| --- | --- | --- | --- |
| S1 | Tạo mới (Wizard) | Tạo dự án trong ≤ 3 cú bấm | A3-1 |
| S2 | Chỉnh sửa (Studio) | Chỉnh lưới bằng thanh trượt, sửa tay vài mũi, xem 3 chế độ | A3-2, A3-3 |
| S3 | Xuất xưởng | Checklist kiểm tra, tải gói .zip | A3-4 |
| S4 | Thư viện | Tìm, mở, biến tấu mẫu cũ | EX6, IN3 |

Luồng chính: S4/Bắt đầu → S1 → (xử lý ảnh) → S2 → S3 → tải gói. Biến tấu: S4 → S1 (mẫu đã chọn) → S2.

## 3. Map từng yêu cầu sang giao diện

Trạng thái cột “Trong mockup”: Có = đã thể hiện; Tĩnh = chỉ hình minh họa, không chạy; Không = chưa có trong mockup.

### Module 1. Đầu vào và AI (IN)

| Mã | Màn hình | Thành phần UI | Trạng thái lỗi / trường hợp biên | Trong mockup |
| --- | --- | --- | --- | --- |
| IN1 Tải ảnh chụp | S1 bước nạp ảnh, S2 | Vùng thả ảnh; công cụ kéo 4 góc căn phẳng; thanh cân sáng | Ảnh quá nhỏ (< ngưỡng kim × hàng): chặn, nói rõ cần tối thiểu bao nhiêu pixel; ảnh nghiêng quá: gợi ý chụp lại | Tĩnh (thẻ “Chụp / Tải ảnh”) |
| IN2 File 2D, phác thảo | S1 | Thả file .png .jpg .svg .pdf; lựa chọn “chuyển nét bút thành mảng màu” | File sai đuôi; PDF nhiều trang chỉ lấy trang 1 (báo rõ); file > giới hạn dung lượng | Tĩnh |
| IN3 Biến tấu từ kho | S4 → S1 | Nút “Biến tấu” trên thẻ mẫu; ô gõ yêu cầu ngắn; 3–4 phương án để chọn | AI lỗi/quá thời gian: giữ mẫu gốc, cho thử lại; kết quả lệch bố cục: nút “giữ bố cục chặt hơn” | Có nút, chưa có màn chọn phương án |
| IN4 Hoa văn lặp | S1 | Ô mô tả tiếng Việt; công tắc “lặp nối 4 cạnh”; xem trước ô lặp | Mô tả quá ngắn/không hợp lệ; kết quả có đổ bóng 3D: tự nhắc dùng phong cách phẳng | Tĩnh (thẻ) |
| IN5 Khung mẫu | S1 | Thẻ loại mảnh; cỡ kim; kích thước tính ra số kim × hàng; ô gõ chữ/chèn logo | Số hàng chưa có mật độ xưởng: hiện “ước tính” | Có (bo cổ 40×8 cm ở 12G ≈ 189 × 44 theo mật độ lúc đó; preset hiện tại ra 188 × 54) |
| IN6 Tách nền | S2 (và S1) | Nút 1 bấm “Tách nền”, chọn màu sợi nền | Tách sót viền: cho “thử lại” hoặc tô tay; ảnh nền phức tạp: cảnh báo | Không |

### Module 2. Lõi và quy tắc dệt (K)

Lõi chạy ở backend; giao diện chỉ bộc lộ qua 4 thanh trượt, bảng màu và lớp cảnh báo.

| Mã | Biểu hiện trên giao diện | Trạng thái lỗi / biên | Trong mockup |
| --- | --- | --- | --- |
| K1 Hồ sơ máy, cỡ kim | Thẻ 7G / 12G ở S1; hiện mật độ trong phiếu thông số (S3) | Giá trị `pending_workshop`: gắn nhãn “số tạm, chờ xưởng” ở mọi nơi hiện | Có (nhãn trên 12G) |
| K2 Thu nhỏ bất đẳng hướng | Không có điều khiển; chỉ thanh “Tỷ lệ ngang/dọc” để bù khi dệt thử lệch | Ảnh gốc quá nhỏ hoặc tỷ lệ cực đoan: cảnh báo vàng | Có (thanh trượt) |
| K3 Giảm màu CIELAB | Thanh “Số màu sợi” (2–8; mockup 2–4) | Gradient phức tạp ép về 2 màu: hiện xem trước và cảnh báo mất chi tiết | Có |
| K4 Ánh xạ bảng màu sợi | Bảng màu bên dưới lưới; đổi 1 màu đổi cả lưới; chọn từ kho sợi | Mã sợi không có trong kho: gần nhất kèm ΔE, người dùng duyệt | Có (bảng màu, kho sợi là dữ liệu giả) |
| K5 Giới hạn màu mỗi hàng | Dòng trạng thái “Tối đa N màu/hàng”; ở S3 là mục chặn; nút “Tự gộp màu thừa” | Vượt Krow: chặn tải ở S3, chỉ ra hàng vi phạm | Có (đếm, chặn mô tả ở S3) |
| K6 Khử nhiễu CCA | Thanh “Độ sạch nhiễu” (1–6 mũi) | Làm mất chi tiết nhỏ có chủ ý: có Hoàn tác và xem trước trước/sau | Có |
| K7 Lọc Mode bảo vệ nét mảnh | Gộp chung thanh “Độ sạch nhiễu”; không có điều khiển riêng | Nét chữ bị đứt: người dùng sửa tay bằng bút | Gộp vào K6 |
| K8 Quét Float | Thanh “Ngưỡng float”; chế độ xem “Cảnh báo float” tô đỏ; số đoạn trên thanh tiêu đề | Chỉ đúng với Jacquard sợi nổi; mặt sau birdseye/ladder phụ thuộc xưởng | Có |
| K9 Auto-Tuck | Không có (tắt mặc định, thử nghiệm) | Chỉ hiện ở S3 như nút “Tự bắt sợi” khi bật cờ thử nghiệm | Tĩnh (nút ở S3, để hỏi) |
| K10 Birdseye | Không có (tắt mặc định) | | Không |

### Module 3. Soạn thảo, mô phỏng, xuất (EX)

| Mã | Màn hình | Thành phần UI | Trạng thái lỗi / biên | Trong mockup |
| --- | --- | --- | --- | --- |
| EX1 Canvas lưới | S2 | Canvas ô chữ nhật đúng tỷ lệ; 6 công cụ (bút, tô vùng, hút màu, đường thẳng/chữ, hoàn tác/làm lại, thu phóng); Undo ≥ 30 bước | Lưới lớn: thu phóng mượt; chạm trên tablet cần ô ≥ 44 px | Có (bút, hút màu, hoàn tác chạy; tô vùng, đường thẳng/chữ chỉ là nút) |
| EX2 Bộ điều khiển | S2 | 4 thanh trượt, phản hồi < 1 giây | Quá chậm: hiện chỉ báo đang tính, không chặn thao tác | Có |
| EX3 Mô phỏng len | S2 | Công tắc chế độ Lưới màu / Vân sợi len / Cảnh báo float; xuất ảnh mockup ở S3 | Chỉ là ảnh minh họa vân len, chưa phải mô phỏng luồng máy (v1.5) | Có |
| EX4 Xuất BMP | S3 | Chọn 8-bit / 24-bit; mục “định dạng BMP với CAD” trong checklist | Chưa xác nhận CAD nào mở đúng: cảnh báo vàng đến khi xưởng nạp thử | Có |
| EX5 Phiếu thông số | S3 | Xem trước bảng: tên mẫu, máy, cỡ kim, mật độ, lưới, float, bảng mã màu sợi | Thiếu mật độ: ghi “chờ xưởng”, không bịa số | Có |
| EX6 Thư viện | S4 | Lưới thẻ có ảnh, tên, khách, cỡ kim, thẻ gắn; tìm kiếm; lọc cỡ kim; Mở / Biến tấu | Không có kết quả: gợi ý bỏ lọc hoặc tạo mới | Có |

## 4. Luồng người dùng chi tiết

1. **Tạo mẫu từ ảnh**: S1 chọn “Chụp / Tải ảnh” → loại mảnh → cỡ kim → tải ảnh, kéo 4 góc → hệ thống xử lý (resample → quantize → denoise → float_check) → mở S2 với thông số mặc định theo preset.
2. **Tinh chỉnh**: S2 kéo thanh trượt, đổi chế độ xem, sửa tay vài mũi → mỗi thay đổi ghi vào lịch sử Hoàn tác.
3. **Xuất**: S2 → “Xuất xưởng” → S3 chạy kiểm tra. Có lỗi chặn: không tải được, mỗi dòng có nút/link về chỗ sửa. Đạt hoặc chỉ cảnh báo vàng: tải gói .zip (BMP, mockup, phiếu thông số).
4. **Biến tấu**: S4 chọn mẫu → “Biến tấu” → S1 (đã chọn nguồn “kho mẫu”) → gõ yêu cầu → chọn 1 trong 3–4 phương án → S2.
5. **Lưu**: dự án tự lưu vào thư viện sau mỗi lần xuất hoặc bấm lưu; gắn thẻ ở S4.

## 5. Trạng thái dùng chung

| Trạng thái | Cách thể hiện |
| --- | --- |
| Đang xử lý | Thanh tiến độ + chữ nêu bước (“Giảm màu…”), không khóa toàn màn hình |
| Lỗi chặn (đỏ) | Nhãn “Chặn” + nội dung cụ thể + nút sửa; nút Tải bị khóa |
| Cảnh báo (vàng) | Nhãn “Xem lại”; vẫn tải được |
| Đạt (xanh) | Nhãn “Đạt” |
| Dữ liệu tạm | Nhãn “số tạm, chờ xưởng” cho giá trị `pending_workshop` |
| Mất kết nối API | Thông báo giữ nguyên dự án trên trình duyệt, tự thử lại |
| Rỗng | Thư viện trống: thẻ “Tạo mẫu đầu tiên”; không bao giờ để trang trắng |

## 6. Nhu cầu phi chức năng

- Phản hồi thanh trượt < 1 giây trên lưới bo cổ 12G (nay 188 × 54) và ít nhất tới 500 × 500 (spec A2).
- Trình duyệt: Chrome/Edge trên Win 10/11 và Mac; dùng được trên tablet.
- Truy cập: tương phản ≥ 4,5:1, điều khiển dùng bàn phím, nhãn cho nút chỉ có biểu tượng.
- Hai giao diện sáng/tối (mockup đã có).
- UAT-04: người không biết vẽ tải ảnh, chỉnh và xuất mockup trong < 5 phút không cần hướng dẫn.

## 7. Câu hỏi còn mở

| # | Câu hỏi | Ảnh hưởng | Ai trả lời |
| --- | --- | --- | --- |
| 1 | Mật độ Wale × Course/10 cm cho 7G và 12G (P1 câu 3) | Số hàng của mọi khung (IN5), tỷ lệ ô trên canvas | Thợ máy |
| 2 | BMP nạp CAD nào mở đúng: 8-bit hay 24-bit, mã màu từ 0 hay 1 (P1 câu 2, EX4) | Mặc định ở S3 | Thợ máy |
| 3 | Krow tối đa theo dòng máy (P1 câu 4) | Ngưỡng chặn K5 | Thợ máy |
| 4 | Ngưỡng float và kiểu mặt sau của xưởng (P1 câu 5, 11) | Ý nghĩa lớp đỏ K8 | Thợ máy |
| 5 | Lỗi đỏ có khóa hẳn nút tải, hay cho tải kèm cảnh báo? | Luồng S3 | Anh David |
| 6 | Nút “Tự gộp màu thừa” nằm ở S2 hay S3? | Bố cục S2 | Anh David |
| 7 | Có cần xem lại mẫu qua điện thoại cho khách (liên kết chia sẻ) ở MVP không? | Phạm vi S3/S4 | Anh David |
| 8 | Lưu cục bộ (SQLite) hay Supabase ở bản nội bộ tuần đầu? | Cách làm S4 | Anh David |
| 9 | Kho mã sợi của xưởng: nguồn dữ liệu, ai bảo trì? (K4) | Bảng màu | Thợ máy / Sale |
| 10 | Chèn logo/chữ (IN5): gõ chữ pixel bằng font nào, có nhập logo vector? | Công cụ chữ S2 | Anh David |

## 8. Gợi ý thứ tự dựng thật

1. S1 Wizard (đã có trang chọn máy, thêm các bước) cùng API `/api/machines`.
2. S2 Studio: canvas + 4 thanh trượt, khi engine resample/quantize/denoise/float_check có đủ.
3. S3 Xuất xưởng: nối `engine/bmp_export.py` (đã có, 60 test pass) và checklist.
4. S4 Thư viện: sau cùng, không chặn luồng ảnh → BMP.
