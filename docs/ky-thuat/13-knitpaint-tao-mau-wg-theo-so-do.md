# 13. KnitPaint: tạo mẫu WG theo số đo (kiểu áo, bảng số đo, khởi tạo, WG Knit Set)

Bản 1.0, 10/12/2026. Nguồn: help `KnitPaintE.chm` (version A-56, © 2000–2007), nhóm trang `Newmake_WG__*`, `K_Paint_WG__*`, `Edit__WG_Patt_Conversion*`, `Edit__Make_Size_Data*`. **Đã đọc**: giải thích kiểu áo, WG Base Parameter, bảng số đo (ảnh màn hình), nhập gauge, màu vẽ A–K, Outline Adjust, WG Knit Set (rib, narrow, sleeve connect, shoulder, doubling, wide, turtle, U/V neck, SP_NECK, parachute, stripe), quy trình ghép mẫu cấu trúc lên mẫu nén. **Chưa đọc**: Epaulet/3D sleeve/T sleeve/Arm Hole C chi tiết, pants và skirt, SWG021/041 (găng, mũ, tất), `Edit__WG_Patt_Conversion_Slide`/`Front_Body`/`Back_Body`. **Danh sách thuật ngữ số đo (Terms of measurement) là hoạt họa Flash (`size_input_terms_WG_e.swf`), không đọc được ở dạng văn bản**; các tên số đo ở mục 3 lấy từ ảnh chụp màn hình bảng số đo. Nhãn: **[Đã kiểm chứng]** = đọc đúng trang help.

> **Ý chính**
> - Quy trình KnitPaint WG là chuỗi **New → Size Input → Gauge Input → Initialize & Outline Adjust → WG Knit Set → (Pattern Adjust And Draw) → Dev/Auto Process**. Mỗi bước sinh dữ liệu riêng: bảng số đo `.SCH`/`.csv`, gauge `.GPW`, mẫu nén theo số mũi/hàng.
> - **Đây chính là mô hình "số đo + mật độ → số mũi/hàng/lịch giảm"** mà KnitAI định làm: nhập cm (chiều dài thân, rộng ngực, rộng vai, nách thẳng…) và gauge (mũi/cm, hàng/cm) rồi chương trình đổi sang mũi và hàng, vẽ đường giảm theo từng bộ phận. **Nhảy size** làm bằng bảng nhiều cột S/M/L/LL và USER.
> - **Kiểu áo** quyết định cách nối thân–tay: Raglan, Set in A / A1, Set in B / B1, Epaulet, Parachute, 3D sleeve, T sleeve; Sleeveless A/B; Bottom (váy, quần); One piece (đầm). Hai khái niệm quyết định hình dáng nách: **tỉ lệ dệt (knitting ratio) tay : thân : số mũi giảm tay** (1:1:1, 2:4:3, 1:3:2, 1:5:3, 1:7:4, 2:4:2, 0:8:6 cho T sleeve) và **Machi** (khâu nối thân với tay).
> - **Màu vẽ cố định** trên mẫu WG: 255 bề rộng đỉnh tay / chênh dài trước-sau, 201 số hàng theo tỉ lệ, 253 flechage 2 hàng, 251 hàng nách thẳng (chuyển mũi), 252 hàng nách thẳng (Machi), 99 thân ở Machi, 190 kim không dệt (rib lẻ), 250 biên cổ cao, 254 biên parachute.
> - Mọi giá trị dệt (số mũi giảm mỗi bước, loại chuyển mũi, kiểu rib, kiểu bind off) đều là **lựa chọn có tên** trong WG Knit Set, không phải số tự do: KnitAI nên mô hình hóa theo đúng danh sách lựa chọn này.
> - Hệ này gắn máy WG (FIRST, SWG-X, New SWG-V, New SES-C/S WG); máy xưởng GD-H122S không phải máy WG. Dùng làm **tài liệu thiết kế cho module tính dáng**, không bắt chước giao diện.

## 1. Quy trình tạo mẫu WG

[Đã kiểm chứng] `Newmake_WG__WG.htm`, `Newmake_WG__WG_shoki.htm`, `Newmake_WG__size_input.htm`, `Newmake_WG__gauge_input.htm`

1. **New / WG**: đặt tên mẫu, thư mục lưu (tự tạo thư mục trùng tên mẫu), loại máy (Select Machine), **Shape**: Sweater (thân trước, thân sau, tay), Sleeveless (thân trước, sau), Bottom (váy hoặc quần), One piece (đầm làm từ mẫu sweater/sleeveless có sẵn); chọn **style** từ danh sách.
2. **WG Base Parameter** (cùng trang Size Input): loại cổ, kiểu dệt cổ, kiểu nối tay, tỉ lệ dệt, vai (mục 2).
3. **Size Input**: nhập số đo (cm) trong bảng; xem hình mẫu bên trái; *Decide* vẽ lại, *Execute* áp dụng. Lưu thành `.SCH` (grading theo công thức) hoặc `.csv` (grading theo đường).
4. **Gauge Input**: nhập "số mũi trên số cm" cho từng phần: thân trước, thân sau, tay (cổ cao thêm ô cổ). Có thể lấy đối xứng nửa thân. Đường phụ màu **248** hiện khi đổi sang mẫu mũi, thành mũi trước khi sang S paint. *Rib size setting*: tick thì nhập gauge của rib, không tick thì chiều cao *Ground* khớp với *Rib size*. File gauge lưu dạng `BODY1.GPW`.
5. **Initialize & Outline Adjust**: khởi tạo mẫu, chỉnh đường nách, đỉnh tay, giảm mũi (mục 5). **Chạy lại mỗi khi đổi bề rộng hoặc chiều dài**; chạy sẽ khởi tạo lại mẫu nên lưu bản cần giữ trước (có thể UNDO).
6. **WG Knit Set**: chọn kiểu dệt cho từng bộ phận (mục 6).
7. **WG Pattern Adjust And Draw**: ghép mẫu cấu trúc (base pattern) lên mẫu nén trước/sau (mục 7).

![Hình 13.1. Hộp thoại Size Input / WG: hình mẫu, tham số cơ bản (Style, Collar, Knitting Ratio, Front/Back Shoulder) và bảng số đo S/M/L/LL. Nguồn: `size_input.jpg`.](hinh/package/kpwg-size-input.png)

![Hình 13.2. Hộp thoại nhập gauge. Nguồn: `gauge_input.jpg`.](hinh/package/kpwg-gauge-input.png)

## 2. Kiểu áo và tham số cơ bản (WG Base Parameter)

[Đã kiểm chứng] `Newmake_WG__style_explanation.htm`, `Newmake_WG__size_input_initialize.htm`

| Kiểu | Đặc điểm | Ghi chú |
|---|---|---|
| **Raglan** | Cổ V hoặc tròn (tròn dùng cho cổ cao). Có **Raglan straight length** (đường thẳng từ điểm cổ đến nách thẳng, tự tính) và **Under arm position from top**: nhập thì grading bỏ qua kích thước nối tay, vai rơi, rộng vai | Phần trên của thân trước: thân sau và mũ tay sau **giảm mũi**, mũ tay trước **flechage**. Vẽ **253** trên đỉnh thân trước để tạo chênh số hàng trước-sau, dệt flechage đúng số hàng đó; không để **255** còn trên đỉnh thân |
| **Set in A** | Vai rơi cùng hình trước và sau; hàng cuối vai dệt bằng bind off | Có *Difference of length (B>F)* (chỉ khi thân trước ≤ thân sau; chiều dài thân là trung bình); *Curve part/A.H. depth ratio* (tỉ lệ độ dài đường cong nách trên chiều sâu nách) |
| **Set in A1** | Set in A nhưng đổi hình nách và mũ tay | Nách trước (F) và sau (B) **khác hình** để tay tiến ra trước; 3 loại giấy mẫu (SETINA1_SJ1, SJ2 cho single jersey, SETINA1_RB1 cho rib); cổ V, tròn, hoặc cổ dệt (cổ cao, chỉ SJ1); tỉ lệ dệt mũ tay chỉ 1:1; chiều cao tự chỉnh bằng *extra knitting*; vị trí **notch** đánh dấu bằng đường notch. Khi mới khởi tạo khuyến nghị: nhịp giảm nách/tay = 2 mũi và bật "Reverse" cho Narrowing sleeve; single jersey vẽ màu **116, 117** ở "Sleeve narrowing" của Slide Process để tránh giãn; rib: vẽ miss màu **117** ở nách có thể khó dệt |
| **Set in B** | Thân trước **không** có vai rơi; thân sau tạo vai rơi bằng giảm mũi | Rộng cổ sau thân trước (rộng trong của màu 0) và rộng cổ sau thân sau (khoảng giữa màu 255) phải thỏa **sau = trước + 2 đến 8** (1 đến 4 mỗi vai) |
| **Set in B1** | như B, có thêm nách khác hình | *A.H. ... F and B with different shapes*: thêm chênh trước-sau ở nách cho Machi on body and sleeve A (giá trị cố định) |
| **Epaulet, Parachute, 3D sleeve, T sleeve** | dạng đặc biệt | Parachute chia **2–8 panel** (váy 2–12 panel) |
| **Sleeveless A, B** | không tay | *A.H. Start*: Arm Hole A = bind off ngang ở đầu nách; Arm Hole B = dệt chỉ phế hai bên thân rồi nối thân bằng Machi |

![Hình 13.3. Nách Set in A1 loại single jersey 1. Nguồn: `asj1.jpg`.](hinh/package/kpwg-setin-a1-sj1.png)

![Hình 13.4. Nách Set in A1 loại single jersey 2. Nguồn: `asj2.jpg`.](hinh/package/kpwg-setin-a1-sj2.png)

![Hình 13.5. Nách Set in A1 loại rib. Nguồn: `arb1.jpg`.](hinh/package/kpwg-setin-a1-rib.png)

![Hình 13.6. Set in B: quan hệ rộng cổ sau thân trước. Nguồn: `set_in_b_notice_f.jpg`.](hinh/package/kpwg-setin-b-front.png)

![Hình 13.7. Set in B: rộng cổ sau thân sau. Nguồn: `set_in_b_notice_b.jpg`.](hinh/package/kpwg-setin-b-back.png)

**Tham số cơ bản trong WG Base Parameter** (xuất ra file SCH): [Đã kiểm chứng]
- **Collar Type**: U/V Neck; *Turtle (No pattern)* = thêm mẫu cổ khi đổi từ Knit Paint sang S paint, chỉnh kích thước cổ bằng dữ liệu jump economizer khi dệt; *Turtle (Pattern)* = hiện mẫu đặt ở Gauge Input (không hỗ trợ parachute và 3D sleeve).
- **Collar Knit**: Normal, SP Neck A, SP Neck B (B chỉ cho New SES-C WG, New SES-S WG, New SWG-V).
- **Sleeve Connect** (nối tay vào thân): *Normal* không Machi; *Machi on body*; *Machi on body & sleeve A*; *type 2* (hình khác, dệt lâu hơn nhưng bền hơn, thêm extra knitting); *B* (Machi bên thân, giảm mũi bên tay); *C+D* (chỉ FIRST all needle). Machi D = tạo mũi pick-up giữa tay và thân trước khi nối; Machi C dệt theo tỉ lệ **2 : 10 : 4 : (5+4)** = dệt tay : dệt trên phần trượt : dệt thân : số mũi giảm (tay + thân).
- **Knitting Ratio** (hàng dệt tay : hàng dệt thân : số mũi giảm tay mỗi bước ở nách): Set in B và Epaulet A có 6 loại **1:1:1, 2:4:3, 1:3:2, 1:5:3, 1:7:4, 2:4:2**; Set in A thêm **0:8:6 (T sleeve)**, khi chọn thì *Sleeve width* và *Length of flat sleeve cap* tự đặt.
- **Front shoulder** (Set in B): 2 mũi/2 hàng hoặc 1 mũi/2 hàng. **Back shoulder** (Set in B): 4, 2 hoặc 3 mũi mỗi 2 hàng.
- **Flat sleeve cap** (Set in A): **0:1:1, 0:4:3**, thêm **0:3:2, 0:2:1** (chỉ FIRST 1x1, New SWG-V, New SES-SWG; trừ FIRST all needle): giảm bao nhiêu mũi khi dệt bấy nhiêu mũi thân, **không dệt mũ tay**.

## 3. Bảng số đo (Size Input / Measurement table)

[Đã kiểm chứng] `Newmake_WG__size_input_table.htm`, `Edit__Make_Size_Data.htm` và ảnh màn hình

- Có các cột **BASE**, **USER**, **S**, **M**, **L**, **LL** (tên đổi được bằng nhấp đúp). Sửa số trên cột **USER** rồi *Decide* để xem hình, *Execute* để áp dụng. Có thể lưu tới 5 bộ số đo.
- Ô màu phân loại: ô **không phản ánh vào mẫu** (nhập giá trị ở ô màu khác thì mới có tác dụng), ô **chỉ hiển thị** (không nhập được).
- Các mục số đo thấy trong ảnh màn hình (Set in B): BODY LENGTH, CHEST WIDTH, SHOULDER WIDTH, BACK NECK WIDTH, FRONT NECK DEPTH, BACK NECK DEPTH, SP_NECK WIDTH, STRAIGHT ARM HOLE, BIND OFF WIDTH, CURVE PART/A.H. DEPTH RATIO, HEM WIDTH, HEM RIB LENGTH, SLEEVE LENGTH, SLEEVE WIDTH, CUFFS WIDTH, CUFFS RIB LENGTH, SLEEVE EXPAND WIDTH (ARM WID.), ARM LENGTH (PAIR WITH ARM WID.), ... Danh sách đầy đủ ở hoạt họa Flash, chưa đọc.
- **Sleeve expand width**: số dương thêm, âm bớt bề rộng giữa hai điểm C và D (đo tại điểm giữa A và B, vị trí C). **Arm length**: đổi vị trí đo bề rộng tay; nhập *Arm length* thì ô thành *Arm width* (bề rộng cả mẫu gồm cả phần phình), phải nhập kèm. Nhờ hai ô này đổi được hình tay.
- **SP_NECK width**: rộng cổ đặc biệt; không nhập thì hộp thoại hỏi; raglan thì nhập số mũi ở Outline Adjustment.
- **Difference of body length (B>F)** (Set in A, Armhole A/B của sleeveless): số mũi hai thân lệch nhau theo chiều hàng; chiều dài thân là trung bình, chỉnh tiếp được sau khi đổi sang mũi.
- Ghi chú: ô *Comment*, *Item No.* (mặc định = tên mẫu), nhập theo chiều dọc hoặc ngang bằng Enter, ghi vào file SCH để dùng ở phần mềm PGM.
- Grading bằng **Rule Formula Grading (.sch)** hoặc **Line Grading (.csv)**.

![Hình 13.8. Tham số cơ bản (Style, Collar, Knitting Ratio, Shoulder). Nguồn: `size_input_01.jpg`.](hinh/package/kpwg-base-parameter.png)

![Hình 13.9. Sleeve expand width = 0. Nguồn: `sode_0.jpg`.](hinh/package/kpwg-sleeve-0.png)

![Hình 13.10. Sleeve expand width dương. Nguồn: `sode_p.jpg`.](hinh/package/kpwg-sleeve-plus.png)

![Hình 13.11. Sleeve expand width âm. Nguồn: `sode_m.jpg`.](hinh/package/kpwg-sleeve-minus.png)

## 4. Màu vẽ cố định trên mẫu WG

[Đã kiểm chứng] `K_Paint_WG__WG_drawing.htm`

| Ký hiệu | Màu | Ý nghĩa |
|---|---|---|
| A | **255** | Bề rộng đỉnh tay. Tự hiện trong Outline Adjust, thường không cần vẽ |
| B | **201** | Số hàng theo tỉ lệ dệt (knitting ratio) |
| C | **201** | Phần có tỉ lệ tay:thân khác |
| D | **253** | Flechage 2 hàng: vai rơi Set in A, flechage mũ tay Set in B1, flechage trước parachute, chênh trước-sau của raglan, hàng flechage trước bind off |
| E | **255** | Chênh dài thân trước và thân sau; ở thân sau gồm cả phần dốc vai khi dệt vai sau |
| F | **251** | Hàng nách thẳng (chuyển mũi). Luôn vẽ 1 hàng, bề rộng đối xứng |
| G | **252** | Hàng nách thẳng (Machi). Bình thường 1 hàng; Machi on body and sleeve A: 3 hàng (2 hàng nếu type 2 không có neck drop); Machi on body và sleeve B: số hàng bằng bề rộng machi |
| H | **99** | Phần thân của vùng dệt Machi on body |
| I | **190** | Vị trí kim không dệt khi rib lẻ: FIRST 1x1 và New SWG-V ở trái thân (trước khi nối tay), ngoài tay, cổ cao; **SWG-X ở phải** |
| J | **250** | Đường biên giữa cổ cao (hoặc 3D sleeve) và thân; thường 2 hàng × số hàng của bề rộng vai, thêm hàng nếu trước sau lệch |
| K | **254** | Đường biên giữa parachute và thân, giữa parachute và cổ; thường 2 hàng × số hàng bề rộng mẫu |

![Hình 13.12. Mẫu Set in A với nhãn A, B, D, F, G. Nguồn: `set_inA.jpg`.](hinh/package/kpwg-set-in-a.png)

![Hình 13.13. Mẫu Set in B. Nguồn: `set_inB.jpg`.](hinh/package/kpwg-set-in-b.png)

![Hình 13.14. Biên cổ cao (màu 250). Nguồn: `tutle_eri.jpg`.](hinh/package/kpwg-turtle-border.png)

![Hình 13.15. Rib lẻ: kim không dệt (màu 190). Nguồn: `odd_rib.jpg`.](hinh/package/kpwg-odd-rib.png)

## 5. Initialize & Outline Adjust

[Đã kiểm chứng] `K_Paint_WG__Initialize_WG*.htm`

Hộp thoại có nhiều thẻ theo kiểu áo: **Initialize** (rib type, giống mục 6.1), **General** (căn chỉnh: *Alignment of Narrowing (Collar)* Not Exec. hoặc S Curve, tăng nhịp từ trên xuống 2 hàng, tối thiểu 2 hàng, trên hàng chẵn), **Set in A / B** (width of sleeve top, **No. of courses (knitting ratio)**, **Diff. of course no. on F and B**, chênh trước-sau), **Narrow** (nhịp giảm từng phần; *Pitch Change* đổi nhịp theo mũi rib; *Adjust only*; 1 Stch.), **Epaulet** (epaulet width a, số hàng b theo màu 201), **3D Sleeve** (shoulder line narrow, 3D sleeve 1 và 2 narrow), **Machi** (chỉ FIRST all needle: Machi C số hàng, Machi D số mũi pick up), **T Sleeve / Arm Hole C** (width of sleeve top; ưu tiên bề rộng tay hay bề rộng rib nách), **Arm Hole** (Set in A1/B1: **flat sleeve cap start position** = số hàng từ đỉnh tính vị trí bắt đầu dệt vai trước, mặc định là đường notch), **Neck Start** (**No. of V sep. courses**: số hàng dệt C trước lần giảm đầu tiên của cổ V; **No. of separate courses** cho cổ U). Có **Menu after executing** (Doubling Set, Slide Process: trượt phần mũi sau theo mũi tên của từng phần). Có mục riêng cho nách khác hình của sleeveless (mỗi phần tự chỉnh khi chạy). Có "Warning and Error (Outline Adjust)".

## 6. WG Knit Set (chọn kiểu dệt từng bộ phận)

[Đã kiểm chứng] `K_Paint_WG__WG_knitting_*.htm`. Hộp thoại có Bed Length (FIRST, SWG-X: chiều dài giường kim), Default, Save, Load. Menu thay đổi theo Method, Knit Pattern, Knit Rate.

### 6.1 Rib
- **Rib Type**: *Setup 1* (set up + tubular 3 hàng cho thân trước và sau), *Setup 2* (5 hàng; không cho FIRST all needle và SWG-X); *1x1, 2x2, 2x1, 3x3 RIB* (từ set up tới tubular rồi rib; 2x1 không cho FIRST all needle, SWG-X, New SES-C WG, váy, quần; 3x3 không cho FIRST all needle và váy); *Tubular (1x1)* chỉ SWG-X; *Tubular (Ladder Backing 1x1)* chỉ FIRST 1x1; *Back Half Tubular* chỉ váy (chống cuộn mép set up); *Garter* chỉ váy; *Single jersey roll* (set up bằng interlock, gấu tự cuộn; chỉ FIRST all needle và S18); *Rib linking* (set up bằng single jersey, gấu gập lên rồi linking; chỉ FIRST all needle và S18); *Setup (1x1)*, *1x1 Rib (1x1)*, *2x2 Rib (1x1)* (chỉ FIRST và all needle); *TYPE A* (dệt bằng giường dưới; chỉ SWG-X 12 và 15G).
- **With prevention of curling** (FIRST, New SES-SWG, New SWG-V): chống cuộn gấu.
- **Carrier**: *Normal* (cùng carrier cho gấu và ground, không plating); *Elastic Yarn* (dệt 2 hàng mỗi thân trước và sau bằng sợi đàn hồi).

![Hình 13.16. Back half tubular (váy trước). Nguồn: `back_half_tubular.gif`.](hinh/package/kpwg-back-half-tubular.png)

### 6.2 Narrow, Wide, Under Arm
- **Narrow** (Waist, Sleeve, Arm Hole, Collar): *Trs. Num.* nhập số mũi chuyển theo chiều ngang, tối đa 4 dòng (nhập rồi Enter, Enter lần nữa để kết thúc); nhập **1 ở Waist = outside narrowing**. *Reverse* đảo mũi chồng sau chuyển mũi; *Use 191–193 Colors* dùng màu 191–193 cho giảm mũi (không Slide Process cho giảm tay); *Adjustment of slide stitch on sleeve top* giảm dần số mũi giảm ở đỉnh tay. Quần có Leg line trong/ngoài, Hip line, Center line.
- **Wide**: Waist, Sleeve, Arm Hole, Collar có *Inside Widening* (tăng bằng chuyển mũi; không tick là outside widening: để mũi trên kim trống rồi chuyển); *No. of trs. stitches*; *Use the Narrowing value* (số chuyển = số giảm). **Inside Wide Type**: FIRST: lấp lỗ bằng *split stitch*, *TRJ* (transfer jack), *Lower Bed* (mặc định); SWG-X: lấp lỗ bằng pick-up do kick back: *Half Twisting*, *Filling after stitch move A* hoặc *B* (B dễ hơn A).
- **Under Arm** (đầu nách): *Bind Off* (không gia cường), *Cable* (bắt chéo mũi trước sau cho chắc), *Strong Type* (kick back sợi); *Sep. Course Num.* = số hàng từ đầu nách tới lần giảm đầu tiên (không hiện khi nhịp ≥ 3 vì dùng bind off).

### 6.3 Nối tay (Sleeve Connect), vai, doubling
- **Sleeve Connect**: *Knotting* (xử lý sợi thừa khi yarn out sau khi nối); *Type 1* = phần chồng thân và tay dệt 1x1; *Type 2* = 1x1 rồi dệt 1x1 lần nữa phía ngược lại (**mặc định**); **Move Type**: Normal, *2 Stitches* (khoảng giữa tay và thân là 2 mũi, nhịp chuyển ngắn), *With stitch move on sleeve* (chèn 6 mũi giữa tay và thân, chuyển 2 mũi ba lần; không cho nách khác hình).
- **Shoulder**: *Shoulder Bind Off With Pick Up Stitch* (Set in A: bind off sau khi pick-up mũi ngoài; xong thì cast off); **Back shoulder**: số mũi chuyển khi dệt vai sau; **Overlapped Type** (kiểu chồng mũi): *Normal*, *Reverse*, *Rev→Normal* (xen kẽ); với Set in B và Sleeveless B: 2 mũi/2 hàng chỉ có Type 3, 3 mũi/2 hàng chỉ có Type 5, 4 mũi/2 hàng có các loại còn lại; Set in B1 có *Bias* (chuyển 1 mũi trong và 1 mũi ngoài trong 2 hàng), *2 stch. or 4 stch. move only* (chọn N/R cho từng bước), *Extra knitting for 2 STITCH MOVE/2CS*. *Use the old type drawing for front shoulder knitting*: cách vẽ mẫu nén cũ; thường dùng "New drawing".
- **Doubling**: nhập 0 ở *Doubling Number* để không doubling (không nhập 0 được nếu bề rộng vẽ tay không khớp bội của kiểu rib); FIRST all needle không có menu. *Without transfer of cuff rib*: giữ vị trí dệt cổ tay khi doubling.

### 6.4 Cổ
- **Turtle neck**: *Structure*; *Last Course* (Bind Off Type: Single Knit C chưa hỗ trợ ở A-23, *Draw Thread* None / Use / Use only 3 stitches (kéo sợi 3 mũi mỗi mép), pick-up stitch mỗi 1 mũi hoặc mỗi 2 mũi khi bind off).
- **U/V neck**: *Back Neck* kiểu dệt cổ sau; *Cross stitch before neck separation* chèn cable 2x2 trước khi dệt cổ V; *Miss drawing with flechage before bind off* (chỉ SWG-X 12 và 15G) làm đáy phần front drop tròn bằng miss.
- **SP_NECK**: *Wide* (số mũi rộng cổ đặc biệt, đặt ở Outline Adjust General); *Last bind off position of SP_NECK* (số mũi từ mép phải đến điểm ghép); **4 lines drawing type** (vẽ 4 hàng trên cổ đặc biệt, được pearl 2x2): tỉ lệ cổ:giảm là **1:1, 4:3 hoặc 4:3→1:1→4:3** (hai bên 4:3, giữa 1:1, số mũi từ hai bên đặt ở *No. of V sep. courses*).
- **Parachute**: số panel, Slide NM., số mũi giảm Slide (đặt ở Parachute Setting), Reverse; *Drawing structure has priority on blockage pattern* (chỉ cardigan): thân trước có số hàng khối bằng thân sau; mặc định như package WG: thân trước ít hơn thân sau **2 hàng**.

### 6.5 Stripe và Open/Close
- **Stripe**: *Set Yarn in/out position*: Left A.H. line (mép trái thân), A.H. narrowing point (điểm chồng mũi ở nách; phần trên đó đặt ở mép trái thân), nhập số mũi từ nách trái, *Set A.H. line above A.H. narrowing*; *Set waste knitting width to 4 stitches* (chuẩn là **8 mũi**; mỗi bên); vẽ mã **190** tại điểm đặt, nếu trùng giảm nách thì đặt ở mép thân và không vẽ 190.
- **Open/Close pos.**: đặt vị trí mở/đóng pulldown (hoặc main roller) theo hàng; **tối đa 31 hàng, 32 hàng trở lên có cảnh báo**.

![Hình 13.17. Bảng WG Knit Set. Nguồn: `WG_knitting.jpg`.](hinh/package/kpwg-knit-set.png)

![Hình 13.18. Parachute chia 4 panel. Nguồn: `parachute_02.gif`.](hinh/package/kpwg-parachute-panels.png)

## 7. Ghép mẫu cấu trúc lên mẫu nén (WG Pattern Adjust And Draw)

[Đã kiểm chứng] `Edit__WG_Patt_Conversion_procedure.htm`, `Edit__WG_Patt_Conversion_Base_Pattern.htm`

1. Chuẩn bị **3 mẫu nén**: *Base*, *Front body*, *Back body*; chọn bằng **WG Area** (thứ tự từ dưới lên: base, thân trước, thân sau).
2. **Part Set** trên mẫu Base: chỉ thân trước, tay phải, tay trái.
3. Xác nhận **Boundary Color**, **Connect Color**, **Mask Color**; dùng Slide thì xác nhận **Except Color**.
4. **Base Pattern Area**: vùng mẫu cấu trúc gốc (được chọn nhiều vùng). Mỗi vùng chọn **Set Draw Area**; **Draw Position Default** tự chọn hết; chỉnh bằng *Set Area*, xóa bằng *Delete*.
5. **Arrange Mode** cho từng vùng: **Facing copy**, **Continue**, **All continue**, **Only one side**; *L/R sleeve pattern direction*: bề rộng vùng vẽ của tay là bội của bề rộng base thì chọn *Same Direction* hoặc *Reverse*; có số dư thì chọn *Reverse (Facing)*, *Same Direction (Facing)*, *Reverse (Out continue)*, *Same Direction (Out continue)*. Ví dụ liên tục từ thân sang tay: thân Continue, tay All continue.
6. **Execute** cho từng vùng để căn vị trí; **Original** trả lại trạng thái chưa trượt.

![Hình 13.19. Chọn WG Area: base, thân trước, thân sau. Nguồn: `gara_awase_01.jpg`.](hinh/package/kpwg-conv-areas.png)

![Hình 13.20. Mẫu liên tục từ thân sang tay. Nguồn: `zen_renzoku_1.jpg`.](hinh/package/kpwg-arrange-continue.png)

## 8. Ý nghĩa cho KnitAI (module tính dáng và nhảy size)

1. **Tập tham số tối thiểu để mô hình hóa mẫu thân/tay:** (a) số đo cm: dài thân, rộng ngực, rộng vai, rộng cổ sau, sâu cổ trước, sâu cổ sau, nách thẳng, rộng gấu, cao rib gấu, dài tay, rộng tay, rộng cổ tay, cao rib cổ tay, tay phình; (b) gauge mũi/cm và hàng/cm theo từng phần (thân, tay, cổ, rib); (c) kiểu áo và kiểu nối tay; (d) tỉ lệ dệt nách (ví dụ 2:4:3). Đây là các ô có thật trong bảng của KnitPaint WG, đã dùng được ở xưởng.
2. **Tách "kiểu dệt" khỏi "số đo":** các lựa chọn WG Knit Set (rib type, narrow, bind off, vai, cổ) là danh sách có tên; lịch giảm sinh ra từ số đo + tỉ lệ dệt. KnitAI giữ cùng tách bạch để AI đề xuất lựa chọn thay vì số tự do.
3. **Ràng buộc kiểm tra tự động (đề xuất, chờ G0):** Set in B: rộng cổ sau thân sau = rộng cổ sau thân trước + 2 đến 8; số hàng chẵn cho C knitting; tối đa 31 hàng mở/đóng pulldown; waste knitting 8 mũi (hoặc 4); rộng tay + nách ≥ giới hạn kick (xem `11` mục 4); cổ V: số hàng C trước lần giảm đầu.
4. **Nhảy size:** KnitPaint WG nhảy size bằng bảng số đo nhiều cột; mẫu cấu trúc (base pattern) được lặp lại cho vừa số mũi mới theo Arrange Mode. KnitAI cần quy tắc lặp họa tiết tương tự và quy tắc làm tròn số mũi theo bội của rib.
5. **Giới hạn:** các lựa chọn gắn tên máy (FIRST, SWG-X, New SWG-V, SES-C) và thiết bị (transfer jack, set-up needle, pulldown, main roller). Máy xưởng GD-H122S không có thông tin tương ứng; mọi mục "chỉ cho máy X" phải hỏi lại xưởng trước khi dùng.
