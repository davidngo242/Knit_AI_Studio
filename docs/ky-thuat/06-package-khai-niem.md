# 06. Package của KnitPaint: khái niệm, hai chế độ, Option Line đăng ký

Bản 1.0, 09/12/2026 22:30 (giờ VN). Gom từ "Package Software Guide" của KnitPaint: file `PACK_HELPe.chm` (bản help 12/2007, 189 trang HTML, đã tự đọc ngày 09/12) trong bộ cài SDS-ONE KnitPaint của xưởng. Chỉ đọc tài liệu và ảnh trong help; ảnh trích nguyên bản từ help để làm kho tri thức nội bộ (ghi nguồn dưới mỗi hình). Nhãn tin cậy xem `README.md`. Bộ bốn file: 06 khái niệm, 07 bài jacquard + cấu trúc, 08 bài intarsia + Paint Color, 09 bảng thanh Option Line và bài nâng cao.

> **Ý chính**
> - **Package** nén bản vẽ: người vẽ chỉ vẽ **mẫu nén** bằng vài màu đăng ký; phần mềm bung thành **mẫu bung** (mã mũi đầy đủ) bằng các **mẫu gốc** đã lưu. Đổi cỡ hay họa tiết chỉ sửa mẫu nén rồi bung lại; một hàng mẫu nén tương ứng một hàng dệt nên sửa rất dễ.
> - Hai chế độ: **Free Color** (mỗi *màu* một mẫu gốc, cho jacquard, cấu trúc, cáp) và **Paint Color** (mỗi *dãy màu trong một cột kim* một mẫu gốc, cho giảm mũi, nguyên chiếc).
> - Mọi mẫu gốc có cùng khuôn: khối mã mũi + **Option Line đăng ký 1 đến 5** (chia cột, số hàng nén, lặp ngang, lặp chéo) + **thanh R1** (chia dọc) + **dải màu đăng ký**.
> - Các tùy chọn "tự làm" khi bung (Draw Yarn Feeder Point, Links Patt. Auto Draw, L-1 Special Process, đổi thứ tự chuyển mũi, ép hàng) thêm mã mà người vẽ không vẽ tay; mô phỏng và kiểm lỗi của KnitAI phải biết các mã này.
> - Help này là bản 2007; KnitPaint xưởng là A-51 (09/2006), máy chọn SES122S. Chưa có help A-51 để so từng trang (xem mục 9).

## 1. Package là gì

Quy trình bốn bước. Hình dưới đúng thứ tự help vẽ: thay cấu trúc dệt bằng số mã, vẽ mẫu gốc, vẽ mẫu nén, bung, đưa ra máy (sửa mẫu nén rồi bung lại khi cần đổi kích thước hay hoa văn). [Đã kiểm chứng] help `pack/feature.htm`

![Hình 6.1. Thay cấu trúc dệt bằng mã màu (bước 1). Nguồn: help Package, `gaisestu_loop.gif`.](hinh/package/gaisestu_loop.png)
![Hình 6.2. Vẽ mẫu gốc: mã mũi, Option Line, màu đăng ký (bước 2). Nguồn: `gaisestu_base.gif`.](hinh/package/gaisestu_base.png)
![Hình 6.3. Vẽ mẫu nén bằng màu đăng ký (bước 3). Nguồn: `gaisestu_com.gif`.](hinh/package/gaisestu_com.png)
![Hình 6.4. Bung ra mẫu bung (bước 4). Nguồn: `gaisestu_dev.gif`.](hinh/package/gaisestu_dev.png)
![Hình 6.5. Sửa mẫu nén rồi bung lại khi đổi kích thước hay mẫu. Nguồn: `gaisestu_machine.gif`.](hinh/package/gaisestu_machine.png)

Lợi ích help nêu: vẽ cấu trúc phức tạp bằng màu đăng ký; một mẫu gốc dùng lại cho nhiều bản vẽ; mẫu nén dùng thẳng cho jacquard và intarsia; một hàng nén bằng một hàng dệt nên sửa dễ.

## 2. Thuật ngữ (Glossary)

| Thuật ngữ | Nghĩa |
|---|---|
| Free Color Mode | Tạo mẫu gốc **theo từng màu**. Ví dụ: jacquard |
| Paint Color Mode | Tạo mẫu gốc **theo từng tổ hợp (dãy) màu**. Ví dụ: giảm mũi (shaping) |
| Package Base Pattern (mẫu gốc) | Mẫu vẽ kèm Option Line và các chỉ định cần cho phần mềm Package. Lưu thành `.PAK` |
| Compressed Pattern (mẫu nén) | Mẫu trong đó các mẫu gốc được thay bằng màu khác (màu đăng ký) |
| Developed Pattern (mẫu bung) | Mẫu sau khi chèn mẫu gốc vào các màu đăng ký; đây là mẫu đưa vào Auto Process bình thường |
| Registration Option Line 1 | Chia từng mẫu theo hướng wale (cột kim, "hàng ngang" theo cách help gọi) |
| Registration Option Line 2 | Số hàng của mẫu gốc sau khi nén |
| Registration Option Line 3 | Chỉ định lặp theo hướng wale |
| Registration Option Line 4 | Chỉ định lặp theo đường chéo (bias repeat) |
| Registration Option Line 5 | Như 4, **chỉ Paint Color**, khi có hai phần lặp chéo |
| Registered Color (màu đăng ký) | Màu dùng trong mẫu nén để gọi một mẫu gốc |
| Vertical Direction Division (chia dọc, thanh R1) | Chia từng mẫu theo hướng vertical (course, tức chiều hàng) |
| Package Color Table (`.TBL`) | Ghi mẫu gốc nào ứng với màu đăng ký nào (Free Color) |
| Package List | Ghi mẫu gốc nào ứng với tổ hợp màu đăng ký nào (Paint Color) |

![Hình 6.6. Minh họa thuật ngữ 1: mẫu nén, mẫu gốc, hướng wale. Nguồn: `glossary_1.gif`.](hinh/package/glossary_1.png)
![Hình 6.7. Minh họa thuật ngữ 2: chia dọc bằng thanh R1. Nguồn: `glossary_2.gif`.](hinh/package/glossary_2.png)

## 3. Free Color và Paint Color

| | Free Color | Paint Color |
|---|---|---|
| Mỗi mẫu gốc đại diện cho | một màu đăng ký | một **dãy màu xếp dọc theo một cột kim** (vd 202-201-202) |
| Màu đăng ký dùng được | 1–255, đánh số từ 1 | 20–255 |
| Dùng cho | jacquard, cấu trúc, cáp | giảm mũi, nguyên chiếc (WHOLEGARMENT), cổ áo |
| Ưu | ít mẫu gốc; đổi hoa văn không phải vẽ lại mẫu gốc | vẽ trực tiếp, vẽ được mã mũi thường lên màu đăng ký |
| Nhược | **không** vẽ mã mũi thường lên màu đăng ký của mẫu nén được (bung sai hàng) | số mẫu gốc = số tổ hợp dãy màu; đổi thiết kế phải vẽ lại nhiều |

**Ví dụ jacquard 2 màu tubular.** Free Color chỉ cần **một** mẫu gốc gồm hai mẫu con (màu A, màu B). Paint Color phải làm ba mẫu gốc cho ba kiểu dãy màu, và đổi thiết kế thì phải làm lại cho mọi dãy.

![Hình 6.8. Free Color: một mẫu gốc 2 mẫu con cho jacquard tubular. Nguồn: `com_tub_base.jpg`.](hinh/package/com_tub_base.jpg)
![Hình 6.9. Paint Color: ba mẫu gốc cho cùng bài. Nguồn: `com_ptub_base.jpg`.](hinh/package/com_ptub_base.jpg)
![Hình 6.10. Mẫu nén dùng chung. Nguồn: `com_tub_com.jpg`.](hinh/package/com_tub_com.jpg)

**Ví dụ giảm mũi rib 1x1.** Paint Color tạo hai mẫu gốc: phần nền (dãy 201) và phần nền có giảm (dãy 202-201-202, màu 202 dùng chung cho cả hai bên giảm). Free Color phải có 4 mẫu gốc: nền, giảm trái, giảm phải, nền có chuyển mũi sau giảm; cần 4 màu đăng ký.

![Hình 6.11. Free Color: 4 mẫu gốc cho giảm mũi 1x1. Nguồn: `com_1x1_base.jpg`.](hinh/package/com_1x1_base.jpg)
![Hình 6.12. Paint Color: 2 mẫu gốc cho cùng bài. Nguồn: `com_p1x1_base.jpg`.](hinh/package/com_p1x1_base.jpg)
![Hình 6.13. Mẫu nén (Paint Color). Nguồn: `com_p1x1_com.jpg`.](hinh/package/com_p1x1_com.jpg)
![Hình 6.14. Mẫu bung. Nguồn: `com_1x1_dev.jpg`.](hinh/package/com_1x1_dev.jpg)

**So sánh khi vẽ mã mũi thường lên màu đăng ký (intarsia).** Paint Color vẽ thẳng được lên màu đăng ký của mẫu nén. Free Color thì không: phải dùng thêm màu đăng ký riêng cho phần cấu trúc, nếu vẽ vẫn bung sai hàng (ví dụ sai trong help: mã thường vẽ lên màu đăng ký ở Free Color).

![Hình 6.15. Intarsia: mẫu nén. Nguồn: `com_int_com.jpg`.](hinh/package/com_int_com.jpg)
![Hình 6.16. Intarsia: mẫu gốc Paint Color. Nguồn: `com_pint_base.gif`.](hinh/package/com_pint_base.png)
![Hình 6.17. Intarsia: mẫu gốc Free Color. Nguồn: `com_int_base.gif`.](hinh/package/com_int_base.png)
![Hình 6.18. Intarsia: mẫu bung. Nguồn: `com_int_dev.jpg`.](hinh/package/com_int_dev.jpg)
![Hình 6.19. Mẫu nén Paint Color có vẽ mã mũi thường lên màu đăng ký (hợp lệ). Nguồn: `com_ints_com.jpg`.](hinh/package/com_ints_com.jpg)
![Hình 6.20. Mẫu nén Free Color phải thêm màu đăng ký riêng cho phần cấu trúc. Nguồn: `com_ints2_com.jpg`.](hinh/package/com_ints2_com.jpg)
![Hình 6.21. Sai: Free Color vẽ mã thường lên màu đăng ký, bung ra sai hàng. Nguồn: `com_ints_dev.jpg`.](hinh/package/com_ints_dev.jpg)

[Đã kiểm chứng] help `pack/free_and_paint.htm`, `free_and_paint2.htm`. Help còn liệt kê ví dụ so sánh hai chế độ: single jersey partial knitting, integral knitting (tubular placket), 1x1 full cardigan shaping, 1x1 narrowing (chỉ ảnh).

**Bung hai lượt (Use 2-Mode in Turn).** Bung Free Color trước, rồi bung Paint Color trên kết quả (hoặc ngược lại) để giảm số mẫu gốc, ví dụ cáp nằm trên áo có giảm: vẽ mẫu gốc cáp ở Free Color rồi vẽ mã dùng cho Paint Color vào mẫu. Hộp thoại Package Development có chế độ "Both". [Đã kiểm chứng] help `a_fandp.htm`

## 4. Option Line đăng ký

Các dòng đăng ký nằm phía trên khối mẫu gốc (dòng sát khối là đăng ký 1, lên trên là 2, 3, 4...). [suy luận từ hình] Thanh R1 và các thanh khác nằm bên cạnh khối mẫu.

### 4.1 Đăng ký 1: chia theo wale

Chia một mẫu gốc thành nhiều mẫu con theo chiều ngang; tối đa **128 màu** trong một mẫu gốc. Free Color: vẽ màu số 1, 2, 3 theo thứ tự, dùng 1–255. Paint Color: vẽ trực tiếp màu đăng ký theo dãy màu trong một cột kim, dùng 20–255. [Đã kiểm chứng] help `re_1.htm`

![Hình 6.22. Free Color: các mẫu con đánh số 1, 2, 3. Nguồn: `re1_f_base.gif`.](hinh/package/re1_f_base.png)
![Hình 6.23. Paint Color: vẽ trực tiếp dãy màu. Nguồn: `re1_p_base.gif`.](hinh/package/re1_p_base.png)

Ví dụ cáp 2x2, hai cách chia: dùng **một** màu (số 1) cho cả cáp, hoặc **hai** màu (1 và 2: nửa dưới và nửa trên của cáp):

![Hình 6.24. Cáp 2x2, một màu đăng ký: mẫu gốc. Nguồn: `re1_f2_base.gif`.](hinh/package/re1_f2_base.png)
![Hình 6.25. Cáp 2x2, hai màu đăng ký: mẫu gốc. Nguồn: `re1_f3_base.gif`.](hinh/package/re1_f3_base.png)
![Hình 6.26. Mẫu nén tương ứng (một màu). Nguồn: `re1_f2_com.gif`.](hinh/package/re1_f2_com.png)
![Hình 6.27. Mẫu nén tương ứng (hai màu). Nguồn: `re1_f3_com.gif`.](hinh/package/re1_f3_com.png)
![Hình 6.28. Mẫu bung. Nguồn: `re1_f2_dev.gif`.](hinh/package/re1_f2_dev.png)

Với Paint Color cũng vẽ được (mẫu gốc `re1_p2_base`, `re1_p3_base`), nhưng khi nhiều cáp nằm trên cùng hàng thì dãy màu trong một cột kim đổi và một mẫu gốc không đủ; **cáp nên dùng Free Color**. [Đã kiểm chứng] help `re_1.htm`

### 4.2 Đăng ký 2: số hàng sau nén

Sau khi dệt màu A và B xong tính là 1 hàng nén; nếu còn một mẫu nữa thì ghi **2** để biểu diễn 2 hàng nén. Ví dụ help: rib 1x1 một hàng nén ghi 1; rib 1x1 hai hàng nén ghi 2.

Sai: ghi 1 trong khi mẫu nén vẽ 2 hàng thì mẫu bung sai (xem hình "Not ok" dưới). [Đã kiểm chứng] help `re_2.htm`

![Hình 6.29. Đăng ký 2 = 1: mẫu gốc rib 1x1 một hàng nén. Nguồn: `re2_f_base.gif`.](hinh/package/re2_f_base.png)
![Hình 6.30. Đăng ký 2 = 2: mẫu gốc hai hàng nén. Nguồn: `re2_f2_base.gif`.](hinh/package/re2_f2_base.png)
![Hình 6.31. Mẫu nén một hàng. Nguồn: `re2_f_com.gif`.](hinh/package/re2_f_com.png)
![Hình 6.32. Mẫu nén hai hàng. Nguồn: `re2_f2_com.gif`.](hinh/package/re2_f2_com.png)
![Hình 6.33. Mẫu bung đúng. Nguồn: `re2_f_dev.gif`.](hinh/package/re2_f_dev.png)
![Hình 6.34. Mẫu bung SAI khi ghi 1 nhưng nén 2 hàng. Nguồn: `re2_f3_dev.gif`.](hinh/package/re2_f3_dev.png)

### 4.3 Đăng ký 3: lặp theo wale

| Giá trị | Lặp mẫu gốc bắt đầu từ |
|---|---|
| 0 | không lặp |
| 1 | mép **trái** của màu đăng ký |
| 2 | **bên trong thanh L1** (dùng cho jacquard) |
| 3 | mép **phải** của màu đăng ký |
| 4 | bên trong thanh R1 |
| 5 | mép trái của **từng hàng** mẫu nén |
| 6 | mép phải của từng hàng mẫu nén |

Mỗi giá trị 1, 2, 3 có ví dụ riêng trong help (mẫu gốc, mẫu nén, mẫu bung):

![Hình 6.35. Đăng ký 3 = 1: mẫu gốc. Nguồn: `re3_col1_base.gif`.](hinh/package/re3_col1_base.png)
![Hình 6.36. Đăng ký 3 = 1: mẫu nén. Nguồn: `re3_col1_com.gif`.](hinh/package/re3_col1_com.png)
![Hình 6.37. Đăng ký 3 = 1: mẫu bung. Nguồn: `re3_col1_dev.gif`.](hinh/package/re3_col1_dev.png)
![Hình 6.38. Đăng ký 3 = 2: mẫu gốc. Nguồn: `re3_col2_base.gif`.](hinh/package/re3_col2_base.png)
![Hình 6.39. Đăng ký 3 = 2: mẫu nén. Nguồn: `re3_col2_com.gif`.](hinh/package/re3_col2_com.png)
![Hình 6.40. Đăng ký 3 = 2: mẫu bung. Nguồn: `re3_col2_dev.jpg`.](hinh/package/re3_col2_dev.jpg)
![Hình 6.41. Đăng ký 3 = 3: mẫu gốc. Nguồn: `re3_col3_base.gif`.](hinh/package/re3_col3_base.png)
![Hình 6.42. Đăng ký 3 = 3: mẫu nén. Nguồn: `re3_col3_com.jpg`.](hinh/package/re3_col3_com.jpg)
![Hình 6.43. Đăng ký 3 = 3: mẫu bung. Nguồn: `re3_col3_dev.jpg`.](hinh/package/re3_col3_dev.jpg)

Thiếu giá trị đăng ký 3 thì mẫu gốc không lặp được để lấp đủ bề rộng mẫu nén; đó là nguyên nhân phổ biến của lỗi "Compressed Pattern has incorrect wale" (mục 8). [Đã kiểm chứng] help `re_3*.htm`, `error.htm`

### 4.4 Đăng ký 4 và 5: lặp chéo (bias repeat)

- **Đăng ký 4:** chỉ định khoảng theo hướng wale và màu để quy định bước theo hướng **course**.
- **Ngoài R20** (vùng bên ngoài thanh R20): chỉ định khoảng theo hướng course và màu để quy định bước theo hướng **wale**. Bước wale âm (đi sang trái) thì vẽ màu bằng số bước **cộng 100**.
- Hướng đi: đi lên-phải hoặc lên-trái; hình dưới là hai ví dụ chuẩn.
- Có thể lặp **nhiều mẫu chéo trên cùng hàng**, với điều kiện bề rộng lặp trên mẫu nén bằng nhau. Chức năng này **không** hỗ trợ ở đăng ký 5.
- Dùng đăng ký 3 và 4 cùng nhau: vẽ màu 1 trên R20 thì lặp theo wale của đăng ký 3 có hiệu lực.
- Nhiều lặp chéo khác nhau cho **cùng một màu đăng ký** (chỉ Free Color): (1) mẫu gốc vẽ các mẫu chéo phải-lên và trái-lên chồng lên nhau, phân loại bằng lệnh chia dọc (R1); (2) mẫu nén vẽ bind off trái và phải bằng cùng màu đăng ký và vẽ lệnh chia dọc trên R1; (3) mẫu bung được tách ra theo lệnh chia dọc.
- **Đăng ký 5** (chỉ Paint Color): khi một mẫu gốc có hai phần lặp chéo. Cách chỉ định giống đăng ký 4 (cả phần ngoài L20). Đăng ký 4 và 5 **không** được dùng chung trong cùng một đoạn đăng ký 1. [Đã kiểm chứng] help `re_4.htm`, `re_5.htm`

![Hình 6.44. Lặp chéo đi lên phải: mẫu gốc, đăng ký 4 và R20. Nguồn: `re4_f_base.gif`.](hinh/package/re4_f_base.png)
![Hình 6.45. Lặp chéo đi lên trái. Nguồn: `re4_f_base2.gif`.](hinh/package/re4_f_base2.png)
![Hình 6.46. Nhiều mẫu chéo trên cùng hàng. Nguồn: `re4_f_base3.jpg`.](hinh/package/re4_f_base3.jpg)
![Hình 6.47. Dùng đăng ký 3 và 4 cùng nhau. Nguồn: `re4_f_base4.gif`.](hinh/package/re4_f_base4.png)
![Hình 6.48. Đăng ký 5 (Paint Color), hai phần lặp chéo. Nguồn: `re5_f_base.gif`.](hinh/package/re5_f_base.png)

### 4.5 Lệnh nhóm (Registration Option Line Group Command), chỉ Paint Color

Một mẫu gốc đóng vai nhiều mẫu gốc bằng cách **chồng nhiều bộ dòng đăng ký** (vùng mẫu gốc tối đa **2K x 2K**). Ví dụ: partial transfer 2x2 và 1x1 chỉ khác phạm vi lặp ngang nên gộp được một mẫu gốc nhóm; vẽ màu **10** trên đăng ký 3 thì dòng màu 10 bị bỏ qua khi đăng ký mẫu gốc. Khi "Pick up" (tách mẫu) chọn tách theo nhóm hay riêng từng mẫu. [Đã kiểm chứng] help `re_group.htm`

![Hình 6.49. Hai mẫu gốc riêng (2x2 và 1x1 partial transfer). Nguồn: `re_op_group2.gif`, `re_op_group3.gif`.](hinh/package/re_op_group2.png)
![Hình 6.50. Mẫu gốc nhóm gộp hai mẫu. Nguồn: `re_op_group.gif`.](hinh/package/re_op_group.png)
![Hình 6.51. Ví dụ 3 màu intarsia cò thường: mẫu nén. Nguồn: `re_op_group_rei_1.jpg`.](hinh/package/re_op_group_rei_1.jpg)
![Hình 6.52. Vẽ màu miss 99 theo hướng dệt. Nguồn: `re_op_group_rei_2.jpg`.](hinh/package/re_op_group_rei_2.jpg)
![Hình 6.53. Mẫu gốc nhóm của ví dụ này. Nguồn: `re_op_group_rei_3.gif`.](hinh/package/re_op_group_rei_3.png)
![Hình 6.54. Nhận ra bốn mẫu gốc: thứ nhất. Nguồn: `re_op_group_rei_4.gif`.](hinh/package/re_op_group_rei_4.png)
![Hình 6.55. Thứ hai. Nguồn: `re_op_group_rei_5.gif`.](hinh/package/re_op_group_rei_5.png)
![Hình 6.56. Thứ ba. Nguồn: `re_op_group_rei_6.gif`.](hinh/package/re_op_group_rei_6.png)
![Hình 6.57. Thứ tư. Nguồn: `re_op_group_rei_7.gif`.](hinh/package/re_op_group_rei_7.png)
![Hình 6.58. Mẫu bung. Nguồn: `re_op_group8.jpg`.](hinh/package/re_op_group8.jpg)

**Đổi Option Line (nhóm 2).** Có thể chỉ định lệnh khác cho dòng đăng ký thứ 2 trở đi: vẽ màu **phía trên** dòng đăng ký và thanh; tối đa **5 màu** mỗi dòng; dùng cho dải **R1–R19 và L1–L19**. Ví dụ: màu 1 đổi thành 3, màu 2 đổi thành 4 ở mẫu thứ hai. Cảnh báo: nếu màu **248** nằm trong vùng đổi, phần mềm báo khi đăng ký; phải xác nhận màu 248 được coi là đổi. 
**Bỏ và ép dòng (removing and squeezing).** Một phần mẫu gốc có thể bị xóa theo chiều ngang để ép theo chiều dọc: dải mã vẽ trên thanh **L20** được loại; mã cần loại vẽ phía trên L20 và 2 đến 3 chấm ngoài L20, tối đa **15** mã.
**Đổi đăng ký 1 (nhóm 3).** Khi hai mẫu có cùng thứ tự màu nhưng khác số màu (vd 201 và 191), dùng đổi đăng ký 1 để giảm số tầng chồng; chỉ có hiệu lực với lệnh nhóm; tối đa **26** file (tổ hợp màu đăng ký) từ mỗi đăng ký 1. [Đã kiểm chứng] help `re_group_2.htm`, `re_group_3.htm`

## 5. Các tùy chọn "tự làm" khi bung

### 5.1 Đổi thứ tự chuyển mũi (Free Color)

Vẽ màu **1** ở **dòng thứ 2 từ dưới** của cấu trúc mẫu gốc thì khi bung phần mềm tự đổi thứ tự xử lý chuyển mũi theo bước chuyển (racking) và hướng. Cách thường: mỗi mẫu gốc làm riêng, không nghĩ đến các mẫu khác trên hàng; phần mềm thực hiện **bước nhỏ trước, rồi hướng trái trước**. Cách khác: tự tính để cùng hàng không có hai bước chuyển khác nhau. Ví dụ cáp 3x3 và 2x2 trên cùng hàng. Không vẽ màu 1 này thì không đổi, và bung sai. [Đã kiểm chứng] help `change_tr.htm`

![Hình 6.59. Cáp 3x3 và 2x2 trên cùng hàng: bốn mẫu gốc. Nguồn: `change_tr_base1.gif`…`change_tr_base4.gif`.](hinh/package/change_tr_base1.png)
![Hình 6.60. Mẫu gốc 2. Nguồn: `change_tr_base2.gif`.](hinh/package/change_tr_base2.png)
![Hình 6.61. Mẫu gốc 3. Nguồn: `change_tr_base3.gif`.](hinh/package/change_tr_base3.png)
![Hình 6.62. Mẫu gốc 4. Nguồn: `change_tr_base4.gif`.](hinh/package/change_tr_base4.png)
![Hình 6.63. Mẫu nén. Nguồn: `change_tr_com.jpg`.](hinh/package/change_tr_com.jpg)
![Hình 6.64. Mẫu bung đúng thứ tự. Nguồn: `change_tr_dev.jpg`.](hinh/package/change_tr_dev.jpg)
![Hình 6.65. Mẫu bung SAI khi không vẽ màu 1. Nguồn: `change_tr_dev2.jpg`.](hinh/package/change_tr_dev2.jpg)

### 5.2 Ép hàng (Layer Packing)

Sau khi bung, hàng nào trống hoàn toàn ở hàng knit cancel thì **tự nén bỏ**. Nhờ vậy mẫu transfer có thể vẽ dư hàng mà mẫu bung vẫn gọn. [Đã kiểm chứng] help `layer_packing.htm`

![Hình 6.66. Mẫu gốc. Nguồn: `dandume_base.gif`.](hinh/package/dandume_base.png)
![Hình 6.67. Mẫu nén. Nguồn: `dandume_com.gif`.](hinh/package/dandume_com.png)
![Hình 6.68. Vùng viền trắng sẽ bị ép (chỉ để minh họa). Nguồn: `dandume_dev1.gif`.](hinh/package/dandume_dev1.png)
![Hình 6.69. Mẫu bung sau ép hàng. Nguồn: `dandume_dev2.gif`.](hinh/package/dandume_dev2.png)

### 5.3 L1 của mẫu nén: links tự động (Free Color)

Sau khi chuyển mũi mặt trước hoặc mặt sau sang giường đối diện rồi chuyển mũi ngang hoặc cáp, mũi đã chuyển được **tự xử lý links bằng mã 99**. Màu trên thanh **L1 của mẫu nén**: **1 hoặc 11** = sau khi bung, chuyển mũi **back sang front** rồi cáp; **2 hoặc 12** = chuyển mũi **front sang back** rồi cáp. [Đã kiểm chứng] help `l1htm.htm`

![Hình 6.70. Mẫu gốc. Nguồn: `lia_base.gif`.](hinh/package/lia_base.png)
![Hình 6.71. Mẫu nén, L1 = 11. Nguồn: `lia_com.gif`.](hinh/package/lia_com.png)
![Hình 6.72. Mẫu bung (L1 = 11). Nguồn: `lia_dev.gif`.](hinh/package/lia_dev.png)
![Hình 6.73. Mẫu nén, L1 = 12. Nguồn: `lib_com.gif`.](hinh/package/lib_com.png)
![Hình 6.74. Mẫu bung (L1 = 12). Nguồn: `lib_dev.gif`.](hinh/package/lib_dev.png)

### 5.4 Hộp thoại Package Development, thẻ Function

- **Links Patt. Auto Draw = Yes:** mã **99** tự vẽ ở mọi vùng không phải màu đăng ký; vùng màu đăng ký được tự vẽ màu **1 hoặc 2** ở hàng cuối knit cancel để links.
- **Links Color 99 Only:** chỉ tự vẽ mã 99 ngoài vùng màu đăng ký.
- **L-1 Special Process = Shaping (Links99):** khi L1 ghi 1 (hoặc 11) ở hàng sẽ thành knit cancel sau bung, mã **30** tự vẽ sau hàng knit cancel kế tiếp nếu hàng knit ngay trước đó kết thúc bằng mã 2. Khi L1 ghi 2 (hoặc 12), mã **20** vẽ cạnh hàng có mã 1, như màu 1 (hoặc 11) trên L1. Dùng để trả mũi về vị trí cũ sau khi chuyển mũi sau ra trước rồi cáp, nhất là cáp có bước chuyển rộng. [Đã kiểm chứng] help `links_auto.htm`, `color99.htm`, `l1spe.htm`

![Hình 6.75. Links Patt. Auto Draw: mẫu gốc. Nguồn: `links_auto1_base.gif`.](hinh/package/links_auto1_base.png)
![Hình 6.76. Mẫu nén. Nguồn: `links_auto1_com.gif`.](hinh/package/links_auto1_com.png)
![Hình 6.77. Mẫu bung khi chọn Yes (có links). Nguồn: `links_auto1_dev1.gif`.](hinh/package/links_auto1_dev1.png)
![Hình 6.78. Mẫu bung khi chọn No (cấu trúc không được links). Nguồn: `links_auto1_dev2.gif`.](hinh/package/links_auto1_dev2.png)
![Hình 6.79. Links Color 99 Only: mẫu bung. Nguồn: `links_auto1_dev1a.gif`.](hinh/package/links_auto1_dev1a.png)
![Hình 6.80. L-1 Special Process: mẫu gốc. Nguồn: `lispe_base.gif`.](hinh/package/lispe_base.png)
![Hình 6.81. Mẫu nén. Nguồn: `lispe_com.gif`.](hinh/package/lispe_com.png)
![Hình 6.82. Mẫu bung (Shaping Links99). Nguồn: `lispe_dev1.gif`.](hinh/package/lispe_dev1.png)
![Hình 6.83. Mẫu bung (Normal, không links). Nguồn: `lispe_dev2.gif`.](hinh/package/lispe_dev2.png)

## 6. Quy trình thao tác trong phần mềm

Hai cách lưu mẫu gốc; bung giống nhau. Hộp thoại ở hình dưới. [Đã kiểm chứng] help `lad2chart.htm`, `tub2chart.htm`

1. **Package Code Table** (nhiều mẫu gốc): chọn thiết bị → **Save Base Patt.** (lưu `.PAK`) → **Entry Color** (đăng ký màu, Free Color; có Delete one/all color) → **Save Pk Table** (ra `.TBL`). Với Paint Color dùng **Create Package List** thay cho bảng màu.
2. **Package File Parameter** (một mẫu gốc): đặt File Name, File No., Comment; tick **Package Table Auto Make** và nhập tên file bảng; chọn thư mục lưu; OK. Có ô **Draw Code (L-20)** để vẽ mã nhận dạng ở thanh L20 (thuận tiện truy ngược mẫu gốc từ mẫu bung).
3. **Package Development**: chọn mẫu nén (OK) → thẻ **Normal**: Paint/Free/Both, thư mục tham chiếu, bảng package, Compose Normal (hoặc WG Patt. Conversion, hướng X/Y) → thẻ **Function** → Exec.
4. **Copy mẫu nén trước khi bung** vì bung xong mẫu nén mất. Lưu cả ba bản: mẫu gốc, mẫu nén, mẫu bung.

![Hình 6.84. Package File Parameter. Nguồn: `para_set.jpg`.](hinh/package/para_set.jpg)
![Hình 6.85. Package Development, thẻ Normal. Nguồn: `dev_2.jpg`.](hinh/package/dev_2.jpg)
![Hình 6.86. Package Development, thẻ Function: Package Pattern Pickup, Draw Yarn Feeder Point, Auto Draw Partition Order (R-1 Bar), Links Patt. Auto Draw, L-1 Special Process. Nguồn: `dev_fun.jpg`.](hinh/package/dev_fun.jpg)
![Hình 6.87. Hộp lưu mẫu gốc Save Pk Base Pattern (`.PAK`). Nguồn: `code_base_name2.jpg`.](hinh/package/code_base_name2.jpg)

**Draw Yarn Feeder Point:** tự vẽ điểm dẫn sợi (mã 13) theo cấu hình nút "Config."; nên dùng mã **16** cho phần miss. Nếu dùng mã 0 cho miss thì điểm dẫn sợi tự đặt vào bên trong phần miss theo độ rộng cài đặt (Width). [Đã kiểm chứng] help `lad2.htm`, `lad2_otherb`

![Hình 6.88. Cấu hình điểm dẫn sợi tự động (nút Config.). Nguồn: `lad2_otherb.jpg`.](hinh/package/lad2_otherb.jpg)

## 7. Dải màu đăng ký

Màu đăng ký gán ở **dòng thứ 3 từ dưới** của cấu trúc mẫu gốc (dải màu dưới khối mẫu trong hình các bài). [Đã kiểm chứng] help `free_colorhtm.htm`

## 8. Thông báo lỗi

"Compressed Pattern has incorrect wale. D001.PAK [Line: 7]": bề rộng mẫu nén không khớp mẫu gốc package; một nguyên nhân là **đăng ký 3**. `[Line: n]` là số hàng lỗi **đếm từ dưới lên** của mẫu nén. Phần mềm vẽ đường chấm ở hàng lỗi (ô **Locate**, bỏ tick thì đường chấm mất). Cách xử lý: đọc thông báo, xác nhận hàng lỗi, chọn OK (thông báo Locate rồi hiện, bấm OK thì thông báo và đường chấm biến mất), rồi sửa mẫu gốc hoặc mẫu nén. [Đã kiểm chứng] help `error.htm`

![Hình 6.89. Mẫu gốc `tub2001.PAK` không có giá trị đăng ký 3. Nguồn: `wale1_base.jpg`.](hinh/package/wale1_base.jpg)
![Hình 6.90. Mẫu nén gây lỗi. Nguồn: `wale1_com.jpg`.](hinh/package/wale1_com.jpg)
![Hình 6.91. Đường chấm chỉ hàng lỗi. Nguồn: `wale1b.jpg`.](hinh/package/wale1b.jpg)

## 9. Ý nghĩa cho KnitAI và khác biệt bản

**Luật kiểm và mô hình dữ liệu nên có (đề xuất, chưa là quyết định):**
1. Mô hình hai tầng **mẫu con (mẫu gốc) và mẫu nén** theo đúng khuôn trên; mỗi mẫu con có số hàng nén (đăng ký 2) và kiểu lặp (đăng ký 3).
2. Kiểm "bề rộng mẫu nén lấp được bằng lặp của mẫu gốc" và báo **hàng nào** (đếm từ dưới) + vì sao, như thông báo lỗi trong mục 8.
3. Số hàng mẫu gốc phải bằng số hàng nén nhân số hệ dệt (đăng ký 2 và thanh R1).
4. Sau chuyển mũi hoặc cáp phải có hàng links (99) hoặc hàng chuyển trả mũi; thiếu thì cảnh báo (mục 5.3, 5.4).
5. Mã **miss = 16** khi bật điểm dẫn sợi tự động; mã 0 làm điểm dẫn sợi rơi vào giữa vùng miss.
6. Mã điều khiển của bước bung (color 231/232/243, 10/11/12… trên các thanh Option Line, xem file 09) **không đi ra máy**; engine phải phân biệt mã điều khiển với mã mũi.
7. Thứ tự chuyển mũi trên cùng hàng: bước nhỏ trước, trái trước (mục 5.1).

**Khác biệt với bản ở xưởng.** Help này ghi bản 12/2007 (`PACK_HELPe.chm` 05/12/2007). KnitPaint xưởng là **A-51, 29/09/2006**, máy chọn **SES122S**, Carrier Option Normal (`docs/thong-so-may/knitpaint-sds-one/`). Chưa có help A-51 nên chưa so được từng trang; mọi chi tiết cần đối chiếu A-51 khi dùng làm luật cứng. Help không nêu giới hạn float riêng cho 7G/12G; giới hạn cụ thể lấy từ `01`.
