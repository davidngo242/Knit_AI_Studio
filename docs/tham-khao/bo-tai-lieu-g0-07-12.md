# Bộ 6 tài liệu kế hoạch G0 (06/12/2026): thông tin dùng được

Cập nhật 07/12/2026 14:10 (giờ VN); quyết định của David 07/12 12:42 ở mục 6 và 7; kết quả tự kiểm `pm.zip` ở mục 1. Nguồn: bộ 6 tài liệu David gửi (01 tổng quan, 02 hồ sơ máy, 03 đặc tả nhị phân `pm.zip`, 04 AI Co-pilot, 05 hiện trạng và rủi ro, 06 kế hoạch G0 và lộ trình 8 tuần). Bản đánh giá đầy đủ nằm ở báo cáo "Đánh giá bộ 6 tài liệu kế hoạch G0" (artifact riêng của project).

## 0. Nhãn tin cậy

- **Đã tự kiểm (07/12/2026, script dùng một lần chạy trên laptop với `pm.zip` gốc; kết quả do luồng Dev (local) báo lại, tài liệu này chưa chạy lại)**: phần cốt lõi của tài liệu 03 đúng: 185 tệp, nén LZSS, header, palette 768 byte, bố cục RLE, Option Line mặc định, 27 mã bàn kim. Nhãn "kiểm chứng 100% byte-level" của tài liệu gốc vẫn chưa đúng nguyên văn vì một số số liệu lệch (xem mục 1, các dòng ghi "số đã sửa").
- **Nguồn ngoài, chưa tự kiểm**: phần còn lại của `pm.zip` và toàn bộ `data.zip` (NotebookLM phân tích): quy luật size và tên file, cấu hình `.fls`, phân nhóm tệp mã máy theo offset (chưa xác nhận), gói cài.
- **Đã đối chiếu repo**: khớp với code trên `main` hoặc với ảnh máy đã lưu ở `docs/thong-so-may/`.
- **Đề xuất, chờ David duyệt**: chưa chốt, không áp dụng.

## 1. Tổng kết `pm.zip` (cốt lõi đã tự kiểm 07/12; số đã sửa ghi rõ bên dưới)

185 tệp, 12 định dạng: 90 `.000`, 17 `.SEQ`, 12 `.DAT` (MAU 1–12) kèm 12 `.FIF`, 12 `.PID`, 12 `.fls`, 12 `.grp`, 9 `.2026`, 4 `.QFD`, 3 `.999`, 1 `.666`, 1 `.CHUADAO`. Mã hàng thật gồm 6 mã (26AT01, 26CL-007, AT04, AT05, F010, PL2335). Đây là dữ liệu khách của xưởng: chỉ để trong `customer/`, không commit.

**Lưu ý quan trọng:** cả 12 tệp `.fls` ghi `Gage=12`, máy ảo `SES122Si`. Toàn bộ dữ liệu thật trong gói là 12G; chưa có dữ liệu thật nào cho 7G.

### 1.1. Tệp `.DAT` (theo tài liệu 03)

- Bọc ngoài bằng nén `SDS LZSS COMPRESS Ver 1.00` (chữ ký ASCII ở đầu, kích thước giải nén `uint32` ở `0x40`, luồng LZSS từ `0x44`).
- Sau khi giải nén: header 512 byte (x_max 4095, y_max 8191), palette 1.024 byte (3 mặt phẳng P0/P1/P2 mỗi mặt 256 byte, cộng 256 byte 0), ảnh RLE từ `0x600` gồm các cặp `[mã màu, số lần lặp]`, tổng 4096 × 8192 pixel, run không vượt biên hàng.
- Bố cục theo hàng: Option Line trái L20..L1 (mỗi cột 2 pixel, `xL+0..39`), bàn kim, Option Line phải R1..R20 (`xR2-2..xR2+37`). Mỗi cặp ghi `[nhãn, giá trị]` từ trái sang phải ở cả hai bên. Chiều dọc từ đáy lên đỉnh, sau mảnh có 1 hàng trống; hàng khai báo bề rộng mã 1 chỉ có ở 81/142 mảnh (số đã sửa: tài liệu gốc coi là có ở mọi mảnh).
- Thứ tự kênh màu R/G/B trong palette chưa chốt; dùng nguyên 768 byte trích từ `MAU 1.DAT` thay vì tự suy.

### 1.2. Option Line thực tế (đã tự kiểm: 142 mảnh, 52.297 hàng; tài liệu gốc ghi 129 mảnh, 52.253 hàng)

Các giá trị mặc định dưới đây đã được xác nhận. Các tỷ lệ phần trăm tính trên con số cũ (52.253 hàng), chưa tính lại trên 52.297 hàng, nên chỉ dùng để thấy xu hướng.

| Cột | Giá trị phổ biến | Ghi chú |
|---|---|---|
| L7 | 13 (99,1%) | mặc định xưởng |
| L10 | 0 (100%) | không dùng |
| L11 / L12 | 4 (hoặc 3, 7) / L11 + 10 | khớp 1-1; nghĩa cơ khí chờ xác nhận |
| R2 | 102 (77,4%) | |
| R3 | 5 chiếm đa số; dải dùng 2–9 | cò sợi; có giá trị 9 nên 8 không phải giới hạn thật |
| R6 | 5 (thân), 15/24/21/13/14 (bo, bắt mũi, chuyển mũi) | độ chặt |
| R11 | 1 hoặc 4, không có 101 | presser |
| L1 / R1 | 6 và 7 chia khoảng 50/50 | hướng xe |

### 1.3. Mã màu bàn kim

27 mã khác 0 (đã tự kiểm). Bảy mã cốt lõi có ở cả 12 tệp: `3` (hai giường/bo/cast-off), `1` (giường trước), `2` (giường sau), `51`/`52` (chuyển mũi trước ↔ sau), `6`, `4`. Mã `12` (Back Tuck) không có trong 27 mã này; giữ trạng thái thử nghiệm cho K9 chứ không kết luận mã này không tồn tại. Mã `13` là vạch dừng, nằm trong bàn kim ở 41/142 mảnh (số đã sửa: tài liệu gốc ghi 25/129).

### 1.4. `.SEQ`, `.QFD`, mã máy

- `.SEQ`: vỏ ASCII `START … END`, ghi `REPEAT=<NNN>`, các dòng `<số> <tên.000> <số lượng>`, 10 byte `FF` ở cuối. Áo có tay gom `Back:1 + Front:1 + Sleeve:2`; áo sát nách gom `Front:1 + Back:1`. Phụ kiện (cổ, nẹp, trụ) không đưa vào `.SEQ`.
- `.QFD`: cố định 2.944 byte, xưởng gần như dùng một preset duy nhất.
- 104 tệp mã máy KNICAD; việc chia 3 nhóm theo offset chưa xác nhận. Một số tệp (`.2026`, `.999`, `.666`, `.CHUADAO`) để lộ bảng Stitch Value (bản ghi 18 byte, dải thực đo 10–136; số đã sửa: tài liệu gốc ghi 44–136, và các kênh #09–#11 không cố định như tài liệu gốc nói). Giá trị này là **độ chặt cam, không phải mật độ mũi/hàng trên 10 cm**; không dùng để ghi đè mật độ w × c.

## 2. Quy luật sản xuất xưởng (nguồn ngoài, chưa tự kiểm; khớp hướng đã duyệt 05/12)

- Hai hệ size song song: chữ (S/M/L, M/L/XL, SML/XL2XL) và số (1..6).
- Thân (F, B) và tay (S) nhảy từng size; cổ (N) và trụ/nẹp (T, T1, T2) gộp 2–3 size một file.
- Hai chuẩn đặt tên: đơn hàng EN `<Mã>-<B|F|S|N|T>-<Size>` và nội bộ VN không dấu `<Mã>-<TH|TAY|CO|TRU|NEP>`.
- Việc này đã nằm trong wizard Sản phẩm → Chi tiết và module SH1; còn thiếu: luật gộp size tự động cho cổ/nẹp.

## 3. Phần cứng (đã đối chiếu ảnh máy 03/12)

- WEI HUAN WSG122SV: bộ điều khiển Weihuan Ver 20111217, menu VER 20140608, 2 hệ thống đầu đan, 8 ray dẫn sợi mỗi bên, vùng mẫu kim 85–394, tốc độ H/M/L 0,65/0,45/0,35 m/s. Ảnh khởi động cho thấy bo điều khiển là Weihuan; câu hỏi bo mạch còn mở chỉ với GD-H122S.
- GD-H122S: khổ 48 inch, 16 bộ dẫn sợi, racking tối đa 2 inch; không gộp thông số sang WSG122SV.
- Số cò: 8 trong `.fls` (`MaxCarrier=8`) là cấu hình máy ảo của KnitPaint, không phải giới hạn thật của máy.
- Gói cài `data.zip` (SDS-ONE KnitPaint, thời Windows XP): không chạy `setup.bat`, không nạp `reg_new.reg` trên Windows hiện đại; chỉ đọc làm tài liệu, không đưa lên git.

## 4. Cổng kiểm G0/G1/G2 (đề xuất, chờ David duyệt)

| Cổng | Thời điểm | Đạt | Dừng hoặc thu hẹp |
|---|---|---|---|
| G0 | tuần 1–2 | ít nhất 1 CAD xưởng mở đúng `.BMP`/`.DAT`; có mật độ w × c đo thật và thời gian gốc | không CAD nào mở đúng: dừng nhánh xuất máy, giữ mockup |
| G1 / UAT | tuần 6 | dệt đạt 3 mẫu; sale tạo mockup dưới 5 phút, bo cổ dưới 10 phút; tiết kiệm ít nhất 30%; AI hiểu 17/20 câu tiếng Việt | phải sửa tay gần như vẽ lại: dừng mở rộng |
| G2 | sau tuần 8 | xưởng dùng hằng tuần và có thợ lập trình KnitPaint đối chiếu | chưa đạt: không mở tầng chương trình v1.5 |

Lưu ý khi áp dụng: ngưỡng "AI hiểu 17/20" cần nói rõ đo trên cấu hình nào (bộ luật tích hợp hay có LLM). Phiếu ghi nhận thực địa G0 và 5 kịch bản UAT-01..05 có trong tài liệu 06; UAT hiện có ở spec P3.

## 5. Điểm không đưa vào spec (sai hoặc mâu thuẫn với repo và quyết định đã chốt)

- Docker Compose: repo dùng launcher `KnitAI-Studio.exe` và `scripts/start.ps1`.
- Gemini làm AI mặc định: quyết định 03/12 là bộ luật tích hợp mặc định.
- "Port Rule Engine sang TypeScript": `frontend/src/lib/knit/checks.ts` đã có; còn thiếu test dùng chung với Python.
- 8 cò làm chặn cứng: dữ liệu thật dùng R3 tới 9.
- Nhập bảng Stitch Value vào mật độ w × c.

## 6. Quyết định của David (07/12/2026 12:42)

- **Chốt đồng ý:** bỏ Docker Compose (giữ launcher và `start.ps1`); `MaxCarrier=8` của `SES122Si` không phải giới hạn cứng, đổi sang cảnh báo vàng theo hồ sơ máy; profile 12G từ `.fls` chỉ tham khảo `Gage` và `BedSize`; N7 chỉ còn mở cho GD-H122S; Stitch Value tách hẳn khỏi `density_per_10cm`; bộ luật tích hợp là AI mặc định; tắt Mức A trên nhánh Vector/Font 12G, chỉ bật ở nhánh Ảnh chụp 7G; giữ `checks.ts` (sau G0 chỉ thêm test dùng chung với Python); hoãn Workshop Memory và Ollama/Qwen3-VL/Gemma 4; không cập nhật hay merge `claude/dat-writer-draft` (sau G0 nếu làm `.DAT` sẽ viết mới trên `main`); hoãn Stitch-Table Parser, template `.QFD`, bộ sinh `.SEQ` khỏi lát bo cổ 12G.
- **c18 (đóng băng tính năng mới trên `main` tới khi có kết quả G0): ĐÃ CHỐT, đồng ý.** Vẫn cho sửa lỗi, đồng bộ tài liệu và việc giảm rủi ro G0 (script dùng một lần không vào `main`).
- **c17 (xuất `.DAT` có Option Line mặc định xưởng trong MVP): TẠM HOÃN CHỐT TỚI SAU G0.** Không đưa bộ ghi `.DAT` vào `main` trước G0. Ở G0 nạp thử song song 9 file `.BMP` và 1 `.DAT` do script dùng một lần sinh; kết quả mở trên KnitPaint xưởng quyết định MVP xuất `.BMP`, `.DAT` hay cả hai.
- **PR #19:** đã đóng, không merge (07/12).
- **pm.zip (d12):** David sẽ chép vào `customer/` (đã bị `.gitignore` chặn, không commit); Claude tự đếm lại cấu trúc bằng script dùng một lần rồi đổi nhãn "chưa tự kiểm" ở mục 1 cho phần kiểm được. **Xong 07/12 14:10**: đã tự kiểm phần cốt lõi, số lệch đã sửa ở mục 1; phiếu d12 đóng. File `.DAT` thử cho bước A2 đã sinh ở `customer/_out` trên laptop (chưa mở KnitPaint).
- **Mốc G1 "AI hiểu 17/20 câu tiếng Việt":** đo bắt buộc trên bộ luật tích hợp (mặc định, offline) trước; nếu bật plugin LLM thì đo thêm một lượt riêng để đối chiếu.

## 7. Lộ trình 8 tuần điều chỉnh (đề xuất của Claude, David đồng ý điều chỉnh tuần đệm và giảm tải tuần 3, 4, 7–8)

| Giai đoạn | Nội dung |
|---|---|
| Tuần 1–2 (G0) | Nhịp 1 (3–5 ngày, một buổi ở xưởng): nạp thử 9 BMP + 1 `.DAT` (script một lần), chụp MACH. TUNE và FILE OPERATION, hỏi N1–N9. Nhịp 2: dệt 2 miếng 10 × 10 cm mỗi cỡ kim, giặt/hơ, để ổn định ít nhất 24 giờ rồi đo. Tự kiểm `pm.zip`. Họp duyệt G0 (Go, Pivot hoặc Stop). Không thêm tính năng trên `main`. |
| Tuần 3 | Chỉ 2 việc: nhánh Vector/Font pixel cho bo cổ 12G (không khử răng cưa, nét tối thiểu 2 kim, có dấu) và, nếu c17 đồng ý sau G0, bộ ghi `.DAT` tối thiểu viết mới trên `main`. |
| Tuần 4 | Nạp số G0 vào `machines.json`; thêm test dùng chung giữa luật Python và `checks.ts`; UX 3 phương án Cơ bản; lưu vết sửa tay. Bỏ Stitch-Table Parser, `.QFD`, `.SEQ`. |
| Tuần 5 | Lớp AI hiểu tiếng Việt; đo 17/20 trên bộ luật tích hợp trước; hoàn thiện Mockup và phiếu thông số. |
| Tuần 6 (G1) | UAT-01..05 với ít nhất 3 lượt dệt thật. |
| Tuần 7 (đệm) | Sửa theo kết quả G1; nếu G1 đạt thì dùng để chuẩn bị tuần 8. |
| Tuần 8 | Chỉ: `dat2png` số hóa kho `.DAT` cũ và biến tấu một mẫu. Plugin hãng thứ hai, tối ưu Jacquard 7G chờ có dữ liệu 7G. |
| Sau tuần 8 (G2) | Mở v1.5 chỉ khi xưởng dùng hằng tuần và có thợ lập trình KnitPaint đối chiếu. |

Hai script dùng một lần phục vụ G0 (kiểm `pm.zip`; sinh `.DAT` thử gồm bản không nén và bản nén LZSS để đối chứng) chỉ làm khi David báo đã chép `pm.zip` vào `customer/`; không vào `main`.
