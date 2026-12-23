# 02. Bảng mã mũi và Option Line

Bản 1.0, 07/12/2026 19:00 (giờ VN). Nhãn tin cậy: xem `README.md`. Gom từ: bảng mã David đưa (`tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md`), đối chiếu knitout_to_dat_python (`tham-khao/knitpaint/doi-chieu-knitout-to-dat.md`), kết quả tự kiểm `pm.zip` (`tham-khao/bo-tai-lieu-g0-07-12.md` mục 1), đọc help SDS-ONE KnitPaint và 737 `.PAK` (07/12, báo cáo ở thư mục chia sẻ `tham-khao/knitpaint/phan-tich-bo-cai-knitpaint.md`). Bảng của app: `frontend/src/lib/knit/stitch-codes.json`, `option-lines.json`.

> **Ý chính**
> - Số trong bản vẽ KnitPaint là **lệnh mũi**; màu chỉ để nhìn.
> - Bảng mã và nghĩa từng cột Option Line **đổi theo loại máy** chọn ở Select Machine. Máy chọn trong KnitPaint ở xưởng đã xác nhận là **SES122S** (SES 2 cam, Gauge 12, Bed Length 120, Carrier Option Normal; xem mục 1).
> - 7 mã có ở cả 12 file thật của xưởng: 1, 2, 3, 4, 6, 51, 52.
> - PR #66 (08/12) đã sửa nhãn 6/7 (move), 20/30 (knit + transfer), 101/102 (split knit), 216/217, thêm 8, 80, 90 và sửa R6, R7, R11; PR #125 (11/12, DATA-002) đã thêm mã 122–124, thanh L20, R2, R4, R16 và cập nhật giá trị R5, R8, R9. Mã 99, 231, 232, 243 đã thêm vào nhóm `control` (21/12, AG-017). Còn lại (tách theo `SES (2 cam)`, R3, L13/L14, mã 9, hướng chuyển 20/30 và 80/90) chờ đối chiếu `.DAT` mẫu mới ở G0 (mục 6).

## 1. Nguyên tắc

1. **Mã màu là lệnh mũi.** Trong bản vẽ KnitPaint mỗi số 0–255 là một thao tác kim. Màu hiển thị chỉ để nhìn: help ghi đổi màu trong bảng không đổi chức năng của mã (`KnitPaintE.chm/BottomMenu/Color_Meter.htm`). [Đã kiểm chứng]
2. **Bảng mã và Option Line phụ thuộc loại máy.** Loại máy chọn ở Select Machine. Help có bảng riêng cho SSG/SIG, SES, New SES, FIRST, SWG-V, New SWG-V, SWG-X, LAPIS, SPL, SWG021/041, New SES-S WG, New SES-C WG, Intarsia/Jacquard. Cùng một cột có thể khác nghĩa (L13 = "Used Bed" ở FIRST/SWG-X, "Auto transfer" ở máy WG, không có ở SSG/SIG). [Đã kiểm chứng] help
3. **Máy chọn trong KnitPaint ở xưởng là `SES122S`** (Select Machine: Machine Type S, SES 2 cam, Gauge 12, Bed Length 120, Carrier Option Normal; KnitPaint A-51, ảnh G0 và 11 ảnh hộp thoại 09/12/2026, `thong-so-may/knitpaint-sds-one/`). Bảng mã và Option Line dùng cột **SES (2 cam)**; `SES122Si` chỉ là máy ảo ghi trong `.fls` của `pm.zip` (dữ liệu 12G của khách), không phải cài đặt xưởng. [Đã kiểm chứng] ảnh
4. **Bản vẽ gốc dùng chỉ mục, không dùng số vật lý.** R3 là tổ hợp cò 1–127; số cò thật và số lần lặp (R1/R2) nhập ở hộp thoại Auto Process Parameter, lưu trong `.QFD`. Mô hình "R3 = số cò, R1 = hướng chạy" của knitout_to_dat_python là mô hình khác (gần với dữ liệu sau Auto Process). [Đã kiểm chứng] help `SSG_SIG/R03/SG_R3_col1.htm`, `SSG_SIG/R01/SG_R1,2_col1.htm`
5. Giá trị 6/7 vẽ trên R1/L1 là chế độ **Direction** của lệnh Draw Option Line (6 phải, 7 trái), không phải nghĩa của cột. [Đã kiểm chứng] help `Knit_menu/Draw_Option_Line.htm`

## 2. Mã mũi chính

Cột "Help": nghĩa theo Color No. List. Cột "`pm.zip`": có xuất hiện trong 12 file `.DAT` thật của xưởng (27 mã khác 0). Cột "App": nhãn đang ghi trong `stitch-codes.json` (cập nhật theo PR #66, 08/12/2026).

| Mã | Help KnitPaint | `pm.zip` | App | Ghi chú |
|---|---|---|---|---|
| 0 | Miss / nền | có | khớp | |
| 1 | Front knit | có (cả 12 file) | khớp | |
| 2 | Back knit | có (cả 12 file) | khớp | |
| 3 | Front/back knit (hai giường) | có (cả 12 file) | khớp | Bo, cast-off |
| 4, 5, 14, 15 | Front knit lower/upper (cable cross) | 4 có | khớp | Vặn thừng |
| 6, 7 | Front knit + **move** 1P trái/phải | 6 có | move (đã sửa 08/12) | Khớp; hướng trái/phải chưa thử trên máy |
| 8 | Back knit + move 1P trái | | có (thêm 08/12) | |
| 9, 91–95 | Back knit + move 1P–5P phải | | 9 "no links", 91–95 nghi vấn | Help khớp chuỗi 91–95; không ghi "no links" cho 9 |
| 11, 12 | Front tuck, back tuck | | khớp | Bắt sợi trên kim mã 1 dùng 11, trên kim mã 2 dùng 12 (mục 2.1); `pm.zip` không có mã nào trong hai mã này |
| 13 | Auto yarn feeder point (121–124 = màu 1–4 + điểm cò) | ở 41/142 mảnh | khớp (đã đủ 121–124, 11/12) | knitout_to_dat dùng 13 làm dấu dừng biên; help chỉ nói là điểm cò |
| 16 | No needle selection | | khớp | |
| 17, 18 | Kick back; ở SSG/SIG còn ghi "loose 2nd stitch (only SIG)" | | chỉ kick back | Help tự ghi 2 nghĩa |
| 20, 30 | Front/back knit + transfer | | knit + transfer (đã sửa 08/12); thêm 80, 90 transfer thuần | Khớp nhãn; hướng chuyển của 20/30 và 80/90 chờ G0 |
| 21–26, 31–36, 43–49, 53–59, 68, 69 | Nhóm transfer/move theo bước | | thiếu phần lớn | Dùng dày trong `.PAK` nhóm Doubling |
| 41, 42 | Front knit/back tuck và ngược lại | | khớp | |
| 51, 52 | Front/back knit **without links** | có (cả 12 file) | khớp | knitout_to_dat dùng như dệt thường; help đứng về phía app |
| 65–67, 75–77, 85–87, 95–97 | Help tự ghi 2 nghĩa trên cùng trang (knit + move 5P–7P và miss + move) | | thiếu | [Chưa biết] nghĩa nào đúng |
| 88 | Front/back tuck | | khớp | |
| 99 | Links process code | | có (nhóm `control`, 21/12) | Mã nhiều nhất trong `.PAK` |
| 101, 102 | Front/back **split knit** (nhóm 101, 102, 106–109, 126–129) | | split knit (đã sửa 08/12) | Khớp |
| 116, 117 | Front/back miss (with links) | | khớp | |
| 118, 119 | Non auto-transfer, **chỉ** SWG-V, SWG021/041 | | có | Không dùng cho máy flat thường |
| 150 | Cable joint code | | khớp | |
| 216, 217 | Miss + carrier độc lập, chỉ LAPIS, SWG021/041 | | ghi chỉ LAPIS, SWG021/041 (đã sửa 08/12) | Có, nhưng chỉ 2 loại máy |
| 231, 232 | Mã trượt (slide) trong package | | có (nhóm `control`, 21/12) | Help package; mã điều khiển, không ra máy |
| 243 | Specification for Partial Knit | | có (nhóm `control`, 21/12) | Help `pack_col_243`, `a_col243`; mã điều khiển, không ra máy |

Mã có trong `.PAK` nhưng không có trong Color No. List nào: 125, 155–159, 167–169, 179, 190, 199, 229, 230, 242, 247, 248 [Chưa biết].
Bảy mã cốt lõi có ở cả 12 file `pm.zip`: 3, 1, 2, 51, 52, 6, 4 [Đã kiểm chứng].

### 2.1 Mũi bắt sợi dài mặt sau: 11 hay 12 (23/12/2026, AG-023)

**Luật:** mũi bắt sợi nằm cùng giường với vòng của kim đó.

| Kim đang dệt mã | Vòng ở giường | Mã bắt sợi |
|---|---|---|
| 1 (nền trơn mặt phải) | trước | **11** |
| 2 (kim mặt trái, hàng bo) | sau | **12** |

Đặt khác giường thì phải chuyển vòng sang giường kia rồi trả lại, thêm lượt chuyển mũi mà không được gì.

Căn cứ (Help A-56 và mã trong `KnitPaint.zip`):
- `AutoSoftE.chm/SES/Col_No_explantion/S_col_11_12.htm`: 11 = front tuck, 12 = back tuck; 171, 172 là bản không xử lý links. [Đã kiểm chứng]
- `KnitPaintE.chm/Auto/gara_tenkai.htm`, `K_Paint_Integrate/All_Settings_inte_pick_up.htm`: *Picking Up Of Floating Yarn* chọn *Tuck* thì KnitPaint tự chèn mũi bắt sợi vào quãng sợi dài; hình minh họa ghi mã 11 giữa các ô mã 1. Trang ghi có hỗ trợ SES 2 cam. [Đã kiểm chứng]
- `KnitPaintE.chm/Edit/Flechage_Knitting.htm`: nhóm màu mặt trước khai triển thành mã 1 và 11, nhóm mặt sau thành mã 2 và 12 (`12` mục 5). [Đã kiểm chứng]
- `AutoSoftE.chm/Intarsia_Jacquard/Others/structure_dev_table.htm`, jacquard S.Jersey: 11 không cần chuyển mũi; 12 cần chuyển trước ra sau (20) rồi trả lại (30), giống mã 1 so với mã 2. [Đã kiểm chứng]
- Mã thật của `LIntarsia.dll` (đọc bằng REA): 1, 11, 17 cần vòng ở giường trước; 2, 12, 18 cần vòng ở giường sau; vòng nằm khác giường thì module tự thêm hàng chuyển mũi. Đây là module phụ cùng bộ; module jacquard chính bị đóng gói nên không đọc. [Đã kiểm chứng] trên module này
- 12 `.DAT` cũ (107 mảnh) không có ô bắt sợi nào (11, 12, 41, 42, 88, 111, 112, 151, 152, 171–175), nên không làm căn cứ được cho câu này. [Đã kiểm chứng]

**Chưa kiểm chứng:** mở trong KnitPaint, Auto Process, dệt. Dải thử sợi dài 12G của buổi 26–27/12 có 1.120 mũi mã 11, mũi nào cũng trên kim mã 1.

**Trong app:** `autoTuck` chọn mã theo mũi đang có ở kim, gồm cả mũi sửa tay, và né kim mang mã sửa tay khác. Bộ kiểm báo Vàng “Mũi bắt sợi sai giường” ở Studio, Xuất xưởng và máy chủ; nút Đặt lại đúng giường đổi mã cho mẫu chèn trước 23/12 (AG-108, AG-109).

**Rủi ro còn lại** (suy luận từ bảng khai triển trên): ở hàng nhiều màu, sợi chạy qua kim mã 2 nằm trước mặt vải. KnitPaint giấu sợi bằng cặp chuyển 20 rồi 30, file `.DAT` của app chưa làm việc này nên bộ kiểm báo Vàng “Sợi lộ mặt phải” (AG-107).

## 3. Bảng 256 màu mặc định (Table 1)

- File `KnitPaint/Table1.cot` (2048 byte) = 512 byte đầu + 256 mục × (R, G, B, mỗi kênh `uint16 LE`). [Đã kiểm chứng]
- Khớp 209/219 ô màu mẫu trong help. Một số mã: 0 `#000000`, 1 `#ff0000`, 2 `#00ff00`, 3 `#ffff00`, 4 `#0000ff`, 5 `#ff00ff`, 6 `#00ffff`, 11 `#ff67bd`, 12 `#906cb4`, 16 `#51ffde`, 99 `#7f0000`.
![Hình 2.1. Màu hiển thị mặc định (Table 1) của một số mã, lấy từ Table1.cot của bộ cài; tên lệnh theo Color No. List. Màu chỉ để nhìn, nghĩa nằm ở số mã.](hinh/ma-mau-table1.svg)

- Palette trong `.PAK` (sau khi đảo byte) khớp Table 1 ở 244–250/256 mục.
- Bảng đầy đủ: `bang-mau-table1.csv` ở thư mục chia sẻ (ngoài git).
- `samples/bmp/calibration_8bit.bmp` của repo dùng bảng màu riêng, không ô nào trùng Table 1 (chỉ số 0 là trắng, KnitPaint là đen). **Kết quả thử nạp BMP (G0 09/12, đã trả lời N8):** Paint → KnitPaint giữ nguyên **chỉ số bảng màu BMP**, không tra lại RGB theo Table 1; tuy nhiên cả 256 mục bảng màu phải có **RGB đôi một khác nhau** để Paint không gộp các mã trùng màu (`g0/ket-qua-thu-nap-bmp-2026-12-09.md`, `03-dinh-dang-file.md` mục 2.4 và 5). [Đã kiểm chứng]

## 4. Option Line

Bố cục cột trong file: file 03 mục 2 và 3. Cột "SSG/SIG" lấy từ help `AutoSoftE.chm/SSG_SIG/SG_OP_Line_List.htm` để tham khảo; ảnh hộp thoại Select Machine ngày 09/12 đã xác nhận KnitPaint xưởng chọn **SES122S** (danh sách **SES 2 cam**), nên các cột khác theo dòng máy cần đối chiếu lại với bảng **SES (2 cam)** (mục 1, `thong-so-may/knitpaint-sds-one/README.md`).

| Cột | SSG/SIG (help) | Giá trị thật `pm.zip` | Giá trị trong `.PAK` | App (`option-lines.json`) | Đánh giá |
|---|---|---|---|---|---|
| L1 | 1/2 đổi mặt, 3/7 stitch move, 8 doubling, 9–11 gather/bind-off, 20 knit & move, 31–36 transfer, 61/62 partial, 200 sequential | 6 và 7 khoảng 50/50 | 7, 61, 62 | "hướng chạy xe" | Lệch mô hình |
| L2 | Racking 0–18 pitch (FIRST 0–54, SWG-X 0–44) | | | racking | Khớp chức năng |
| L3 | 0 = ½P, 1 = ¼P, 2 = 0P, 3 = 1x1 rib | | thanh tô 10 | "0 chuẩn, 1 all-needle" | Gần khớp |
| L4 | 0 trái, 1 phải, 130/131/140/141 | | | 10/11 | 10/11 chỉ có ở New SES-S WG |
| L5, L6 | 0 nhanh, 1 chậm, 2 vừa, 11–17 = tốc độ 1–7 | | 1, 2, 11–17 (14 nhiều nhất) | "tốc độ + 10" | Khớp |
| L7 | 1–10 pattern development, 11–17 yarn reset, 20 optional stop, 21–23 pause, 31–33 stroke | 13 (99,1%) | | 20 = dừng | Khớp |
| L10, L11 | Take down 1–31; +100 kèm main roller | L10 = 0; L11 4 (hoặc 3, 7) | L10 2–10, 104; L11 1–20, 114 | 31 mức | Khớp; L12 = L11 + 10 trong `pm.zip` [Chưa biết] nghĩa |
| L13, L14 | Không có ở SSG/SIG; nghĩa khác theo máy | | | gán chung mọi máy | **Sai** nếu máy xưởng là flat thường |
| L17 | Racking adjustment 1–2, 20 = extra racking OFF | | 1 | racking adjust | Khớp |
| L20 | | | số package | có (thêm 11/12; 0, 1–255 từ 09 mục 1, 10) | |
| R1, R2 | Jump Economizer (số lặp ở Auto Process Parameter, tối đa 31) | R2 = 102 (77,4%) | R1 thanh 11/12/6/7 | R1 "hướng chạy"; R2 đã thêm (11/12, gồm 10/100/200 từ 09 mục 1, 8) | Lệch mô hình |
| R3 | Tổ hợp cò 1–127 | 5 đa số, dải 2–9 | 1, 2, 8, 10, 91–95 | "số cò 1–10" | Lệch mô hình; 8 không phải giới hạn thật |
| R4 | Số hệ thống/hàng (0–5 = 1–6 hệ; 61–64/71–74 chỉ hệ n; 11/12 cam đơn) | | | có (thêm 11/12, gồm 5/10 từ 12 mục 1, 5) | Khớp help; quyết định chia hệ thống |
| R5 | 1 knit cancel, 2 carriage move, 11–13 + racking | | 1, 2, 11–13 | 0/1/2 và 11–13 (cập nhật 11/12) | Khớp |
| R6 | 0 = số 5; 1–70 (không set-up), 1–120 (có set-up) | 5 thân; 15/24/21/13/14 bo, bắt mũi, chuyển mũi | 1–34, 99, 100, 255 | 0 = số 5; 1–70/1–120 (đã sửa 08/12) | Khớp help |
| R7 | 11/21 set-up needle ON/OFF, 12 cast-off | | | set-up needle / cast-off (đã sửa 08/12) | Khớp help; nghĩa theo loại máy chờ G0 |
| R8 | 31 yarn-out, 32 yarn-in | | 31 | có tên "Yarn in / out" và 31/32 (cập nhật 11/12) | Khớp help (lệch knitout_to_dat) |
| R9 | 1 bỏ links, 2 bỏ simultaneous transfer, 21 | | 1 | 1, 2, 21 (cập nhật 11/12) | Khớp help |
| R10 | Gripper/cutter (41–42 auto gripper, 1–4, 11–14, 21–24, 30/31/33) | | | số cò, 100 + số cò | Khác mô hình |
| R11 | 1 SP ON, 2/3 ON + tắt 1 hệ, **4 OFF**, 5, 6 | 1 hoặc 4, không có 101 | 1, 4, 99 | 1 ON, 4 OFF (đã sửa 08/12) | Khớp |
| R13 | 1–70/1–120, chỉ khi dùng mã "different loop length" | | | "apply stitch to transfer" | Lệch |
| R16 | 1 phải, 2 trái; 81/82 air; 201/202 | | 1, 2 | có (thêm 11/12) | Khớp help |

## 5. Bảng mã Hengqiang (chỉ áp dụng nếu bo mạch là Hengqiang, N7)

[Nguồn ngoài] sổ tay Hengqiang, chưa tự đọc bản gốc:
- Mã màu → cò sợi khi không chỉ định: 231→1, 233→3, 235→5, 237→7, 241→9, 243→11, 245→13, 247→15; 211→1, 213→3, 215→5.
- Bag intarsia 2 màu: kiểu dệt 217 (`3: 2Colors → 6: bag`), nhóm sợi cột 1 `3-3+`, cột 2 `5-5-`.
- Lưu ý: 231, 232, 243, 247 trong KnitPaint có nghĩa khác (mục 2). Không dùng chung bảng giữa hai hãng.

## 6. Việc cần sửa trong app

**08/12/2026 (bản sửa bug AG-014..019):** mục 1 đã làm, trừ mã 99 (Links process code) và 122–124 (màu 2–4 + điểm cò) chưa thêm vào app; mục 2 đã sửa R6, R7, R11. Còn chờ G0: tách theo loại máy, R3, R4, giá trị R8, R16, L13/L14, hướng chuyển của 20/30 và 80/90.

**11/12/2026 (DATA-002):** đã thêm mã 122–124 (nhóm `feeder`), thêm thanh L20, R2, R4, R16 và bổ sung giá trị R5, R8, R9 trong app (nguồn: `02` mục 2 & 4, `09` mục 1/8/10, `12` mục 1/5, `du-lieu/thanh-option-line.json`). Mã 99, 231, 232, 243 giữ nguyên chưa thêm vì 7 nhóm hiện có chưa có nhóm điều khiển/package.

**21/12/2026 (AG-017):** thêm nhóm thứ 8 `control` ("Điều khiển (KnitPaint xử lý)") và 4 mã 99, 231, 232, 243 vào `stitch-codes.json` (nguồn: mục 2, `06` mục links, `07` pin-tuck, `09` mục 10). Màu hiển thị theo bảng màu riêng của app, không theo `Table1.cot` (AG-021).

1. `stitch-codes.json`: 6/7 đổi "transfer" thành "move"; 20/30 là "knit + transfer", thêm 80/90 transfer thuần; 101/102 là "split knit"; thêm 8, 99; bỏ ghi chú "không có trong tài liệu" của 216/217 (ghi rõ chỉ LAPIS, SWG021/041).
2. `option-lines.json`: tách theo loại máy; sửa R7, R11 (4 = OFF), dải R6; thêm R4, R8, R16; L13/L14 chỉ cho loại máy có cột đó.
3. Chọn mô hình bản vẽ gốc (R3 chỉ mục, số thật ở `.QFD`) hay mô hình sau Auto Process trước khi viết bộ ghi `.DAT`.
4. Đã xác nhận loại máy KnitPaint xưởng (**SES122S**, SES 2 cam) và đọc được 6 `.DAT` lưu từ BMP (không có Option Line, mục 2.4 file 03); phần tách theo loại máy và các cột/mã còn nghi vấn chỉ chốt sau khi thử mở `.DAT` tự ghi và có cặp `.DAT`/`.000` mẫu mới ở G0.

## 7. Ghi chú sau khi đọc help Package, Shaping, WG (09/12/2026)

Nguồn: `06`–`15`; mọi chỗ dưới đây là [Nguồn ngoài] từ help A-56 (2007), chưa đối chiếu KnitPaint xưởng A-51.

- **Ngữ cảnh mã.** Một con số có thể là mã mũi dệt, màu đăng ký của Package (Free/Paint Color), mã bước WG (121, 190–197, 200...) hoặc giá trị trên một thanh Option Line. Ví dụ 101: app ghi split knit (help SSG); help Shaping ghi 101–104 = gather, 106/107 = split knit + transfer. Khi mở rộng bảng mã cần thêm cột "ngữ cảnh", không dồn một bảng phẳng.
- **Mã mũi help Shaping có mà app chưa có:** 62/72 (front knit + move 2P trái/phải), 82 (back knit + move 2P trái), 50 (back knit + transfer), 21/24, 31/34 (transfer 1P), 32/35 (back knit + transfer 2P), 99 (links), 111 (front tuck mũi thứ hai), 231/232/243 (mã điều khiển, không ra máy).
- **Nghi nhãn:** app có 6/7 và 61/71 cùng nghĩa "dịch 1", trong khi help ghi 6/7 = move 1P và 62/72 = move 2P. Chưa kiểm (câu x42 trong Phiếu chốt).
- **R3 hai nghĩa:** ở bản vẽ gốc R3 là tổ hợp cò (mục 4); ở mẫu gốc Package R3 chọn hàng nhận mã thường (11–254). Không dùng chung một cột.

