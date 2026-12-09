# 07. Package: các bài jacquard và cấu trúc (Basic Lesson 4-1 đến 4-15)

Bản 1.0, 09/12/2026 22:50 (giờ VN). Nguồn: "Package Software Guide" (`PACK_HELPe.chm`, 12/2007), Basic Lesson, phần Free Color Mode. Tóm tắt có chủ đích, giữ **bảng mã từng hàng và ảnh gốc** của help. Khái niệm nền ở `06-package-khai-niem.md`. Nhãn tin cậy xem `README.md`.

> **Ý chính**
> - 15 bài: **8 jacquard** (ladder backing 2 và 3 màu, tubular 2 và 3 màu, blister 3 màu, transfer 2 màu hai bản và 3 màu), **pin-tuck**, **bind off**, **5 bài cáp có giảm mũi** (khác nhau ở cách xử lý links).
> - Mỗi bài có đúng 4 hình: **sơ đồ Knitting** (kim trước/sau, vòng nào móc kim nào, cò sợi số mấy, bảng mã từng hàng), **mẫu gốc**, **mẫu nén**, **mẫu bung**.
> - Mọi bài jacquard cùng một khuôn Option Line: đăng ký 1 chia mẫu con (1, 2, 3...), đăng ký 2 = số hàng nén, đăng ký 3 = **2** (lặp từ trong L1), thanh R1 xen **11, 12** theo từng hàng của mẫu nén.
> - Cách đọc sơ đồ Knitting: mỗi tấm = một sợi (A, B, C...) ở một cò (số trong khung cờ bên phải); **hàng kim trên = giường sau, hàng kim dưới = giường trước**; vòng xanh/hồng/lục là mũi sợi đó dệt. Bảng dưới sơ đồ: mỗi ô là mã mũi (cột = kim, hàng = sợi); **viền chấm** gom các cột thành từng mẫu con.
> - Mã dùng trong các bảng: **51** front knit không links; **52** back knit không links; **16** không chọn kim (miss); **3** knit (màu vàng trong hình; nghĩa theo bảng mã `02`); **20** knit + chuyển mũi (hàng chuyển trong transfer JQ).

**Cách đọc bảng mã.** Cột = thứ tự kim từ trái sang phải; hàng = sợi (A ở dưới, rồi B, C...). Dấu `|` = ranh giới viền chấm (mỗi khối là một mẫu con). Các bảng này tôi chép lại từ ảnh help (không phải bảng văn bản gốc), nên đối chiếu với hình khi dùng làm luật cứng.

## 4-1. 2-color Ladder Backing JQ (jacquard 2 màu, mặt sau dạng thang)

- **Là gì:** một dạng floating jacquard (sợi nổi). Floating thường bị **giới hạn bề rộng mẫu** tùy loại máy và cỡ kim; ladder backing thì **không bị giới hạn** vì mặt sau có mũi "thang" giữ sợi. Có 2 mẫu con (trong khung chấm).
- **Dùng khi:** hoa văn jacquard nhiều màu bề rộng lớn, nơi float dài không chấp nhận được (áo len).
- **Nguyên lý (hình Knitting):** hai sợi A (cò 4) và B (cò 5). Ở vùng màu A, sợi A dệt toàn bộ kim mặt trước (51) còn sợi B miss (16) nhưng đệm **một mũi mặt sau (52)** ở cuối vùng làm bậc thang; vùng màu B thì ngược lại.
- **Bảng mã (2 mẫu con, mỗi mẫu 4 cột):**

| Sợi (cò) | Mẫu con 1 | Mẫu con 2 |
|---|---|---|
| B (5) | 16 16 16 52 | 51 51 51 51 |
| A (4) | 51 51 51 51 | 16 16 16 52 |

- **Option Line:** đăng ký 1: màu 1 cho mẫu con thứ nhất, 2 cho mẫu con thứ hai. Đăng ký 2: màu **2** (hai hàng mẫu gốc = một hàng nén, vì còn một mẫu nữa). Đăng ký 3: **2** (lặp từ trong L1, đúng cho jacquard). Chia dọc (R1): vẽ **11 và 12** xen kẽ từ dưới lên. Màu đăng ký: dải dưới khối, ví dụ 201 cho mẫu con 1, 202 cho mẫu con 2.
- **Nên dùng mã 16 cho phần miss.** Nếu dùng 0 và bật *Draw Yarn Feeder Point = Yes*, các điểm dẫn sợi tự đặt vào bên trong phần miss theo thông số Width.
- **Thao tác:** lưu mẫu gốc bằng **Package Code Table**; mẫu nén vẽ bằng màu đăng ký 201/202; bung với *Free Color*, *Compose = Normal*, *Draw Yarn Feeder Point = Yes*.
- **Ý nghĩa cho KnitAI:** đây là cách thay floating khi vượt giới hạn float của máy (xem `01`); sinh được trực tiếp theo chu kỳ trên (không cần AI). Luật: mỗi sợi miss ở vùng sợi kia thì phải có đúng một mũi 52 ở biên; hai sợi không cùng dệt 51 trên cùng kim.

![Hình 7.1. Sơ đồ Knitting 2-color Ladder Backing. Nguồn: `lad2_loop.gif`.](hinh/package/lad2_loop.png)
![Hình 7.2. Mẫu gốc (Package Base Pattern). Nguồn: `lad2_base.gif`.](hinh/package/lad2_base.png)
![Hình 7.3. Mẫu nén (Compressed Pattern): R1 xen 11 và 12. Nguồn: `lad2_com.gif`.](hinh/package/lad2_com.png)
![Hình 7.4. Mẫu bung (Developed Pattern), có điểm dẫn sợi tự vẽ. Nguồn: `lad2_dev.gif`.](hinh/package/lad2_dev.png)
![Hình 7.5. Nút Config. của Draw Yarn Feeder Point. Nguồn: `lad2_ayfp.jpg`.](hinh/package/lad2_ayfp.jpg)

## 4-2. 2-color Tubular JQ (jacquard 2 màu dạng ống, hai mặt đảo màu)

- **Là gì:** dệt như ống: **sợi A dệt mặt trước thì sợi B dệt mặt sau**; hoa văn hai mặt đảo màu nhau (đảo được). 2 mẫu con.
- **Dùng khi:** sản phẩm hai mặt dùng cả hai bên, jacquard không có float; bề mặt dày.
- **Bảng mã:**

| Sợi (cò) | Mẫu con 1 | Mẫu con 2 |
|---|---|---|
| B (5) | 52 52 52 52 | 51 51 51 51 |
| A (4) | 51 51 51 51 | 52 52 52 52 |

  Nghĩa: ở vùng màu A, A dệt trước (51) và B dệt sau (52); sang vùng màu B thì đổi vai.
- **Option Line:** như 4-1 (đăng ký 1, 2 = 2, 3 = 2, R1 = 11/12 xen kẽ). Lưu mẫu gốc bằng **Package File Parameter** (một mẫu gốc: File Name B, File No. 1, Comment "Tubular JQ", tick Package Table Auto Make).
- **Ý nghĩa cho KnitAI:** mỗi kim ở mỗi hàng chỉ được một sợi dệt ở **mỗi giường**; luật chu kỳ: hai sợi luôn bù nhau (51 ở sợi này thì 52 ở sợi kia).

![Hình 7.6. Sơ đồ Knitting 2-color Tubular. Nguồn: `tub2_loop.gif`.](hinh/package/tub2_loop.png)
![Hình 7.7. Mẫu gốc. Nguồn: `tub2_base.gif`.](hinh/package/tub2_base.png)
![Hình 7.8. Mẫu nén. Nguồn: `tub2_com.jpg`.](hinh/package/tub2_com.jpg)
![Hình 7.9. Mẫu bung. Nguồn: `tub2_dev.jpg`.](hinh/package/tub2_dev.jpg)

## 4-3. 3-color Ladder Backing JQ

- **Là gì:** ladder backing mở rộng cho 3 màu; **3 mẫu con** (khung chấm); không giới hạn bề rộng như floating.
- **Nguyên lý:** ba sợi A (cò 3), B (cò 4), C (cò 5). Mỗi vùng màu một sợi dệt toàn bộ mặt trước (51); hai sợi còn lại miss (16) và đệm **một mũi sau (52)** ở vị trí khác nhau để giữ sợi. Có hai hàng dệt ("1" và "2") mỗi chu kỳ vì mỗi sợi đệm 52 ở hai kim khác nhau.
- **Bảng mã (hàng "2" = bảng trên; hàng "1" = bảng dưới của sơ đồ; 3 mẫu con, mỗi mẫu 4 cột):**

| Sợi (cò) | Hàng 2: mẫu con 1 | mẫu con 2 | mẫu con 3 |
|---|---|---|---|
| C2 (5) | 16 16 16 52 | 16 16 16 52 | 51 51 51 51 |
| B2 (4) | 16 52 16 16 | 51 51 51 51 | 16 52 16 16 |
| A2 (3) | 51 51 51 51 | 16 16 16 52 | 16 16 16 52 |

| Sợi (cò) | Hàng 1: mẫu con 1 | mẫu con 2 | mẫu con 3 |
|---|---|---|---|
| C1 (5) | 16 52 16 16 | 16 52 16 16 | 51 51 51 51 |
| B1 (4) | 16 16 16 52 | 51 51 51 51 | 16 16 16 52 |
| A1 (3) | 51 51 51 51 | 16 52 16 16 | 16 52 16 16 |

- **Option Line:** như 4-1 (đăng ký 3 = 2; R1 = 11/12). Miss nên là 16 như 4-1.
- **Ý nghĩa cho KnitAI:** ba sợi cần ba cò (3, 4, 5); kiểm `MaxCarrier` và quãng kim giữa các cò.

![Hình 7.10. Sơ đồ Knitting 3-color Ladder Backing. Nguồn: `lad3_loop.gif`.](hinh/package/lad3_loop.png)
![Hình 7.11. Mẫu gốc. Nguồn: `lad3_base.gif`.](hinh/package/lad3_base.png)
![Hình 7.12. Mẫu nén. Nguồn: `lad3_com.gif`.](hinh/package/lad3_com.png)
![Hình 7.13. Mẫu bung. Nguồn: `lad3_dev.gif`.](hinh/package/lad3_dev.png)

## 4-4. 3-color Tubular JQ

- **Là gì:** dạng ống: **màu A dệt mặt trước, màu B và C dệt mặt sau** (và luân phiên theo vùng). 3 mẫu con.
- **Bảng mã (hai chiều dệt: trái và phải; mỗi bảng 3 mẫu con rộng 2 cột; sợi A cò 3, B cò 4, C cò 5):**

| Sợi (cò) | Bên trái: mẫu 1 | mẫu 2 | mẫu 3 |
|---|---|---|---|
| C (5) | 52 16 | 52 16 | 51 51 |
| B (4) | 16 52 | 51 51 | 16 52 |
| A (3) | 51 51 | 52 16 | 52 16 |

| Sợi (cò) | Bên phải: mẫu 1 | mẫu 2 | mẫu 3 |
|---|---|---|---|
| C (5) | 16 52 | 16 52 | 51 51 |
| B (4) | 52 16 | 51 51 | 52 16 |
| A (3) | 51 51 | 16 52 | 16 52 |

- **Option Line:** như bài trước. **Ý nghĩa:** bảng 3 hàng x 2 cột lặp, kiểm mỗi kim mặt sau có đúng một sợi.

![Hình 7.14. Sơ đồ Knitting 3-color Tubular. Nguồn: `tub3_loopa.gif`.](hinh/package/tub3_loopa.png)
![Hình 7.15. Mẫu gốc. Nguồn: `tub3_base.gif`.](hinh/package/tub3_base.png)
![Hình 7.16. Mẫu nén. Nguồn: `tub3_com.jpg`.](hinh/package/tub3_com.jpg)
![Hình 7.17. Mẫu bung. Nguồn: `tub3_dev.jpg`.](hinh/package/tub3_dev.jpg)

## 4-5. 3-color Blister JQ

- **Là gì:** tạo cấu trúc **3D**: dệt một phần nhiều hơn phần khác nên phần đó **phồng** lên.
- **Nguyên lý:** **nền (ground)** dệt 1x1 backing bằng hai cò màu A và B; **phần blister** dệt 1x1 backing bằng **hai cò màu C**. 3 mẫu con (khung chấm); sơ đồ có **4 hàng sợi**: A (cò 2), B (cò 3), C (cò 4), C' (cò 5).
- **Bảng mã (hai chiều dệt; mỗi bảng 3 mẫu con rộng 2 cột; mã 3 vàng là mũi liên kết lớp nền với lớp phồng):**

| Sợi (cò) | Chiều trái: mẫu 1 | mẫu 2 | mẫu 3 |
|---|---|---|---|
| C' (5) | 16 52 | 16 52 | 51 51 |
| C (4) | 52 16 | 52 16 | 51 51 |
| B (3) | 16 52 | 51 3 | 16 52 |
| A (2) | 3 51 | 52 16 | 52 16 |

| Sợi (cò) | Chiều phải: mẫu 1 | mẫu 2 | mẫu 3 |
|---|---|---|---|
| C' (5) | 52 16 | 52 16 | 51 51 |
| C (4) | 16 52 | 16 52 | 51 51 |
| B (3) | 52 16 | 3 51 | 52 16 |
| A (2) | 51 3 | 16 52 | 16 52 |

- **Option Line:** đăng ký 1, 2 = 2, 3 = 2, R1 = 11/12 như các bài jacquard.
- **Ý nghĩa cho KnitAI:** blister cần **4 cò** (2 đến 5): chỉ khả dụng khi máy đủ cò; vùng blister dùng hai sợi cùng màu nên mật độ mũi cao hơn nền, ảnh hưởng độ co và độ dày khi mô phỏng.

![Hình 7.18. Sơ đồ Knitting 3-color Blister. Nguồn: `bli_loop.gif`.](hinh/package/bli_loop.png)
![Hình 7.19. Mẫu gốc. Nguồn: `bli_base.gif`.](hinh/package/bli_base.png)
![Hình 7.20. Mẫu nén. Nguồn: `bli_com.jpg`.](hinh/package/bli_com.jpg)
![Hình 7.21. Mẫu bung. Nguồn: `bli_dev.jpg`.](hinh/package/bli_dev.jpg)

## 4-6. 2-color Transfer JQ (1)

- **Là gì:** jacquard rib 2 màu thường kèm một số mũi **back stitch** (mặt sau). Trước khi dệt mũi back phải có **một mẫu để chuyển mũi mặt trước ra mặt sau**. 3 mẫu con.
- **Bảng mã:** dưới có **một hàng chuyển mũi** (không sợi nào chạy, mũi tên đỏ):

| Hàng | Mẫu 1 | Mẫu 2 | Mẫu 3 |
|---|---|---|---|
| B (5) | 52 52 | 3 3 | 52 52 |
| A (4) | 3 3 | 52 52 | 52 52 |
| chuyển mũi (không sợi) | trống | trống | 20 20 |

- **Ép hàng (Layer Packing):** hàng trống ở knit cancel tự bị nén bỏ.

![Hình 7.22. Sơ đồ Knitting 2-color Transfer JQ (1). Nguồn: `tr2a_loop.gif`.](hinh/package/tr2a_loop.png)
![Hình 7.23. Mẫu gốc. Nguồn: `tr2a_base.gif`.](hinh/package/tr2a_base.png)
![Hình 7.24. Mẫu nén. Nguồn: `tr2a_com.jpg`.](hinh/package/tr2a_com.jpg)
![Hình 7.25. Mẫu bung. Nguồn: `tr2a_dev.jpg`.](hinh/package/tr2a_dev.jpg)

## 4-7. 2-color Transfer JQ (2): cách làm hiệu quả

- **Khác bài (1):** sau khi chuyển mũi ra mặt sau, tạo **một mẫu chỉ dệt mũi back** nên bỏ được phần chuyển thừa; do đó **4 mẫu con** thay vì 3.
- **Bảng mã (4 mẫu con rộng 2 cột):**

| Hàng | Mẫu 1 | Mẫu 2 | Mẫu 3 | Mẫu 4 |
|---|---|---|---|---|
| B (5) | 52 52 | 3 3 | 52 52 | 52 52 |
| A (4) | 3 3 | 52 52 | 52 52 | 52 52 |
| chuyển mũi | trống | trống | 20 20 | trống |

- **Cách tạo phần chuyển mũi bằng công cụ vẽ** (help hướng dẫn 7 bước, có ảnh): (1) vẽ mẫu; (2) đổi màu 203 sang 204; (3) copy; (4) **Shadow**: Check Color 204, Draw Color 5, Pitch 1, hướng lên; (5) Shadow: Check Color 5, Draw Color 203, Pitch 1, hướng xuống; (6) đổi màu 204 sang 0; (7) **Copy (smooth)** bước 6 lên bước 5, màu 203 thành phần chuyển.

![Hình 7.26. Sơ đồ Knitting 2-color Transfer JQ (2). Nguồn: `tr2b_loopa.gif`.](hinh/package/tr2b_loopa.png)
![Hình 7.27. Mẫu gốc. Nguồn: `tr2b_base.gif`.](hinh/package/tr2b_base.png)
![Hình 7.28. Mẫu nén. Nguồn: `Tr2b_com.jpg`.](hinh/package/tr2b_com.jpg)
![Hình 7.29. Mẫu bung. Nguồn: `Tr2b_dev.jpg`.](hinh/package/tr2b_dev.jpg)
![Hình 7.30. Tạo phần chuyển (1) tạo mẫu. Nguồn: `Tr2b_make1.gif`.](hinh/package/tr2b_make1.png)
![Hình 7.31. (2) đổi màu 203 sang 204. Nguồn: `Tr2b_make2.gif`.](hinh/package/tr2b_make2.png)
![Hình 7.32. (3) copy. Nguồn: `Tr2b_make3.gif`.](hinh/package/tr2b_make3.png)
![Hình 7.33. (4) Shadow 204 sang 5, hướng lên. Nguồn: `Tr2b_make4_1.gif`.](hinh/package/tr2b_make4_1.png)
![Hình 7.34. (5) Shadow 5 sang 203, hướng xuống. Nguồn: `Tr2b_make4_2.gif`.](hinh/package/tr2b_make4_2.png)
![Hình 7.35. (6) đổi 204 sang 0. Nguồn: `Tr2b_make5.gif`.](hinh/package/tr2b_make5.png)
![Hình 7.36. (7) Copy (smooth) bước 6 lên bước 5. Nguồn: `Tr2b_make6_3.gif`.](hinh/package/tr2b_make6_3.png)

## 4-8. 3-color Transfer JQ

- **Là gì:** như 4-7 nhưng 3 màu; **5 mẫu con**. Bắt đầu màu A (cò 3) và B (cò 4) bên **trái**, màu C (cò 5) bên **phải**.
- **Bảng mã (5 mẫu con rộng 2 cột; hàng chuyển mũi chỉ ở mẫu con thứ 4):**

| Hàng | Mẫu 1 | Mẫu 2 | Mẫu 3 | Mẫu 4 | Mẫu 5 |
|---|---|---|---|---|---|
| C (5) | 52 52 | 52 52 | 3 3 | 52 52 | 52 52 |
| B (4) | 52 52 | 3 3 | 52 52 | 52 52 | 52 52 |
| A (3) | 3 3 | 52 52 | 52 52 | 52 52 | 52 52 |
| chuyển mũi | trống | trống | trống | 20 20 | trống |

- **Sắp xếp cò (carrier arrangement):** hàng di chuyển carriage (**mã 2 trên R5**) và hàng knit cancel (**mã 1**) xử lý theo từng hành trình của carriage (sơ đồ `tr3_otherb`).
- **Ý nghĩa cho KnitAI (4-6 đến 4-8):** mỗi mũi back (52) trong hoa văn rib cần **hàng chuyển trước đó**; kiểm "mũi back không có chuyển trước" và quy tắc đầu sợi (cò nào bắt đầu bên trái, cò nào bên phải).

![Hình 7.37. Sơ đồ Knitting 3-color Transfer JQ. Nguồn: `tr3_loop.gif`.](hinh/package/tr3_loop.png)
![Hình 7.38. Mẫu gốc. Nguồn: `tr3_base.gif`.](hinh/package/tr3_base.png)
![Hình 7.39. Sắp xếp cò. Nguồn: `tr3_otherb.gif`.](hinh/package/tr3_otherb.png)
![Hình 7.40. Mẫu nén. Nguồn: `tr3_com.jpg`.](hinh/package/tr3_com.jpg)
![Hình 7.41. Mẫu bung. Nguồn: `tr3_dev.jpg`.](hinh/package/tr3_dev.jpg)

## 4-9. Pin-tuck (nếp ghim)

- **Là gì:** nếp ghim chạy chéo; hàng sợi di chuyển theo từng hành trình (đi phải hoặc đi trái), mũi dệt xen kẽ tạo nếp. Hai hướng: **đi phải** (từ trái-dưới lên phải-trên) và **đi trái**.
- **Mã 243** ("specification for partial knit") vẽ **ngoài mép mẫu gốc**, ở góc dưới-trái và trên-phải (đi phải) hoặc dưới-phải và trên-trái (đi trái). Sau khi bung, phần hai bên màu đăng ký **được dịch và nối** với nhau. **Không có 243** thì hai bên không nối, mẫu bung hở (hình "Not ok").
- Màu đăng ký phân biệt hướng, ví dụ 201 = đi phải, 202 = đi trái.
- Vẽ **mã nhận dạng ở thanh L20**: sau khi bung xem L20 của mẫu bung là biết mẫu gốc nào để sửa.
- Mẫu gốc: tách riêng theo hướng, các hành trình carriage trong sơ đồ có mũi tên xanh chỉ chiều chạy của cò.
- **Ý nghĩa cho KnitAI:** 243 (và 231/232 ở file 09) là **mã điều khiển, không đi ra máy**; kiểm "mẫu có hướng nhưng thiếu 243 ở hai đầu".

![Hình 7.42. Sơ đồ Knitting Pin-tuck (đi phải và đi trái). Nguồn: `pin_loop.gif`.](hinh/package/pin_loop.png)
![Hình 7.43. Mẫu gốc đi phải (243 góc dưới-trái và trên-phải). Nguồn: `pin_base1.gif`.](hinh/package/pin_base1.png)
![Hình 7.44. Mẫu gốc đi trái. Nguồn: `pin_base2..gif`.](hinh/package/pin_base2.png)
![Hình 7.45. Mẫu nén. Nguồn: `pin_com.jpg`.](hinh/package/pin_com.jpg)
![Hình 7.46. Mẫu bung. Nguồn: `pin_dev.jpg`.](hinh/package/pin_dev.jpg)
![Hình 7.47. Mẫu bung SAI khi không dùng 243. Nguồn: `pin2_dev.jpg`.](hinh/package/pin2_dev.jpg)

Giải thích 243 (trang "Specification for Partial Knit"): có 243 thì dịch và nối hai bên; không có 243 thì không nối.

![Hình 7.48. Mẫu nén. Nguồn: `color243_com.gif`.](hinh/package/color243_com.png)
![Hình 7.49. Mẫu gốc CÓ 243. Nguồn: `color243_base2.gif`.](hinh/package/color243_base2.png)
![Hình 7.50. Mẫu gốc KHÔNG 243. Nguồn: `color243_base1.gif`.](hinh/package/color243_base1.png)
![Hình 7.51. Mẫu bung có 243 (hai bên nối). Nguồn: `color243_dev2.gif`.](hinh/package/color243_dev2.png)
![Hình 7.52. Mẫu bung không 243 (không nối). Nguồn: `color243_dev1.gif`.](hinh/package/color243_dev1.png)

## 4-10. Bind off (đóng mũi) và lặp chéo

- **Là gì:** giảm mũi thành đường chéo: **lặp [B] và [C]** theo đường chéo để đóng mũi. Ở [C], **sợi lùi (kick back) ở hệ 1 và chuyển mũi ở hệ 2**.
- **Cấu trúc (hình Knitting):** ba hàng A (nền), B (dệt hai mũi và chuyển 0,5P trái), C (chuyển 0,5P phải với hai mũi chuyển mũi tên đỏ). Ghi chú trên hình: C "R0.5P", B "L0.5P", A "L0.5P" (bước chuyển nửa kim).
- **Option Line:** lặp chéo dùng **đăng ký 4** và vùng **ngoài R20**; thanh **R20** nối với đăng ký 3: vẽ màu **1** trên R20 để lặp theo wale của đăng ký 3 có hiệu lực. Hai ví dụ: (1) đi lên phải; (2) đi lên trái. Các ví dụ 6-3 đến 6-5 (file 08) làm bind off cho Paint Color.
- **Vẽ mã nhận dạng ở L20** để tìm mẫu gốc từ mẫu bung.
- **Bài tập đi kèm:** giải bind off từ mẫu bung cho trước (tạo mẫu nén và hai mẫu gốc `bind2_*`).
- **Ý nghĩa cho KnitAI:** lặp chéo là cơ chế giảm/tăng mũi; kiểm bước chéo một hàng không vượt số mũi còn lại; hướng đi phải khớp bên cạnh.

![Hình 7.53. Sơ đồ Knitting Bind off (kick back hệ 1, chuyển mũi hệ 2). Nguồn: `bind_loop1.gif`.](hinh/package/bind_loop1.png)
![Hình 7.54. Mẫu gốc đi lên phải: đăng ký 4, ngoài R20, R20. Nguồn: `bind_base1.gif`.](hinh/package/bind_base1.png)
![Hình 7.55. Mẫu gốc đi lên trái. Nguồn: `bind_base2.gif`.](hinh/package/bind_base2.png)
![Hình 7.56. Mẫu nén. Nguồn: `bind_com.jpg`.](hinh/package/bind_com.jpg)
![Hình 7.57. Mẫu bung. Nguồn: `bind_dev.jpg`.](hinh/package/bind_dev.jpg)
![Hình 7.58. Bài tập: mẫu bung cần đạt. Nguồn: `bind2_dev.gif`.](hinh/package/bind2_dev.png)
![Hình 7.59. Bài tập: mẫu nén. Nguồn: `bind2_com.gif`.](hinh/package/bind2_com.png)
![Hình 7.60. Bài tập: mẫu gốc 1. Nguồn: `bind2_base1.gif`.](hinh/package/bind2_base1.png)
![Hình 7.61. Bài tập: mẫu gốc 2. Nguồn: `bind2_base2.gif`.](hinh/package/bind2_base2.png)

## 4-11 đến 4-15. Cable Shaping: cáp có giảm mũi (5 bài)

**Cách tạo mẫu gốc chung:** trong một mẫu có cáp 3x3 và giảm 2 bước. Bốn bước: (1) vẽ mẫu bằng mã mũi (ví dụ 72, 4, 5, 62); (2) thay từng mã bằng mã khác; (3) đổi thành **chuyển mũi từng phần** (partial transfer: 35, 36, 32, 33 kèm mã 20 ở dưới và hàng 1 ở trên); (4) quyết định **thứ tự ưu tiên chuyển mũi** để xử lý ba mẫu trên cùng một hàng. [Đã kiểm chứng] help `caba.htm`

![Hình 7.62. Bước 1: vẽ mẫu bằng mã mũi. Nguồn: `caba_loop1.gif`.](hinh/package/caba_loop1.png)
![Hình 7.63. Bước 2: thay mã. Nguồn: `caba_loop2.gif`.](hinh/package/caba_loop2.png)
![Hình 7.64. Bước 3: đổi sang partial transfer. Nguồn: `caba_loop3.gif`.](hinh/package/caba_loop3.png)
![Hình 7.65. Bước 4: thứ tự ưu tiên chuyển mũi. Nguồn: `caba_loop4.gif`.](hinh/package/caba_loop4.png)
![Hình 7.66. Mẫu gốc cáp 3x3 kèm giảm 2 bước. Nguồn: `caba_base.gif`.](hinh/package/caba_base.png)

Năm bài cùng mẫu gốc này, khác nhau ở **ai xử lý links sau chuyển mũi**: [Đã kiểm chứng] help `caba…cabe.htm`

| Bài | Cách | Dùng khi |
|---|---|---|
| (1) | Vẽ thẳng mã links (99) và chuyển mũi vào mẫu gốc/nén. Hàng trống ở knit cancel tự ép. | đơn giản, nhiều mẫu gốc |
| (2) | Vẽ **11 hoặc 12 trên thanh L1** của mẫu nén. 11: sau bung, chuyển mũi **back sang front** bằng mã **30**, cáp, rồi links bằng **99**. 12: chuyển mũi **front sang back** bằng mã **20**, cáp, rồi links bằng 99. | thay đổi từng chỗ cáp |
| (3) | Bung với **Links Patt. Auto Draw = Yes**: tự vẽ mã **99** ở mọi vùng không phải màu đăng ký, và 1 hoặc 2 ở hàng cuối knit cancel của vùng đăng ký để links. | tự động hoàn toàn |
| (4) | Bung với **Links Color 99 Only**: chỉ tự vẽ mã 99. | cần tự kiểm hàng links |
| (5) | Bung với **L-1 Special Process = Shaping (Links99)**: mã **30** tự vẽ phía trên phần back stitch; mẫu gốc chỉ cần phần **knit cancel**. Vẽ mã 99 trên hàng knit cancel (trừ màu đăng ký) và 11 trên L1. | cáp rộng, cần trả mũi về chỗ cũ |

Mỗi bài có hình "SAI" khi quên bật tùy chọn: **cấu trúc không được links**.

![Hình 7.67. (2) mẫu nén, L1 = 11. Nguồn: `caba2_com.jpg`.](hinh/package/caba2_com.jpg)
![Hình 7.68. (2) mẫu bung L1 = 11 (back sang front, mã 30). Nguồn: `caba2_dev.jpg`.](hinh/package/caba2_dev.jpg)
![Hình 7.69. (2) mẫu nén, L1 = 12. Nguồn: `caba3_com.jpg`.](hinh/package/caba3_com.jpg)
![Hình 7.70. (2) mẫu bung L1 = 12 (front sang back, mã 20). Nguồn: `caba3_dev.jpg`.](hinh/package/caba3_dev.jpg)
![Hình 7.71. (1) mẫu nén. Nguồn: `caba_com.jpg`.](hinh/package/caba_com.jpg)
![Hình 7.72. (1) mẫu bung. Nguồn: `caba_dev.jpg`.](hinh/package/caba_dev.jpg)
![Hình 7.73. (3) Links Patt. Auto Draw: mẫu nén. Nguồn: `cabb_com.jpg`.](hinh/package/cabb_com.jpg)
![Hình 7.74. (3) mẫu bung. Nguồn: `cabb2_dev.jpg`.](hinh/package/cabb2_dev.jpg)
![Hình 7.75. (3) và (4): mẫu bung SAI khi không bật tùy chọn. Nguồn: `cabb_loop.jpg`.](hinh/package/cabb_loop.jpg)
![Hình 7.76. (4) Links Color 99 Only: mẫu bung. Nguồn: `cabb3_dev.jpg`.](hinh/package/cabb3_dev.jpg)
![Hình 7.77. (5) bước 1. Nguồn: `cabb_loop1.gif`.](hinh/package/cabb_loop1.png)
![Hình 7.78. (5) bước 2. Nguồn: `cabb_loop2.gif`.](hinh/package/cabb_loop2.png)
![Hình 7.79. (5) bước 3. Nguồn: `cabb_loop3.gif`.](hinh/package/cabb_loop3.png)
![Hình 7.80. (5) bước 4. Nguồn: `cabb_loop4.gif`.](hinh/package/cabb_loop4.png)
![Hình 7.81. (5) mẫu gốc chỉ phần knit cancel. Nguồn: `cabb4_baseo.gif`.](hinh/package/cabb4_baseo.png)
![Hình 7.82. (5) mẫu nén. Nguồn: `cabb4_com.jpg`.](hinh/package/cabb4_com.jpg)
![Hình 7.83. (5) mẫu bung. Nguồn: `cabb5_dev.jpg`.](hinh/package/cabb5_dev.jpg)
![Hình 7.84. (5) mẫu bung SAI khi không chọn Shaping (Links99). Nguồn: `cabb4_dev.jpg`.](hinh/package/cabb4_dev.jpg)

**Ý nghĩa cho KnitAI:** đây là nguồn của luật "sau chuyển/cáp phải có links hoặc hàng chuyển trả mũi"; app hiện có 4 lệnh KnitPaint (PR 18) nhưng chưa có luật này. Để khi mở lại sau G0 (đang đóng băng tính năng mới).
