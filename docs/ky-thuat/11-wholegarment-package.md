# 11. WG Package Pattern Making Guide: tạo mẫu WHOLEGARMENT bằng package

Bản 1.0, 10/12/2026. Nguồn: "Pattern Making Guide" (`WG_Package_e.chm`, version A-56, © 2000–2007, 2358 trang). **Đã đọc khung, danh mục kiểu/bước, bảng mã Set-up/Ground/Connection, Package Development, các bảng số (Speed, Pulldown, Loop, Loop 2nd, Economizer, Leading Stitch), Carrier QFD, Carrier Layout, Test Piece, Trouble Shooting, mẫu nén intarsia/jacquard/stripe.** Chưa chép từng trang của từng bước kiểu (khoảng 2000 trang là biến thể của cùng khung); mục 11 ghi rõ phần còn lại. Nhãn: **[Đã kiểm chứng]** = đọc đúng trang help; **[Suy luận]** = đối chiếu giữa các trang.

> **Ý chính**
> - Đây là **hướng dẫn dùng package để dệt nguyên áo (WHOLEGARMENT, viết tắt WG)**: người vẽ chọn *loại máy → kiểu áo → từng bước (wizard)*, mỗi bước là một ô bảng mã màu cố định trên mẫu gốc; Package Development ghép chúng thành **mẫu bung** có đủ hàng, giảm mũi, kicks, Option Line.
> - **5 họ máy** (FIRST 1x1, FIRST all needle, SWG-X, New SWG-V / New SES-S_WG, New SES-C_WG) + SWG021/041 (găng tay); **5 nhóm sản phẩm**: Sweater, Sleeveless, Pants, Skirt, Glove. Mỗi họ có bộ bước riêng, đánh số theo thứ tự dệt (01 Set Up, 02 Ground, 03 Widening out, … 26 Last Bindoff).
> - Mã màu 1–255 ở đây là **mã dành riêng cho package**, nghĩa khác bảng mã mũi dệt ở `02`. Ví dụ Set-up 121 = 1x1 rib, 122 = 2x2, 123 = 2x1, 130 = 3x3, 131 = tubular; Ground: 181/182 = chuyển mũi tay, 190–197 = đẩy carrier (kick) 6/5/7/3 sang phải/trái; 200 = vùng tay/trượt.
> - Dữ liệu dệt (tốc độ, take down, chiều dài vòng) **không nhập tay** mà là **số hiệu** (Speed No., Pulldown No., Loop No., Economizer No., Leading Stitch No.) gắn từng phần của áo; giá trị thật nằm trong file `.999`/`.QFD` ở thư mục `WG_GENERAL_REF`.
> - Quy trình chung: vẽ **mẫu nén cơ sở** (front/back) → chọn thư mục development → vùng (Position–Area) → Exec. Lỗi hay gặp: dùng mã 10 trên R1, sai thư mục, mã package còn sót (do dòng hàng lẻ ở vùng C knitting).
> - Với KnitAI: WG là **mô hình dữ liệu mẫu** cho module tính dáng và nhảy size (xem mục 10), nhưng là hệ kín gắn máy WG của Shima; MVP không bắt chước.

## 1. Cấu trúc help và chọn loại máy

Màn đầu (cover) hỏi "Select the machine type for creating the pattern". [Đã kiểm chứng] `cover.htm`

| Họ máy | Ghi chú trong help |
|---|---|
| FIRST 1x1 | bản gốc cũ; có thể dùng với 3 hoặc 4 cam |
| FIRST all needle | máy mũi toàn kim, có 3cam / 4cam / S18 |
| SWG-X | 8G và 12/15G; có thêm bộ Pack_sj / Pack_a / Pack_b |
| New SWG-V / New SES-S_WG | có thêm bộ chọn "Parachute, Epaulet, 3D sleeve, Horizontal, Bolero" |
| New SES-C_WG | dệt drop (thả mũi) |
| SWG021/041 | **găng tay**: Normal (5 ngón), Open finger (hở ngón), Mitten (bao tay) |

Màn chọn kiểu áo (Style Selection) cho Sweater: **Raglan** (VU neck, turtle), **Set in A / A1**, **Set in B / B1**, **Parachute**, **Epaulet**, **3D sleeve** (hai loại), **Horizontal**, **Bolero**; mỗi kiểu có đường tắt tới "Compressed pattern". Không phải họ máy nào cũng có đủ (vd FIRST all needle và New SES-C_WG không có Set in A1/B1). [Đã kiểm chứng] `SELECT.htm`, `f_all_select.htm`, `swg_x_select.htm`, `swg_v_select.htm`, `cw_select.htm`, `021_select.htm`

Số trang theo họ (đếm file): Sweater 1x1 408, SWG-X 369, New SWG-V 286, New SES-C_WG 268, FIRST all 159; Sleeveless 150/118/115/93; Pants 42/29/25; Skirt 35/27/23. [Suy luận] đếm tệp trong `.chm`

## 2. Danh sách bước của wizard Sweater (FIRST 1x1)

Mỗi bước là một thư mục; bước thật dùng tùy kiểu áo (Raglan dùng ít bước, Set in dùng nhiều hơn). [Đã kiểm chứng] tên thư mục trong `.chm`

| Nhóm | Bước |
|---|---|
| Đầu hàng | 01 Set Up; 02 Ground |
| Tăng/giảm | 03 Widening out; 04 Widening in; 05 NRW_UNDR (giảm trước khi nối); 08 NRW_UPR (giảm phần trên); 08a Extra Knitting |
| Nối thân–tay | 07 Connect; 07a SLV Cap |
| Nách, cổ | 09 Front Drop; 10 V Neck; 11 U Neck; 11a/11b pc narrow/widen; 12 AH; 13 SLV Cap; 13a T Sleeve; 19 VU Neck; 20 T Neck; 20a Hood; 21 Sp Neck |
| Vai | 14 Shoulder FL; 15 Shldr Bindoff; 16 Epaulet; 16a Shoulder Extra; 17 F Shoulder; 18 B Shoulder; 18a B Drop; 18b Flechage |
| Kết | 22 Parachute; 23 Side Bindoff; 24 SLV Cap; 25 Narrowing; 26 Last Bindoff |

Sleeveless dùng bộ riêng (camisole, U/V neck, hood, armhole, shoulder drop). Pants dùng Set up, Ground (under/upper), Inside/Outside, NRW, Connect, Belt, Slide, Flechage. Skirt dùng Set up, Ground, Inside/Outside widening, Narrowing, Belt, Flechage (có bản **Tight**). [Đã kiểm chứng] tên tệp

## 3. Bước 01 Set Up: vành áo/ống

Part A là vùng bề rộng vẽ, Part B là loại rib/điểm đóng; mã gốc (số chấm dot cần vẽ ở Part A): [Đã kiểm chứng] `UN_Set_Up.htm`

| Mã | Kiểu | Số chấm cần vẽ |
|---|---|---|
| 120 | Back half tubular (không hỗ trợ ở một số kiểu) | 2X |
| 121 | Set-up type 1: 1x1 rib | 2X |
| 122 | 2x2 rib | 2X |
| 123 | 2x1 rib | 4X |
| 124 | 1x1 rib A (mật độ cao, mặt chặt hơn) | 3X |
| 125 | 1x1 rib A, (Type 2) | 3X+2 |
| 130 | Set-up type 2: 3x3 rib | 2X |
| 131 | Tubular (ladder backing 1x1) | 6X |
| 132 | Tubular, type 2 | 2X+1 |
| 133 | Purl | 2X |

Part B: **99** (1X) = thường; **250** = carrier khác để dệt từ set-up tới tubular; **251** = có plating; **253** = sợi đàn hồi. Part C: **0** không thắt nút, **250** có thắt nút. Part D: **251** = bề rộng rib **số lẻ**, **0** = còn lại. [Đã kiểm chứng]

Ghi chú gốc (RE): rib lẻ (D = 251) thì số chấm là 2X+1 (6X+1 cho tubular); **tubular không hỗ trợ sợi đàn hồi**; rib lẻ chỉ hỗ trợ Set-up Type 1/2 và 3x3; dùng C knitting thì vẽ Part A trừ 1 chấm mã **209** mỗi bên (219 cho rib lẻ), nếu mẫu không bung đúng đổi 209→208, 219→218; đổi Part B thành **119** thì bung được package có chỉ phế (waste knitting). [Đã kiểm chứng]

![Hình 11.1. Bố cục vùng ở dòng Set-up: vùng tay/thân mã 200, rib A/B/C/D, 89 hoặc 99 ở vùng nối. Nguồn: `E)setup1.gif`.](hinh/package/wg-setup-1.png)

## 4. Bước 02 Ground: thân và tay trước nách

[Đã kiểm chứng] `UP_Ground.htm`

- Mã **210** trước A.H.: địa chỉ mũi dùng địa chỉ 3 (thân trước) và 4 (thân sau); **không vẽ được cùng tăng/giảm**.
- Khi khoảng giữa tay và thân hẹp (< 6 chấm, đôi khi < 4 chấm nếu chỉnh carrier lớn) phải vẽ kick: **190** carrier 6 sang phải, **191** carrier 6 sang trái, **192/193** carrier 5 phải/trái, **194/195** carrier 7 phải/trái, **196/197** carrier 3 phải/trái.
- Không vẽ kick và tăng/giảm cùng hàng.
- Doubling: vẽ số hàng chẵn cho các phần thân a…e; doubling cả thân và tay thì vẽ hai hàng.
- Tối đa **181** trên một hàng: 18 (máy L, M) / 8 (S05); **182**: 8 (L, M) / 4 (S05). 181 và 182 không vẽ cùng hàng.
- Chuyển mũi tay: sleeve = 200 → **174** (4 mũi) và **175** (8 mũi); sleeve = 119 (chỉ phế) → **177** (4 mũi) và **178** (8 mũi). Hai nhóm này chỉ chuyển mũi, không dệt hàng.
- Có bản vẽ cho flechage thân (trước/sau, C knitting), "để tạo bề rộng như váy (đưa tay vào thân)" và extra knitting.

![Hình 11.2. Giảm số hàng của tay so với thân (ground). Nguồn: `E)ground1b.gif`.](hinh/package/wg-ground-up.png)

![Hình 11.3. Kick carrier 190–197 khi khoảng giữa tay và thân hẹp. Nguồn: `ground8.gif`.](hinh/package/wg-kick-carrier.png)

## 5. Bước 07 Connect: nối thân và tay

Bốn kiểu nối đều chọn **1 mũi** hoặc **2 mũi** (Part A), với mã khác nhau theo cỡ máy: [Đã kiểm chứng] `UND_Connect.htm`

| Phần | 1 mũi | 2 mũi |
|---|---|---|
| Mã máy L, M | **171** | **172** |
| Mã máy S05 | **151** | **152** |
| Chấm a (L,M / S05) | 5 / 4 | |

- **1-1/1-2 Normal connection** (C knitting) và **2-1/2-2 Machi trên thân** (C knitting): Part B 171/172 hoặc 173/174, Part D **0**/**250** (không/có thắt nút) hoặc **190** khi machi.
- Rib lẻ: 1 mũi dùng 1/2, 2 mũi dùng 2/3. Type 1: đi phải (mặt sau) dệt rib, đi trái (mặt trước) dệt single jersey; Type 2: cả hai chiều dệt rib. [Đã kiểm chứng]
- Có thêm các biến thể Set A / Set B cho từng họ máy (tệp `UND_Connect_SetA/B`, ~10–14 KB văn bản mỗi tệp), chưa chép.

## 6. Package Development (bung package)

[Đã kiểm chứng] `1x1_Needle_PacDev.htm`, `All_Needle_PacDev.htm`, `cw_PacDev.htm`, `Pack_Dev_Folder.htm`

Quy trình: (1) vẽ **mẫu nén cơ sở** (compressed pattern as a base) theo sách hướng dẫn; mã **200** trên thanh R2 ở chỗ tay/váy trượt; (2) copy mẫu cơ sở ra mẫu thân trước và thân sau rồi vẽ cấu trúc (mã **1** và **2** cho mặt sau); mẫu single jersey thì **không cần** mẫu trước/sau riêng; (3) đăng ký package bổ sung vào thư mục **ADD** (bị xóa khi nâng cấp phiên bản); (4) chọn Package Development → chỉ định mẫu cơ sở → Reference Directory; (5) bấm **Area** ở Position để chọn vùng cần ghép; (6) **Exec.**. Hộp thoại lưu cài đặt và danh sách gom package `*PACK.PDL` trong thư mục chỉ định; package bị tìm theo thông tin PDL. Nếu package trong ADD và package WG có cùng màu đăng ký thì **ADD được ưu tiên**.

| Họ máy | Nội dung | Thư mục development |
|---|---|---|
| FIRST 1x1 | Normal | `D:\WG_GENERAL_REF\FIRST\SWEATER\1x1\1ST_PAK` rồi `2ND_PAK` |
| FIRST 1x1 | Wide rib lẻ | `...\1x1\2ND_PAK2` |
| New SWG-V / SES-S_WG | Normal | `D:\WG_GENERAL_REF\NSWG_V\Sweater\1ST_PAK` rồi `2ND_PAK` (rib lẻ `2ND_PAK2`) |
| FIRST all needle | 3 cam / 4 cam / S18 | `...\FIRST\SWEATER\ALL\3CAM\3cam_pak`, `...\4CAM\4cam_pak`, `...\S18\3cam_pak` |
| SWG-X 12/15G | single jersey / rib / cấu trúc | `...\SWG_X\SWEATER\DEVELOP\12_15G\PACK_SJ`, `PACK_A`, `PACK_B` (`PACK2_A/B` cho rib lẻ) |
| SWG-X 8G | như trên | `...\DEVELOP\8G\...` |
| New SES-C_WG | drop knitting | `D:\WG_GENERAL_REF\NSES_CWG\SWEATER\DEVELOP` |

- FIRST 1x1 và New SWG-V phải bung **hai lượt**: 1st_pak (bung đầu) rồi 2nd_pak (ghép trước–sau).
- **Pack_sj** chỉ cho single jersey; **Pack_a** dệt phần giảm hiệu quả hơn; **Pack_b** mép và chỗ nối đẹp hơn (dùng cho rib rộng, cấu trúc).
- Rib lẻ: mũi mép trái thân trước và mép phải thân sau thành mã **16 hoặc 0** trên package cơ sở. 3x3 rib lẻ có hình riêng. Nhờ vậy mẫu trước và sau vẽ cùng vị trí. [Đã kiểm chứng]

![Hình 11.4. Mẫu nén cơ sở cho SWG-X. Nguồn: `base_x.jpg`.](hinh/package/wg-base-compressed.png)

![Hình 11.5. Mẫu nén thân sau (FIRST 1x1, bung lượt 1). Nguồn: `E)dev_b_1st.jpg`.](hinh/package/wg-dev-back-1st.png)

![Hình 11.6. Mẫu nén thân trước (FIRST 1x1, bung lượt 1). Nguồn: `E)dev_f_1st.jpg`.](hinh/package/wg-dev-front-1st.png)

![Hình 11.7. Mẫu nén cơ sở (FIRST 1x1, lượt 1). Nguồn: `E)dev_base_1st.jpg`.](hinh/package/wg-dev-base-1st.png)

![Hình 11.8. Mẫu nén ghép thân trước và sau (lượt 2). Nguồn: `E)dev_fb_2nd.jpg`.](hinh/package/wg-dev-fb-2nd.png)

![Hình 11.9. Hộp thoại Package Development (FIRST 1x1, lượt 1). Nguồn: `E1x1sw1st.jpg`.](hinh/package/wg-dialog-1x1.png)

![Hình 11.10. Hộp thoại Package Development (FIRST 1x1, lượt 2). Nguồn: `E1x1sw2nd.jpg`.](hinh/package/wg-dialog-2nd.png)

![Hình 11.11. Khung Position–Area để chọn vùng ghép. Nguồn: `E)xy_area_f.gif`.](hinh/package/wg-xy-area.png)

## 7. Số hiệu dữ liệu dệt (Knitting No.)

Mỗi phần của áo có số hiệu; **giá trị thật** nằm ở file `.999` (Adjust Data) và `.QFD`. Ví dụ file `S4CAMAT2.999` tự đổi thành `D:\SYSD\BODY1.999`; cây thư mục `WG_GENERAL_REF\FIRST\SWEATER\1x1\999\F183S05\SWEATER.999` (mã thư mục theo cỡ/máy, chữ S05 / M / L ở cuối). [Đã kiểm chứng] `999.htm`

**Speed No.** (mọi loại máy): 0 cao, 1 vừa, 2 thấp, 3 Machi, 4 giảm mũi, 5 tăng mũi trong, 6 vai trước/sau (move), SP_NECK, parachute (flechage), 7 cổ U, bind off cổ cao, bind off vai, 8 rib / cổ cao, 9 hàng rỗng, 10 T sleeve, 14 U.high 1,2 m/s, 15 U.low 0,3 m/s (14, 15 không dùng trong package cơ sở). [Đã kiểm chứng]

**Pulldown / Takedown No.** (cột Knit / Transfer): 2/2 dữ liệu cố định; 3/13 set up; 4/14 ground trước A.H.; 5/15 phần nối; 6/16 ground sau A.H.; 7/17 sau A.H. (mở trước); 8/18 sau A.H. (flechage); 10/20 set in A.H. 1:5:3, 1:7:4, dệt vai sau; 21/31 flat sleeve cap; 22/32 flat sleeve cap (mở trước); 23/23 pleat (SWG-X), T sleeve; 24/34; 25/35 khối cuối flat sleeve cap; 26/36 flechage vai; 27/37 chỉ trước; 28/38 chỉ sau; 29/29 phần trên; 40/50 dệt vai trước. [Đã kiểm chứng] `PullDown_No.htm`

**Loop No.** (FIRST, New SWG-V): 2 pick-up stitch tăng trong; 3/4 ground chặt (sau/trước); 5/6 ground (sau/trước); 12 nối cạnh (rib); 15/16 rib (sau/trước); 19/20 cổ cao / SP_NECK (B/F); 21–23 dữ liệu cố định; 24 thắt nút rib; 25 bind off cổ U, cổ cao; 26 bind off vai; 27 bind off cổ sau, chỉ phế; 28 bind off cổ V/U raglan; 29 machi bind off; 30 bind off vai (pick up); 33 set up rib. **Loop 2nd No.** (độ lệch vòng/bước mũi thứ hai; dấu +/− là chiều lệch): 1 tuck mũi hai (−); 6 placket, A.H. (−); 7–8 set in A.H. (−); 10 dệt vai sau (+); 11 hem rib (+, chỉ SWG-X); 12 twisting (+); 13 flechage vai (−); 14 pleat (SWG-X), tách rib trước (+); 15–17 SP_NECK F/Twisting/B (−); 18 rib A hàng cuối; 19 cổ cao waste linking (+); 20 cổ cao hàng cuối/bind off (+); 24 knotting stripe (SWG-X); 25 draw thread pick-up (+). [Đã kiểm chứng]

**Economizer No.** (nhảy): 1 rib, 2 cổ cao, 3 chỉ phế sau cổ, 4 chỉ phế bind off cuối, 6 rib (tay). **Leading Stitch No.** (New SWG-V / SES-S_WG): 91–92 ground, 93 bind off / SP_NECK 1,2, 94 dệt vai trước/sau, front/back drop, 96 cổ cao / SP_NECK twisting, 97 rib. [Đã kiểm chứng]

**Gripper và Cutter:** fixed data (yarn in) mở 1,2,3,4; Set up: auto gripper 2, 3, đóng/mở 1 và 4; Connection (không machi): đóng 1, 4, cắt phải và cắt trái; có machi: đóng 1, cắt trái (bên kia đóng 4, cắt phải); Flat sleeve cap/vai flechage: cắt hai bên; Turtle collar: mở 3, cắt phải; Cast off: đóng 2, 3, cắt hai bên. [Đã kiểm chứng] `Gripper_Cutter.htm`

**Đổi giá trị sau khi bung:** chiều dài vòng (R6) chuyển từ vùng 1/2 sang **vùng 3** khi lượng sợi cho 1 áo dưới 10 m với carrier được đo (đổi mã R6 bằng Multi trong Color Change); take down dòng L10 và L11 phải đổi **99 → 31** khi dệt SWG-V (chạy macro trong `NSWG_V\SWEATER\L10_11_CHG`). [Đã kiểm chứng] `Loop_change.htm`, `Pulldown_change.htm`

## 8. Carrier QFD và Carrier Layout

**Carrier QFD** là tệp hỏi số carrier cho từng kiểu: `*NOR`, `*NORLS`, `*NORSS`, `*PLA`, `*PLALS`, `*PLASS`, `*NORDR`, `*PLADR`, `*HO` (horizontal), `*BO` (bolero): chữ NOR = thường, PLA = plating, LS/SS = tay dài hơn/ngắn hơn thân (chỉ phế ở thân hoặc ở tay), DR = đầm một mảnh. Biến thể "Normal / sợi đàn hồi / carrier khác để set up tubular" dùng cùng nhóm. [Đã kiểm chứng] `Carrier_QFD.htm`

**Carrier layout (Sweater SWG-X, tay = thân):** carrier **1** khe gấu hoặc rib (set up), **2** màu thêm, **3** rib thân (hoặc trống), **4** tay phải, **5** tay trái, **6** thân, **7** chỉ phế cổ (khi dùng). Với sợi đàn hồi carrier 1 là sợi đàn hồi. Tất cả carrier dùng ở bên phải dùng gripper phải. Khi tay dài hơn thân (NORLS) hoặc ngắn hơn (NORSS) carrier 7 và 3 chuyển thành chỉ phế. [Đã kiểm chứng] `Carrier_Layout_SWG-X.htm`

![Hình 11.12. Carrier layout: thân L6 giữa, hai tay L4/R5. Nguồn: `carrier7-1.gif`.](hinh/package/wg-carrier-1.png)

![Hình 11.13. Carrier layout khi tay ngắn/dài khác thân. Nguồn: `carrier7-2.gif`.](hinh/package/wg-carrier-2.png)

Mỗi họ máy và sản phẩm có bảng layout riêng (16 trang: Sweater ×5, Sleeveless ×4, Pants ×3, Skirt ×3, Glove ×1); chưa chép từng bảng. [Đã kiểm chứng] tên tệp

## 9. Mẫu nén intarsia, jacquard, stripe

Help có ví dụ "Procedure of drawing the compressed pattern and package base pattern" cho từng họ máy ở 3 loại hoa văn (Z01 intarsia, Z02 jacquard, Z03 stripe). [Đã kiểm chứng] `int_FIRST_Compress.htm`, `jac_FIRST_Compress.htm`, `bor_FIRST_Compress.htm`

**Giới hạn của intarsia/jacquard khi vẽ trên mẫu nén (FIRST 1x1):**
- chỉ hỗ trợ thân trước **1 màu trước A.H.**;
- không hỗ trợ wide rib lẻ, không hỗ trợ giảm/tăng trên thân, không hỗ trợ C knitting;
- không vẽ vắt qua đường doubling, không vẽ trên biên giữa chỉ phế và rib;
- không vẽ lệnh open/close (gripper);
- không hỗ trợ kiểu nối rộng 2 chấm.

Bảng ví dụ (tên mẫu): Raglan turtle / single jersey / tỉ lệ 1:1 / tay dài / Machi trên thân [intarsia]; Set in A turtle / single jersey / 2:4:3; jacquard Set in A turtle neck 2:4:3 (ladder backing 2 màu), Set in B turtle 1:1; stripe Parachute / single jersey / 1:1. Stripe ghi rõ: "package phải được thêm; dùng dữ liệu này để tham khảo". [Đã kiểm chứng]

## 10. Test Piece và Trouble Shooting

**Test Piece** có mẫu thử cho từng họ máy (FIRST 1x1 có single jersey và rib 2x2 ở gauge 12; FIRST all: single jersey; SWG-X: single jersey, rib, half cardigan; New SWG-V, New SES-C_WG: single jersey, rib); tệp `.999` và `.QFD` nằm cùng thư mục. [Đã kiểm chứng] `Test_Piece.htm`

![Hình 11.14. Mẫu thử FIRST 1x1. Nguồn: `tp_FIRST_1X1.jpg`.](hinh/package/wg-test-first1x1.png)

![Hình 11.15. Mẫu thử SWG-X. Nguồn: `tp_SWG_X.jpg`.](hinh/package/wg-test-swgx.png)

**Trouble Shooting** (trang cuối, 4 mục): [Đã kiểm chứng] `Trouble_Shooting.htm`
- *Package không bung:* chỉ dùng màu đã đăng ký package; **không dùng mã 10 trên R1**; đúng thư mục; ADD chỉ để package cần thêm.
- *Màu paint còn sót sau bung:* số hàng theo hướng course sai; phần C knitting phải vẽ số hàng **chẵn**.
- *Wide rib lẻ:* 3 front × 3 back hoặc 5×2 là rib lẻ khi mép là mũi mặt; 4×3 không phải; nếu mép là mũi sau thì 4×3 là rib lẻ. Thư mục bung khác nhau cho thường và lẻ.
- *Option Line sai sau bung:* đừng vẽ tên file... trong vùng package được gán lại Option Line.

## 11. Phần chưa chép

Bảng mã từng bước của Sweater FIRST 1x1 (Connect, cổ, nách, mũ tay phẳng, vai, bind off) đã chép ở `15`. Số đo và cách tạo mẫu WG trong KnitPaint ở `13`. Khoảng 2000 trang còn lại là biến thể của khung trên theo kiểu áo × họ máy × bước (Raglan, Set in A/B, Parachute, Epaulet, 3D sleeve, Horizontal, Bolero; Sleeveless, Pants, Skirt, Glove). Mỗi trang có bảng mã Part A…E và bản vẽ mẫu. Khi cần một kiểu cụ thể (vd Set in A turtle trên máy xưởng) thì mở trang đó và chép thêm vào đây, không chép lại khung chung. Các hoạt họa Flash không có trong ảnh trích.

## 12. Ý nghĩa cho KnitAI

1. **Mô hình dữ liệu:** WG tách *kiểu áo → bước → mã* và *số hiệu dữ liệu dệt* (tốc độ, take down, chiều dài vòng) khỏi mẫu; KnitAI có thể giữ cùng tách này (thông số theo bộ phận, không theo từng hàng) khi làm module tính dáng và nhảy size.
2. **Lịch giảm:** lệnh Narrowing/Widening, Machi, flechage vai, bind off là các bước cố định; KnitAI sinh lịch giảm từ số đo rồi chọn bước tương ứng, không vẽ từng mũi.
3. **Carrier layout cố định** (thân 6, tay 4/5, rib 3, chỉ phế 7, màu thêm 2) gợi ý cách gán carrier mặc định; máy xưởng chỉ có tối đa 8 carrier (cảnh báo vàng MaxCarrier=8).
4. **Chưa dùng được cho MVP:** mọi giá trị là của hệ WG Shima; xưởng chưa có máy WG. Ghi nhận như tài liệu tham khảo cho v1.5.
