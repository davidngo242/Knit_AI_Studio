# 14. KnitPaint: tạo mẫu shaping, Integrate, Slide/Narrowing, tách chuyển mũi và cable

Bản 1.0, 10/12/2026. Nguồn: help `KnitPaintE.chm` (version A-56, © 2000–2007), các trang `Newmake__shaping`, `Newmake__Change_Size`, `Newmake__EditNarrowing_shaping`, `Newmake__size_input_shaping_rib_not_included`, `Newmake__integrate_shape`, `Newmake__plural_gauge`, `Edit__SlideProcess`, `Edit__slide_narrow_draw_area_data`, `Edit__Example_of_using_Slide_Narrowing`, `Edit__Move_Cable_Seperation*`. **Đã đọc**: quy trình tạo mẫu shaping, gauge và mirror, kiểu đường giảm (Curve 1–5), Slide Process, Slide/Narrowing area data, tách chuyển mũi/cable, Integrate (đầu quy trình), Plural Gauges, bù co rút. **Chưa đọc**: các trang con Integrate (All Settings, Carrier Set, Field Change, Allocation, Color Setting), `intarsia_shape`, `jacquard_shape`, `integrate_shape_cap` (mũ, găng), `Newmake__Pattern_Load`, `Newmake__S_Paint`. Hoạt họa Flash không đọc được. Nhãn: **[Đã kiểm chứng]** = đọc đúng trang help.

> **Ý chính**
> - Ngoài WG, KnitPaint còn tạo mẫu **shaping** (mảnh rời: thân, tay, cổ) từ *Pattern* (mẫu giấy) hoặc *Size* (số đo) → gauge → chọn **kiểu đường giảm** cho từng phần (thân, nách, cổ, tăng thân, tăng nách) → vẽ hoa văn. Cách làm gần nhất với KnitAI: có số đo + mật độ, ra lịch giảm.
> - **Kiểu đường giảm có 5 loại Curve** (Original, Curve 1–5) chọn cách làm tròn số hàng giữa các bước giảm; *X stitches* là nhịp ngang, *Y Min. Course* là số hàng tối thiểu theo chiều dọc. **Curve 1 là đường S** (bước nhỏ nhất ở đầu và cuối); **Curve 5 là đường J**.
> - **Slide Process** vẽ mã chuyển mũi/tăng/giảm lên mẫu mũi sau khi ghép: nhập số mũi chuyển theo chiều ngang (tối đa 4 giá trị lặp, ví dụ 10-8-6), mỗi bộ phận (thân hông, tay, nách, cổ) một thẻ; có *Reverse* (đảo mũi chồng) và *Mirror*.
> - **Tách chuyển mũi/cable (Move, Cable Separation)** đưa mã chuyển mũi và cable vốn vẽ chung hàng dệt sang **hàng riêng (knit cancel line)**; mã **150** là *cable joint code* giữa hai mã cable.
> - **Integrate** cho phép phối cấu trúc + intarsia + jacquard trong một mẫu: dùng được **hơn 16 màu** intarsia jacquard, hơn 6 màu khi có ladder backing, jacquard hai carrier trên một rail; vẽ intarsia và jacquard **ở các hàng khác nhau**, không chung một hàng; mã **99** = miss, **241** dart trái, **242** dart phải, **253** flechage.
> - **Plural Gauges**: một áo có nhiều gauge (21 loại), rib luôn là Gauge No. 21 (mã màu 21), để mô phỏng vòng sợi khác nhau từng vùng.
> - Với KnitAI: phần lớn là nền tảng cho module tính dáng; **Curve 1–5, tổ hợp "nhịp ngang và số hàng tối thiểu"**, và **mirror nửa thân** nên đưa vào đặc tả.

## 1. Quy trình tạo mẫu shaping

[Đã kiểm chứng] `Newmake__shaping.htm`, `Newmake__Change_Size.htm`

Hai cách vào: **Pattern** (chọn mẫu giấy có sẵn) hoặc **Size** (nhập số đo). Các bước: (1) thiết lập cơ bản (loại máy, thư mục lưu, chế độ nhập); (2) chọn mẫu; (3) đổi số đo nếu cần (chỉ khi vào bằng Size); (4) chọn phần mẫu cần tạo khi mẫu gồm nhiều phần (thân trước, thân sau, tay…); (5) nhập loại mẫu và **gauge** (số mũi theo hàng và wale), chọn *Structure* ở *Type*; (6) chọn kiểu đường giảm của từng phần đã đổi sang số mũi (mục 2); các bước sau là hoa văn và xuất. 

**Change Size / Shaping**: nhập "số mũi trên số cm"; lưu thành `BODY1.GPW` cùng thư mục; **Mirror**: *No*, *To Right* (lật ngang rồi copy sang phải), *To Left*; **Full Body / Half Body**: nếu mẫu chỉ nửa thân thì chọn *Left Half B.* hoặc *Right Half B.* để quyết định giảm cổ và giảm sườn ở bên trái hay phải.

## 2. Chỉnh đường giảm / tăng (Edit Pattern of Narrowing / Shaping)

[Đã kiểm chứng] `Newmake__EditNarrowing_shaping.htm`

Chỉnh phần giảm hoặc tăng của mẫu đã đổi sang mũi (chấm): **Body** (giảm dưới nách), **A.H.** (giảm nách, cạnh sườn), **Collar** (cổ), **Body [Widening]**, **A.H. [Widening]**, **Flechage Area [Shoulder]**.

- **X stitches**: nhịp theo hướng ngang; nhập số mũi mỗi lần giảm. **Y Min. Course**: số hàng tối thiểu theo hướng dọc; số hàng thật quyết định bởi giá trị này và kiểu đường mặc định.
- **Select Curve Type** cho từng phần:

| Kiểu | Cách hoạt động |
|---|---|
| **Original** | Đổi gauge sao cho sát đường mẫu; **bỏ qua** X Pitch và Y Min. Course |
| **Curve 1** | Sát đường mẫu chỉ với số hàng **chẵn**, rồi xếp lại số hàng theo thứ tự tăng dần; số hàng nhỏ nhất giao cho phần đầu và cuối đường (đường **S**) |
| **Curve 2** | Sát đường mẫu theo giá trị hàng đã đặt |
| **Curve 3** | Sát đường mẫu chỉ với số hàng chẵn |
| **Curve 4** | Đảo số hàng của đường đã xử lý theo Curve 1 ở phần chuyển đổi |
| **Curve 5** | Xếp số hàng theo thứ tự tăng dần sau khi xử lý số hàng chẵn (đường **J**) |

- **Smoothing line on border**: làm mượt biên vùng chỉnh để không lệch ở mép. **Area edit**: sửa theo từng vùng; vùng giảm và tăng đổi được thành vùng flechage. **Trans.** so sánh trong suốt với mẫu gốc; **Refresh**; **A.H. position setup** đổi vị trí bắt đầu nách. Lưu cài đặt thành `*.SHN` (gồm X stitches, Y Min. Course, kiểu đường; dùng chung cho mọi phần, không lưu riêng từng phần). 

## 3. Size Input cho shaping: rib, bù co rút

[Đã kiểm chứng] `Newmake__size_input_shaping_rib_not_included.htm`

- **Rib NOT Included**: trừ chiều cao rib gấu và rib cổ tay khỏi mẫu (số đo đã gồm rib thì tick).
- **Standard / Simple**: ít ô số đo hơn để nhập mẫu đơn giản. **Opening Display**: hiện thân và tay đối xứng (chỉ khi tắt *Execute Seam Allowance*).
- **Adjust Input**: nhập lượng hiệu chỉnh theo **SIZE** hoặc **NO. OF STITCHES** (theo số mũi: nhập ở WALE SIZE và COURSE SIZE ở cuối bảng, cả (cm/inch) lẫn (STITCHES)).
- **Shrinkage** (co rút): nhập phần trăm so với mốc 100% ở **ADJUST %**: BODY WIDTH, BODY LENGTH, SLEEVE WIDTH, SLEEVE LENGTH điều chỉnh cả thân và tay; nhập % ở các phần khác thì chỉ phần đó đổi; nhập tổng thì các ô riêng bị bỏ qua.

## 4. Slide Process (vẽ mã chuyển mũi lên mẫu)

[Đã kiểm chứng] `Edit__SlideProcess.htm`, `Edit__slide_narrow_draw_area_data.htm`, `Edit__Example_of_using_Slide_Narrowing.htm`

**Slide pattern drawing (user)**: tự đặt mẫu cho phần trượt (không hỗ trợ quần và váy xòe). Mỗi bộ phận có thẻ riêng; **Slide process không thực hiện** trên phần không tick:
- Sweater: Waist Widening / Narrowing, Sleeve Widening, Sleeve Narrowing (nách phía tay), Arm Hole Widening / Narrowing, Collar.
- **Num. of Narrowing Stch.**, **No. of Widening Stch.**: lấy từ WG Knit Set; nhập nhiều giá trị lặp (ví dụ **10-8-6**) thì giá trị **lớn nhất** có hiệu lực. **Inside Wide** cho nhập số mũi tăng riêng; **Use the Narrowing value** lấy số tăng bằng số giảm.
- **Reverse**: đảo mũi chồng sau chuyển mũi. **Reverses Trans.**: mã chuyển mũi trái/phải được vẽ đối xứng qua tâm. **Pattern course adjustment on BackRight side**: lùi mẫu 1 hàng ở mép phải thân sau (dùng cho purl trái/phải trên phần tubular). **Num. of Courses**, **no. of add stitch**, **Preview**.
- **Collar**: vẽ slide trên phần cổ; **with separate courses**: vẽ slide trên phần hàng tách của cardigan; tick riêng hoặc cùng nhau cho kết quả khác.

**Area data (Slide/Narrowing)**: **Not Ground Color** (màu nhận biết mép mẫu khi vẽ giảm/tăng), **Exec. Color**, **Not Repeat Col.**, **Mirror** (xử lý bên đối diện qua *Center Pos. Set*), **Separate** (chia một vùng thành hai; chỉ hiệu lực với Narrowing; chia bằng Separate thì slide vẽ đúng, chỉ định hai vùng riêng thì vẽ sai vì mỗi vùng chạy riêng), **Width** (khoảng ngang xử lý, lặp tối đa **4 lần**; nhập "8-6" bằng 8, Enter, 6, Enter).
- **Narrow**: *Draw course* (số hàng vẽ màu giảm), *Upper of sep. area* (tự = 2 × Draw course khi có Separate), **1P Col.**, **2P Col.**, và ( ) P Col. cho giảm ≥ 3 mũi; với *x 2* ở Multiple, 1P Col. vẽ ở chỗ giảm 2 mũi và 2P Col. ở chỗ giảm 4 mũi.
- **Widening**: *Execute Wide Draw*; **Type**: *WG Outside* (cứ mỗi 2 hàng vẽ màu **151, 152, 152…**; mỗi 4 hàng vẽ **141, 142, 143, 144** theo cách vẽ "WG package"), *Inside Wide* (theo cài đặt Inside Wide với *Draw Col.*).
- Ví dụ làm: mở mẫu → Edit → Knit Edit → Slide/Narrowing → Load tệp cài đặt `.kmd` → *Base Area Info* → *Area* → *Moved Area* (chọn mẫu nén) → *Exec. Obj. Set* (thêm vùng của mẫu nén khác để chạy đồng thời nhiều mẫu) → kiểm từng vùng (vùng chọn đổi vàng) → chạy; hoàn tác bằng Undo.

![Hình 14.1. Hộp thoại Slide Process. Nguồn: `slide_process_01.jpg`.](hinh/package/kpsh-slide-dialog.png)

![Hình 14.2. Slide trên cổ (chỉ tick Collar). Nguồn: `metatesyori_eri_01.jpg`.](hinh/package/kpsh-slide-collar-1.png)

![Hình 14.3. Slide trên phần hàng tách (with separate courses). Nguồn: `metatesyori_eri_02.jpg`.](hinh/package/kpsh-slide-collar-2.png)

![Hình 14.4. Slide trên cả cổ và hàng tách. Nguồn: `metatesyori_eri_03.jpg`.](hinh/package/kpsh-slide-collar-3.png)

## 5. Tách chuyển mũi và cable (Move, Cable Separation)

[Đã kiểm chứng] `Edit__Move_Cable_Seperation.htm`, `Edit__Move_Cable_Seperation_Option_line.htm`

Tách mã chuyển mũi hoặc cable vẽ **trên hàng dệt** ra **hàng huỷ dệt riêng** (knit cancel line); dùng được cho mẫu shaping và mẫu WG.
- **Set Patt. Area** (vùng mẫu), **Set Proc. Area** (vùng xử lý trong đó); thay cho Set Proc. Area có thể vẽ mã **10** trên thanh **R1** ở vùng không xử lý. **Set Patt. Area (Sub)**: xử lý mẫu cấu trúc và mẫu intarsia/jacquard cùng lúc (cấu trúc ở Set Patt. Area, intarsia/jacquard ở Sub).
- **Default** nạp mặc định theo loại máy (máy không hỗ trợ mã mũi thứ hai như SES, SWG-V thì không đặt *F.B Knit Cable*). Lưu/nạp cài đặt `*.SAS` (bản A-19 trở về trước là `*.REG`, tương thích).
- Hai kiểu kết quả: **(A)** vẽ cùng màu ở bên phải hoặc bên trái mã cable; **(B)** vẽ mã **150 (cable joint code)** giữa các mã cable. Mã cable và màu khai ở **Addition For Separate Color** được tách sang hai hàng khác nhau. Thiết đặt **Option Line** sau khi tách: L, R, Op. Num, Color; bật *Move/Cable, Addition color* để dùng màu Option Line sau tách.

![Hình 14.5. Hộp thoại Move, Cable Separation. Nguồn: `yose1.jpg`.](hinh/package/kpsh-cable-dialog.png)

![Hình 14.6. Trước khi tách: cable và chuyển mũi vẽ chung hàng dệt. Nguồn: `y_k_ex_03.jpg`.](hinh/package/kpsh-cable-before-1.png)

![Hình 14.7. Sau khi tách, kiểu (A): cùng màu bên cạnh mã cable. Nguồn: `y_k_ex_05.jpg`.](hinh/package/kpsh-cable-after-a.png)

![Hình 14.8. Sau khi tách, kiểu (B): mã 150 giữa các mã cable, các hàng riêng. Nguồn: `y_k_ex_04.jpg`.](hinh/package/kpsh-cable-after-b.png)

## 6. Integrate: phối cấu trúc, intarsia và jacquard

[Đã kiểm chứng] `Newmake__integrate_shape.htm`, `Newmake__plural_gauge.htm`

Khác với intarsia hay jacquard thông thường (chức năng cố định theo số màu), **Integrate cho người dùng khai chức năng từng màu**. Nhờ đó: (1) dùng **16 màu trở lên** cho intarsia jacquard; (2) **6 màu trở lên** cho intarsia jacquard có ladder backing; (3) jacquard dệt bằng **2 carrier trở lên trên một rail** (khi 3 carrier trở lên, tự gán carrier có thể thất bại: khai *Field Setting* ở Dev. khi Auto Process).

Quy trình (13 bước): chọn *Integrate* ở *Type* của *New* → *Edit Pattern of Narrowing* tạo **Structure Pattern** (vẽ chuyển mũi, cable… ; miss vẽ bằng mã **116, 117**) và **Work** (vẽ intarsia, jacquard; màu tự do, trừ **99** = miss, **241** = dart trái, **242** = dart phải, **253** = flechage) → *Jacquard area* tự đổi màu theo vùng → *Color Setting* → *Initialize Structure* (xử lý mép, cấu trúc) → *Shaping Set* (rib, giảm) → *All Settings* (chức năng intarsia, điều kiện máy, *Carrier Type*) → *Color* (xem mẫu màu) → *Check the number of carrier* → **Field Change** (đổi intarsia thành intarsia jacquard khi thiếu carrier) → **Allocation Setting** → **Fix Carrier Set** (chọn carrier trước khi gán tự động). **Vẽ intarsia và jacquard ở các hàng khác nhau; không chung hàng.** Dệt intarsia từ set up thì phải vẽ màu vào mọi phần dữ liệu cố định của Work. Hàng vai: dùng carrier trái ở cả hai vai.

**Plural Gauges** (Integrate): 21 gauge (No. 1 đến 21); nhập "X = mũi/cm, Y = hàng/cm" cho từng số; Ground Size sao chép vào gauge 1–20; Work được **tách theo màu ứng với số gauge** theo *Length (cm)* và *Course Num.* của Change Size; **rib tự gán mã màu 21 = Gauge No. 21**; màu mới thêm vào Work mặc định Gauge No. 1; khi mô phỏng vòng có xét gauge rib thì phải đặt Gauge 21 cho màu rib ở *Detail – Knitting* của Color Setting. Mục đích: **vân dệt khác nhau theo vùng trên mô phỏng vòng**.

## 7. Ý nghĩa cho KnitAI

1. **Từ điển kiểu đường giảm**: Curve 1–5 là cách làm tròn "đường cong lý tưởng" thành số hàng chẵn và nhịp mũi; module tính dáng nên có đúng tập này (S, J, giữ đường gốc) cùng hai tham số *nhịp ngang* và *hàng tối thiểu*.
2. **Số hàng chẵn là ràng buộc cứng** (Curve 1 và 3 chỉ dùng hàng chẵn; C knitting vẽ hàng chẵn ở `11`): đưa vào bộ kiểm.
3. **Co rút (shrinkage)** nhập theo phần trăm cho thân và tay riêng: tham số cần có khi đổi số đo thành số mũi; xưởng đã có thói quen này.
4. **Tách chuyển mũi/cable ra hàng riêng** là tiền xử lý bắt buộc trước khi sinh dữ liệu dệt; KnitAI nếu xuất `.DAT` phải mô phỏng bước này hoặc để KnitPaint làm.
5. **Plural Gauges** gợi ý mô hình mật độ khác nhau theo vùng (rib ≠ thân); khớp với việc tách Stitch Value khỏi mật độ.
6. **Chưa đọc** các trang Integrate (carrier, field change) và mũ/găng; ghi nhận để đọc khi làm intarsia nhiều carrier.
