# Tài liệu kỹ thuật KnitAI: máy dệt kim phẳng, kiểu dệt, sợi, file, quy trình CAD đến máy, nguồn mở/AI

> **07/12/2026 19:00:** nội dung đã gộp và cập nhật vào bộ `docs/ky-thuat/` (01 đặc tả kỹ thuật dệt, 03 định dạng file). File này giữ làm nguồn lịch sử (danh sách điểm đã sửa so với NotebookLM ở mục 8); khi khác nhau thì theo `docs/ky-thuat/`.

Bản 1.0, 05/12/2026 16:30 (giờ VN). Gộp và lọc từ 6 chương NotebookLM (`tham-khao/notebooklm/chuong-1..6`, giữ nguyên văn, không sửa). Dùng để David và Claude đọc khi phát triển KnitAI Studio. Số liệu của xưởng và quyết định thiết kế nằm ở spec (`docs/spec-knit-ai-design.html`); tài liệu này chỉ ghi kiến thức kỹ thuật và mức tin cậy của từng ý.

## 0. Cách đọc

Nhãn mức tin cậy (thay cho [A]/[B]/[C] của NotebookLM, vì NotebookLM gắn [A] cho cả nội dung lấy lại từ spec của chính dự án):

| Nhãn | Nghĩa |
|---|---|
| **[Đã kiểm chứng]** | Thấy tận mắt hoặc có bằng chứng: máy thật, ảnh màn hình, lời David/thợ, tài liệu hãng hoặc trang web đã đọc, phép tính tự kiểm. |
| **[Nguồn ngoài]** | Tài liệu hãng hoặc học thuật qua NotebookLM, chưa tự đọc bản gốc. Tin được ở mức tham khảo, kiểm lại trước khi dựa vào để sinh file chạy máy. |
| **[Spec nội bộ/giả định]** | Con số hoặc quy tắc do dự án tự đặt (K1–K10, EX1–EX6, ngưỡng float, `K_row`, `A_min`, 336/576 kim). Không phải bằng chứng bên ngoài; chờ xưởng xác nhận. |
| **[Nghi vấn/sai]** | Mâu thuẫn với dữ kiện đã biết, tự mâu thuẫn, hoặc không kiểm được. Không dùng làm căn cứ. |

Trạng thái PR/code, số PR, "đã lập trình" trong 6 chương NotebookLM đã bỏ vì sẽ lỗi thời; xem tiến độ ở spec B1–B4.

## 1. Máy dệt kim phẳng giường chữ V

### 1.1 Cấu tạo và nguyên lý
- Dệt ngang: mỗi kim hoạt động độc lập, một hàng (course) do một sợi chạy qua khi xe dệt (carriage) quét giường kim; khác dệt dọc (warp) nơi mọi kim nâng cùng lúc. [Nguồn ngoài; kiến thức nền chuẩn]
- Hai giường kim trước/sau đối nhau hình chữ V. Xe dệt mang cam điều khiển kim nâng/hạ để dệt (knit), bắt sợi (tuck), chuyển mũi (transfer), bỏ qua (miss). [Nguồn ngoài]
- Đầu dẫn sợi (carrier/feeder) chạy trên ray, ra vào vùng dệt bằng lệnh Yarn In/Yarn Out; trong KnitPaint các lệnh này nằm ở cột tùy chọn R8 bên phải bản vẽ, điều khiển bộ kẹp (gripper). [Nguồn ngoài]
- Sàng giường (racking): giường sau trượt ngang so với giường trước, tính bằng khe kim hoặc inch; dùng cho chuyển mũi, vặn thừng, tạo hiệu ứng lệch. [Nguồn ngoài]
- Hàng ngắn (short rows): chỉ dệt một đoạn kim rồi quay đầu xe, đẩy các hàng kế cận tách ra để tạo độ cong/phồng (gót tất, ngực áo). [Nguồn ngoài]
- Xe dệt nhẹ/nhỏ có vùng đảo chiều ngắn, vùng chạy tốc độ tối đa dài hơn, nên năng suất cao hơn. [Nguồn ngoài]

### 1.2 Máy thật ở xưởng

| Dữ kiện | Giá trị | Nhãn |
|---|---|---|
| Máy | WEI HUAN WSG122SV (bộ điều khiển Weihuan Ver 20111217, menu VER 20140608); JINHAO (Jomda) GD-H122S, nhà sản xuất Shaoxing Jinhao | WSG122SV: [Đã kiểm chứng] ảnh màn hình 03/12 (`docs/thong-so-may/`). GD-H122S: David cung cấp, chưa có ảnh máy trong repo |
| Khổ | 48 inch / 122 cm (danh nghĩa) | [Đã kiểm chứng] David xác nhận 03/12 |
| Cỡ kim dùng | 7G và 12G (không phải 14G) | [Đã kiểm chứng] David chốt 02/12 |
| Số kim giường 7G=336, 12G=576 | = khổ × cỡ kim, chưa đếm thực tế | [Spec nội bộ/giả định] |
| Weihuan: 2 hệ thống đầu đan; 8 ray dẫn sợi, mỗi ray có vị trí trái/phải | David ghi "8 cò"; số cò thực dùng chưa chốt | [Đã kiểm chứng] ảnh Y.CARR.POS |
| Weihuan: PAT DEVELOPMENT dùng kim 85–394 (~310 kim) | Đây là **vùng mẫu đang khai báo**, không phải giới hạn giường | [Đã kiểm chứng] ảnh; cách hiểu "vùng mẫu" là suy luận chưa hỏi thợ |
| Weihuan: tốc độ H/M/L | 0,65 / 0,45 / 0,35 m/s (start 0,15; error 0,22) | [Đã kiểm chứng] ảnh |
| Weihuan: nạp chương trình | chuỗi `.SEQ` nối nhiều file `.000`, mỗi chi tiết một file (vd 357试机.SEQ = B12-TH.000 thân + B12-TAY.000 tay) | [Đã kiểm chứng] ảnh |
| GD-H122S: 16 bộ dẫn sợi, racking tối đa 2 inch | theo thông số David cung cấp | [Đã kiểm chứng] David; **chưa có bằng chứng cho WSG122SV** (NotebookLM gộp chung hai máy) |

Ảnh gốc: `thong-so-may/weihuan-wsg122sv/anh-man-hinh-2026-12-03/` (repo: `docs/thong-so-may/`).

### 1.3 Công thức
- Số kim giường: `N = W(inch) × G`. 48 × 7 = 336, 48 × 12 = 576. Phép tính đúng; số kim thật của máy có thể khác khổ danh nghĩa. [Đã kiểm chứng phép tính; số liệu máy: Spec nội bộ/giả định]
- Khe kim: `P(mm) = 25,4 / G`. 7G ≈ 3,63 mm; 12G ≈ 2,12 mm. [Đã kiểm chứng phép tính]
- Quy đổi kích thước thực: `W(mm) = N / w × 10`, `H(mm) = H_hàng / c × 10`, với w, c là số mũi và số hàng trên cm. [Đã kiểm chứng phép tính; w, c của xưởng chưa có]
- Số hàng ảnh từ số kim: `N_hàng = N_kim × (c / w) × (cao ảnh / rộng ảnh)`. Đã tự kiểm lại, đúng. [Đã kiểm chứng phép tính]

## 2. Các kiểu dệt

| Kiểu | Bản chất | Điểm cần nhớ cho KnitAI | Nhãn |
|---|---|---|---|
| Plain (mặt đơn) | Mọi mũi trên một giường (thường giường trước) | Nền của mọi thứ khác | [Nguồn ngoài] |
| Rib (bo, gân) | Hai giường, cột trước và cột sau xen kẽ (1x1 là kim chẵn trước, kim lẻ sau) | Co giãn ngang tốt; vặn thừng dùng chuyển mũi + racking; trong KnitPaint bo/vặn thừng là mã mũi riêng, không phải "màu" | [Nguồn ngoài]; quyết định "lớp loại mũi riêng" là [Spec nội bộ] (c13) |
| Jacquard | 2–4 màu trên một hàng; màu không dệt mặt trước được xử lý ở mặt sau: sợi nổi (float), bag đặc, mắt chim (birdseye), thang (ladder) | Mặt sau quyết định float có "khóa" hay không (xem 2.2) | [Nguồn ngoài] |
| Intarsia | Mảng màu rời, mỗi mảng một đầu dẫn sợi, không sợi nổi mặt sau; biên giáp ranh khóa bằng edge tuck | Cần nhiều đầu dẫn sợi, tốn ray | [Nguồn ngoài] |
| Bag intarsia 2 màu | Mặt trước nền + họa tiết, mặt sau đặc đảo màu | Hengqiang cấu hình: kiểu dệt 217 (`3: 2Colors → 6: bag`), nhóm sợi cột 1 `3-3+`, cột 2 `5-5-` (ví dụ nền mã 5, họa tiết mã 3) | [Nguồn ngoài] sổ tay Hengqiang, chưa tự đọc gốc |
| Float | Đoạn sợi chạy ngang mặt sau qua các kim không tham gia | Quá dài thì giảm co giãn, dễ vướng; xử lý bằng tuck so le hoặc đổi cấu trúc mặt sau | [Nguồn ngoài] |
| Chuyển kim (transfer) + racking | Chuyển vòng giữa hai giường, có thể lệch vị trí nhờ racking | Nền của tăng/giảm mũi, vặn thừng | [Nguồn ngoài] |

### 2.1 Lập kế hoạch chuyển mũi (3 pha)
Collapse (gom mũi về giường sau) → Shift (racking) → Expand (trả về giường trước). Thuật toán từ nghiên cứu biên dịch dệt kim 3D của Disney Research, được mô tả là đã chứng minh đúng về toán. [Nguồn ngoài; chưa đọc bài gốc]

### 2.2 Float: đừng nhầm hai đại lượng
- **Float mặt sau** (đoạn sợi nổi, đo bằng số mũi) là thứ ngưỡng 3–5 (7G) và 5–7 (12G) của KnitAI nhắm tới. Các số này do dự án tự đặt, chưa có xác nhận xưởng. [Spec nội bộ/giả định]
- **Khoảng kéo sợi non-intarsia** của Hengqiang (mục 8.1.2.4 sổ tay): dưới 30 giữ nguyên, 30–80 tự chèn edge tuck/edge transfer, trên 80 cảnh báo. Đây là quy tắc của bộ biên dịch Hengqiang cho khoảng cách đầu dẫn sợi phải kéo, không phải ngưỡng float mặt sau. Đơn vị (mũi hay bước kim) chưa rõ. [Nguồn ngoài]
- NotebookLM xếp hai thứ này thành "mâu thuẫn"; thực chất chúng đo hai việc khác nhau, không loại trừ nhau. [Nghi vấn/sai ở cách NotebookLM diễn giải]
- Suy luận để kiểm (Claude, chưa có nguồn): 5 mũi × 3,63 mm ≈ 18 mm (7G) và 7 mũi × 2,12 mm ≈ 15 mm (12G), tức hai ngưỡng gần như cùng một chiều dài sợi nổi. Nếu xưởng xác nhận thì nên đặt ngưỡng theo mm rồi đổi ra mũi theo cỡ kim.
- Chọn mặt sau (bag / birdseye / ladder) đổi hẳn nghĩa của "float": cảnh báo float chỉ đúng khi mặt sau là sợi nổi thuần. [Nguồn ngoài, hợp lý về logic]

## 3. Sợi, mật độ, độ chặt

- Cỡ kim quy định khe kim và loại sợi: 7G dùng sợi to, hợp mảng màu lớn; 12G dùng sợi mảnh, giữ nét chữ/logo nhỏ. Sợi quá to cho cỡ kim thì kẹt xe dệt, đứt sợi. [Nguồn ngoài; kiến thức nền chuẩn]
- Độ chặt vải do **độ dài vòng (loop length)** quyết định. Trong KnitPaint/SDS-ONE chỉnh bằng Loop Length Number theo mã màu/cột tùy chọn (R6 độ chặt, L10 lực kéo vải đang ưu tiên kiểm). [Nguồn ngoài]; giá trị thật của xưởng chưa có (P1 câu 15)
- Đổi sợi hoặc đổi cỡ kim: **kích thước vật lý** nhân theo tỉ lệ kích thước mũi; ngược lại **số mũi/số hàng** phải nhân theo tỉ lệ nghịch (`N_đích = N_gốc × S_gốc / S_đích`). Chương 3 viết công thức số mũi theo chiều thuận (`S_đích / S_gốc`), đã sửa. [Đã kiểm chứng phép tính]
- Mật độ w×c (mũi và hàng trên cm) theo từng sợi, độ co sau giặt/hơ: **chưa có số nào**. NotebookLM cũng xác nhận không có nguồn. Cần dệt mẫu thử. [Chưa có nguồn]
- Thu nhỏ ảnh về lưới mũi: lọc Bilateral để giữ biên rồi INTER_AREA; giảm màu trong CIELAB/OKLab bằng K-Means++ có trọng số biên; **tắt Floyd–Steinberg** vì hạt 1 pixel buộc đổi sợi liên tục khi dệt. Đây là lựa chọn thiết kế hợp lý, không phải chuẩn của hãng. [Spec nội bộ]

## 4. File và bảng mã

### 4.1 Ở xưởng (ưu tiên cao nhất)
- `.dat`: file thiết kế của KnitPaint (đời cũ), David dùng để vẽ. `.000`: file chương trình nạp máy, header "SHIMA SEIKI KNICAD", lệnh theo hàng. Chuỗi `.SEQ` nối các `.000` của một đơn. [Đã kiểm chứng] David + ảnh máy
- Hướng chốt: KnitAI xuất `.dat`, mở trong KnitPaint rồi KnitPaint ra `.000`; **không tự biên dịch `.000`**. [Spec nội bộ, David chốt]
- NotebookLM mô tả `.000` là "bản đồ màu hoa văn" và `.999` là "dữ liệu gói/công nghệ" (theo luận án Curtin). Điều này **không khớp** quan sát xưởng (`.000` là chương trình máy) và chưa thấy `.999` ở xưởng. [Nghi vấn/sai] Có thể là đời phần mềm khác; cần hỏi (mục 8).

### 4.2 Sự thật đã kiểm chứng về định dạng các hãng (web, 02/12 và sau đó)
- Shima `.dat`: ảnh run-length, mỗi mã màu là một lệnh, có cột tùy chọn hai bên. `.dat` sinh từ script ngoài mở được trong KnitPaint: Auto, Execute, mô phỏng, Knitting Assist rồi ra máy (hướng dẫn Wesleyan COMP116). MIT có công cụ `dat2png`/`png2dat`. [Đã kiểm chứng]
- Thư viện `knitout_to_dat_python` (MIT, pre-alpha): đã **đọc mã**, chưa chạy; lệch bản nháp `.dat` ở palette 768 byte cố định, thứ tự hàng, bố cục Option Line; mã 13 vừa "cò dẫn sợi tự động" vừa dấu dừng. Chi tiết: `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md`. [Đã kiểm chứng]
- Shima Jacquard: "package" tự dịch hình màu thành mặt sau (mặc định 2 màu pique). KnitPaint-Online ra 09/2025; Shima làm NEURALKNIT.AI (09/2026). [Nguồn ngoài: tra web 02/12, chưa lưu nguồn trong repo; spec P5 ghi KnitPaint-Online 06/2025, chưa đối chiếu được tháng nào đúng]
- Stoll M1plus nhập BMP/TIF/PCX, 1 pixel = 1 mũi. Raynen QiLi KnitCAD: file `.KNI`; mã máy `.001` kèm CNT/PAT/PRM/SET/YAR; mở được BMP và DAT; nhập BMP có bảng dịch màu sang mã Raynen. Hengqiang 制版 980 xuất CNT, PAT. [Nguồn ngoài: tra web 02/12, chưa lưu nguồn trong repo]
- Chưa tìm được tài liệu công khai của Shima về nhập BMP. Sổ tay Hengqiang EN 2025 (87,8 MB) **chưa đọc**; trang hqcnc.cn bị proxy cloud chặn. [Đã kiểm chứng: tình trạng chưa biết]

### 4.3 Từ NotebookLM, giữ có ghi chú
- Hengqiang: `.kni` (thiết kế) → biên dịch ra `.001`, có PAT Editor và De-compiler, tự đá sợi, pleating, cancel tuck (jacquard/intarsia). NotebookLM gán `.kni/.001` cho Hengqiang, còn kiểm chứng 02/12 gán cho Raynen; **chưa rõ hãng nào, có thể hai hãng dùng tên giống nhau do cùng nguồn gốc**. [Nghi vấn/sai ở chỗ gán hãng; chức năng: Nguồn ngoài]
- Hengqiang tự gán đầu dẫn sợi theo mã màu khi không chỉ định: 231→1, 233→3, 235→5, 237→7, 241→9, 243→11, 245→13, 247→15; 211→1, 213→3, 215→5. Giữ nguyên vì David đã nêu cần giữ, nhưng chỉ áp dụng nếu bo mạch thật là Hengqiang; bo Weihuan (x2 David chưa chắc) có giao diện kiểu Shima và chưa có bảng này. [Nguồn ngoài, sổ tay Hengqiang]
- Bảng mã mũi KnitPaint 0–255 và Option Line: dùng tài liệu riêng `tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md`; trong đó mã nâng cao và cột tùy chọn vẫn "chưa kiểm chứng" cho tới khi có `.dat` thật.
- BMP xuất: 8-bit indexed hoặc 24-bit không nén, 1 pixel = 1 mũi. NotebookLM nói "tương thích tuyệt đối với APEX3, HQ-PDS, KnitCAD": **chưa ai thử**, mã màu có thể bị CAD hiểu thành lệnh mũi. [Nghi vấn/sai]
- Quy ước tên file gói `<7G|12G>-<mã bài>-<tên bài>` (vd 12G-A1-TAYTREN; "B12" là 12G + mã mẫu). [Spec nội bộ, David trả lời x23]

## 5. Quy trình CAD đến máy

### 5.1 Chuỗi biên dịch nói chung [Nguồn ngoài]
1. Cắt mẫu thành từng hàng dệt; hàng ngắn dệt cùng hàng lân cận.
2. Xử lý biên mảnh dệt theo tình trạng chiếm kim; chèn stash/unstash sợi để giảm căng.
3. Lập kế hoạch chuyển mũi 3 pha (mục 2.1); kiểm va chạm kim giường trước/sau theo racking; báo hàng và nguyên nhân khi lỗi.
4. Sinh mã thấp: Knitout `.k`, `.001`, `.dat`, `.000`.
5. Nên **đảo chiều xe dệt** giữa các lượt liên tiếp dùng cùng đầu dẫn sợi, nếu không sợi bị kéo căng thành float dài.

### 5.2 Luồng thực tế ở xưởng [Đã kiểm chứng phần `.000` → `.SEQ` → máy Weihuan qua ảnh máy 03/12; bước KnitAI → `.dat` → KnitPaint chưa chạy thử, chờ G0]
Thiết kế (KnitAI → `.dat`) → KnitPaint (Auto, Execute, mô phỏng, Knitting Assist) → `.000` cho từng chi tiết → `.SEQ` ghép chi tiết → nạp vào máy Weihuan (cổng nạp: chưa có ảnh FILE OPERATION).

### 5.3 Điểm cơ khí cần canh
- `in[hook]` của Knitout chỉ **đánh dấu** đầu dẫn sợi sẽ vào ở lượt dùng kế tiếp, không thả ngay; Hengqiang/Raynen tự quyết thời điểm kẹp/đá sợi theo khoảng cách. NotebookLM gọi đây là "mâu thuẫn", nhưng là khác tầng (đặc tả file trung gian so với hành vi bộ biên dịch). Chỉ cần nhớ khi viết bộ xuất Knitout. [Nguồn ngoài]
- Chiều racking dương (giường sau sang trái hay phải): **chưa chốt**. Đặc tả Knitout tự nêu đây là câu hỏi mở. NotebookLM chương 6 khẳng định "KnitScript và Shima quy ước dương = giường sau sang phải" chỉ dựa trên một dòng chú thích trong ví dụ code; không đủ làm bằng chứng. [Nghi vấn/sai] Mỗi máy cần kiểm bằng thử thực tế hoặc tài liệu máy.
- Tràn bộ nhớ điều khiển: một luận án (Curtin) ghi mẫu hình nón dài 9 m bị tràn bộ nhớ máy vì dữ liệu mỗi hàng khác nhau nên không nén theo lặp được. Chưa biết giới hạn bộ nhớ của Weihuan (ảnh Drive Information có số 06376, có lẽ là tổng số hàng). Chỉ liên quan khi làm v1.5 (mô phỏng chạy máy) hoặc mẫu rất dài. [Nguồn ngoài]

### 5.4 Các lỗi hay gặp (rút từ chương 5, đã lọc)
Float quá dài; quá nhiều màu trên một hàng so với số đầu dẫn sợi; cụm 1–2 mũi lẻ (do giảm màu có dithering); va chạm kim khi racking; kéo sợi quá xa (Hengqiang cảnh báo trên 80); nét chữ mảnh bị lọc nhiễu làm đứt. Các ngưỡng cụ thể của KnitAI nằm ở mục 7.

## 6. Nguồn mở, dữ liệu, AI

### 6.1 Dùng được
| Thành phần | Dùng để | Nhãn |
|---|---|---|
| Knitout (`.k`, văn bản ASCII lệnh dệt trung gian) | Định dạng trung gian, có nhiều công cụ | [Nguồn ngoài] |
| KnitScript (DSL kiểu Python, biên dịch ra Knitout; có Multi-Sheet Gauge cho ống bo) | Tham khảo cách mô tả cấu trúc, v1.5 | [Nguồn ngoài] |
| `virtual-knitting-machine`, `knit-graphs` | Mô phỏng/kiểm đồ thị mũi dệt | [Nguồn ngoài] |
| `knitout_to_dat_python` (MIT) | Tham chiếu ghi `.dat`; khi kế thừa mã phải ghi nguồn, giữ license | [Đã kiểm chứng] (đọc mã) |
| Biên dịch dệt kim 3D của Disney Research | Ý tưởng chuyển mũi, DTW giới hạn co giãn | [Nguồn ngoài] |
| Huang và cộng sự: giảm màu + dithering theo năng lượng cảm nhận (ICM, khởi tạo Median-Cut) | Tham khảo; KnitAI tắt dithering nên chỉ lấy ý tưởng trọng số biên | [Nguồn ngoài] |
| yarnbank (đám mây sợi của Shima SDS-ONE APEX) | Biết để đối chiếu, chưa dùng | [Nguồn ngoài] |

### 6.2 Lớp AI
David chốt: không dùng API trả phí mặc định; AI dạng plugin (bộ luật tích hợp mặc định, Ollama local, Gemini free tier, Claude API tùy chọn sau); công cụ kiểu KnitPaint làm thành lệnh engine cho AI gọi. [Spec nội bộ, David chốt 03/12]

### 6.3 Đã loại
Chương 6 viết nhiều về RAG hỗn hợp (Vector RAG, GraphRAG, đồ thị tri thức doanh nghiệp), tuân thủ EU AI Act/GDPR, đọc robots.txt/ai.txt. Phần này không áp dụng cho app nội bộ xưởng (David chốt 02/12: không làm SaaS, không bản thương mại) và không dựa trên nguồn dệt kim, nên bỏ. Nếu sau này cần chatbot tra cứu sổ tay thì một vector search đơn giản là đủ; mở lại khi có nhu cầu thật.

## 7. Bảng ngưỡng và quy tắc kiểm (toàn bộ là nội bộ, trừ khi ghi khác)

| Đại lượng | Giá trị đang dùng | Nhãn / ghi chú |
|---|---|---|
| Float tối đa `L_max` | 7G: 3–5; 12G: 5–7; mặc định K8 = 5 | [Spec nội bộ/giả định] chờ xưởng; nên theo cấu trúc mặt sau |
| Số màu tối đa mỗi hàng `K_row` | 2–4 | [Spec nội bộ/giả định] phụ thuộc số đầu dẫn sợi thật |
| Cụm nhiễu nhỏ `A_min` | thanh trượt 1–6 mũi | [Spec nội bộ] |
| Lọc Mode | cửa sổ 3×3, giữ điểm thuộc nét liên tục | [Spec nội bộ] |
| Số màu sau giảm | K = 2–8 | [Spec nội bộ] |
| Kéo sợi non-intarsia (Hengqiang) | <30 / 30–80 / >80 | [Nguồn ngoài] (xem 2.2, không phải float) |
| Mật độ w×c | trống | Chưa có số, chờ dệt mẫu |

K1–K10 và EX1–EX6 định nghĩa ở spec (A-section); tài liệu này không lặp lại. Các mức tự đặt của NotebookLM như `A_min` 2–3 cho 7G và 4–6 cho 12G, `L_max` cố định 4 (7G) và 6 (12G): xem mục 8, đã bỏ.

## 8. Các điểm đã sửa hoặc loại so với NotebookLM (23)

Sai dữ kiện đã biết:
1. "Shima SSG122SV" không có; máy là WEI HUAN WSG122SV (Weihuan).
2. GD-H122S gọi là máy Shima (chương 4): đúng là JINHAO/Jomda (Shaoxing Jinhao).
3. `.000` bị mô tả là "bản đồ màu hoa văn" (chương 1, 4): ở xưởng là file chương trình máy, header "SHIMA SEIKI KNICAD".
4. `.dat` chỉ ghi là "bộ ghi nháp nạp máy": `.dat` là file thiết kế của KnitPaint; bản nháp bộ ghi chưa kiểm chứng.
5. `.999` ("dữ liệu gói") và cặp `.000/.999` từ luận án Curtin: không khớp xưởng, hạ xuống nghi vấn.
6. Gán `.kni/.001` cho Hengqiang trong khi kiểm chứng gán cho Raynen: để mở.
7. "Tuck = 提花/集圈" (chương 5): 提花 là jacquard; tuck là 集圈.

Vòng lặp nguồn (spec của chính dự án bị gắn [A]), đã hạ nhãn hoặc bỏ:
8. 336/576 kim: hạ xuống giả định.
9. Ngưỡng float 3–5 / 5–7 và mặc định 5.
10. `K_row` 2–4 và `A_min` 1–6, Mode 3×3, K = 2–8.
11. K1–K10, EX1–EX6 cùng toàn bộ "trạng thái PR #1…#18, merged" (bỏ, dẫn sang spec).
12. Quy ước tên file, "bản dùng thử v0.4", `pending_workshop`, tên nhánh `claude/dat-writer-draft` trong thân tài liệu.
13. Phần "Hậu quả kiến trúc: hai lớp dữ liệu" (chương 4): giữ ở dạng quyết định nội bộ, không phải bằng chứng.

Diễn giải sai hoặc tự mâu thuẫn:
14. "Mâu thuẫn" float 5 mũi so với 30/80 của Hengqiang: hai đại lượng khác nhau (mục 2.2).
15. "Mâu thuẫn" `in[hook]` so với Hengqiang: khác tầng (mục 5.3).
16. "Racking dương = giường sau sang phải" (chương 1, 6): chưa chốt; Knitout tự nêu là câu hỏi mở.
17. Kim 85–394 của Weihuan bị so với "số kim cố định của Shima/Cixing" như một mâu thuẫn (chương 3, 4): đó là vùng mẫu, không phải giới hạn giường.
18. Công thức đổi mật độ theo sợi viết ngược chiều cho số mũi (chương 3): đã sửa (mục 3).
19. Gộp 16 đầu dẫn sợi/racking 2 inch của GD-H122S sang WSG122SV và Weihuan: chỉ GD-H122S có bằng chứng.
20. Khẳng định BMP "tương thích tuyệt đối" ba CAD: chưa thử.
21. Số tự đặt của NotebookLM (`A_min` 2–3 cho 7G, 4–6 cho 12G; `L_max` 4 và 6): bỏ.

Nội dung không liên quan:
22. RAG/GraphRAG, EU AI Act, GDPR, robots.txt/ai.txt: bỏ (mục 6.3).
23. Lặp lại: bảng thuật ngữ, bảng 7G/12G và công thức pitch xuất hiện ở cả 6 chương, gộp còn một chỗ; mô tả Bilateral/INTER_AREA/CIELAB/CCA nhắc 5 lần, gộp ở mục 3.

## 9. Câu hỏi còn mở

Đã có trong Phiếu chốt theo project memory: c1 (có 5G không), c11 (đẩy thẳng main), x5/x6 (mật độ trên 10 cm), d2, x21/x22 (ảnh MACH. TUNE + FILE OPERATION), cùng file `.dat` thật (P1 câu 15) và bộ `.SEQ + .000` của một đơn.

Câu hỏi mới phát sinh từ việc lọc tài liệu, đề xuất thêm vào Phiếu chốt (khi thêm cần so lại với 48 câu hiện có để tránh trùng):

| # | Câu hỏi | Ai trả lời |
|---|---|---|
| N1 | Racking dương trên WEI HUAN và GD-H122S: giường sau sang trái hay phải? Có ảnh/mục nào trong menu hiển thị chiều không? | Thợ máy |
| N2 | Thư mục KnitPaint ở xưởng có file `.999` không, nếu có thì chứa gì? Một đơn ra máy gồm những file nào ngoài `.SEQ` và `.000`? | David/thợ |
| N3 | Mặt sau Jacquard xưởng hay dùng cho 7G và 12G: sợi nổi, bag đặc, mắt chim hay thang? Float tối đa thợ chấp nhận cho từng loại, với wool và acrylic? | Thợ máy |
| N4 | Độ co sau giặt/hơ theo từng sợi (wool, acrylic, cotton) của xưởng; có bảng đo cũ không? | Thợ máy, dữ liệu xưởng |
| N5 | Giới hạn bộ nhớ/số hàng của bo Weihuan khi nạp `.000` dài; số 06376 trên Drive Information nghĩa là gì? | Thợ máy |
| N6 | Số đầu dẫn sợi thực dùng được trên mỗi máy (8 hay 16) và số màu tối đa mỗi hàng thợ vẫn dệt ổn định | Thợ máy |
| N7 | Bo mạch điều khiển thật của WSG122SV và GD-H122S là hãng nào (để biết bảng mã màu → đầu dẫn sợi nào áp dụng) | David (liên quan x2) |
| N8 | Khi nạp BMP hiệu chuẩn (`calibration_8bit.bmp`) vào KnitPaint, mã màu hiện thành lệnh mũi hay giữ nguyên chỉ số? | David (làm thử) |
| N9 | Bản KnitPaint đang dùng là đời nào (tên, phiên bản) để đối chiếu bảng mã và định dạng `.dat` | David |

Việc nên làm trước khi tin vào bất kỳ ngưỡng nào ở mục 7: lấy được `.dat` thật, bộ `.SEQ` + `.000` và dệt mẫu thử 7G/12G để đo w×c, float, co rút.
