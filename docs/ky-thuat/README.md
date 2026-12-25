# Tài liệu kỹ thuật phần mềm dệt kim máy KnitAI

Bản 1.0, 07/12/2026 19:00 (giờ VN). Gom tri thức kỹ thuật đang rải ở spec (A2, A4, A5, P2, P5) và `docs/tham-khao/` về một chỗ, tách theo đúng loại: kỹ thuật dệt, bảng mã, định dạng file, phần mềm.

Các từ MVP, G0, G1, G2, v1.5 trong tài liệu này hiểu theo bảng "Thuật ngữ" ở spec (`../spec-knit-ai-design.html#thuat-ngu`), không định nghĩa lại ở đây.

## Mục lục

| # | File | Đọc khi |
|---|---|---|
| 01 | [Đặc tả kỹ thuật dệt](01-dac-ta-ky-thuat-det.md) | Cần hiểu máy, kiểu dệt, float, sợi, mật độ, quy trình ra máy, ngưỡng kiểm |
| 02 | [Bảng mã mũi và Option Line](02-bang-ma-va-option-line.md) | Gán mã mũi, đọc hoặc ghi cột tùy chọn, so bảng mã của app với KnitPaint |
| 03 | [Định dạng file](03-dinh-dang-file.md) | Viết hoặc đọc `.DAT`, `.PAK`, BMP; hiểu file xưởng nạp máy |
| 04 | [Đặc tả phần mềm](04-dac-ta-phan-mem.md) | Sửa engine, API, hồ sơ máy, lớp AI, lưu trữ |
| 06 | [Package: khái niệm](06-package-khai-niem.md) | Hiểu mẫu gốc, mẫu nén, mẫu bung, Free/Paint Color, Option Line đăng ký 1 đến 5, links tự động |
| 07 | [Package: jacquard và cấu trúc](07-package-bai-jacquard-va-cau-truc.md) | Ladder backing, tubular, blister, transfer JQ, pin-tuck, bind off, cáp có giảm mũi: sơ đồ Knitting, bảng mã từng hàng |
| 08 | [Package: intarsia và Paint Color](08-package-intarsia-va-paint-color.md) | Intarsia, partial transfer 1x1 và 2x2, cổ V, cổ tròn, màu thường trong màu đăng ký |
| 09 | [Package: Option Line và bài nâng cao](09-package-option-line-va-bai-nang-cao.md) | Thanh R1, R2, R3, R7, R11, L1, L3, L5, L20, mã 231/232/243, Compose, chia dọc tự vẽ |
| 10 | [Shaping của KnitPaint](10-shaping-knitpaint.md) | Tăng/giảm mũi ngoài và trong, bind off, tay áo, cổ V và tròn, thân sau, dệt tuần tự |
| 11 | [WG Package: tạo mẫu nguyên áo](11-wholegarment-package.md) | Loại máy, kiểu áo, bước wizard, mã set up/ground/connect, bung package, số hiệu dệt, carrier |
| 12 | [KnitPaint: xử lý tự động và khai triển](12-knitpaint-xu-ly-tu-dong-intarsia-jacquard.md) | Auto Process, Dev. intarsia/jacquard, kick back, ladder backing, flechage, Knit Check |
| 13 | [KnitPaint: tạo mẫu WG theo số đo](13-knitpaint-tao-mau-wg-theo-so-do.md) | Kiểu áo, bảng số đo, gauge, màu vẽ cố định, Outline Adjust, WG Knit Set, ghép cấu trúc |
| 14 | [KnitPaint: shaping, Integrate, Slide, cable](14-knitpaint-shaping-integrate-slide-cable.md) | Curve 1–5, Slide Process, tách chuyển mũi và cable, Integrate, Plural Gauges, co rút |
| 15 | [WG Sweater FIRST 1x1: bảng mã từng bước](15-wholegarment-sweater-first1x1-bang-ma-tung-buoc.md) | Connect, cổ V/U, mũ tay phẳng, vai trước/sau 14 kiểu, bind off, cổ cao |
| 16 | [Đặc tả đầu vào tính dáng (đề xuất)](16-dac-ta-dau-vao-tinh-dang.md) | Số đo, mật độ theo vùng, co rút, kiểu áo, kiểu đường giảm, bảng size, luật kiểm, câu hỏi xưởng |
| 17 | [Áo 3D](17-ao-3d.md) | Mặc thử trên ma nơ canh, bảng số đo người và nguồn, nối hai chiều với Studio, đọc ảnh, giới hạn |
| 18 | [Mẫu đã dệt đạt làm chuẩn](18-mau-da-det-dat.md) | Số chung của 12 mẫu 12G đã dệt đạt, khung hàng gầy, hàng kết, cột máy, cách app so mẫu mới |
| 05 | [Câu hỏi chờ chốt](05-cau-hoi-chot.md) | Xem câu hỏi kỹ thuật còn mở (để cuối cùng; 06–16 là tài liệu tham chiếu nên đặt trước) |

Bản đọc dễ: trang Claude [Tài liệu kỹ thuật KnitAI](https://claude.ai/artifact/LtFeQDGpUvvMacxuMxH53u), dựng từ các file `.md` bằng `python scripts/docs/build_ky_thuat_html.py`; sửa `.md`, chạy lại rồi đăng đè lên trang đó. File HTML sinh ra không commit. Hình ở `hinh/`: ảnh máy thật lấy từ `docs/thong-so-may/`, hình dữ liệu do engine chạy thật, sơ đồ có ghi rõ là sơ đồ; sinh lại bằng `python scripts/docs/build_ky_thuat_figures.py` (cần cài `backend/requirements.txt`).

## Nhãn tin cậy (dùng chung cả bộ)

| Nhãn | Nghĩa |
|---|---|
| **[Đã kiểm chứng]** | Có bằng chứng: máy thật, ảnh màn hình, lời David/thợ, file đã tự đọc, phép tính tự kiểm, help hãng đã tự đọc |
| **[Nguồn ngoài]** | Tài liệu hãng hoặc học thuật qua bên thứ ba (NotebookLM, tài liệu G0), chưa tự đọc bản gốc |
| **[Nội bộ/giả định]** | Số hoặc quy tắc do dự án tự đặt, chờ xưởng xác nhận (`pending_workshop` trong code) |
| **[Nghi vấn]** | Mâu thuẫn với dữ kiện đã biết hoặc không kiểm được; không dùng làm căn cứ |
| **[Chưa biết]** | Chưa có nguồn nào; ghi rõ để khỏi đoán |

Mỗi ý ghi nguồn (đường dẫn file, mục spec, trang help). Kết luận do suy luận thì ghi "suy luận".

## Quy tắc cập nhật

- Kiến thức kỹ thuật mới (kết quả dệt thử, `.DAT` thật, trả lời của thợ về máy) ghi vào đây trước, rồi spec chỉ ghi quyết định hoặc trạng thái và trỏ sang.
- Đổi thuật toán hoặc thông số máy 7G/12G: sửa file 01 hoặc 04, đồng thời cập nhật spec theo `CLAUDE.md` (A5 cho quyết định, B4 cho mốc, P4 cho lịch sử).
- Câu hỏi còn mở: ghi vào file 05 (luôn để cuối) **và** đưa vào Phiếu chốt; không hỏi lẻ.
- Không chép nguyên văn help hay tài liệu hãng vào đây. Bản trích nguyên văn nằm ngoài git (thư mục chia sẻ `tham-khao/knitpaint/`); ở đây chỉ tóm tắt kèm nguồn.
- Ngoại lệ (David 09/12): bộ `06`–`09` giữ **ảnh gốc** từ help Package (`hinh/package/`, ghi nguồn dưới mỗi hình) làm kho tri thức nội bộ của xưởng; lời văn vẫn là tóm tắt tiếng Việt, không chép nguyên văn. Không công bố ra ngoài xưởng.
- Dữ liệu khách (`.DAT`, `.000`, ảnh) không vào repo; chỉ ghi số liệu tổng hợp.

## Nguồn đã gộp

| Nguồn | Gộp vào |
|---|---|
| `docs/tham-khao/tai-lieu-ky-thuat-knitai.md`, 05/12 | 01, 03 |
| Spec A4 (K1–K11, SH1, EX4, bảng "Nguồn gốc ngưỡng"), P2 (thuật ngữ, điều rút ra về file) | 01, 02, 03, 04 |
| `docs/tham-khao/bo-tai-lieu-g0-07-12.md` (kết quả tự kiểm `pm.zip`) | 02, 03 |
| `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md`, `bang-ma-knitpaint-va-option-line.md` | 02, 03 |
| Báo cáo đọc bộ cài SDS-ONE KnitPaint 07/12 (help CHM, Table1, 737 `.PAK`), thư mục chia sẻ `tham-khao/knitpaint/` | 02, 03 |
| Mã nguồn `backend/engine/`, `backend/app/`, `presets/machines.json` (main `b933147`) | 04 |

Các file nguồn trên giữ nguyên để tra lịch sử; khi khác nhau thì bộ này là bản mới hơn.
