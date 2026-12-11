# Test plan và kịch bản E2E (bản dùng thử 04/12)

> **Ghi chú 09/12/2026:** đây là hồ sơ mốc dùng thử 04/12. Phạm vi và trạng thái hiện hành theo spec (`docs/spec-knit-ai-design.html`) và `docs/ky-thuat/04-dac-ta-phan-mem.md`. Các chỗ dưới đây đã sửa cho khớp app trên `main` ngày 09/12 được ghi "(09/12)".
> Các nhóm đã merge sau 04/12 (tách vùng SegFormer, tab Lệnh và AI lập kế hoạch lệnh, bảng mã 0–255 + Option Line, song ngữ Việt/Anh, lưu trữ local-first, Tính dáng, Wizard 2 tầng và kiểu mặt sau) có ca ở mục "Nhóm tính năng sau 04/12" (09/12).

## Phạm vi và chiến lược
- Tầng 1, đơn vị: `cd backend && pytest -q` (hiện có engine, BMP, presets, API; nhánh grid thêm locate/grid). Ghi số pass/fail mỗi lần. Không sửa/nới test cho qua.
- Tầng 2, API: gọi `/api/machines`, `/api/grid/from-image`, `/api/grid/check`, xuất gói bằng `TestClient`/curl.
- Tầng 3, E2E trình duyệt: Playwright (có sẵn trong container, `chromium.launch()`, truyền `--trace off`), chạy frontend + backend local.
- Tầng 4, thủ công: kịch bản End-user (file 05) và nạp CAD thật (David).
- Mức lỗi: **Chặn** (mất dữ liệu, xuất sai, treo), **Lớn**, **Nhỏ**.

## Môi trường và dữ liệu
- Backend FastAPI + frontend Next.js, trình duyệt Chromium 1366×768 (chỉ hỗ trợ máy tính, không kiểm điện thoại; spec A5 08/12).
- Dữ liệu mẫu: `samples/bmp/` (calibration, jacquard 7G, bo cổ polo 12G; 8-bit, 8-bit idx1, 24-bit). Ảnh đầu vào test tự sinh bằng script (gradient, 2 màu, chữ, nhiễu); **không dùng ảnh khách** (`customer/`).
- Lưới chuẩn có đáp án: 20×10, một hàng 1 màu nền, một đoạn màu B dài 7 mũi cách nhau 8 mũi (float 8 > Lmax; preset 7G = 4, 12G = 6) → đúng 1 lỗi float ở vị trí biết trước.

## Ca test

### Thư viện (US-01)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-LIB-1 | Mở app lần đầu (thư viện trống) | Tự nạp 6 mẫu ví dụ, có thông báo; xóa hết mẫu thì hiện trạng thái rỗng + nút Tạo mới (09/12) | P |
| T-LIB-2 | Lưu dự án, reload trang | Dự án còn, đủ tên/cỡ kim/ngày/thẻ | P |
| T-LIB-3 | Tìm "bo" rồi tìm "zzz" | Kết quả đúng; không kết quả có thông báo | P |
| T-LIB-4 | Biến tấu mẫu cũ rồi sửa | Mẫu gốc nguyên vẹn | P |
| T-LIB-5 | Xóa mẫu | Có hộp xác nhận; hủy thì còn | P |

### Tạo mới (US-02, 03, 04)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-NEW-1 | Tải png hợp lệ, chọn 12G, nhập kích thước theo cm (vd 40×8 cm) | Số kim × hàng đúng theo mật độ preset (40×8 cm 12G = 188×54), ô đúng tỷ lệ 12G (09/12: Wizard chỉ nhập cm) | P |
| T-NEW-2 | Tải file .txt đổi đuôi .png / ảnh 0 byte / > 15 MB | Lỗi tiếng Việt, không treo, không crash server | P |
| T-NEW-3 | Chọn mẫu kho → biến tấu | Vào 3 phương án, gốc không đổi | P |
| T-NEW-4 | Ảnh 300×300 | < 5 s, ghi thời gian | P |
| T-NEW-5 | Ảnh 1 màu phẳng | Ra lưới 1 màu, không lỗi chia 0 | P |
| T-AI-1 | Mô tả khi chưa kết nối AI | Thông báo cần kết nối, không bịa kết quả | N |
| T-AI-2 | Mô tả với module mock trả ảnh | Sinh ảnh nền, đi tiếp được | N |

### Ba phương án (US-05)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-VAR-1 | Đầu vào bất kỳ | Đúng 3 phương án khác nhau (so sánh ma trận, khác ≥ 1 tham số hiển thị) | P |
| T-VAR-2 | Chạy lại cùng đầu vào | Cùng kết quả (tất định) | P |
| T-VAR-3 | Ảnh gradient 16 triệu màu, giới hạn 2 màu/hàng | Không treo; mọi hàng ≤ 2 màu | P |
| T-VAR-4 | Chọn phương án 2 | Studio mở đúng lưới phương án 2 | P |

### Studio (US-06, 07)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-STU-1 | Vẽ chấm, tô vùng, hút màu, mẫu con, chọn vùng | Đúng ô, đúng màu (09/12: Studio chưa có tẩy, gõ chữ) | P |
| T-STU-2 | Undo/Redo 30 bước | Về đúng trạng thái từng bước; bước 31 không làm hỏng | P |
| T-STU-3 | Kéo thanh Số màu | Lưới cập nhật < 1 s (đo), số màu đúng | P |
| T-STU-4 | Bật Vân sợi len rồi tắt | Không mất ô nào | P |
| T-STU-5 | Cơ bản → Chuyên sâu → Cơ bản | Lưới và Undo giữ nguyên | N |
| T-STU-6 | Zoom tối đa, cuộn | Nhìn rõ từng mũi, không lệch ô khi click | P |
| T-STU-7 | Bàn phím: Ctrl+Z/Y, Tab tới các điều khiển | Dùng được | N |

### Kiểm lỗi (US-08)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-CHK-1 | Lưới chuẩn có đáp án (float 8, Lmax theo preset) | Đúng 1 lỗi tại vị trí biết trước | P |
| T-CHK-2 | Biên: float đúng bằng Lmax; Lmax+1 | Bằng Lmax không báo; +1 báo | P |
| T-CHK-3 | 7G và 12G cùng lưới | Dùng đúng Lmax từng preset | P |
| T-CHK-4 | Lưới 4 màu trong 1 hàng (mặc định 3, tối đa 4); lưới 5 màu | 4 màu: Cảnh báo; 5 màu: Chặn (09/12, `checks.ts`) | P |
| T-CHK-5 | Bấm lỗi trong danh sách | Canvas nhảy tới ô đúng | P |
| T-CHK-6 | Sửa tay xóa lỗi | Danh sách cập nhật < 1 s, hết lỗi | P |
| T-CHK-7 | Preset `pending_workshop` | UI ghi "tạm, chờ xưởng" | P |

### Cài đặt AI (US-09)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-SET-1 | Mở lần đầu | Bộ luật tích hợp đang bật, không có lời gọi mạng ra ngoài (kiểm network log) | P |
| T-SET-2 | Kết nối Gemini mock lỗi 401 | Thông báo lý do; app vẫn chạy bằng bộ luật | P |
| T-SET-3 | Lưu khóa rồi reload | Khóa che (••••), không có trong file git/log | P |
| T-SET-4 | Ngắt kết nối | Quay về bộ luật; dữ liệu không mất | P |
| T-SET-5 | Tạo ảnh từ mô tả bằng module Image AI đám mây | Có hộp xác nhận; chỉ gửi mô tả và bảng màu, không gửi ảnh (09/12) | P |
| T-SET-6 | Ollama không chạy | Báo "không thấy Ollama ở địa chỉ…" | N |

### Xuất gói (US-10)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-EXP-1 | Xuất lưới hợp lệ | Zip có bmp, mockup, phiếu | P |
| T-EXP-2 | Đọc BMP bằng script độc lập (không import `bmp_export`) | Header BM, nén = 0, rộng×cao = lưới, bit/pixel đúng, kích thước file = header + bảng màu + hàng đệm 4 byte | P |
| T-EXP-3 | So từng pixel BMP với ma trận lưới (8-bit indexed, mã từ 1, ô ngoài mảnh = số màu + 1; đã bỏ profile 24-bit sau G0 09/12) | Khớp 100%, hướng dọc đúng (BMP lưu từ dưới lên) | P |
| T-EXP-4 | Lưới có lỗi Chặn | Hộp xuất cảnh báo đỏ, không im lặng cho tải | P |
| T-EXP-5 | Phiếu in | Đủ mục ở AC4; in ra A4 không cắt | P |
| T-EXP-6 | Tên mẫu có dấu tiếng Việt, ký tự `/\:` | Tên file an toàn, không path traversal | P |
| T-EXP-7 | Nạp thử CAD thật | **Chưa chạy được trong cloud**: David xác nhận | P |

### Nhóm tính năng sau 04/12 (09/12)
| ID | Bước | Kỳ vọng | Ưu tiên |
|---|---|---|---|
| T-SEG-1 | Tạo mới từ ảnh người mặc áo, mở "Chỉ lấy một món đồ trong ảnh" (lần đầu đồng ý tải model) | Hiện các vùng áo/quần/mũ; chọn một vùng thì lưới chỉ lấy màu vùng đó; không thấy vùng nào thì báo "Engine sẽ dùng cả ảnh" | N |
| T-SEG-2 | Như T-SEG-1 nhưng máy chủ không có mạng và chưa có model | Báo lỗi tiếng Việt, luồng tạo mẫu vẫn đi tiếp bằng cả ảnh | N |
| T-CMD-1 | Studio Chuyên sâu › tab Lệnh: lặp mẫu, chèn dòng, xóa dòng, khóa màu (Mask), đổi màu trên một lưới nhỏ | Lưới đổi đúng; vùng bị Mask không đổi; Ctrl+Z hoàn tác được | P |
| T-CMD-2 | Tab Lệnh › Nhờ AI: gõ câu tiếng Việt (vd "giữ logo, đổi nền sang xanh"), bấm Lập kế hoạch, bộ luật tích hợp | Hiện danh sách bước và dòng "Dự kiến: đổi … ô"; lưới chỉ đổi khi bấm Áp dụng kế hoạch; câu không hiểu thì báo "AI chưa hiểu câu này." | P |
| T-CODE-1 | Chuyên sâu: nhập mã mũi 0, 255 và 256 | 0 và 255 nhận; 256 bị chặn; ô Mũi hiện tên mã đúng `stitch-codes.json` | P |
| T-CODE-2 | Xem bảng Option Line (cột L/R) | Có nhãn "chưa kiểm chứng" | N |
| T-I18N-1 | Bấm English ở thanh bên, đi qua 8 màn rồi về Tiếng Việt | Chữ đổi ngôn ngữ, không vỡ bố cục; reload giữ ngôn ngữ đã chọn | P |
| T-STO-1 | Cài đặt › Thư mục thư viện mẫu: đổi sang thư mục mới rồi Quét lại thư viện | Thư viện hiện mẫu của thư mục mới; mỗi mẫu là một thư mục có `pattern.json` | P |
| T-STO-2 | Hai máy chạy KnitAI dùng chung một thư mục thư viện (ổ mạng hoặc Google Drive for Desktop): máy A mở mẫu, rồi máy B mở cùng mẫu | Máy B thấy hộp hỏi "Mẫu này đang được mở bởi…" (`.lock`); hai trình duyệt trên cùng một máy chủ không hỏi vì khóa tính theo máy | N |
| T-STO-3 | Xóa mẫu, chép thư mục mẫu từ `<thư viện>/.trash/` ra thư viện, Quét lại thư viện | Mẫu bị xóa nằm trong `.trash`; sau khi chép ra và quét lại thì mẫu hiện lại | P |
| T-SH-1 | Màn Tính dáng & nhảy size: dùng mật độ preset, nhập số đo, tính rồi chuyển Nhảy size | Có số kim, số hàng, bảng tăng giảm từng đoạn, cảnh báo; nhảy size ra bảng so sánh các size; ghi rõ mật độ là số tạm | P |
| T-WIZ-1 | Tạo mới bước 3: chọn Sản phẩm rồi Chi tiết (vd Áo polo › Nẹp) | Cỡ kim và kích thước mặc định theo chi tiết; lưu mẫu không lỗi 422 | P |
| T-BACK-1 | Studio › nhóm "Mặt sau và sợi nổi" › Kiểu mặt sau: sợi nổi, mắt chim, thang, bag đặc | Bag đặc: không kiểm float; ba kiểu kia dùng ngưỡng float của preset | P |

## Ca xuyên suốt (E2E chính)
- **E2E-A (Bo cổ 12G):** Thư viện rỗng → Tạo mới từ ảnh logo → 12G 40×8 cm → 3 phương án → chọn → Studio Cơ bản chỉnh → kiểm lỗi → xuất gói → mở lại từ Thư viện. Đạt khi gói xuất khớp lưới (T-EXP-3) và dự án còn trong Thư viện.
- **E2E-B (Jacquard 7G):** từ ảnh chụp → 3 màu → Studio Chuyên sâu sửa 1 vùng → xuất.
- **E2E-C (không mạng):** rút mạng, toàn bộ luồng A chạy được với Bộ luật tích hợp.
- **E2E-D (hỏng giữa chừng):** tải lại trang giữa Studio → dự án chưa lưu có nhắc hoặc có tự lưu nháp.

## Phi chức năng
- Hiệu năng: lưới 200×200 chỉnh thanh trượt < 1 s; 300×300 từ ảnh < 5 s (ghi số đo thực, không ước).
- Tương thích: Chrome/Edge mới nhất Win 10/11; màn 1366×768.
- Bảo mật: upload chỉ nhận ảnh; giới hạn kích thước; không lưu khóa rõ; CORS chỉ origin local.

## Tiêu chí ra (cổng Test)
Mọi ca P đạt (trừ T-EXP-7 chờ David), 0 lỗi Chặn, pytest/lint/build xanh. Lỗi còn lại ghi vào `docs/test-log/ISSUES.md`; báo cáo chạy test ở `docs/tasks/ag-reports/` (09/12: thư mục `docs/sdlc/results/` không tồn tại).
