# 12. KnitPaint: xử lý tự động (Auto Process), khai triển intarsia/jacquard, kiểm tra dệt

Bản 1.0, 10/12/2026. Nguồn: help `KnitPaintE.chm` và `AutoSoftE.chm` (version A-56, © 2000–2007), các trang `Auto__*`, `Edit__LadderBackingDraw_R4_5`, `Edit__Flechage_Knitting`, `Control_Ftape__Knitcheck`, `Package__PackageKnowHow`. **Đã đọc phần kỹ thuật dệt của nhóm Auto, Edit, Control_Ftape và Package; chưa đọc phần thao tác phần mềm** (menu, hộp thoại màn hình, macro, in ấn; khoảng 400 trang còn lại). Các bảng mã và Option Line theo loại máy đã có ở `02` và `09`. Nhãn: **[Đã kiểm chứng]** = đọc đúng trang help.

> **Ý chính**
> - **Auto Process** biến bản vẽ gốc (original drawing) thành dữ liệu dệt: thêm *fixed data* ở đầu và cuối (set up, tubular, rib hem, yarn in/out, cast off), gán carrier, chọn rib, chỉ phế, sợi đàn hồi, Option Line. Tham số khác nhau theo loại máy (SES 2/3/4 cam, FIRST, New SES-S WG, New SWG-V, SWG-X).
> - **Dev. (khai triển)** đổi mẫu intarsia (màu 101…) hoặc jacquard (màu 201…) vẽ bằng màu đặc biệt thành mẫu **màu thường** (mũi dệt) và tạo tệp điều chỉnh sợi `.666`. Chạy Auto Process lần hai trên mẫu thường nếu không tick "Auto Process".
> - **Intarsia có hai kiểu dệt** chọn bằng R4: Type 1 = R4 mã **5**, Type 2 = R4 mã **10**; có thêm *relief knitting*, *tuck 2nd stitch* tại chỗ nối màu, *kick back* tự động để tránh sợi kéo qua.
> - **Ladder backing (R4 = 5)** thêm lớp mặt sau cho intarsia/jacquard; *Intarsia Area* và *Structure Area* chỉ định vùng; từ phiên bản 38, dùng cùng structure phải khai báo Structure Area.
> - **Flechage Knitting** vẽ bằng nhóm màu **101–106 / 107–112 / 151–156 / 157–162**, khai triển thành mũi trước (mã 1, tuck 11) hoặc mũi sau (mã 2, tuck 12).
> - **Knit Check** kiểm dệt được hay không và ước **thời gian dệt**, sai khác 2–3% so với thực tế; phải nhập đúng **tần số nguồn điện** của nơi đặt máy.
> - Với KnitAI: đây là *chuỗi tiền xử lý* mà xưởng đã quen (vẽ → Dev → Auto Process → Knit Check); các bước Dev và kiểm tra là ứng viên **kiểm tra tự động** trong bộ não KnitAI.

## 1. Auto Process Parameters (tham số xử lý tự động)

[Đã kiểm chứng] `Auto__Auto_1.htm`

**Master RIB** (rib theo dữ liệu cố định của hãng, trừ chế độ WG):
- **Yarn In/Out**: *Yarn In* chỉ dùng dữ liệu cố định của vành (hem); *Yarn Out* chỉ dùng dữ liệu cast off; *Both* dùng cả hai.
- **Yarn out with R carrier no. 8** (FIRST, New SES-S WG, SES122Si, SES123Si; chỉ khi Carrier Option = *Extension (over 15)* và Knitting Type = Normal hoặc 1x1): có tick thì yarn out bằng carrier phải số 8 trước khi dệt set up, rồi draw thread (carrier trái 8) dệt lại. Không tick thì set up dệt sau khi dệt bằng sợi carrier phải 8 ở mép phải. Sợi carrier phải số 8 (nhóm 28 hoặc 38) phải lấy từ bên phải. **Không đổi cài đặt này khi chạy Auto Process lại trên bản vẽ đã khai triển**, nếu không sinh lỗi `NO Y. CRR. TO L (R)`.
- **RIB Yarn Data**: *Yarn* (carrier từ set up tới 3 hàng tubular), *Waste Yarn* (carrier chỉ phế trong dữ liệu cố định WG), *Insert Elastic Yarn* (dệt back knit bằng sợi đàn hồi trên 2 hàng tubular sau set up; chọn số carrier; có thể yarn out sau khi dùng).
- **Stitch Presser** (FIRST, New SES-S WG, New SWG-V, SWG-V) và **Loop Presser** (FIRST, New SES-S WG, New SWG-V, New SES-C WG, New SES, SES): bật/tắt trên tubular của set up khi Knitting Type = Normal hoặc 1x1.
- **RIB Setting**: *Normal* dệt tới tubular của set up; *Draw Thread* dệt tới sợi kéo (SES không đặt lệnh Gripper Open trong dữ liệu cố định, phải vẽ lệnh gripper trên bản vẽ, trừ loại SES Si).
- **Waste Yarn Knitting** (chỉ Normal hoặc 1x1): dệt chỉ phế trước hàng sợi kéo; chọn Rib / Tubular (dùng carrier khác cho mặt trước và sau) / Plain, Speed No., Yarn Out, Carrier No., Jump No. (economizer), Value (số lần lặp).
- Với SES 2/3/4 cam: **Rib Setup Stitch No.** đổi stitch số 13 (set up) và 14 (tubular) trong dữ liệu cố định sang số khác.

**User RIB** (rib 1–9 do người dùng tạo): chọn loại, Rib Yarn, Jump (economizer), Yarn (carrier).

## 2. Dev.: khai triển intarsia và jacquard thành màu thường

[Đã kiểm chứng] `Auto__gara_tenkai.htm`, `Auto__tuckconne.htm`

Hỗ trợ cho **SES 2/3/4 cam có set-up needle, FIRST và New SES-S WG**. Mẫu vẽ bằng màu intarsia hoặc jacquard chuyển thành mẫu màu thường:
- **Auto Process**: nếu không tick thì khai triển xong tạo ra *Normal pattern* và *Yarn pattern* rồi phải chạy Auto Process hai lần; tick thì lần hai chạy tự động.
- **Structure**: chọn vùng trên mẫu structure để vẽ cấu trúc lên mẫu intarsia/jacquard. Từ phiên bản 38, khi khai triển cùng structure phải chọn structure.
- **Intarsia carrier** hoặc **Normal carrier**. Với Intarsia carrier chọn kiểu dệt trên R4: **Type 1 = mã 5, Type 2 = mã 10**.
- **Relief Knitting Max. needles**: tự đổi hệ dệt khi số màu trong bề rộng dệt nhỏ hơn giá trị nhập, để sợi carrier khác không bị dệt vào.
- **Adj. the Carrier**: khai triển dựa vào *Yarn Adj.* trong *Knit Adj.*; đồng thời xuất dữ liệu điều chỉnh sợi `*.666`. Phải nhập *Yarn Adj.* đúng trước; nếu đổi dữ liệu này trên bộ điều khiển máy, các carrier có thể chồng nhau.
- **Prohibition section** (chỉ Normal carrier): tạo mẫu dừng carrier để các carrier không chồng. Nhập 2 là vùng cấm 2 kim mỗi bên điểm dừng của carrier A. Nếu carrier B dừng tại vùng cấm, mã **16** được xuất theo hướng carriage khi khai triển, rồi B dừng ngoài vùng cấm.
- **Evade the needle selection / Yarn in-out / Yarn-move / Transfer needle selection**: thực hiện *kick back* trước các thao tác đó rồi trả carrier về chỗ cũ. **Prohibition Num.** là số kim tránh (nhập 1 là 1 kim mỗi bên điểm dừng).
- **Joint** (chỗ nối màu): *1 Step Drawing* với *Tuck* (tuck rồi float sợi) hoặc *Smooth* (dệt 1x1 trong 2 hàng, dùng Tuck chỉ ở chỗ đổi giữa intarsia và intarsia jacquard); *Increase 1 Needle (Lead)*, *Decrease 1 Needle (Lead)*: dệt 1 step khi cách điểm đầu đúng 1 kim và mẫu rộng ra / hẹp lại theo hệ leading. 1 Step Drawing có hiệu lực khi điểm dừng carrier và điểm bắt đầu cách nhau từ 2 chấm trở lên.
- **Tuck Joint cho Double Jersey**: các tuỳ chọn tuck ở chỗ nối; khai triển intarsia dùng nút *Develop Intarsia pattern to Normal*.

![Hình 12.1. Kiểu dệt intarsia Type 1 (R4 = 5). Nguồn: `int_type_1.gif`.](hinh/package/kp-int-type1.png)

![Hình 12.2. Kiểu dệt intarsia Type 2 (R4 = 10). Nguồn: `int_type_2.gif`.](hinh/package/kp-int-type2.png)

![Hình 12.3. Vùng cấm (Prohibition section) quanh điểm dừng của carrier A. Nguồn: `kinsi_kukannE.gif`.](hinh/package/kp-prohibition-section.png)

![Hình 12.4. Số kim tránh (Prohibition Num.) khi chọn kim. Nguồn: `kinsi_honsuu.jpg`.](hinh/package/kp-prohibition-num.png)

![Hình 12.5. Tuck joint trên chỗ nối màu intarsia. Nguồn: `INT1.gif`.](hinh/package/kp-tuck-joint.png)

## 3. Gán carrier và thứ tự dệt intarsia / jacquard

[Đã kiểm chứng] `Auto__int_carrier_set_detail.htm`, `Auto__JQ_carrier_set.htm`

- **Set Intarsia Carrier**: gán số carrier cho từng vùng màu intarsia; **Knitting Order** hiển thị thứ tự dệt theo số màu: vẽ màu 101 và 102 nghĩa là 101 dệt trước 102. Đổi màu 3 và 15 thành 103 và 104 thì thứ tự là 101, 102, 103, 104. Quy tắc: màu **1–99** vẽ ở vùng dệt trước 101; màu **103–255** vẽ ở vùng dệt sau 102. *Initialize* đặt lại, *Lump* đặt nhiều vùng cùng thứ tự. Khi dùng thứ tự này, chỉ định R3 "chọn hệ lead/trail để dệt mẫu mép trái" bị bỏ qua.
- **Carrier group management (course)**: 0 = mọi phần không tính cùng nhóm; 2 = phần cách nhau theo chiều dọc ≤ 2 hàng được tính cùng nhóm cho cùng số màu. Có xem trước *Carrier Layout Preview*.
- **Set Jacquard Carrier**: gán carrier cho từng phần jacquard (phần đang nhấp nháy); L/R hiện vị trí carrier sau dữ liệu cố định. **JQ Type**: S.Jersey / D.Jersey: All; Tubular: All; Tr.: All; D.Jersey: 1x1; Tubular: 1x1; Tr.: 1x1 (tham chiếu base pattern). Có thể nạp lại từ tệp thiết lập `.QFD`.

## 4. Relief (intarsia): kick back tự động

[Đã kiểm chứng] `Auto__separation.htm`

- **Relief Knitting Max. needles**, **Tuck 2nd stitch** (có dùng tuck mũi thứ hai ở chỗ nối màu không).
- **Intarsia JQ Tuck Delete** và **Intarsia JQ No Selection Kick Back** (chỉ khi R4 = 5): vẽ cùng một màu intarsia JQ ở các hàng cách nhau thì kick back được tự động làm cho carrier không dệt ở hàng giữa; yarn in/out tự động **không** áp dụng trên hàng không vẽ. Ngay cả khi cùng màu không vẽ từ 2 hàng trở lên thì kick back rồi yarn out vẫn được thực hiện nếu tick. Nếu cần, dùng R8 để huỷ yarn in/out.
- Khi kick back tự động, **intarsia point (auto yarn feeder, mã 13)** được xuất vào dữ liệu mẫu; màu **202** xuất ở phần dummy. Màu dummy chỉ để giải thích, không ảnh hưởng dệt; 2 chấm mã 1 đặt trên dummy là điểm intarsia cho kick back.
- Với SES và New SES-S WG, khi tick *Carrier Kick Out Process*: **Stitch No. for carrier move** chọn số mũi/vòng; carrier được đẩy bằng front tuck + back knit (pick-up stitch) ở khoảng nửa inch từ điểm A sang điểm B.

![Hình 12.6. Bản vẽ gốc: 101 = intarsia, 202 = intarsia JQ. Nguồn: `bunnri0.jpg`.](hinh/package/kp-kickback-draw.png)

![Hình 12.7. Màu dummy để giải thích (không ảnh hưởng dệt). Nguồn: `bunnri2.jpg`.](hinh/package/kp-kickback-dummy.png)

![Hình 12.8. Dữ liệu mẫu sau kick back: mã 1 (2 chấm) trên dummy là intarsia point. Nguồn: `bunnri3.jpg`.](hinh/package/kp-kickback-pattern.png)

## 5. Ladder Backing Draw (R4 = 5) và Flechage Knitting

[Đã kiểm chứng] `Edit__LadderBackingDraw_R4_5.htm`, `Edit__Flechage_Knitting.htm`

**Ladder backing (R4 = 5)** xử lý bản vẽ gốc có màu intarsia jacquard: đặt Mode, Draw Method, Draw Type, Starting Process, Additional processing, Change Area; có nút *1 Step Back* hoàn tác sau khi chạy. *Auto* tự chọn *Intarsia Area* và *Structure Area* cho mẫu do KnitPaint tạo; không tick thì chọn vùng thủ công (chỉ chọn chiều dọc; chiều ngang tự tính). **Từ phiên bản 38, khi Dev. dùng đồng thời mẫu intarsia và structure, phải chọn Structure Area cho mẫu structure, kể cả khi không có chuyển mũi hay cable**; Structure Area chỉ dùng cho khai triển, không dùng khi ladder backing trên mẫu intarsia không structure.

**Flechage Knitting** (khai triển các màu 101–112, 151–162 thành mẫu flechage):

| Nhóm màu | Khai triển thành |
|---|---|
| 101–106 | mũi trước (mã 1) và front tuck (mã 11) |
| 107–112 | mũi sau (mã 2) và back tuck (mã 12) |
| 151–156 | flechage mũi trước (kiểu 151–156) |
| 157–162 | flechage mũi sau (mã 2) |

Tuỳ chọn: **Direction** (Left Start / Right Start: hàng thấp nhất đi trái hay phải), **Tuck** (vẽ mã tuck trên phần flechage), **Type**: *Out-tuck* (tuck ở kim cuối), *In-tuck* (tuck ở kim đầu), *In-tuck with 1 miss on edge* (tuck ở kim đầu rồi miss mũi kế); **Use tuck for 2nd stitch (−)**.

![Hình 12.9. Mẫu flechage 101–106 trước khai triển. Nguồn: `hiki_01.gif`.](hinh/package/kp-flechage-before-1.png)

![Hình 12.10. Mẫu flechage sau khai triển: các bậc chéo giảm dần từng hàng. Nguồn: `hiki_02.gif`.](hinh/package/kp-flechage-after-1.png)

![Hình 12.11. Mẫu flechage 107–112 trước khai triển. Nguồn: `hiki_03.gif`.](hinh/package/kp-flechage-before-2.png)

![Hình 12.12. Mẫu flechage 107–112 sau khai triển. Nguồn: `hiki_04.gif`.](hinh/package/kp-flechage-after-2.png)

## 6. Knit Check: kiểm tra dệt trước khi lên máy

[Đã kiểm chứng] `Control_Ftape__Knitcheck.htm`

Sau Auto Process, Knit Check kiểm tra dệt được không và tính thời gian dệt. Gồm Knitting Assist (máy SDS-ONE số 20000 trở lên, cấu hình đầy đủ), Loop Simulation, menu Knitting Adj. Với SWG-X, FIRST, New SES-S WG, New SWG-V, New SES, thời gian tính cả: set up needle, mở/đóng main roller và pulldown, takedown, gripper, racking, pause. **Sai khác 2–3% so với thực tế**; nhập đúng **Frequency of the power supply** trong Set Option, nếu sai thì sai số lớn. Loại máy khác chỉ là thời gian tính toán thuần, không gồm chuyển động đặc thù: **phải đo lại khi lập kế hoạch sản xuất**. Set Option → CONT.DET phát hiện chạm carrier và lace bar pipe cho LAPIS (carrier tự động). Mô phỏng hỗ trợ: FIRST 3/4 cam, New SES 2/3 cam, New SWG-V, New SES-S WG, SWG-X, New SES-C WG, SWG021/041, SES 2/3/4/6 cam (SES 2 cam phải có set up device, trừ SES102FF).

## 7. Package KnowHow: Option Line bar

Bảng thanh R1, R2, R3, R7, R11, R18, R19, L1, L3 và trạng thái hỗ trợ TD/ATD đã chép ở `09` mục 1 từ cùng trang `Package__PackageKnowHow.htm`. Trang này có thêm: R2 mã 100 = trượt mẫu theo tâm trượt (ưu tiên hơn mã 10), R2 mã 200 = đổi thành 100 sau khi bung; R18 mã 1–255 = vẽ trên vùng không chạy *Knitting Assist*; L1 mã 111–210 = bung trùng (2). [Đã kiểm chứng]

## 8. Chưa đọc (ghi để khỏi quên)

- Nhóm **K_Paint_WG / Newmake_WG / Edit__WG_Patt_Conversion** trong `KnitPaintE.chm` (tạo và khởi tạo mẫu WG, nhập số đo `size_input`, `style_explanation`; đã thấy tên). Ở `11` chỉ ghi package; phần tạo kích thước tự động là mục tiêu v1.5 của KnitAI, nên đọc trước khi làm.
- `Edit__Move_Cable_Seperation*`, `Edit__SlideProcess`, `Edit__slide_narrow_draw_area_data`, `Newmake__integrate_shape`, `K_Paint_Integrate__*` (mối nối, yarn in tích hợp), `Reference__qk_copy`.
- Hoạt họa Flash (`.swf`) không chuyển thành ảnh.

## 9. Ý nghĩa cho KnitAI

1. **Chuỗi tiền xử lý rõ ràng:** vẽ → Dev. (intarsia/jacquard → màu thường + dữ liệu sợi) → Auto Process (fixed data, carrier) → Knit Check. KnitAI có thể giữ cùng thứ tự và biến mỗi bước thành kiểm tra có thể gọi qua MCP.
2. **Luật kiểm tra mới (đề xuất, chờ G0):** vùng cấm quanh carrier dừng (kick back khi cách < số kim cấm); thứ tự dệt intarsia theo số màu; carrier phải ở bên đúng với yarn in/out (lỗi `NO Y. CRR. TO L (R)`).
3. **Thời gian dệt:** Knit Check tính thời gian dệt có tính pause/roller/racking, sai 2–3%; KnitAI chỉ cần ước tính thô và cảnh báo, không cần mô phỏng chính xác.
4. **Không dùng cho MVP:** mọi bước này nằm sau xuất `.DAT`; MVP chỉ xuất BMP.
