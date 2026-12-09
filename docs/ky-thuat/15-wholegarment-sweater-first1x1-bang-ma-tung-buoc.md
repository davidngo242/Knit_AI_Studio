# 15. WG Package: bảng mã từng bước của Sweater FIRST 1x1

Bản 1.0, 10/12/2026. Nguồn: `WG_Package_e.chm` (version A-56, © 2000–2007), thư mục `Sweater/Wizard/01_FIRST_1x1/` (408 trang). Bổ sung cho `11`: ở đây ghi **bảng mã từng bước** (Connect, cổ V/U, cổ cao, nách, vai trước/sau, bind off, flat sleeve cap) của họ máy đầu tiên. **Đã đọc**: các trang bảng mã (`UND_*`, `SIDE_*`, `UP_*`) của các bước 01, 02, 07, 10, 11, 12, 13, 15, 17, 18, 19, 20, 23, 26. **Chưa đọc**: 3D sleeve, Epaulet, Parachute, Horizontal, Bolero (trang nhỏ, phần lớn là ảnh), Set A/B của từng bước, các họ máy khác (SWG-X, New SWG-V, New SES-C WG, FIRST all needle), Sleeveless, Pants, Skirt. Nhãn: **[Đã kiểm chứng]** = đọc đúng trang help.

> **Ý chính**
> - Mỗi bước trong wizard có **3 loại trang**: `UND_*` (bảng mã màu *Part A, B, C…* và số chấm cần vẽ), `SIDE_*` (thứ tự C knitting, lưu ý, danh sách tệp `.DAT` ví dụ theo tỉ lệ dệt và kiểu rib), `UP_*` (ví dụ vẽ phần trên). Bảng mã khác nhau theo **cỡ máy** (L, M so với S05) và theo **rib thường hay rib lẻ**.
> - **Mã nối tay (Connect)**: 171/172 (1 và 2 mũi, L/M), 151/152 (S05); thêm 173/174 (Machi on body), 190/191 (Part C), 204–209 (số Machi 4–9), 250 (thắt nút).
> - **Mã vai sau** có **14 kiểu** (TYPE 1–14) với mã riêng 221–245, khác nhau ở số mũi giảm mỗi 2 hàng, kiểu chồng mũi Normal/Reverse và số bước extra knitting.
> - **Bind off** có bộ mã chung **211–216**: 211 chỉ phế, 212 knit 1 needle bind off A (hoặc tubular), 213 B (hoặc single jersey), 214–216 các kiểu front-and-back và rib; Part C/D chọn có hay không sợi kéo (draw thread).
> - **Cổ cao (turtle)** vẽ bằng 241–247: 241 single jersey, 242 rib 1x1, 243 rib 2x2, 244 rib 2x1 A, 245 rib 2x1, 246/247 mẫu cấu trúc.
> - **Quy tắc vẽ chung**: màu 190 đánh dấu điểm bắt đầu C knitting và nơi vắt chéo 253/250/252; mã **200** có dệt cả thân trước và sau, **230** chỉ thân trước, **220** chỉ thân sau, **99** không dệt; phải có ít nhất một lần giảm mỗi 2 hàng, nếu không vải thủng.
> - Tất cả mã **chỉ dùng được trong gói WG của Shima**; KnitAI dùng làm tài liệu tham khảo cho module tính dáng (xem mục 9), không xuất các mã này.

## 1. Bước 07: Connect (nối thân và tay)

[Đã kiểm chứng] `UND_Connect.htm`, `UND_Connect_SetA.htm`, `UND_Connect_SetB.htm`

| Kiểu nối | Part A (1 mũi / 2 mũi, L,M) | S05 | Part B | Part C | Part D |
|---|---|---|---|---|---|
| **Normal** | 171 / 172 | 151 / 152 | 171 / 172 (b = 1 hoặc 2 chấm, rib lẻ 2 hoặc 3) | 190 (Set in A: 190 hoặc 191 cho T sleeve) | 0 = không thắt nút, 250 = có thắt nút |
| **Machi on body** | 171 / 172 | 151 / 152 | **173 / 174** | 190 (T sleeve: 191) | 0 |
| **Machi on body and sleeve A / type 2 / B** | 171 / 172 | 151 / 152 | 173 / 174 | 190 | Part D theo số Machi: **204 đến 209** ứng với số Machi **4 đến 9**; e (dot) = 4…9 |

Chấm **a** = 5 (L, M) hoặc 4 (S05). Part E (S05 hoặc L,M): 173 hoặc 153. Có bản C knitting cho từng kiểu. **Type 1**: đi phải (mặt sau) dệt rib, đi trái (mặt trước) dệt single jersey; **Type 2**: cả hai chiều dệt rib. Rib lẻ: 1 mũi dùng chấm 1/2, 2 mũi dùng 2/3. [Đã kiểm chứng]

## 2. Bước 10, 11: cổ V và cổ U (raglan, set in)

[Đã kiểm chứng] `UND_V_Neck.htm`, `UP_V_Neck.htm`, `SIDE_V_Neck.htm`, `SIDE_U_Neck.htm`, `UND_U_Neck_rag.htm`

- **V neck, Part A (thân bề rộng chẵn)**: **221** = cable 2x2 (liền), **222** = cable 2x2 (tách). **Part B (bề rộng lẻ)**: **225** = cable 1x1, **226** = cable 2x2 (liền), **227** = cable 2x2 (tách). Mẫu `UP_V_Neck` phân biệt: thân chẵn/lẻ; V-neck giảm lần 1 và lần 2.
- **U neck raglan**: vẽ màu **221**, số dòng 2 cho tỉ lệ 1:1. Trước khi bind off có thể vẽ **partial knit màu 199** để đoạn nối từ bind off lên đường cổ đẹp hơn; kiểu bind off và điểm bắt đầu xem base pattern.
- Danh sách tệp mẫu theo tỉ lệ dệt: **1:1, 2:4:3, 2:4:2, 1:3:2, 1:5:3, 1:7:4, 0:1:1, 0:4:3, 0:3:2, 0:2:1** và "all ratios (A.H. khác hình trước-sau)", mỗi cái cho Normal và Wide rib lẻ.

## 3. Bước 12: nách (A.H.) Set in

[Đã kiểm chứng] `SIDE_SetinA_AH_Turtle.htm`, `UND_Setin_AH_Turtle.htm`

- Cho từng tỉ lệ 1:1 (A.H. widening), 2:4:3, 2:4:2, 1:3:2, 1:5:3, 1:7:4: có tệp mẫu cho Normal và Wide rib lẻ.
- Package cho tỉ lệ khác 1:1 (2:4:3, 2:4:2, 1:3:2, 1:5:3, 1:7:4) có **miss ở mũi mép thân** để tránh lỗ; **vẽ cấu trúc như links lên mũi mép thân đôi khi không dệt đúng**.
- **Mẫu mắt lưới (mesh)** ở tỉ lệ 2:4:3: (1) chọn vùng chỉ phần màu **157**, phóng 0,5 lần theo Y bằng chức năng scaling; (2) vẽ màu thường; (3) phóng đôi theo Y trở lại kích thước cũ.

## 4. Bước 13: flat sleeve cap (mũ tay phẳng)

[Đã kiểm chứng] `SIDE_SLV_Cap_Turtle.htm`, `UP_SLV_Cap_Turtle.htm`

- **Ý tưởng**: mũ tay "phẳng" bằng cách **chỉ dệt thân (màu 200)**, giữ nguyên số mũi mũ tay và **giảm mũ tay mà không dệt tay**. Tỉ lệ khuyến nghị: **0:1:1 cho rib, 0:4:3 cho single jersey**; còn 0:3:2 và 0:2:1.
- Nếu khó chuyển mũi ở đỉnh mũ tay phẳng, **đổi màu 253 thành 252**: còn lại 1 mũi ở mép, dệt dễ hơn; khi đó vẽ thêm **1 chấm theo hướng wale** ở đỉnh phần A và vai rơi.
- Single jersey: hàng dệt được ép bằng cách **thống nhất stitch value và địa chỉ loop length**.
- **Carrier ở phần mũ tay phẳng**: carrier 4 dệt thân trước phải khi mở trước (front open); carrier 5 thân trước; carrier 6 thân sau. Hàng dưới cùng của mũ tay phẳng: yarn in bằng carrier **5**; điểm bắt đầu phần front open: yarn in bằng carrier **4**; điểm bắt đầu back drop: yarn in bằng carrier **7**.
- **Màu 190** tại điểm bắt đầu back drop và tại điểm bắt đầu C knitting: vẽ **190** khi màu 253 và 190 chồng; vẽ **191** khi hai màu 190 chồng nhau ở điểm bắt đầu mũ tay phẳng; vẽ 190 khi 190 chồng với 250, 252 hoặc 253.
- **Mã màu thường trên mẫu nén**: **200** = dệt cả thân trước và sau; **230** = chỉ thân trước; **220** = chỉ thân sau; **99** = không dệt.
- **Mã giảm 181, 191, 182, 192**: vẽ **ít nhất 1 lần giảm mỗi 2 hàng**; nếu có phần không giảm kéo dài (ví dụ vị trí [1] trong hình NG) vải thủng.
- Có 8 biến thể bảng vẽ: tỉ lệ 0:1:1, 0:4:3, 0:3:2, 0:2:1, mỗi cái có hoặc không chênh dài thân trước/sau; cách vẽ từ A.H. 1:1, 2:4:3 hoặc 2:4:2, 1:3:2 hoặc 1:5:3 hoặc 1:7:4; **vẽ 2 hàng trên thân**.

![Hình 15.1. Mũ tay phẳng: chỉ dệt thân (màu 200). Nguồn: `E)slv_cap1a.gif`.](hinh/package/wg-slvcap-flat.png)

![Hình 15.2. Carrier dùng ở mũ tay phẳng. Nguồn: `E)slv_cap0a.gif`.](hinh/package/wg-slvcap-carrier.png)

![Hình 15.3. Màu 253 chồng 190: vẽ 190. Nguồn: `slv_cap0e.gif`.](hinh/package/wg-slvcap-overlap-253-190.png)

![Hình 15.4. Hai màu 190 chồng ở điểm bắt đầu mũ tay phẳng: vẽ 191. Nguồn: `slv_cap0f.gif`.](hinh/package/wg-slvcap-overlap-190-190.png)

![Hình 15.5. Đúng (OK) và sai (NG): phần không giảm kéo dài gây lỗ. Nguồn: `slv_cap0d.gif`.](hinh/package/wg-slvcap-narrow-ng.png)

![Hình 15.6. Ví dụ vẽ mũ tay phẳng từ nách tỉ lệ 1:1. Nguồn: `slv_cap5-1.gif`.](hinh/package/wg-slvcap-draw-11.png)

![Hình 15.7. Ví dụ vẽ từ nách tỉ lệ 2:4:3 hoặc 2:4:2. Nguồn: `slv_cap5-2.gif`.](hinh/package/wg-slvcap-draw-243.png)

## 5. Bước 15: bind off vai

[Đã kiểm chứng] `UND_Shoulder_Bindoff_Set_In_A_Turtle.htm`

- **Part F**: **190** = có pick up stitch; **191** = không pick up stitch (thường chọn 191; chọn 190 để chiều dài bind off vai trái và phải bằng nhau).
- **Part G**: **230** hoặc **240** khi front drop < shoulder drop.
- **Part H**: **249** = shoulder bind off.

## 6. Bước 17: vai trước (cổ cao)

[Đã kiểm chứng] `UND_F_Shoulder_Turtle.htm`, `SIDE_F_Shoulder_Turtle.htm`

- 1 mũi (1-1) hoặc 2 mũi (1-2) nối khi front drop ≥ flat sleeve cap.
- **Part A** theo số kim trên vai rơi (a): máy **S05**: 1…6 ứng với **201…206**; máy **L, M**: 1…10 ứng với **201…210**. Chỉ hai hàng đầu dệt cả thân trước và sau; từ hàng thứ ba trở đi chỉ dệt thân trước. Phải kiểm tra racking của giường kim khi vẽ bằng free color package.
- Khuyến nghị: nối 1 mũi cho single jersey; nối 2 mũi cho rib.
- Dùng giảm mũi ở vai trước thì thêm được **fashion mark**; giảm liên tục làm phần front drop thẳng.

## 7. Bước 18: vai sau (14 kiểu)

[Đã kiểm chứng] `UND_B_Shoulder_Turtle.htm`, `SIDE_B_Shoulder_Turtle.htm`

| Kiểu | Mã Part A | a (số mũi) | Giảm vai sau | Chồng mũi |
|---|---|---|---|---|
| 1 | **231** | 1 | 1 stitch move / 2 hàng | Normal (inside narrowing) |
| 2 | **221** | 2 | 1 stitch move / 2 hàng | Normal (outside narrowing) |
| 3 | **241** | 2 | 2 stitch move / 2 hàng | Normal |
| 4 | **226** | 2 | 2 stitch move / 2 hàng | Reverse |
| 5 | **245** | 3 | 3 stitch move / 2 hàng | Normal |
| 6 | **228** | 3 | 3 stitch move / 2 hàng | Reverse |
| 7 | **242** | 4 | 2 stitch move ×2 / 2 hàng | Normal |
| 8 | **243** | 4 | 2 stitch move ×2 / 2 hàng | Normal |
| 9 | **244** | 4 | 2 stitch move ×2 / 2 hàng | Reverse |
| 10 | **232** | 4 | 2 stitch move ×2 / 2 hàng | Reverse rồi Normal |
| 11 | **227** | 4 | 2 stitch move ×2 / 2 hàng | Normal rồi Reverse |
| 12 | **233** | 4 | 2 stitch move ×2 / 2 hàng | Normal (xST) và Normal (x−2 ST) |
| 13 | **222** | 2 | 2 stitch move / 2 hàng | Bias type |
| 14 | **223** | 3 | 3 stitch move / 2 hàng | Bias type |

Ghi chú gốc: vẽ xen kẽ kiểu 1 và 2 cho ra bias type 1 stitch move / 2CS; kiểu 2 và 3 có bản có và không extra knitting; nách khác hình trước-sau chỉ hỗ trợ khi có back drop. Part C: **250** = Normal, **253** = nách khác hình trước-sau. Kiểu 12 hiệu quả hơn kiểu 10 (2x2 wide rib); kiểu 13 dệt chéo làm bậc chênh với vai trước nhỏ và giãn. [Đã kiểm chứng]

Cấu trúc theo kiểu: 1 đến 8 là single jersey; 9 là single jersey và wide rib; 10 đến 12 là **2x2 wide rib**; 13 và 14 single jersey. [Đã kiểm chứng]

## 8. Bước 19, 20, 26: bind off cổ, cổ cao, bind off cuối

[Đã kiểm chứng] `UND_VU_Neck_Bindoff_Raglan.htm`, `UND_Turtle.htm`, `UND_Last_Bindoff_yo.htm`

| Mã | Nghĩa (V/U neck raglan, Part A) |
|---|---|
| 211 | Chỉ phế (waste) |
| 212 | Tubular bind off |
| 213 | Single jersey bind off |
| 214 | Rib bind off 1 |
| 215 | Rib bind off 2 |
| 216 | Rib bind off 3 |

Cổ sau thường dùng tubular bind off. **Rib bind off 2 và 3 phù hợp bề rộng lớn như 1x1 waffle; rib 3 dễ dệt hơn.** Part B: bề rộng chẵn (2x) dùng **230**, lẻ (2x+1) dùng **130**, tối thiểu 5 chấm.

**Cổ cao Part A (turtle neck)**: **241** single jersey (1x), **242** rib 1x1 (1x), **243** rib 2x2 (2x), **244** rib 2x1 A (3x), **245** rib 2x1 (3x), **246 (247)** mẫu cấu trúc (1x, y; y là số hàng; 247 chỉ ở hàng 1, 246 từ hàng 2). Rib 2x2 dễ dệt hơn khi vẽ theo 4x chấm (mũi mép là mũi trước); chèn mã **200** một hàng dưới Part A để dệt được tuck của flechage.

**Bind off Part B (cổ cao và bind off cuối)**: **211** chỉ phế, **212** knit 1 needle bind off A, **213** B, **214** front-and-back knit bind off A, **215** B, **216** knit 1 needle bind off C (pick up bằng sợi nền mỗi 2 mũi, rộng cổ sau = 2x chấm); **Knit 1 needle bind off E** chỉ hỗ trợ rib 1x1 và 2x2. A: bind off mũi trước; B: mũi sau; C: mũi trước. Dùng **sợi giãn** ở carrier bind off để trông giống set up. Thứ tự theo chu vi dài nhất (từ trên xuống): knit 1 needle bind off C, front-and-back knit A và B, knit 1 needle…

**Part C, D (sợi kéo, draw thread)** khi bind off Part A/B: [Đã kiểm chứng] `UND_Last_Bindoff_yo.htm`

| Part A/B | Part C | Part D | Ý nghĩa |
|---|---|---|---|
| 211 (chỉ phế) | 241 | 242 | waste knitting |
| 212, 213, 214, 215 | 241 | 242 | có sợi kéo chỉ ở 3 mũi mép |
| 212–215 | 243 | 244 | có sợi kéo toàn bề rộng |
| 212–215 | 245 | 246 | không sợi kéo |
| 216 | 241 | 242 | pick up bằng sợi nền mỗi 2 mũi (rộng cổ sau = 2x chấm) |
| 216 | 245 | 246 | pick up mỗi 2 mũi (rộng cổ sau = 2x+1 chấm) |
| 216 | 243 | 244 | pick up bằng sợi nền mỗi mũi |

**Bước 23 (Side Bindoff, Horizontal)**: A = **249** (bind off), B = **190** (có pick up stitch). **Bước 14 (vai, horizontal)**: A = **190**, B = **191**.

## 9. Ý nghĩa cho KnitAI

1. **Từ điển bước dệt cho áo**: khâu (nối thân tay), nách, vai trước, vai sau, cổ, bind off đều có số **kiểu có tên** và mỗi kiểu có điều kiện (L/M/S05, rib thường/lẻ). Khi làm module tính dáng, giữ cấu trúc "bước → kiểu → tham số" như trên.
2. **Ràng buộc kiểm tra tự động** (đề xuất, chờ G0): phải có ≥ 1 lần giảm mỗi 2 hàng ở vùng giảm liên tục (nếu không thủng); màu 190 phải ở chỗ chồng 253/250/252; bề rộng bind off chẵn/lẻ chọn mã khác; vai sau theo kiểu 1–14 phải khớp rib hay single jersey.
3. **Carrier mặc định cho mũ tay phẳng** (4 trước phải, 5 trước, 6 sau, 7 back drop): bổ sung bảng carrier ở `11` mục 8.
4. **Giới hạn**: mã chỉ của gói WG/FIRST 1x1. Máy xưởng chưa xác nhận dùng gói này; không xuất các mã này trong MVP.
