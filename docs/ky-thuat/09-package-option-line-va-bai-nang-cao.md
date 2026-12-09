# 09. Package: bảng thanh Option Line và Applied Lesson

Bản 1.0, 09/12/2026 23:20 (giờ VN). Nguồn: "Package Software Guide" (`PACK_HELPe.chm`, 12/2007): mục "List of Specification on Option Line Bar" và "Applied Lesson". Tóm tắt có chủ đích, giữ **bảng mã** và **ảnh OK / NOT OK gốc**. Khái niệm nền ở `06`; bài cơ bản ở `07`, `08`. Nhãn tin cậy xem `README.md`.

> **Ý chính**
> - Ngoài các dòng đăng ký (file 06), mẫu gốc còn dùng các **thanh Option Line** để điều khiển lúc bung: **R1** chia dọc, **R2** số hàng/trượt, **R3** hàng nhận mã thường, **R7** nén nhiều hàng thành một, **R11** chuyển tự động, **L1** bung lặp, **L3** chọn nhóm mã vẽ hoặc không, **L5** dịch mã thường sang trái/phải, **L20** mã nhận dạng và mã 231/232 trượt.
> - Hai cột hỗ trợ: **TD** (KnitPaint thường, loại máy của xưởng) và **ATD** (Apparel Total Design). Nhiều chức năng *không hỗ trợ* ở ATD.
> - **Mã điều khiển không đi ra máy:** 10, 11–110, 111–254 trên R3, 11/21/31–50 trên L3, 101–155/201–255 trên L5, 231/232/243 trong mẫu. Engine phải phân biệt chúng với mã mũi.
> - Có 4 nhóm bài nâng cao: Compose Development (ghép mẫu có và không có mã thường), Vertical Division Auto Drawing (chia dọc tự vẽ), Carrier Change Addition (cộng cò), Use 2-Mode in Turn (bung hai lượt).
> - Các danh sách mã mà R3/L3 không vẽ mã thường vào có sẵn dưới đây; đây là danh mục nhóm mã mũi (knit, tuck, transfer, split...) dùng được cho engine.

## 1. Bảng thanh Option Line

TD = KnitPaint thường; ATD = Apparel Total Design. [Đã kiểm chứng] help `a_optionline_barJ.htm`

| Thanh | Màu chỉ định | Tác dụng | TD | ATD |
|---|---|---|---|---|
| R1 | 10 (mẫu nén) | **không bung** hàng đó (giữ nguyên) | Có | Có |
| R1 | 11–255 | bung chia dọc (vertical division) | Không | Không |
| R1 | 111–110 (ghi trong help) | chia dọc, nhóm 111 đến 210 ở ATD | Có | Có |
| R2 | 10 | không nhân đôi theo Y khi bung (khi chọn Y ở WG Patt. Conversion) | Không | Không |
| R2 | 100 | bung sau khi **trượt** về giữa | Không | Không |
| R2 | 200 | sau bung, R2 chuyển 200 → 100 | Không | Không |
| R3 | 10 | **không vẽ** mã thường từ mẫu nén lên hàng này | Có | Có |
| R3 | 11–110 | bung vào **hàng chỉ định**; không vẽ mã thường lên các màu thuộc danh sách (phần 1, xem 2.1) | Có | Có |
| R3 | 11–110 | nhận ra biên màu nén (khi bề rộng vẽ đổi trong một package) | Không | Không |
| R3 | 111–254 | bung vào hàng chỉ định; không vẽ mã thường lên các màu thuộc danh sách (phần 2, xem 2.2) | Có | Có |
| R3 | 111–254 | nhận ra biên màu nén; chuyển back stitch sang màu mũi thứ hai | Không | Không |
| R7 | 10, 100, 110, … 250 (bước 10) | sau bung, **nén các hàng chỉ định thành 1 hàng** | Không | Có |
| R11 | 110–210 | chuyển dọc tự động (110, 111, 112… thành 10, 11, 12… trên R1 sau bung) | Không | Xem ghi chú |
| L1 | 11–110 | bung lặp trên mẫu nén (duplicate development) | Không | Không |
| L1 | 111–210 | bung lặp trên mẫu nén (2) | Không | Không |
| L3 | 10 | không vẽ mã thường (trừ mã 0) lên mẫu nén (như R3; dùng khi R3 không phải 10) | Không | Không |
| L3 | 11 | không vẽ **mã chuyển mũi, move, cáp** từ mẫu nén lên hàng này (danh sách 2.3) | Có | Có |
| L3 | 21 | **chỉ** vẽ mã chuyển mũi, move, cáp lên hàng này (danh sách 2.4) | Có | Có |
| L3 | 31–40 | dùng khi bung có "Composition Color": màu dùng khi bung với màu 31–40 | Không | Không |
| L3 | 41–50 | như trên cho 41–50; bất kể R3, vẽ mã thường lên phần **miss** (16, 116, 117) của mẫu gốc | Không | Không |
| L5 | 101–155 | dịch mã thường của mẫu nén sang **trái** X chấm (101 = 1 chấm) | Không | Có |
| L5 | 201–255 | dịch sang **phải** X chấm | Không | Có |
| L20 | 0 | khi bung, mã 231 và 232 **không** trượt | Không | Không |
| L20 | 1–255 | khi bung, mã 231, 232 **trượt** | Không | Không |

**Ghi chú ATD (R11).** Trong Apparel Total Design, chức năng này đặt ở thanh **R1** với dải màu **111 đến 210**.

### 2. Danh sách mã của R3 và L3

#### 2.1 R3 = 11 đến 110: **không vẽ mã thường lên** các mã sau

| Mã | Nội dung |
|---|---|
| 16, 116, 117 | Miss |
| 13 | Auto yarn feeder point |
| 249, 251, 252, 253, 255 | Mã pulldown (đầu ra mẫu kéo xuống) |

#### 2.2 R3 = 111 đến 254: **không vẽ mã thường lên** các mã sau

| Mã | Nội dung |
|---|---|
| 114, 115, 118, 119 | Knit (đặc biệt) |
| 11, 12, 41, 42, 88 | Tuck |
| 111, 112 | Tuck, mũi thứ hai |
| 16, 116, 117 | Miss |
| 13 | Auto yarn feeder point |
| 17, 18 (khi L13 chỉ định WG) | Knit (có kick back) |
| 6, 61–67 | Knit + move (6) |
| 7, 71–77 | Knit + move (7) |
| 8, 81–87 | Knit + move (8) |
| 9, 91–97 | Knit + move (9) |
| 21, 22, 23, 43–46 | Knit + transfer |
| 24, 25, 26, 47, 48, 49, 68 | Knit + transfer |
| 31, 32, 33, 53–56 | Knit + transfer |
| 34, 35, 36, 57, 58, 59, 69 | Knit + transfer |
| 20, 29, 30, 39, 40, 50, 60, 70, 80, 90 | Knit + transfer |
| 101, 102, 106–109 | Split knit và transfer 1 pitch |
| 103, 104 (khi L13 là 31–34, 81–84, 51, 52, 91, 92) | Transfer + knit mũi 2 (−) + transfer, knit + transfer (không auto-transfer) |
| 126–129 | Split knit và transfer 2 pitch |
| 141–145 | Front-back knit (split mặt trước/sau) và transfer 1 pitch |
| 146–149 | Split knit và transfer 4 pitch |
| 249, 251, 252, 253, 255 | Mã pulldown |

#### 2.3 và 2.4. L3 = 11 và L3 = 21

Cùng một bảng phân nhóm, **ngược nhau**: L3 = 11 *không vẽ* các mã thuộc nhóm **cần chuyển** (move, transfer, cáp...); L3 = 21 *chỉ vẽ* các nhóm đó và không vẽ nhóm Knit/Tuck/2nd stitch/Miss.

| Nhóm | Mã | L3 = 11 | L3 = 21 |
|---|---|---|---|
| Knit | 1, 2, 3, 51, 52, 118, 119 | vẽ | không vẽ |
| Tuck | 11, 12, 41, 42, 88 | vẽ | không vẽ |
| Mũi thứ hai | 27, 28, 37, 38, 78, 79, 89, 98, 111, 112, 137, 138, 139, 151, 152 | vẽ | không vẽ |
| Miss | 0, 16, 116, 117 | không vẽ (0 tùy) | không vẽ |
| Auto yarn feeder point | 13, 121–124 | không vẽ | không vẽ |
| Knit + cross (cáp) | 4, 5, 14, 15, 10, 100 | không vẽ | vẽ |
| Knit + move (6) | 6, 61–67 | không vẽ | vẽ |
| Knit + move (7) | 7, 71–77 | không vẽ | vẽ |
| Knit + move (8) | 8, 81–87 | không vẽ | vẽ |
| Knit + move (9) | 9, 91–97 | không vẽ | vẽ |
| Knit + transfer | 21–26, 31–36, 43–49, 53–59, 68, 69, 20, 29, 30, 39, 40, 50, 60, 70, 80, 90 | không vẽ | vẽ |
| Front-back knit + move | 131–136 | không vẽ | vẽ |
| Split knit và transfer (1, 2, 4 pitch) | 101, 102, 106–109; 126–129; 146–149 | không vẽ | vẽ |
| Front-back knit và transfer 1 pitch | 141–145 | không vẽ | vẽ |
| Mã pulldown | 249, 251, 252, 253, 255 | không vẽ | không vẽ |

Bảng này khớp nhóm mã trong `02-bang-ma-va-option-line.md` và giúp engine phân nhóm mã để quyết định hàng nào được vẽ mã thường.

## 3. R1: không bung và chia dọc

### 3.1 R1 = 10: không bung hàng đó

Trên mẫu nén, vẽ **10 trên R1** thì hàng đó **không** bung (giữ nguyên mã đã vẽ); dùng khi một phần của mẫu là jacquard dạng khác (ví dụ nửa dưới tubular theo package, nửa trên rib jacquard theo cột L8) hoặc không bung một phần intarsia và cáp. [Đã kiểm chứng] help `a_R1_col10.htm`

![Hình 9.1. Mẫu gốc tubular 2 màu (màu đăng ký 101, 102). Nguồn: `a_r1_10_base01.GIF`.](hinh/package/a_r1_10_base01.png)
![Hình 9.2. Mẫu nén đúng (R1 = 10 ở nửa trên). Nguồn: `a_r1_10_com01.gif`.](hinh/package/a_r1_10_com01.png)
![Hình 9.3. Mẫu nén SAI (không 10). Nguồn: `a_r1_10_comx01.gif`.](hinh/package/a_r1_10_comx01.png)
![Hình 9.4. Mẫu bung đúng. Nguồn: `a_r1_10_dev01.gif`.](hinh/package/a_r1_10_dev01.png)
![Hình 9.5. Mẫu bung SAI: mọi màu đăng ký đều bung. Nguồn: `a_r1_10_devx01.gif`.](hinh/package/a_r1_10_devx01.png)

### 3.2 R1 = 11 đến 255: chia dọc

Chia mẫu gốc theo chiều hàng bằng màu **11 đến 255**; trên mẫu nén, vẽ các màu này ở thanh R1 để chỉ **phần nào** của mẫu gốc bung ở hàng nào. Ví dụ: hai hàng đánh 11 ở mẫu gốc là vào chỉ, hai hàng đánh 14 là ra chỉ; vẽ 11 và 14 trên R1 của mẫu nén để vào chỉ ở hàng đầu và ra chỉ ở hàng cuối. Mẫu gốc tương ứng hai hàng nén thì đánh 11 và 12 mỗi hai hàng. Trên mẫu nén intarsia/jacquard nên vẽ R1 trên cả **mẫu jacquard** để bung đúng. Chỉ định hệ dệt 2 trên R4 không bung đúng nếu thiếu. Kết quả bung tám hàng mẫu gốc từ dưới lên. [Đã kiểm chứng] help `a_R1_col11.htm`

![Hình 9.6. Mẫu gốc minh họa (hai hàng 11 = vào chỉ, hai hàng 14 = ra chỉ). Nguồn: `a_R1_11_demo_base.gif`.](hinh/package/a_r1_11_demo_base.png)
![Hình 9.7. Đúng: mẫu gốc 1. Nguồn: `a_r1_11_base01.GIF`.](hinh/package/a_r1_11_base01.png)
![Hình 9.8. SAI: mẫu gốc 1. Nguồn: `a_r1_11_basex01.GIF`.](hinh/package/a_r1_11_basex01.png)
![Hình 9.9. Đúng: mẫu nén 1. Nguồn: `a_r1_11_com01.JPG`.](hinh/package/a_r1_11_com01.jpg)
![Hình 9.10. SAI: mẫu nén 1. Nguồn: `a_r1_11_comx01.JPG`.](hinh/package/a_r1_11_comx01.jpg)
![Hình 9.11. Đúng: mẫu bung 1. Nguồn: `a_r1_11_dev01.JPG`.](hinh/package/a_r1_11_dev01.jpg)
![Hình 9.12. SAI: mẫu bung 1. Nguồn: `a_r1_11_devx01.JPG`.](hinh/package/a_r1_11_devx01.jpg)
![Hình 9.13. Đúng: mẫu gốc 2. Nguồn: `a_r1_11_base02.gif`.](hinh/package/a_r1_11_base02.png)
![Hình 9.14. SAI: mẫu gốc 2. Nguồn: `a_r1_11_basex02.gif`.](hinh/package/a_r1_11_basex02.png)
![Hình 9.15. Đúng: mẫu nén 2. Nguồn: `a_r1_11_com02.gif`.](hinh/package/a_r1_11_com02.png)
![Hình 9.16. SAI: mẫu nén 2. Nguồn: `a_r1_11_comx02.gif`.](hinh/package/a_r1_11_comx02.png)
![Hình 9.17. Đúng: mẫu bung 2. Nguồn: `a_r1_11_dev02.gif`.](hinh/package/a_r1_11_dev02.png)
![Hình 9.18. SAI: mẫu bung 2 (tám hàng mẫu gốc bung từ dưới lên). Nguồn: `a_r1_11_devx02.gif`.](hinh/package/a_r1_11_devx02.png)

## 4. R3: hàng nhận mã thường

### 4.1 R3 = 10

Vẽ **10 trên R3** của mẫu gốc thì mã thường vẽ trên mẫu nén **không** rơi vào hàng đó (ví dụ hàng có lệnh knit cancel). Mã thường vẽ lên màu đăng ký, không vẽ ở biên màu đăng ký (nếu ở biên thì Compose Development). Ví dụ: vẽ rib ở rìa mẫu shaping single jersey, vẽ back stitch. [Đã kiểm chứng] help `a_R3_col10htm.htm`

![Hình 9.19. Mẫu gốc minh họa. Nguồn: `a_R3_10_demo_base.gif`.](hinh/package/a_r3_10_demo_base.png)
![Hình 9.20. Đúng: mẫu gốc có R3 = 10. Nguồn: `a_r3_10_base01.gif`.](hinh/package/a_r3_10_base01.png)
![Hình 9.21. SAI: không có R3 = 10. Nguồn: `a_r3_10_basex01.gif`.](hinh/package/a_r3_10_basex01.png)
![Hình 9.22. Mẫu nén. Nguồn: `a_r3_10_com01.gif`.](hinh/package/a_r3_10_com01.png)
![Hình 9.23. Mẫu bung đúng. Nguồn: `a_r3_10_dev01.gif`.](hinh/package/a_r3_10_dev01.png)
![Hình 9.24. Mẫu bung SAI: mã thường rơi vào hàng knit cancel. Nguồn: `a_r3_10_devx01.gif`.](hinh/package/a_r3_10_devx01.png)

### 4.2 R3 = 11 đến 110

Chỉ định **hàng** trên mẫu gốc nhận mã thường của mẫu nén; dùng chung được với R1. Ví dụ: vẽ 11 trên R3 ở hàng nhận mã thường của hàng nén thứ nhất, 12 trên R3 ở hàng nhận mã thường của hàng nén thứ hai; mã cáp 4 và 5 của hàng nén thứ nhất rơi vào hàng đánh 11. [Đã kiểm chứng] help `a_R3_col11.htm`

![Hình 9.25. Mẫu gốc có R3 (11, 12). Nguồn: `a_R3_11_demo_base.gif`.](hinh/package/a_r3_11_demo_base.png)
![Hình 9.26. Mẫu gốc không R3. Nguồn: `a_R3_11_demo_base_x.gif`.](hinh/package/a_r3_11_demo_base_x.png)
![Hình 9.27. Đúng: mẫu gốc. Nguồn: `a_r3_11_base01.GIF`.](hinh/package/a_r3_11_base01.png)
![Hình 9.28. SAI: mẫu gốc. Nguồn: `a_r3_11_basex01.GIF`.](hinh/package/a_r3_11_basex01.png)
![Hình 9.29. Mẫu nén (mã cáp 4, 5 ở hàng nén thứ nhất). Nguồn: `a_r3_11_com01.GIF`.](hinh/package/a_r3_11_com01.png)
![Hình 9.30. Mẫu bung đúng. Nguồn: `a_r3_11_dev01.GIF`.](hinh/package/a_r3_11_dev01.png)
![Hình 9.31. Mẫu bung SAI. Nguồn: `a_r3_11_devx01.GIF`.](hinh/package/a_r3_11_devx01.png)

### 4.3 R3 = 111 đến 254

Không vẽ mã thường lên các màu chỉ định của mẫu gốc (danh sách 2.2). Ví dụ: 111 và 112 để không vẽ mã back stitch (2) của mẫu nén lên mã **tuck (11)** của mẫu gốc. Mã mũi thứ hai: vẽ mã cho mũi thứ hai (ví dụ **37** = front knit mũi thứ hai (+), **38** = back knit mũi thứ hai (+)) thì mã 2 biến thành 38; mã **52** không đổi. [Đã kiểm chứng] help `a_R3_col111.htm`

![Hình 9.32. Đúng: mẫu gốc có 111, 112 trên R3. Nguồn: `a_r3_111_base01.gif`.](hinh/package/a_r3_111_base01.png)
![Hình 9.33. SAI: không có. Nguồn: `a_r3_111_basex01.gif`.](hinh/package/a_r3_111_basex01.png)
![Hình 9.34. Mẫu nén. Nguồn: `a_r3_111_com01.gif`.](hinh/package/a_r3_111_com01.png)
![Hình 9.35. Mẫu bung đúng: mã 2 không rơi vào tuck. Nguồn: `a_r3_111_dev01.gif`.](hinh/package/a_r3_111_dev01.png)
![Hình 9.36. Mẫu bung SAI: mã 2 rơi vào tuck (11). Nguồn: `a_r3_111_devx01.gif`.](hinh/package/a_r3_111_devx01.png)
![Hình 9.37. Ví dụ mũi thứ hai: mẫu gốc (mã 37). Nguồn: `a_r3_111_base02.gif`.](hinh/package/a_r3_111_base02.png)
![Hình 9.38. Mũi thứ hai: mẫu nén. Nguồn: `a_r3_111_com02.gif`.](hinh/package/a_r3_111_com02.png)
![Hình 9.39. Mũi thứ hai: mẫu bung (mã 38 = back knit mũi thứ hai). Nguồn: `a_r3_111_dev02.gif`.](hinh/package/a_r3_111_dev02.png)

## 5. L3: nhóm mã vẽ hoặc không

**L3 = 11:** không vẽ mã chuyển mũi, cáp lên hàng đó; **L3 = 21:** chỉ vẽ mã chuyển mũi, cáp lên hàng đó. Dùng khi có mã chuyển mũi hay cáp trên phần giảm của mẫu shaping: **giảm trước, rồi chuyển mũi/cáp sau** cho dễ dệt. Ví dụ: hàng thứ nhất của mẫu bung không có mã chuyển mũi, hàng thứ hai có. Phối hợp: L3 = 11 (không mã chuyển), L3 = 21 (có mã chuyển), R3 trống (vẽ mã thường), R3 = 10 (không vẽ mã thường), L5 = 202 (dịch phải 2 chấm). [Đã kiểm chứng] help `a_l3.htm`

![Hình 9.40. Mẫu gốc minh họa. Nguồn: `a_l3_demo_base.gif`.](hinh/package/a_l3_demo_base.png)
![Hình 9.41. Đúng: mẫu gốc. Nguồn: `a_l3_base01.gif`.](hinh/package/a_l3_base01.png)
![Hình 9.42. SAI: mẫu gốc. Nguồn: `a_l3_basex01.gif`.](hinh/package/a_l3_basex01.png)
![Hình 9.43. Mẫu nén. Nguồn: `a_l3_com01.gif`.](hinh/package/a_l3_com01.png)
![Hình 9.44. Mẫu bung đúng: mã cáp (4, 5) biến mất ở hàng knit, mã 2 biến mất ở hàng 99. Nguồn: `a_l3_dev01.gif`.](hinh/package/a_l3_dev01.png)
![Hình 9.45. Mẫu bung SAI: mã cáp và mã dệt cùng ở hàng knit và hàng 99. Nguồn: `a_l3_devx01.gif`.](hinh/package/a_l3_devx01.png)

### L3 = 41 đến 50 (Composition Color, Group 7)

Dùng khi bung với **Composition Color**: các mã **41–44** trên L3 ứng với màu đặt ở **Group 7 (User Setting)** của hộp thoại Package Development. Mẫu thân trước dùng mã **1 và 51**, thân sau dùng **2 và 52**; mã 16 trên mẫu gốc chỉ nơi vẽ mã thường của mẫu nén và ladder backing. Chức năng này *không hỗ trợ ở ATD*; áp dụng cho **WG All Needle: Floating Jacquard** và **WG 1x1: Ladder Backing Jacquard**. [Đã kiểm chứng] help `a_l3_col41.htm`

![Hình 9.46. Menu Composition Color, Group 7. Nguồn: `L3_41_menu.jpg`.](hinh/package/l3_41_menu.jpg)
![Hình 9.47. Thân sau: mẫu nén. Nguồn: `L3_41_01_com.jpg`.](hinh/package/l3_41_01_com.jpg)
![Hình 9.48. Thân sau: mẫu bung. Nguồn: `L3_41_01_dev.jpg`.](hinh/package/l3_41_01_dev.jpg)
![Hình 9.49. Thân trước: mẫu nén. Nguồn: `L3_41_02_com.jpg`.](hinh/package/l3_41_02_com.jpg)
![Hình 9.50. Thân trước: mẫu bung. Nguồn: `L3_41_02_dev.jpg`.](hinh/package/l3_41_02_dev.jpg)

## 6. L5: dịch mã thường

Màu **101–155** dịch mã thường của mẫu nén sang **trái** (101 = 1 chấm, 102 = 2 chấm...); **201–255** sang **phải**. Dùng cho mã chuyển mũi, cáp trên mẫu giảm: với mẫu có mã chuyển mũi ngay hàng giảm thì thực hiện **giảm xong rồi mới chuyển mũi** dễ hơn. Ví dụ help: L5 = **204** (phải 4 chấm): mã **6** vẽ ở mẫu nén được dịch phải 4 chấm khi bung; sau khi giảm 2 bước nên dịch phải **2 chấm** (L5 = 202). Mẫu gốc: R3 trống vẽ mã thường ở hàng đầu; R3 = 10 để không vẽ mã thường; dùng L3 = 11, 21 để tách hàng. Cách làm mẫu nén: chọn vùng, dùng **Slide → Line → trái** để vẽ mã thường ở trạng thái dịch, rồi **Slide** trở về hình ban đầu. Ví dụ ứng dụng: rib ở rìa single jersey shaping, rib và cáp, front/back stitch trên double jersey, 2x2 rib. [Đã kiểm chứng] help `a_l5.htm`

![Hình 9.51. Mẫu gốc minh họa. Nguồn: `a_l5_demo_base.gif`.](hinh/package/a_l5_demo_base.png)
![Hình 9.52. Mẫu gốc đúng. Nguồn: `a_l5_base01.gif`.](hinh/package/a_l5_base01.png)
![Hình 9.53. Mẫu gốc SAI. Nguồn: `a_l5_basex01.gif`.](hinh/package/a_l5_basex01.png)
![Hình 9.54. Mẫu nén. Nguồn: `a_l5_com01.gif`.](hinh/package/a_l5_com01.png)
![Hình 9.55. Mẫu bung đúng. Nguồn: `a_l5_dev01.gif`.](hinh/package/a_l5_dev01.png)
![Hình 9.56. Mẫu bung SAI (không dịch). Nguồn: `a_l5_devx01.gif`.](hinh/package/a_l5_devx01.png)
![Hình 9.57. Mẫu gốc (giảm 2 bước rồi chuyển mũi). Nguồn: `a_l5_base_p01.gif`.](hinh/package/a_l5_base_p01.png)
![Hình 9.58. Mẫu nén tương ứng. Nguồn: `a_l5_com_p01.gif`.](hinh/package/a_l5_com_p01.png)
![Hình 9.59. Mẫu bung tương ứng. Nguồn: `a_l5_dev_p01.gif`.](hinh/package/a_l5_dev_p01.png)
![Hình 9.60. Tham khảo: cách tạo mẫu nén (1). Nguồn: `a_l5_ref01.gif`.](hinh/package/a_l5_ref01.png)
![Hình 9.61. Tham khảo: cách tạo mẫu nén (2). Nguồn: `a_l5_ref02.gif`.](hinh/package/a_l5_ref02.png)

## 7. R7: nén nhiều hàng thành một

Vẽ **10, 100, 110… 250** (bước 10) trên R7 ở nhiều hàng liền nhau của mẫu gốc thì sau bung các hàng đó **nén thành một hàng**. Ví dụ help: R7 = 200; R3 trống vẽ mã thường; R3 = 10 không vẽ; L3 = 11/21; L5 = 102/202. Các mẫu chuyển mũi ở hai bên nằm trên **cùng một hàng** sau giảm thì dệt hiệu quả; nằm ở hai hàng khác nhau thì kém. Hỗ trợ ở ATD. [Đã kiểm chứng] help `a_r7.htm`

![Hình 9.62. Mẫu gốc đúng. Nguồn: `a_r7_base01.gif`.](hinh/package/a_r7_base01.png)
![Hình 9.63. Mẫu gốc SAI. Nguồn: `a_r7_basex01.gif`.](hinh/package/a_r7_basex01.png)
![Hình 9.64. Mẫu nén. Nguồn: `a_r7_com01.gif`.](hinh/package/a_r7_com01.png)
![Hình 9.65. Mẫu bung đúng (hai bên cùng hàng). Nguồn: `a_r7_dev01.gif`.](hinh/package/a_r7_dev01.png)
![Hình 9.66. Mẫu bung SAI (hai bên khác hàng). Nguồn: `a_r7_devx01.gif`.](hinh/package/a_r7_devx01.png)

## 8. R2: trượt về giữa

- **R2 = 100** trên mẫu nén: bung sau khi **trượt về giữa**; không cần dùng chức năng Slide. Vị trí giữa mặc định là màu **10** (center needle position) trong Pattern Development; muốn đặt vị trí khác vẽ **100** (slide center). Ví dụ help: dart trên double jersey. Không hỗ trợ ở ATD.
- **R2 = 200:** dùng khi bung **hai lượt**. Ở lượt 1 (1st pack) vẽ 200 ở chỗ cần 100; hộp thoại bật "WG Patt. Conversion, X" thì 200 chuyển thành 100; lượt 2 (2nd pack) bung sau khi trượt về giữa. [Đã kiểm chứng] help `a_R2_100.htm`, `a_R2_200.htm`

![Hình 9.67. Mẫu gốc minh họa R2 = 100. Nguồn: `a_R2_demo_base.gif`.](hinh/package/a_r2_demo_base.png)
![Hình 9.68. Mẫu gốc lượt 1 (1st pack). Nguồn: `a_R2_200_base01.gif`.](hinh/package/a_r2_200_base01.png)
![Hình 9.69. Mẫu gốc lượt 2 (2nd pack). Nguồn: `a_R2_200_base02.gif`.](hinh/package/a_r2_200_base02.png)
![Hình 9.70. Mẫu gốc 3. Nguồn: `a_R2_200_base03.gif`.](hinh/package/a_r2_200_base03.png)
![Hình 9.71. Mẫu nén 1. Nguồn: `a_R2_200_com01.gif`.](hinh/package/a_r2_200_com01.png)
![Hình 9.72. Mẫu nén 2. Nguồn: `a_R2_200_com02.gif`.](hinh/package/a_r2_200_com02.png)
![Hình 9.73. Mẫu nén 3. Nguồn: `a_R2_200_com03.gif`.](hinh/package/a_r2_200_com03.png)
![Hình 9.74. Mẫu bung. Nguồn: `a_R2_200_dev01.gif`.](hinh/package/a_r2_200_dev01.png)

## 9. R11 và L1

- **R11 = 110–210:** chuyển dọc tự động; sau bung màu 110, 111, 112… trên R11 thành 10, 11, 12… trên R1. Dùng cho **intarsia jacquard**: chuẩn bị hai mẫu nén, mẫu **chỉ intarsia** (A) và mẫu **có jacquard** (B); mẫu gốc intarsia ở Paint Color, mẫu gốc jacquard ở Free Color. Compose Development hai mẫu nén ở Paint Color: màu chỉ định trên R11 đổi và chuyển sang R1, rồi bung jacquard ở Free Color. Không Compose thì không bung được vì mẫu gốc "201-203-204" không tồn tại ở Paint Color. [Đã kiểm chứng] help `a_R11_col110.htm`
- **L1 = 11–110 (và 111–210):** **bung lặp** trên mẫu nén: thay những phần vẽ không cùng hàng trên mẫu nén bằng cùng một hàng nén. Dùng cùng với chia dọc R1 (11–110); số phần chia dọc của R1 phải bằng số phần màu 11 và 12 vẽ trên L1, và bằng số mẫu gốc; bung bằng "Vertical Division Auto Drawing". L1 = 111–210 bung lặp **theo số hàng sau nén**. [Đã kiểm chứng] help `a_L1_col11.htm`, `a_L1_col111.htm`

![Hình 9.75. Mẫu gốc intarsia (Paint Color). Nguồn: `a_R1_111_base01.gif`.](hinh/package/a_r1_111_base01.png)
![Hình 9.76. Mẫu gốc jacquard (Free Color). Nguồn: `a_R1_111_base02.gif`.](hinh/package/a_r1_111_base02.png)
![Hình 9.77. Mẫu nén chỉ intarsia. Nguồn: `a_R1_111_com01.gif`.](hinh/package/a_r1_111_com01.png)
![Hình 9.78. Mẫu nén có jacquard. Nguồn: `a_R1_111_com02.gif`.](hinh/package/a_r1_111_com02.png)
![Hình 9.79. Mẫu bung. Nguồn: `a_R1_111_dev01.gif`.](hinh/package/a_r1_111_dev01.png)
![Hình 9.80. L1 = 11–110: minh họa 1. Nguồn: `a_L1_11_demo_1.gif`.](hinh/package/a_l1_11_demo_1.png)
![Hình 9.81. L1 = 11–110: minh họa 2. Nguồn: `a_L1_11_demo_2.gif`.](hinh/package/a_l1_11_demo_2.png)

## 10. Mã 231, 232 và 243 trong mẫu gốc

- **231/232** (cần chỉ định "Draw code" ở thanh L20 của mẫu gốc): vẽ trên phần mẫu của mẫu gốc; sau bung mã biến mất và phần mẫu **dịch phải** (231: phần bên trái mã dịch sang phải) hoặc **dịch trái** (232: phần bên phải mã dịch sang trái) theo bề rộng đó. Ứng dụng: waste knitting (chuyển mũi luân phiên racking), giảm tay và thân, back neck knitting, parachute pattern; dùng cùng L5. Không hỗ trợ ở ATD.
- **243** (specification within the pattern): vẽ ở mép trái và phải mẫu gốc để nối hai bên màu đăng ký; xem bài pin-tuck ở `07`. Ví dụ: narrowing, cáp sau giảm. [Đã kiểm chứng] help `a_col231.htm`, `a_col243htm.htm`

![Hình 9.82. 231/232: mẫu gốc 1. Nguồn: `a_col231_base01.gif`.](hinh/package/a_col231_base01.png)
![Hình 9.83. 231/232: mẫu gốc 2. Nguồn: `a_col231_base02.gif`.](hinh/package/a_col231_base02.png)
![Hình 9.84. 231/232: mẫu nén. Nguồn: `a_col231_com01.gif`.](hinh/package/a_col231_com01.png)
![Hình 9.85. 231/232: mẫu bung. Nguồn: `a_col231_dev01.gif`.](hinh/package/a_col231_dev01.png)
![Hình 9.86. 243: mẫu gốc minh họa. Nguồn: `a_col243_demo_base.gif`.](hinh/package/a_col243_demo_base.png)
![Hình 9.87. 243: đúng, mẫu gốc. Nguồn: `a_243_base01.GIF`.](hinh/package/a_243_base01.png)
![Hình 9.88. 243: SAI, mẫu gốc. Nguồn: `a_243_basex01.GIF`.](hinh/package/a_243_basex01.png)
![Hình 9.89. 243: mẫu nén. Nguồn: `a_243_com01.GIF`.](hinh/package/a_243_com01.png)
![Hình 9.90. 243: mẫu bung đúng. Nguồn: `a_243_dev01.GIF`.](hinh/package/a_243_dev01.png)
![Hình 9.91. 243: mẫu bung SAI. Nguồn: `a_243_devx01.GIF`.](hinh/package/a_243_devx01.png)

## 11. Bốn nhóm bài khi bung

### 11.1 Compose Development (ghép)

Khi mã thường vẽ ở **biên** màu đăng ký, hoặc thân trước và thân sau của nguyên chiếc có mẫu riêng: tạo **mẫu không mã thường** (để phần mềm biết màu đăng ký nào thuộc ô nào) và **mẫu có mã thường**, rồi **Compose Development** hai mẫu. Chỉ bung với mẫu có mã thường thì sai. Compose có thể ghi đè thứ tự ghép và "Compose Development for 1st_pak". [Đã kiểm chứng] help `a_com.htm`, `no4.htm`

![Hình 9.92. Mẫu gốc. Nguồn: `a_comp_base01.gif`.](hinh/package/a_comp_base01.png)
![Hình 9.93. Mẫu nén không mã thường. Nguồn: `a_comp_com01.gif`.](hinh/package/a_comp_com01.png)
![Hình 9.94. Mẫu nén có mã thường. Nguồn: `a_comp_com02.gif`.](hinh/package/a_comp_com02.png)
![Hình 9.95. Mẫu bung ghép đúng. Nguồn: `a_comp_dev01.gif`.](hinh/package/a_comp_dev01.png)
![Hình 9.96. Mẫu bung chỉ với mẫu có mã thường (SAI). Nguồn: `a_comp_devx01.gif`.](hinh/package/a_comp_devx01.png)

### 11.2 Vertical Division Auto Drawing (chia dọc tự vẽ)

- **Paint Color:** chọn **Yes** cho "Paint Color" trong *Vertical Division Auto Drawing* thì phần mềm tự vẽ lệnh chia dọc theo lệnh chia dọc của mẫu gốc, không cần vẽ R1 trên mẫu nén (số phần chia dọc trên R1 của hai mẫu gốc phải bằng nhau). Nội bộ: mã **11, 12, 13, 14** tự lặp trên R1. Chọn **No** thì lệnh hệ dệt (66, 77) trên R4 bung không đúng. Ví dụ: flat sleeve cap kiểu Set-in.
- **Free Color:** chọn **Yes** thì lệnh chia dọc xử lý **từ dưới của từng cụm màu đăng ký** (ví dụ cáp 3x3 phải thấp hơn cáp trái một hàng); chọn **No** thì cùng màu đăng ký trong cùng hàng bung cùng một mẫu gốc. [Đã kiểm chứng] help `a_R1_auto.htm`, `a_R1_auto_free.htm`

![Hình 9.97. Paint Color: mẫu gốc 1. Nguồn: `a_r1_auto_base01.gif`.](hinh/package/a_r1_auto_base01.png)
![Hình 9.98. Paint Color: mẫu gốc 2. Nguồn: `a_r1_auto_base02.gif`.](hinh/package/a_r1_auto_base02.png)
![Hình 9.99. Paint Color: mẫu nén 1. Nguồn: `a_r1_auto_com01.gif`.](hinh/package/a_r1_auto_com01.png)
![Hình 9.100. Paint Color: mẫu nén 2. Nguồn: `a_r1_auto_com02.gif`.](hinh/package/a_r1_auto_com02.png)
![Hình 9.101. Paint Color: mẫu bung đúng (Yes). Nguồn: `a_r1_auto_dev01.gif`.](hinh/package/a_r1_auto_dev01.png)
![Hình 9.102. Paint Color: mẫu bung SAI (No). Nguồn: `a_r1_auto_devx01.gif`.](hinh/package/a_r1_auto_devx01.png)
![Hình 9.103. Menu Vertical Division Auto Drawing (Paint Color). Nguồn: `a_tate_nemu.jpg`.](hinh/package/a_tate_nemu.jpg)
![Hình 9.104. Menu cho Free Color. Nguồn: `a_tate_nemu_free.jpg`.](hinh/package/a_tate_nemu_free.jpg)
![Hình 9.105. Free Color: mẫu gốc (cáp 3x3). Nguồn: `a_r1_auto_free_base01.jpg`.](hinh/package/a_r1_auto_free_base01.jpg)
![Hình 9.106. Free Color: mẫu nén. Nguồn: `a_r1_auto_free_com01.jpg`.](hinh/package/a_r1_auto_free_com01.jpg)
![Hình 9.107. Free Color: bung với Yes. Nguồn: `a_r1_auto_free_dev01.jpg`.](hinh/package/a_r1_auto_free_dev01.jpg)
![Hình 9.108. Free Color: bung với No. Nguồn: `a_r1_auto_free_dev02.jpg`.](hinh/package/a_r1_auto_free_dev02.jpg)

### 11.3 Carrier Change Addition (cộng cò, Free Color)

Với Free Color, khi màu đặt trên R3 của mẫu nén là bội của 10 (10, 20, 30...), số màu trên R3 của **mẫu gốc cộng** với số này thành số màu R3 của mẫu bung. Ví dụ: sọc dệt cò 1, 2 ở phần A; plating cò 3 hoặc 4 chồng cò 1 hoặc 2 ở phần B: chỉ cần **2 mẫu gốc** cho phần B (R3 ghi 3 hoặc 4) và mẫu nén ghi 10 hoặc 20; chọn **Normal** thì phải có mẫu gốc cho **mọi tổ hợp** sợi. Chọn **Carrier change addition** để cộng. [Đã kiểm chứng] help `a_R3_add.htm`

![Hình 9.109. Hộp thoại chọn Carrier change addition. Nguồn: `a_R3_add_pop.jpg`.](hinh/package/a_r3_add_pop.jpg)

### 11.4 Use 2-Mode in Turn

Bung Free Color trước rồi Paint Color (hoặc ngược lại) để giảm số mẫu gốc (xem `06`, mục 3). [Đã kiểm chứng] help `a_fandp.htm`

![Hình 9.110. Mẫu gốc cáp (Free Color). Nguồn: `a_fandp_base01.gif`.](hinh/package/a_fandp_base01.png)
![Hình 9.111. Mẫu nén (một phần cáp trên mẫu giảm). Nguồn: `a_fandp_com01.gif`.](hinh/package/a_fandp_com01.png)
![Hình 9.112. Mẫu nén sau lượt thứ nhất. Nguồn: `a_fandp_com02.gif`.](hinh/package/a_fandp_com02.png)

## 12. Mã mũi dùng làm màu đăng ký và bung jacquard-intarsia

- **Màu đăng ký dùng như mã mũi thường:** mã **131** (front knit không miss transfer), **132** (back knit không miss TR), **171** (front tuck không links), **172** (back tuck không links) là mã dệt, nhưng trong mẫu WG cũng dùng làm màu đăng ký; muốn vẽ màu đăng ký trong Pack List như mã thường trên thân trước/sau, tick ô "dùng màu đăng ký làm mã thường" khi Compose; trong **Position** (compose) màu đăng ký trong Pack List dùng được như mã thường. [Đã kiểm chứng] help `regi_color_as_nrml_color.htm`
- **Bung với màu jacquard và intarsia:** màu **101, 102, 201, 202...** thường dùng làm màu đăng ký của package; chúng là màu jacquard hoặc intarsia tùy chỉ định Option Line. **Hàng có chỉ định intarsia hoặc jacquard trên Option Line (R4, L8) thì không bung package.** [Đã kiểm chứng] help `jq_int_color.htm`

![Hình 9.113. Hộp thoại tick dùng màu đăng ký làm mã thường. Nguồn: `regi_color_as_nrml_color.jpg`.](hinh/package/regi_color_as_nrml_color.jpg)
![Hình 9.114. Bung với màu intarsia. Nguồn: `int_color.jpg`.](hinh/package/int_color.jpg)
![Hình 9.115. Bung với màu jacquard. Nguồn: `jq_color.jpg`.](hinh/package/jq_color.jpg)

## 13. Ý nghĩa cho KnitAI

1. **Bảng nhóm mã (mục 2.2 đến 2.4) là nguồn phân loại chuẩn:** Knit, Tuck, Mũi thứ hai, Miss, Auto yarn feeder, Knit + cross, Knit + move (6–9), Knit + transfer, Front-back knit + move, Split knit + transfer (1, 2, 4 pitch), Pulldown. Engine nên dùng một bảng nhóm duy nhất cho mọi luật ("mã này là transfer", "mã này không được vẽ lên hàng khác").
2. **Mã điều khiển phải tách khỏi mã mũi** (10, 11–110, 111–254 trên R3; 11, 21, 31–50 trên L3; 101–155 và 201–255 trên L5; 231, 232, 243; 198, 199). Khi xuất `.DAT` hay BMP phải biết mã nào ra máy, mã nào chỉ để bung.
3. **Thứ tự "giảm trước, chuyển mũi/cáp sau"** (L3 11/21 và L5): luật chung cho shaping có cáp; hai bên giảm phải cùng hàng (R7) thì dệt hiệu quả.
4. **Chia dọc (R1) và số hệ dệt (R4)** phải khớp với số hàng mẫu gốc; không khớp thì bung sai (ảnh SAI ở mục 3.2).
5. **Ghép mẫu có/không mã thường (Compose)** cho mã thường ở biên; module tính dáng nên sinh cả hai bản.
6. Tất cả chi tiết ở đây từ help 2007; **cần đối chiếu KnitPaint A-51 của xưởng** trước khi biến thành luật cứng (xem `06`, mục 9).
