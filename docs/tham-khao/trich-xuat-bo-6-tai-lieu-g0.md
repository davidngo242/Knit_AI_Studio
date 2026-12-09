# Trích xuất theo từng tài liệu: bộ 6 tài liệu kế hoạch G0 (06/12/2026)

Cập nhật 07/12/2026 14:10 (giờ VN); nhãn mục 03 đã đổi theo kết quả tự kiểm `pm.zip`. Bản nguyên văn nằm ở thư mục chia sẻ của project, `tham-khao/g0-06-12/01..06` (chưa đưa vào repo). Bản tóm tắt gộp trong repo: `docs/tham-khao/bo-tai-lieu-g0-07-12.md`.

> **Ghi chú 09/12/2026:** các mục "Chờ duyệt"/"Hai điểm chờ David quyết" trong file này là trạng thái trước khi David chốt. Kết quả chốt (c18 đã chốt, c17 hoãn tới sau G0, PR #19 đã đóng) xem `bo-tai-lieu-g0-07-12.md` mục 6, 7.

Nhãn: **[Lấy]** dùng được, đã đối chiếu repo hoặc ảnh máy · **[Đã tự kiểm]** đã đếm lại trên `pm.zip` gốc bằng script dùng một lần (07/12) · **[Nguồn ngoài]** do NotebookLM phân tích, chưa tự kiểm, dùng làm đầu mối · **[Chờ duyệt]** đề xuất, David chưa chốt · **[Bỏ]** sai hoặc mâu thuẫn, không đưa vào.

---
## 01. Tổng quan sản phẩm, kiến trúc, định vị 3 vùng

**Lấy**
- [Lấy] Ba tầng bản vẽ: hoa văn màu, chương trình dệt (mã 0–255 + Option Line), file mã máy. Trùng quyết định 02/12 và 03/12.
- [Lấy] Pipeline 5 bước (resample, quantize, denoise, float_check, export_pack): khớp `backend/engine/`.
- [Lấy] Tách hai nhánh xử lý: Vector/Font pixel cho bo cổ 12G (cấm khử răng cưa, nét tối thiểu 2 kim, có dấu tiếng Việt) và Ảnh chụp cho Jacquard 7G.
- [Lấy] Lưu ý đối chứng thứ tự K2→K3 với K3→K2 trên mẫu chữ/logo.
- [Lấy] Hai nhóm người dùng (sale/nhân viên mẫu và thợ lập trình), bốn lợi thế phòng thủ.
- [Lấy] Vùng 3 cắt bỏ: không tự biên dịch `.000`.
- [Nguồn ngoài] Sáu "xung đột" C1–C6 về số tệp, bố cục `.DAT`, mã 12, palette, L11/L12, checklist 8 điểm.

**Chờ duyệt:** "Đóng băng tính năng tới hết G0" (spec A5, phiếu c18); "xuất `.DAT` chuẩn xưởng trong MVP" (spec A5, phiếu c17).

**Bỏ:** "Docker Compose" (repo dùng launcher `KnitAI-Studio.exe` và `scripts/start.ps1`).

---
## 02. Hồ sơ thiết bị, quy luật sản xuất, gói cài

**Lấy**
- [Lấy] WEI HUAN WSG122SV: bộ điều khiển Weihuan Ver 20111217, menu VER 20140608, 2 hệ đầu đan, 8 ray (RAIL 1–8, mỗi ray có vị trí trái/phải), tốc độ H/M/L 0,65/0,45/0,35, vùng kim 85–394. Khớp 7 ảnh máy đã lưu.
- [Lấy] GD-H122S: 48 inch, 16 bộ dẫn sợi, racking 2 inch (thông số hãng David đưa, chưa có ảnh máy GD-H122S trong `docs/thong-so-may/`), 31 mức kéo vải (theo L10 của Help KnitPaint, không phải tài liệu máy); không gộp với WSG122SV.
- [Nguồn ngoài] Cấu hình KnitPaint từ 12 tệp `.fls` giống hệt nhau: `SES122Si`, `Gage=12`, `BedSize=120`, `NumCams=2`, `MaxCarrier=8`, canvas 4096 × 8192. Lưu ý: cả 12 tệp đều là 12G, chưa có dữ liệu 7G.
- [Nguồn ngoài] Quy luật xưởng từ 6 mã hàng: hai hệ size (chữ, số); thân/tay nhảy từng size, cổ/nẹp/trụ gộp 2–3 size; hai chuẩn tên file (EN `<Mã>-<B|F|S|N|T>-<Size>`, VN `<Mã>-<TH|TAY|CO|TRU|NEP>`); lô `.SEQ` gồm `Back:1+Front:1+Sleeve:2` hoặc `Front:1+Back:1`, phụ kiện không vào `.SEQ`.
- [Nguồn ngoài] Gói `data.zip`: SDS-ONE KnitPaint thời Windows XP; không chạy `setup.bat`, không nạp `reg_new.reg`.

**Bỏ:** dùng `MaxCarrier=8` làm giới hạn thật của máy (8 là máy ảo KnitPaint; dữ liệu mẫu dùng R3 tới 9, GD-H122S có 16).

**Còn mở:** số kim giường thật, mật độ w × c, L_max theo kiểu mặt sau, chiều racking, hãng bo mạch của GD-H122S (phiếu x21, x24, x25, x26, c20).

---
## 03. Đặc tả nhị phân `pm.zip` (185 tệp)

**Phần cốt lõi [Đã tự kiểm] 07/12** (185 tệp, nén LZSS, header, palette 768 byte, bố cục RLE, Option Line mặc định, 27 mã bàn kim; script chạy trên laptop, kết quả do luồng Dev (local) báo). **Số đã sửa:** 142 mảnh và 52.297 hàng (gốc ghi 129 và 52.253); hàng khai báo bề rộng mã 1 chỉ ở 81/142 mảnh; mã 13 ở 41 mảnh (gốc ghi 25); Stitch Value dải 10–136 và #09–#11 không cố định; phân nhóm tệp mã máy theo offset chưa xác nhận.
- Kiểm kê 12 định dạng: 90 `.000`, 17 `.SEQ`, 12 `.DAT` (+ `.FIF`, `.PID`, `.fls`, `.grp` mỗi loại 12), 9 `.2026`, 4 `.QFD`, 3 `.999`, 1 `.666`, 1 `.CHUADAO`.
- `.DAT`: bọc nén `SDS LZSS COMPRESS Ver 1.00`; header 512 byte; palette 3 mặt phẳng P0/P1/P2 (768 byte) + 256 byte 0; ảnh RLE từ `0x600`, 4096 × 8192 pixel; bố cục đáy lên đỉnh.
- Bố cục ngang: Option Line trái L20..L1 (`xL+0..39`), bàn kim, Option Line phải R1..R20 (`xR2-2..xR2+37`); cặp `[nhãn, giá trị]` ghi trái sang phải ở cả hai bên.
- Thống kê Option Line (tỷ lệ tính trên bản cũ 52.253 hàng, chưa tính lại; giá trị mặc định đã xác nhận): L7=13 (99,1%), L10=0, L12 = L11 + 10, R2=102 (77,4%), R3 chủ yếu 5 (dải 2–9), R6=5 (thân), R11=1 hoặc 4 (không dùng 101).
- 27 mã màu bàn kim, 7 mã cốt lõi: 1, 2, 3, 4, 6, 51, 52; mã 12 (Back Tuck) không có trong mẫu.
- `.SEQ`: vỏ ASCII, `REPEAT=<NNN>`, dòng `<số> <tên.000> <số lượng>`, 10 byte `FF` cuối. `.QFD`: cố định 2.944 byte, xưởng gần như dùng một preset.
- 104 tệp mã máy KNICAD; chia 3 nhóm chưa xác nhận; một số tệp để lộ bảng Stitch Value 18 byte (dải thực đo 10–136).

**Bỏ:** coi Stitch Value là mật độ mũi/hàng (là độ chặt cam, không ghi đè `density_per_10cm`).
**Cảnh báo:** nhãn "kiểm chứng 100% byte-level" của tài liệu gốc vẫn chưa đúng nguyên văn (có số lệch như trên). Phiếu d12 đã đóng với kết quả tự kiểm.
**Bảo mật:** dữ liệu khách (6 mã hàng), chỉ để trong `customer/`, không commit.

---
## 04. AI Co-pilot và wireframe

**Lấy**
- [Lấy] Kiến trúc 2 tầng: luật tất định kiểm đúng số, AI chỉ giải thích và đề xuất. Khớp hướng "AI gọi lệnh engine".
- [Lấy] Hợp đồng JSON cho gợi ý (vị trí, mức nghiêm trọng, phương án, vá lưới, số đo sau khi sửa) kèm xem Trước/Sau và hoàn tác.
- [Lấy] Ba mức quyền (tự sửa, đề xuất, chặn) và vòng đời 4 bước.
- [Chờ duyệt] Wireframe bổ sung: thanh trạng thái Xanh/Vàng/Đỏ trên nút Xuất xưởng, vùng chọn "Hỏi AI về vùng này", 4 quy ước lớp phủ. Làm sau G0.

**Sửa trước khi dùng**
- Mức A (tự sửa) chỉ áp cho nhánh Ảnh chụp 7G; nhánh Vector/Font tắt Mức A, vì dấu tiếng Việt chỉ cao 1–2 mũi.
- Giới hạn cò: cảnh báo vàng theo hồ sơ máy, không phải Mức C chặn cứng ở 8.
- Rule Engine TypeScript đã có (`frontend/src/lib/knit/checks.ts`); việc cần làm là thêm test dùng chung với Python.

**Bỏ:** "Gemini làm mặc định" (quyết định 03/12: bộ luật tích hợp là mặc định).
**Hoãn:** Workshop Memory (SQLite few-shot) và Ollama với Qwen3-VL/Gemma 4 tới khi biết PC xưởng có GPU.

---
## 05. Hiện trạng codebase, rủi ro, checklist kỹ thuật

**Lấy**
- [Lấy] Bảng trạng thái module (K1–K11, EX1–EX6, SH1) khớp spec và `main`; 302 test khớp spec 2.23.
- [Lấy] Bảy rủi ro R1–R7 (mở file sai, sai mật độ, vỡ chữ 12G, tự biên dịch `.000`, người dùng không dùng nổi, một người phình phạm vi, Shima ra NEURALKNIT.AI).
- [Lấy] Đóng PR #19 (đang mở, 83 commit, cũ): cần David đồng ý.
- [Nguồn ngoài] Checklist `dat_format.py`: giải/nén LZSS, palette 768 byte từ `MAU 1.DAT`, Option Line mặc định xưởng, ghi đáy lên đỉnh. `pm.zip` đã tự kiểm phần cốt lõi; vẫn chờ kết quả G0 và c17 trước khi làm.
- [Lấy] Thêm profile 12G từ `.fls`: chỉ lấy `Gage` và `BedSize`, không coi `SES122Si` là máy thật.

**Sửa:** nhánh `claude/dat-writer-draft` lạc hậu 81 commit, viết lại trên `main` thay vì cập nhật rồi merge. Bộ ghi chỉ cần ghi không nén nếu KnitPaint chấp nhận; LZSS cần khi đọc kho cũ.
**Hoãn:** Stitch-Table Parser, template `.QFD`, bộ sinh `.SEQ` (không phục vụ lát bo cổ vì phụ kiện không vào `.SEQ`).

---
## 06. Kế hoạch G0, lộ trình 8 tuần, phụ lục tác nghiệp

**Lấy**
- [Chờ duyệt] Cổng G0/G1/G2 với tiêu chí Go/Pivot/Stop (đã ghi ở `bo-tai-lieu-g0-07-12.md` mục 4).
- [Lấy] Bốn gói việc G0 (A tương thích CAD, B đối chiếu `.DAT`↔`.000`, C đo 10 × 10 cm, D nghiệp vụ và dệt thử một vòng): trùng các câu đang mở x5, x6, x21, x22, d10.
- [Lấy] 9 câu N1–N9: đã có trong phiếu (x24–x27, d10) từ 05/12.
- [Lấy] 5 kịch bản UAT-01..05 (spec P3 đã có bản gần giống; UAT-05 hữu ích).
- [Lấy] Mẫu Phiếu ghi nhận thực địa G0 (nên gộp vào Phiếu chốt, không tạo danh sách riêng).

**Sửa**
- G0 bị vòng tròn: A2 cần `.DAT` do app sinh nhưng bộ ghi bị đóng băng; dùng một script thử dùng một lần, không vào `main`.
- Lộ trình 8 tuần: thêm tuần đệm, Tuần 3 chỉ giữ 2 việc, cắt bớt Tuần 4 và Tuần 7–8.
- N7 chỉ còn mở cho GD-H122S (ảnh khởi động đã cho thấy WSG122SV là bo Weihuan).
- Ngưỡng "AI hiểu 17/20 câu" cần nói rõ đo trên cấu hình nào.

---
## Hai điểm chờ David quyết
1. Xuất `.DAT` có ghi Option Line mặc định xưởng trong MVP ("tầng 1.5"): phiếu c17, spec A5.
2. Đóng băng tính năng tới hết G0: phiếu c18, spec A5.
