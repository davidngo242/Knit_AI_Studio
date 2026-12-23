# 01. Đặc tả kỹ thuật dệt kim phẳng

Bản 1.0, 07/12/2026 19:00 (giờ VN). Nhãn tin cậy: xem `README.md`. Thay cho `docs/tham-khao/tai-lieu-ky-thuat-knitai.md` mục 1–3, 5, 7 (05/12) và phần kỹ thuật ở spec K1, K8, K11, P2.

> **Ý chính**
> - Xưởng có 2 máy khổ 48 inch: WEI HUAN WSG122SV và JINHAO GD-H122S; chỉ dùng 7G và 12G (336 / 576 kim theo công thức, chưa đếm trên máy).
> - Dữ liệu thật hiện có (`pm.zip`) toàn là 12G; chưa có dữ liệu thật 7G.
> - Float mặt sau (K8, đếm bằng mũi) và quãng kéo carrier intarsia (K11) là hai đại lượng khác nhau, không thay nhau được.
> - Mật độ w × c và độ co sau giặt **chưa biết**: phải dệt miếng thử. Preset 28 × 40 (7G) và 47 × 67 (12G) là số tạm.
> - KnitAI không tự biên dịch `.000`: thiết kế đi qua KnitPaint rồi mới ra máy (mục 4.2).

## 1. Máy dệt kim phẳng giường chữ V

### 1.1 Nguyên lý [Nguồn ngoài; kiến thức nền chuẩn]
- Dệt ngang: mỗi kim hoạt động độc lập; một hàng (course) do một sợi chạy qua khi xe dệt (carriage) quét giường kim.
- Hai giường kim trước/sau đối nhau hình chữ V. Cam trên xe dệt điều khiển kim: dệt (knit), bắt sợi (tuck), chuyển mũi (transfer), bỏ qua (miss).
- Cò sợi (carrier) chạy trên ray, vào/ra vùng dệt bằng lệnh Yarn In/Yarn Out; bộ kẹp (gripper) và dao cắt giữ đầu sợi.
- Sàng giường (racking): giường sau trượt ngang so với giường trước, tính bằng bước kim (pitch); dùng cho chuyển mũi lệch, vặn thừng, hiệu ứng lệch.
- Hàng ngắn (short rows): chỉ dệt một đoạn kim rồi quay đầu, tạo độ cong/phồng.
- Hệ thống đầu đan (system): một xe có thể mang 2–6 bộ cam; mỗi lượt chạy làm được nhiều hàng. Cách chia hàng cho hệ thống do Option Line R4 quyết định (file 02).

![Hình 1.1. Mặt cắt máy dệt kim phẳng 2 giường chữ V: sơ đồ nguyên lý do KnitAI vẽ theo mô tả ở mục 1.1, không theo tỉ lệ, không phải bản vẽ của hãng.](hinh/v-bed.svg)

### 1.2 Máy thật ở xưởng

| Dữ kiện | Giá trị | Nhãn |
|---|---|---|
| Máy | WEI HUAN WSG122SV (bộ điều khiển Weihuan Ver 20111217, menu VER 20140608); JINHAO (Jomda) GD-H122S của Shaoxing Jinhao | [Đã kiểm chứng] ảnh máy 03/12, David |
| Khổ | 48 inch / 122 cm danh nghĩa | [Đã kiểm chứng] David 03/12 |
| Cỡ kim | 7G và 12G (không có 14G); cỡ khác chỉ thêm qua cấu hình | [Đã kiểm chứng] David 02/12 |
| Số kim giường | 7G = 336, 12G = 576 (= khổ × cỡ kim), chưa đếm trên máy | [Nội bộ/giả định] |
| WSG122SV | 2 hệ thống đầu đan; 8 ray dẫn sợi, mỗi ray có vị trí trái/phải; tốc độ H/M/L 0,65/0,45/0,35 m/s | [Đã kiểm chứng] ảnh máy |
| WSG122SV vùng mẫu | PAT DEVELOPMENT kim 85–394 (310 kim): vùng mẫu đang khai báo, không phải giới hạn giường | [Đã kiểm chứng] ảnh; cách hiểu "vùng mẫu" là suy luận chưa hỏi thợ |
| GD-H122S | 16 cò sợi, racking tối đa 2 inch; không gộp sang WSG122SV | [Đã kiểm chứng] thông số David đưa |
| Nạp chương trình | Mỗi chi tiết một file `.000`, ghép bằng `.SEQ` (ví dụ 357试机.SEQ = B12-TH.000 thân + B12-TAY.000 tay) | [Đã kiểm chứng] ảnh máy |
| Dữ liệu thật `pm.zip` | 12/12 file `.fls` ghi `Gage=12`, máy ảo `SES122Si`: toàn bộ là 12G, chưa có dữ liệu thật 7G | [Đã kiểm chứng] tự kiểm 07/12 (`tham-khao/bo-tai-lieu-g0-07-12.md` mục 1) |
| Phần mềm | SDS-ONE KnitPaint (help bản A-56, bộ cài A-51 lite do Shaoxing Jinhao đóng gói); máy xưởng không có tên trong danh sách Select Machine của help | [Đã kiểm chứng] đọc bộ cài 07/12 |

Ảnh gốc: `docs/thong-so-may/`.

Ảnh màn hình thật của WEI HUAN WSG122SV (David chụp 03/12/2026; xoay thẳng và thu nhỏ, nội dung giữ nguyên):

![Hình 1.2. Khởi động: bộ điều khiển Weihuan, Ver 20111217.](hinh/may-01-khoi-dong.jpg)
![Hình 1.3. SEQUENTIAL KNIT: 357试机.SEQ gồm B12-TH.000 và B12-TAY.000, mỗi chi tiết một file .000.](hinh/may-03-seq.jpg)
![Hình 1.4. Y. CARR. POS: 8 ray (RAIL 1–8), hai hệ thống (--1 P--, --2 P--), mỗi hệ cột L/R; ray 3–8 bên L của hệ 1 đang có giá trị.](hinh/may-05-y-carr-pos.jpg)
![Hình 1.5. PAT. DEVELOPMENT: dòng 1 ghi CODE 2, SET 85, RESET 394, START 1. Cách hiểu "vùng mẫu kim 85–394" là suy luận, chưa hỏi thợ.](hinh/may-06-pat-dev.jpg)
![Hình 1.6. SPEED: tốc độ H/M/L 0,65/0,45/0,35 m/s.](hinh/may-07-speed.jpg)

### 1.3 Công thức [Đã kiểm chứng phép tính]
- Số kim giường: `N = W(inch) × G`. 48 × 7 = 336; 48 × 12 = 576.
- Khe kim: `P(mm) = 25,4 / G`. 7G ≈ 3,63 mm; 12G ≈ 2,12 mm.
- Kích thước thực: `W(mm) = N_kim / w × 10`, `H(mm) = N_hàng / c × 10` (w, c là mũi và hàng trên 1 cm).
- Số hàng ảnh từ số kim: `N_hàng = N_kim × (c / w) × (cao ảnh / rộng ảnh)`.
- Đổi sợi/cỡ kim: kích thước vật lý tỉ lệ thuận với kích thước mũi; số mũi tỉ lệ nghịch: `N_đích = N_gốc × S_gốc / S_đích`.

## 2. Kiểu dệt

| Kiểu | Bản chất | Điểm cần nhớ cho KnitAI | Nhãn |
|---|---|---|---|
| Plain (mặt đơn) | Mọi mũi trên một giường | Nền của mọi kiểu khác | [Nguồn ngoài] |
| Rib (bo) | Hai giường xen kẽ (1x1: kim chẵn trước, lẻ sau) | Là **mã mũi**, không phải màu: lớp loại mũi tách khỏi lớp màu (David chốt c13) | [Nguồn ngoài]; quyết định [Đã kiểm chứng] |
| Jacquard | 2–4 màu một hàng; màu không lên mặt trước đi mặt sau | Mặt sau quyết định nghĩa của float (mục 2.2). KnitPaint có "package" tự dịch hình màu thành mặt sau | [Nguồn ngoài] |
| Intarsia | Mảng màu rời, mỗi mảng một cò sợi, không float | Tốn ray; biên giáp ranh khóa bằng edge tuck | [Nguồn ngoài] |
| Bag intarsia 2 màu | Mặt trước nền + họa tiết, mặt sau đặc đảo màu | Hengqiang: kiểu dệt 217, nhóm sợi `3-3+` / `5-5-` | [Nguồn ngoài] sổ tay Hengqiang |
| Chuyển mũi + racking | Chuyển vòng giữa hai giường, có thể lệch nhờ racking | Nền của tăng/giảm kim, vặn thừng | [Nguồn ngoài] |
| Doubling, fuse, kick back | Giảm kim chồng mũi, xử lý mép | Có mẫu package thật trong `.PAK` (file 03 mục 3) | [Đã kiểm chứng] tồn tại; nghĩa chi tiết [Chưa biết] |

### 2.1 Lập kế hoạch chuyển mũi 3 pha [Nguồn ngoài; chưa đọc bài gốc]
Collapse (gom mũi về giường sau) → Shift (racking) → Expand (trả về giường trước). Theo nghiên cứu biên dịch dệt kim 3D của Disney Research. Chỉ dùng khi làm v1.5.

### 2.2 Float: hai đại lượng khác nhau
- **Float mặt sau**: đoạn sợi nổi tính bằng số mũi. KnitAI kiểm bằng K8 (file 04). Ngưỡng ở mục 5. [Nội bộ/giả định]
- **Quãng kéo carrier** (Hengqiang, mục 8.1.2.4 sổ tay): dưới 30 giữ nguyên, 30–80 tự chèn edge tuck/edge transfer, trên 80 báo lỗi. Là khoảng cò sợi phải kéo, đơn vị (mũi hay bước kim) chưa rõ. KnitAI ghi thành K11, hoãn code. [Nguồn ngoài]
- Hai đại lượng không thay nhau được.
- Suy luận chưa có nguồn: 5 mũi × 3,63 mm ≈ 18 mm (7G) và 7 mũi × 2,12 mm ≈ 15 mm (12G) gần cùng chiều dài sợi nổi. Nếu xưởng xác nhận, nên đặt ngưỡng theo mm rồi đổi ra mũi theo cỡ kim.
- Kiểu mặt sau đổi nghĩa float: sợi nổi (float) dùng Lmax; birdseye và ladder có ngưỡng riêng (đang tạm bằng Lmax); bag đặc thì không kiểm float.

![Hình 1.7. Ví dụ K8 chạy thật: lưới 3 hàng × 16 kim (2 màu) đưa vào find_floats với Lmax = 4; khung đỏ là kết quả engine trả về.](hinh/float-k8.svg)

## 3. Sợi, mật độ, độ chặt

- Cỡ kim quy định khe kim và loại sợi: 7G sợi to, mảng màu lớn; 12G sợi mảnh, giữ nét chữ/logo nhỏ. Sợi quá to cho cỡ kim gây kẹt xe, đứt sợi. [Nguồn ngoài]
- Độ chặt do **độ dài vòng** quyết định. Trong bản vẽ KnitPaint chỉnh qua Option Line R6 (số độ chặt 1–70, hoặc 1–120 khi có set-up), lực kéo vải qua L10/L11 (1–31). [Đã kiểm chứng] help KnitPaint, file 02.
- **Stitch Value** trong tệp mã máy của xưởng (bản ghi 18 byte, dải thực đo 10–136) là **độ chặt cam**, không phải mật độ mũi/hàng trên 10 cm. Không dùng để ghi đè `density_per_10cm`. [Đã kiểm chứng] tự kiểm `pm.zip` 07/12; David chốt 07/12.
- Mật độ w × c theo từng sợi và độ co sau giặt/hơ: **[Chưa biết]**. Số David ghi 10/12/2026 (khảo sát thông thường): máy 7G dệt ra **3 kim/cm**, máy 12G **6–7 kim/cm**; chưa rõ là cột hay hàng, trước hay sau co (bước kim 12G chỉ ≈ 4,7 kim/cm, nên 6–7/cm nhiều khả năng là hàng hoặc đo sau co). **Chưa đổi preset**, chờ David xác nhận (Phiếu chốt x5, x6). [Nguồn David, chưa xác nhận] Phải dệt miếng thử. Preset đang dùng 7G 28 × 40, 12G 47 × 67 trên 10 cm là ước lượng tạm. [Nội bộ/giả định]
- **David 22/12/2026: máy 12G thường 8 kim / 1 cm, máy 7G thường 4 kim / 1 cm.** [Nguồn David; giá trị “thường”, chưa đo trên miếng thử] Hiểu là số cột mũi ngang trên vải (80 và 40 / 10 cm), vì bước kim trên giường chỉ ≈ 4,7 kim/cm (12G) và 2,8 (7G); David chưa xác nhận cách hiểu này. Preset đang là 47 và 28, tức gần bằng bước kim: nếu số của David đúng thì áo tính bằng preset ra hẹp hơn khoảng 41% (12G) và 30% (7G). Đối chiếu 12 `.DAT` 12G của `pm.zip`: thân rộng 265–339 kim, ở 80 kim / 10 cm là 33–42 cm, ở 47 là 56–72 cm (khổ phẳng nửa vòng); chưa phân định được vì không có kích thước áo thật. Số hàng / cm chưa có. **Chưa đổi preset**, chờ miếng đo (`docs/g0/mieng-do-mat-do-12g.md`): khung 100 kim sẽ rộng khoảng 12,5 cm nếu là 80, khoảng 21 cm nếu là 47.

## 4. Quy trình CAD đến máy

### 4.1 Chuỗi biên dịch nói chung [Nguồn ngoài]
1. Cắt mẫu thành hàng dệt; hàng ngắn dệt cùng hàng lân cận.
2. Xử lý biên mảnh theo tình trạng chiếm kim; chèn stash/unstash sợi giảm căng.
3. Lập kế hoạch chuyển mũi 3 pha; kiểm va chạm kim theo racking.
4. Sinh mã thấp: Knitout `.k`, `.dat`, `.000`.
5. Đảo chiều xe giữa các lượt liên tiếp cùng cò sợi, nếu không sẽ thành float dài.

### 4.2 Luồng ở xưởng [Đã kiểm chứng ở mức quan sát; một số bước chưa thử]
Thiết kế (KnitAI → BMP hoặc `.DAT`) → KnitPaint (Auto Process, mô phỏng, Knitting Assist) → `.000` từng chi tiết → `.SEQ` ghép chi tiết → nạp máy Weihuan.
Trong KnitPaint, bản vẽ gốc dùng **chỉ mục** (ví dụ R3 là tổ hợp cò 1–127) và số thật hỏi ở hộp thoại Auto Process Parameter, lưu trong `.QFD` (file 02 mục 4, file 03 mục 1).
KnitAI **không tự biên dịch `.000`** ở mọi giai đoạn trước khi có thỏa thuận hoặc kiểm định của hãng (spec A5 02/12, 03/12).

### 4.3 Điểm cơ khí cần canh
- `in[hook]` của Knitout chỉ đánh dấu cò sợi sẽ vào ở lượt kế tiếp; Hengqiang/Raynen tự quyết thời điểm kẹp/đá sợi. Khác tầng, không mâu thuẫn. [Nguồn ngoài]
- Chiều racking dương (giường sau sang trái hay phải): **[Chưa biết]**, mỗi máy phải thử (N1).
- Tràn bộ nhớ điều khiển với mẫu rất dài, mỗi hàng khác nhau (luận án Curtin). Giới hạn của Weihuan [Chưa biết] (N5). [Nguồn ngoài]

### 4.4 Lỗi hay gặp
Float quá dài; quá nhiều màu một hàng so với số cò sợi; cụm 1–2 mũi lẻ do dithering; va chạm kim khi racking; kéo carrier quá xa; nét chữ mảnh bị lọc nhiễu làm đứt. Mỗi lỗi có một quy tắc kiểm ở file 04 mục 4.

## 5. Bảng ngưỡng và nguồn gốc

| Đại lượng | Giá trị đang dùng | Nguồn |
|---|---|---|
| Float tối đa Lmax | 7G: 3–5 (preset 4); 12G: 5–7 (preset 6); theo kiểu mặt sau. Engine không có mặc định riêng, luôn lấy theo preset | [Nội bộ/giả định] chờ xưởng (P1 câu 5, 11; N3) |
| Số màu mỗi hàng Krow | 2–4 (preset 3) | [Nội bộ/giả định]; David x15: tối đa 4 màu |
| Số cò tối đa | MaxCarrier = 8 (máy ảo SES122Si trong `pm.zip`; `.flg` của KnitPaint xưởng, máy SES122S, Carrier Option Normal, cũng ghi 8) chỉ là **cảnh báo vàng**, không chặn cứng; R3 thực tế dùng tới 9. Code hiện chỉ chặn theo số màu/hàng (Krow); preset ghi số cò riêng từng máy (`machines[].max_yarn_carriers`: GD-H122S = 16, WSG122SV chưa biết, 8 ray) nhưng chưa được dùng để kiểm. Từ 16/12 cảnh báo vàng có trên file `.DAT` (`engine/dat_check.py`, P5): đếm số tổ hợp cò R3 khác nhau trong mỗi mảnh so với 8 | [Đã kiểm chứng] `pm.zip`; David chốt 07/12 |
| Cụm nhiễu Amin | 1–6 mũi (preset 7G = 3, 12G = 2) | [Nội bộ] thiết kế |
| Lọc Mode | cửa sổ 3×3, giữ điểm thuộc nét liên tục | [Nội bộ] thiết kế |
| Số màu sau giảm K | 2–8 | [Nội bộ] thiết kế |
| Số kim giường | 336 / 576 | [Nội bộ/giả định] chưa đếm |
| Vùng kim dùng được Weihuan | 85–394 (310 kim) là số trên ảnh máy; **chưa khai báo** `usable_needles` trong preset nên app đang kiểm khổ theo số kim giường 336 / 576 | [Đã kiểm chứng] ảnh; cách hiểu chưa hỏi thợ |
| Quãng carrier intarsia (K11) | <30 / 30–80 / >80 | [Nguồn ngoài] sổ tay Hengqiang |
| Nét chữ tối thiểu | 3 mũi/hàng trở lên; chữ đậm nét 2 mũi. Font bo cổ (`pixel_font`, P3) dùng 2 mũi × 3 hàng mỗi điểm, không cho dưới 2 | [Đã kiểm chứng] David x11, x17; cách áp vào font là [Nội bộ] |
| Demo 12G float 6 | chữ cao 14 hàng luôn float dài, chữ đậm 7 hàng mới đạt | [Đã kiểm chứng] demo 02/12 |
| Mật độ w × c | ước lượng tạm, chưa có số thật | [Chưa biết] |

## 6. Tính dáng và nhảy size (kiến thức nền của SH1)

Thuần toán, không đụng `.DAT`/`.000`. Code: `backend/engine/shaping.py` (file 04 mục 7).
- Kim = số đo (cm, khổ phẳng nửa vòng) × mật độ kim / 10; hàng = số đo × mật độ hàng / 10; làm tròn số chẵn để hai bên đối xứng. [Đã kiểm chứng phép tính]
- Mỗi bên giảm (kim ngoài − kim vai) / 2: gập đầu nách một lần rồi rải đều phần còn lại trên chiều cao nách, nhịp hàng chẵn. Cổ gập giữa một lần rồi giảm hai bên; vai giảm bậc, bậc cuối gập hết. [Nội bộ/giả định] chờ thói quen xưởng (P1 câu 16–18). Riêng 12G dùng kiểu gập từng nấc đo từ 12 `.DAT` đã dệt đạt (file 03 mục 2.3b).
- Tay khép ống nên khổ mảnh tay = 2 × số đo bắp tay phẳng.
- Lịch ghi dạng "giảm/tăng s kim mỗi k hàng × n lần".
![Hình 1.8. Hình dáng thân trước, thân sau, tay do engine SH1 tính với số đo mặc định (size M tạm) và mật độ preset 7G tạm 28 × 40 / 10 cm. Chỉ minh họa cách tính, chưa phải dáng áo của xưởng.](hinh/tinh-dang-size-m.svg)

- Nhảy size: size i = size gốc + (i − vị trí size gốc) × gia số từng số đo; ghi đè được bằng số đo thật. [Nội bộ/giả định]
- Rủi ro: sai 5% mật độ thì cả bộ size lệch; cần miếng thử đo mật độ cho từng loại sợi.
- Quy luật xưởng (nguồn ngoài, chưa tự kiểm): thân và tay nhảy từng size; cổ và nẹp gộp 2–3 size một file; hai chuẩn tên file `<Mã>-<B|F|S|N|T>-<Size>` và `<Mã>-<TH|TAY|CO|TRU|NEP>`.

## 7. Thuật ngữ

| Thuật ngữ | Nghĩa | Gắn với |
|---|---|---|
| Gauge (cỡ kim) | Số kim trên 1 inch; số nhỏ sợi to, số lớn vải mịn | Số kim cho một kích thước cm |
| Wale (cột mũi) | Cột mũi chạy dọc vải; đếm theo chiều ngang | Chiều rộng lưới N_kim |
| Course (hàng mũi) | Một hàng vòng sợi sau một lượt xe | Chiều cao lưới N_hàng |
| Yarn carrier (cò sợi) | Cần đưa sợi qua giường kim | Giới hạn số màu/hàng Krow |
| Front / Back | Giường kim trước / sau của máy (không phải hai mặt vải); gọi "mặt trước / mặt sau", không dùng "mặt phải / mặt trái" | Bảng mã mũi |
| Float (sợi nổi) | Đoạn sợi không dệt, kéo trôi mặt sau qua nhiều kim | K8 |
| Vùng kim dùng được | Đoạn kim cho phép dệt mẫu (ví dụ 85–394) | K1 kiểm khổ |
| Back style (kiểu mặt sau) | float, birdseye (mắt chim), ladder (thang), bag đặc | Ngưỡng K8 |
| Jacquard | Hoa văn nhiều màu trên một hàng, sợi chưa dùng chạy mặt sau | Nhóm mẫu chính của MVP |
| Intarsia | Mảng màu lớn rời, mỗi mảng một cuộn sợi, không float | Cảnh báo vùng màu quá rộng, K11 |
| Birdseye backing | Mặt sau chấm xen kẽ trên máy 2 giường để triệt float | K10 (thử nghiệm) |
| Panel (mảnh phẳng) | Mảnh rời (thân, tay, bo cổ) dệt phẳng rồi may ghép | Khung IN5, SH1 |
| Racking | Sàng giường sau so với giường trước | Option Line L2–L4 |
| Option Line | Các cột điều khiển hai bên bản vẽ KnitPaint (L1–L20, R1–R20) | File 02 |
| Package | Mẫu cơ sở dựng sẵn của KnitPaint (`.PAK`) mà Auto Process thay vào | File 03 mục 3 |
| Stitch Value | Độ chặt cam trong dữ liệu máy | Không phải mật độ |

Câu hỏi còn mở về kỹ thuật dệt và máy: xem [05. Câu hỏi chờ chốt](05-cau-hoi-chot.md).
