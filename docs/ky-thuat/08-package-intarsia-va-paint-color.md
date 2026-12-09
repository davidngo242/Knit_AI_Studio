# 08. Package: các bài intarsia và Paint Color (Basic Lesson 4-16 đến 6-14)

Bản 1.0, 09/12/2026 23:05 (giờ VN). Nguồn: "Package Software Guide" (`PACK_HELPe.chm`, 12/2007), Basic Lesson: intarsia (Free Color, 4-16 đến 4-19) và các bài Paint Color (6-1 đến 6-14). Khái niệm nền ở `06`, bài jacquard và cấu trúc ở `07`. Nhãn tin cậy xem `README.md`.

> **Ý chính**
> - **Intarsia (cò thường)**: mỗi vùng màu một cò sợi, không có float; vào chỉ (yarn-in) và ra chỉ (yarn-out) được điều khiển bằng **thanh R1 của mẫu nén: 11 (vào chỉ), 12 và 13 xen kẽ (nền), 14 (ra chỉ)**. Bài (2) tạo mũi nối bằng Shadow; bài (3) bắt đầu một cò từ bên phải nên không cần vẽ miss; bài 3 màu vào chỉ kèm chuyển mũi để ép sợi nổi.
> - **Paint Color**: mỗi mẫu gốc ứng với một *dãy màu* trong một cột kim (dãy "200-201-199-201-200" nghĩa là từ dưới lên 200, 201, 199, 201, 200). Dùng cho partial transfer 1x1 và 2x2, bind off, cổ chữ V, cổ tròn và "màu thường trong package".
> - Với Paint Color có thể vẽ **mã mũi thường lên màu đăng ký** của mẫu nén; thanh **R3** (11 đến 110, 10, 111 đến 254) quyết định mã thường rơi vào hàng nào hoặc không rơi; mã thường vẽ ở **biên** hai màu thì phải **Compose Development**.
> - Cổ V (3) và cổ tròn dùng mã **198/199** làm "khe hở" giữa hai nửa; cần kiểm cài RESET trong màn Yarn Adjustment trên máy trước khi dệt.

## A. Intarsia, cò thường (Free Color)

Khuôn chung: sơ đồ Knitting ba tầng: **yarn-in** (vào chỉ), **ground** (nền), **yarn-out** (ra chỉ). Mỗi vùng màu dùng một cò; số trong khung cờ là cò sợi. Mã **1** = front knit; **111** = tuck mũi thứ hai (2nd stitch) ở biên, làm mũi nối giữa hai cò [suy luận từ hình + bảng mã `02`]; **16/11** ở hàng vào chỉ = miss và front tuck.

### 4-16. 2-color Intarsia (1)

- **Nguyên lý (hình Knitting):** vào chỉ: sợi A (cò 5) dệt dần, sợi B (cò 4) vào theo; nền: hai vùng màu, mỗi vùng một cò, giữa hai vùng có mũi 111 nối; ra chỉ: A và B dệt hết hàng.
- **Bảng mã:**

| Giai đoạn | Hàng | Bảng mã (viền chấm = từng mẫu con) |
|---|---|---|
| Vào chỉ | B (cò 4) | 1 1 1 1 \| (trống) |
| | A (cò 5) | 16 11 16 11 \| 1 1 1 1 |
| Ra chỉ | B (cò 5) | 1 1 1 1 1 1 1 1 |
| | A (cò 4) | 1 1 1 1 111 \| (trống) |

- **Option Line:** chia dọc (R1) trên mẫu nén: **11** cho hàng đầu của nền (vào chỉ); **12 và 13** lặp luân phiên cho các hàng nền; **14** cho hàng cuối của nền (ra chỉ). Mẫu gốc: R1 ghi 11 đến 14 tương ứng. Hai hàng 11 ở mẫu gốc = vào chỉ, hai hàng 14 = ra chỉ. [Đã kiểm chứng] help `int2_1.htm`
- **Ý nghĩa cho KnitAI:** mỗi vùng màu đúng một cò; hàng đầu và cuối phải có vào chỉ và ra chỉ; biên giữa hai cò cần mũi nối; số cò ≤ MaxCarrier. Khớp hạng mục K11 (quãng carrier intarsia), đang hoãn.

![Hình 8.1. Vào chỉ (yarn-in). Nguồn: `int2a_loop_1.gif`.](hinh/package/int2a_loop_1.png)
![Hình 8.2. Nền (ground). Nguồn: `int2a_loop_2.gif`.](hinh/package/int2a_loop_2.png)
![Hình 8.3. Ra chỉ (yarn-out). Nguồn: `int2a_loop_3.gif`.](hinh/package/int2a_loop_3.png)
![Hình 8.4. Mẫu gốc: R1 ghi 11, 12, 13, 14. Nguồn: `int2a_base..gif`.](hinh/package/int2a_base.png)
![Hình 8.5. Mẫu nén. Nguồn: `int2a_com.jpg`.](hinh/package/int2a_com.jpg)
![Hình 8.6. Mẫu bung. Nguồn: `int2a_dev.jpg`.](hinh/package/int2a_dev.jpg)

### 4-17. 2-color Intarsia (2): tạo mũi nối bằng Shadow

- **Khác (1):** vẽ **các màu giả (dummy)** để tạo mũi nối bằng chức năng Shadow; vẽ miss ở đúng **vị trí dừng và vị trí bắt đầu** của cò.
- **Cách tạo mẫu nén có bề rộng thay đổi** (7 bước trong help): (1) vẽ mẫu (sketch); (2) [Edit]-[Intarsia Sketch Conversion]; (3) Color Change **99 sang 0**; (4) tạo mẫu nén; (5) tạo mẫu gốc; (6) Package Development; (7) **Shadow**: Check 244 vẽ **111**, Pitch 1, hướng trái; Check 245 vẽ 111, Pitch 1, hướng phải; Color Change 244 và 245 sang **1**; **Yarn Feeder Point**: Set (All Courses). [Đã kiểm chứng] help `int2_2.htm`

![Hình 8.7. Mẫu gốc (2) (có màu giả cho Shadow). Nguồn: `int2a_base2..gif`.](hinh/package/int2a_base2.png)
![Hình 8.8. Mẫu nén có bề rộng thay đổi. Nguồn: `int2b_com.gif`.](hinh/package/int2b_com.png)
![Hình 8.9. Mẫu bung sau Shadow. Nguồn: `int2b_dev.gif`.](hinh/package/int2b_dev.png)
![Hình 8.10. Tạo mẫu nén (1) vẽ mẫu. Nguồn: `int2b_make1.gif`.](hinh/package/int2b_make1.png)
![Hình 8.11. (2) Intarsia Sketch Conversion. Nguồn: `int2b_make2.gif`.](hinh/package/int2b_make2.png)
![Hình 8.12. (3) đổi 99 sang 0. Nguồn: `int2b_make3.gif`.](hinh/package/int2b_make3.png)
![Hình 8.13. (4) tạo mẫu nén. Nguồn: `int2b_make4.gif`.](hinh/package/int2b_make4.png)
![Hình 8.14. (5) tạo mẫu gốc. Nguồn: `int2b_make4_2.gif`.](hinh/package/int2b_make4_2.png)
![Hình 8.15. (6) Package Development. Nguồn: `int2b_make5.gif`.](hinh/package/int2b_make5.png)
![Hình 8.16. (7) Shadow, Color Change, Yarn Feeder Point. Nguồn: `int2b_make6.gif`.](hinh/package/int2b_make6.png)

### 4-18. 2-color Intarsia (3): một cò bắt đầu từ bên phải

- Khi bắt đầu màu A bên trái và màu B bên phải thì **không cần vẽ miss** trong mẫu nén; mẫu nén vẽ theo hai bước (2 steps drawing). R1 như trên (11, 12/13, 14). [Đã kiểm chứng] help `int2_3.htm`

![Hình 8.17. Vào chỉ (A trái, B phải). Nguồn: `int2a_loop_1a.gif`.](hinh/package/int2a_loop_1a.png)
![Hình 8.18. Nền. Nguồn: `int2a_loop_2a.gif`.](hinh/package/int2a_loop_2a.png)
![Hình 8.19. Ra chỉ. Nguồn: `int2a_loop_3a.gif`.](hinh/package/int2a_loop_3a.png)
![Hình 8.20. Mẫu gốc. Nguồn: `int2a_base3..gif`.](hinh/package/int2a_base3.png)
![Hình 8.21. Mẫu nén (hai bước vẽ). Nguồn: `int2b_com2.gif`.](hinh/package/int2b_com2.png)
![Hình 8.22. Mẫu bung. Nguồn: `int2b_dev2.gif`.](hinh/package/int2b_dev2.png)
![Hình 8.23. Tạo mẫu: vẽ hai bước. Nguồn: `int2b_make1.gif`.](hinh/package/int2b_make1.png)
![Hình 8.24. Tạo mẫu nén. Nguồn: `int2b_make4a.gif`.](hinh/package/int2b_make4a.png)
![Hình 8.25. Tạo mẫu gốc. Nguồn: `int2b_make4_2a.gif`.](hinh/package/int2b_make4_2a.png)
![Hình 8.26. Bung. Nguồn: `int2b_make6a.gif`.](hinh/package/int2b_make6a.png)

### 4-19. 3-color Intarsia

- Ba cò (3, 4, 5); vào chỉ **kèm chuyển mũi để ép sợi nổi** (yarn-in with transfer): hình tham khảo `int3a_2kb_refer`. R1 như 2 màu (11, 12/13, 14). [Đã kiểm chứng] help `int3.htm`

![Hình 8.27. Vào chỉ 3 cò. Nguồn: `int3a_loop_1.gif`.](hinh/package/int3a_loop_1.png)
![Hình 8.28. Nền. Nguồn: `int3a_loop_2.gif`.](hinh/package/int3a_loop_2.png)
![Hình 8.29. Ra chỉ. Nguồn: `int3a_loop_3.gif`.](hinh/package/int3a_loop_3.png)
![Hình 8.30. Mẫu gốc. Nguồn: `int3a_2ka_base..gif`.](hinh/package/int3a_2ka_base.png)
![Hình 8.31. Tham khảo: vào chỉ kèm chuyển mũi để ép sợi nổi. Nguồn: `int3a_2kb_refer..gif`.](hinh/package/int3a_2kb_refer.png)
![Hình 8.32. Mẫu nén. Nguồn: `int3a_com.jpg`.](hinh/package/int3a_com.jpg)
![Hình 8.33. Mẫu bung. Nguồn: `int3a_dev.jpg`.](hinh/package/int3a_dev.jpg)

## B. Paint Color Mode (Basic Lesson 6)

### 6-1 và 6-2. Chuyển mũi từng phần 1x1 và 2x2 (Partial Transfer)

- **Là gì:** giảm hoặc tăng mũi ở cổ rib, chuyển mũi một phần giữa hai giường theo nhịp 1x1 hoặc 2x2. Là bài mẫu cho Paint Color.
- **Nguyên lý (hình Knitting, đọc từ ảnh [suy luận]):** A: dệt nền toàn hàng, các mũi tên đỏ báo kim được chuyển mũi lên; B: dệt phần giữa; C: chuyển mũi (mũi tên đỏ) sang kim kế bên để giảm. Có hai mẫu gốc: **nền** và **nền có giảm**.
- **Dãy màu đã lưu (Stored Color Pattern):**

| Mẫu gốc | Dãy màu từ dưới lên | Ý nghĩa |
|---|---|---|
| B | 201-200-201 | nền có giảm: giảm trái + nền + giảm phải |
| A | 200 | nền |

- **2 hệ dệt (2 system knit):** cần **4 hàng** mẫu gốc cho nền; vẽ **11 đến 14 trên R1** để khớp số hàng giữa mẫu nén và mẫu gốc. 1 hệ: 1 hàng mẫu nén. 1x1 lưu bằng Package Code Table (Package List); 2x2 lưu bằng Package File Parameter. [Đã kiểm chứng] help `na1x1.htm`, `na2x2.htm`
- **Ý nghĩa cho KnitAI:** số hàng mẫu gốc = số hàng nén x số hệ dệt; khi đổi số hệ phải kiểm lại R1.

![Hình 8.34. Sơ đồ Knitting 1x1 Partial Transfer. Nguồn: `na1x1_loop.gif`.](hinh/package/na1x1_loop.png)
![Hình 8.35. Mẫu nén 1 hệ. Nguồn: `na1x1_com.gif`.](hinh/package/na1x1_com.png)
![Hình 8.36. Mẫu gốc B (nền có giảm). Nguồn: `na1x1_base2.gif`.](hinh/package/na1x1_base2.png)
![Hình 8.37. Mẫu gốc A (nền). Nguồn: `na1x1_base1.gif`.](hinh/package/na1x1_base1.png)
![Hình 8.38. Mẫu bung 1 hệ. Nguồn: `na1x1_dev.jpg`.](hinh/package/na1x1_dev.jpg)
![Hình 8.39. Tham khảo: 2 hệ dệt, mẫu nén. Nguồn: `na1x1b_com.gif`.](hinh/package/na1x1b_com.png)
![Hình 8.40. 2 hệ: mẫu gốc B. Nguồn: `na1x1b_base2.gif`.](hinh/package/na1x1b_base2.png)
![Hình 8.41. 2 hệ: mẫu gốc A (4 hàng). Nguồn: `na1x1b_base1.gif`.](hinh/package/na1x1b_base1.png)
![Hình 8.42. 2 hệ: mẫu bung. Nguồn: `na1x1b_dev.jpg`.](hinh/package/na1x1b_dev.jpg)
![Hình 8.43. Sơ đồ Knitting 2x2 Partial Transfer. Nguồn: `na2x2_loop.gif`.](hinh/package/na2x2_loop.png)
![Hình 8.44. 2x2: mẫu nén. Nguồn: `na2x2_com.gif`.](hinh/package/na2x2_com.png)
![Hình 8.45. 2x2: mẫu gốc B. Nguồn: `na2x2_base2.gif`.](hinh/package/na2x2_base2.png)
![Hình 8.46. 2x2: mẫu gốc A. Nguồn: `na2x2_base1.gif`.](hinh/package/na2x2_base1.png)
![Hình 8.47. 2x2: mẫu bung. Nguồn: `na2x2_dev.jpg`.](hinh/package/na2x2_dev.jpg)
![Hình 8.48. 2x2, 2 hệ: mẫu nén. Nguồn: `na2x2b_com.gif`.](hinh/package/na2x2b_com.png)
![Hình 8.49. 2x2, 2 hệ: mẫu gốc B. Nguồn: `na2x2b_base2.gif`.](hinh/package/na2x2b_base2.png)
![Hình 8.50. 2x2, 2 hệ: mẫu gốc A. Nguồn: `na2x2b_base1.gif`.](hinh/package/na2x2b_base1.png)
![Hình 8.51. 2x2, 2 hệ: mẫu bung. Nguồn: `na2x2b_dev.jpg`.](hinh/package/na2x2b_dev.jpg)

### 6-3 đến 6-5. Bind off (Paint Color)

Dùng **đăng ký 4 và vùng ngoài R20** cho lặp chéo; hai hướng (lên trái, lên phải); vẽ mã nhận dạng ở L20. Màu dùng: (1) **7 và 16**; (2) **7 và 16** có thêm R20; (3) **24 và 34**. Vẽ màu đăng ký **theo hướng**. [Đã kiểm chứng] help `binda/b/c.htm`

![Hình 8.52. (1) Mẫu gốc đi lên trái. Nguồn: `binda_base3.gif`.](hinh/package/binda_base3.png)
![Hình 8.53. (1) Mẫu gốc đi lên phải. Nguồn: `binda_base2.gif`.](hinh/package/binda_base2.png)
![Hình 8.54. (1) Mẫu gốc nền. Nguồn: `binda_base1.gif`.](hinh/package/binda_base1.png)
![Hình 8.55. (1) Mẫu nén. Nguồn: `binda_com.gif`.](hinh/package/binda_com.png)
![Hình 8.56. (1) Mẫu bung. Nguồn: `binda_dev.gif`.](hinh/package/binda_dev.png)
![Hình 8.57. (2) Mẫu gốc đi lên phải (có R20). Nguồn: `bindb_base2.gif`.](hinh/package/bindb_base2.png)
![Hình 8.58. (2) Mẫu gốc đi lên trái. Nguồn: `bindb_base3.gif`.](hinh/package/bindb_base3.png)
![Hình 8.59. (2) Mẫu gốc nền. Nguồn: `bindb_base1.gif`.](hinh/package/bindb_base1.png)
![Hình 8.60. (2) Mẫu nén. Nguồn: `bindb_com.gif`.](hinh/package/bindb_com.png)
![Hình 8.61. (2) Mẫu bung. Nguồn: `bindb_dev.gif`.](hinh/package/bindb_dev.png)
![Hình 8.62. (3) Mẫu gốc đi lên trái (mã 24, 34). Nguồn: `bindc_base3.gif`.](hinh/package/bindc_base3.png)
![Hình 8.63. (3) Mẫu gốc đi lên phải. Nguồn: `bindc_base2.gif`.](hinh/package/bindc_base2.png)
![Hình 8.64. (3) Mẫu nén. Nguồn: `bindc_com.gif`.](hinh/package/bindc_com.png)
![Hình 8.65. (3) Mẫu bung. Nguồn: `bindc_dev.gif`.](hinh/package/bindc_dev.png)

### 6-6 đến 6-8. Cổ chữ V (V Neck)

Dãy màu đã lưu (từ dưới lên) cho từng mẫu gốc A–F:

| Mẫu gốc | Cổ V (1), R4 = 6,6,7,7 | Cổ V (2), R4 = 6,7,7,6 | Cổ V (3) |
|---|---|---|---|
| A | 200 | 200-205-200 | 200 |
| B | 200-203-200 | 200-203-200 | 201-200 |
| C | 200-201-203-201-200 | 200-201-203-201-200 | 200-201-198-200 |
| D | 200-199-200 | 200-199-200 | 200-199-200 |
| E | 200-201-199-201-200 | 200-201-199-201-200 | 200-201-198-201-200 |
| F | | | 200-201-199-201-200 |

- **R4** là cột chỉ định hệ dệt/hướng của từng hàng nén (help ghi "R4 = 6,6,7,7" hoặc "6,7,7,6"; lệnh hệ dệt dạng 66, 77); (1) và (2) khác nhau ở thứ tự này. Nghĩa chi tiết của 6/7 xem `02` mục 1 (chế độ Direction).
- **Cổ V (3):** giảm hai bên trên cùng hàng; màu **198** cho khe hở giữa hai nửa **dưới 2 inch** (mẫu gốc E), màu **199** cho khe **trên 2 inch** (mẫu gốc F). **Kiểm cài RESET của màn Yarn Adjustment trên máy trước khi dệt.** [Đã kiểm chứng] help `va/vb/vc.htm`

![Hình 8.66. V (1): mẫu nén. Nguồn: `va_com.gif`.](hinh/package/va_com.png)
![Hình 8.67. V (1): mẫu gốc A. Nguồn: `va_base1.gif`.](hinh/package/va_base1.png)
![Hình 8.68. V (1): mẫu gốc B. Nguồn: `va_base2.gif`.](hinh/package/va_base2.png)
![Hình 8.69. V (1): mẫu gốc C. Nguồn: `va_base3.gif`.](hinh/package/va_base3.png)
![Hình 8.70. V (1): mẫu gốc D. Nguồn: `va_base4.gif`.](hinh/package/va_base4.png)
![Hình 8.71. V (1): mẫu gốc E. Nguồn: `va_base5.gif`.](hinh/package/va_base5.png)
![Hình 8.72. V (1): mẫu bung. Nguồn: `va_dev.jpg`.](hinh/package/va_dev.jpg)
![Hình 8.73. V (2): mẫu nén. Nguồn: `vb_com.gif`.](hinh/package/vb_com.png)
![Hình 8.74. V (2): mẫu gốc A (200-205-200). Nguồn: `vb_base1.gif`.](hinh/package/vb_base1.png)
![Hình 8.75. V (2): mẫu gốc B. Nguồn: `vb_base2.gif`.](hinh/package/vb_base2.png)
![Hình 8.76. V (2): mẫu gốc C. Nguồn: `vb_base3.gif`.](hinh/package/vb_base3.png)
![Hình 8.77. V (2): mẫu gốc D. Nguồn: `vb_base4.gif`.](hinh/package/vb_base4.png)
![Hình 8.78. V (2): mẫu gốc E. Nguồn: `vb_base5.gif`.](hinh/package/vb_base5.png)
![Hình 8.79. V (2): mẫu bung. Nguồn: `vb_dev.jpg`.](hinh/package/vb_dev.jpg)
![Hình 8.80. V (3): mẫu nén. Nguồn: `vc_com.gif`.](hinh/package/vc_com.png)
![Hình 8.81. V (3): mẫu gốc A. Nguồn: `vc_base1.gif`.](hinh/package/vc_base1.png)
![Hình 8.82. V (3): mẫu gốc B. Nguồn: `vc_base2.gif`.](hinh/package/vc_base2.png)
![Hình 8.83. V (3): mẫu gốc C. Nguồn: `vc_base3.gif`.](hinh/package/vc_base3.png)
![Hình 8.84. V (3): mẫu gốc D. Nguồn: `vc_base4.gif`.](hinh/package/vc_base4.png)
![Hình 8.85. V (3): mẫu gốc E (khe dưới 2 inch). Nguồn: `vc_base5.gif`.](hinh/package/vc_base5.png)
![Hình 8.86. V (3): mẫu gốc F (khe trên 2 inch). Nguồn: `vc_base6.gif`.](hinh/package/vc_base6.png)
![Hình 8.87. V (3): mẫu bung. Nguồn: `vc_dev.jpg`.](hinh/package/vc_dev.jpg)

### 6-9. Cổ tròn (Round Neck)

Dãy màu đã lưu: A **200**; B **200-201-200**; C **200-199-200**.

![Hình 8.88. Mẫu nén. Nguồn: `r_com.gif`.](hinh/package/r_com.png)
![Hình 8.89. Mẫu gốc A. Nguồn: `r_base1.gif`.](hinh/package/r_base1.png)
![Hình 8.90. Mẫu gốc B. Nguồn: `r_base2.gif`.](hinh/package/r_base2.png)
![Hình 8.91. Mẫu gốc C. Nguồn: `r_base3.gif`.](hinh/package/r_base3.png)
![Hình 8.92. Mẫu bung. Nguồn: `r_dev.jpg`.](hinh/package/r_dev.jpg)

### 6-10 đến 6-13. Màu thường trong màu đăng ký (Normal Color within Package Color)

Vẽ mã mũi thường (cáp, chuyển mũi...) lên màu đăng ký của mẫu nén. Cùng bộ mẫu gốc A–E cho cổ V (dãy 200, 200-203-200 hoặc 200-205-200, v.v.):

| Bài | Cách | Hiệu lực |
|---|---|---|
| (1) R4 = 6,6,7,7 | vẽ mã thường lên màu đăng ký, không cần chỉ định hàng | mã thường bung vào hàng đầu của mẫu gốc |
| (2) R4 = 6,7,7,6 | vẽ **11 và 12 trên thanh R3** của mẫu gốc: mã thường của hàng nén thứ nhất rơi vào hàng đánh 11, hàng nén thứ hai vào hàng đánh 12 | không có R3 thì mã thường rơi sai hàng |
| (3) R4 = 6,7,7,6 | vẽ **10 trên R3** để không bung mã thường lên hàng knit cancel và các hàng không cần | không có thì mã thường rơi vào hàng knit cancel |
| (4) | mã thường vẽ **ở biên** hai màu trên mẫu nén: **Compose Development** (mẫu không có mã thường + mẫu có mã thường) | không Compose thì bung sai hàng |

[Đã kiểm chứng] help `noa/nob/noc/no4.htm`

![Hình 8.93. (1) mẫu nén. Nguồn: `noa_com.gif`.](hinh/package/noa_com.png)
![Hình 8.94. (1) mẫu bung. Nguồn: `noa_dev.jpg`.](hinh/package/noa_dev.jpg)
![Hình 8.95. (1) mẫu gốc A. Nguồn: `noa_base1.gif`.](hinh/package/noa_base1.png)
![Hình 8.96. (1) mẫu gốc B. Nguồn: `noa_base2.gif`.](hinh/package/noa_base2.png)
![Hình 8.97. (1) mẫu gốc C. Nguồn: `noa_base3.gif`.](hinh/package/noa_base3.png)
![Hình 8.98. (1) mẫu gốc D. Nguồn: `noa_base4.gif`.](hinh/package/noa_base4.png)
![Hình 8.99. (1) mẫu gốc E. Nguồn: `noa_base5.gif`.](hinh/package/noa_base5.png)
![Hình 8.100. (2) mẫu nén. Nguồn: `no2b_com.gif`.](hinh/package/no2b_com.png)
![Hình 8.101. (2) mẫu gốc A (R3 = 11, 12). Nguồn: `nob_base1.gif`.](hinh/package/nob_base1.png)
![Hình 8.102. (2) mẫu gốc B. Nguồn: `nob_base2.gif`.](hinh/package/nob_base2.png)
![Hình 8.103. (2) mẫu gốc C. Nguồn: `nob_base3.gif`.](hinh/package/nob_base3.png)
![Hình 8.104. (2) mẫu gốc D. Nguồn: `nob_base4.gif`.](hinh/package/nob_base4.png)
![Hình 8.105. (2) mẫu gốc E. Nguồn: `nob_base5.gif`.](hinh/package/nob_base5.png)
![Hình 8.106. (2) mẫu bung đúng. Nguồn: `nob_dev.jpg`.](hinh/package/nob_dev.jpg)
![Hình 8.107. (2) mẫu bung SAI khi thiếu 11, 12 trên R3. Nguồn: `nob2_dev.jpg`.](hinh/package/nob2_dev.jpg)
![Hình 8.108. (3) mẫu nén. Nguồn: `noc_com.gif`.](hinh/package/noc_com.png)
![Hình 8.109. (3) mẫu gốc A (R3 = 10). Nguồn: `noc_base1.gif`.](hinh/package/noc_base1.png)
![Hình 8.110. (3) mẫu gốc B. Nguồn: `noc_base2.gif`.](hinh/package/noc_base2.png)
![Hình 8.111. (3) mẫu gốc C. Nguồn: `noc_base3.gif`.](hinh/package/noc_base3.png)
![Hình 8.112. (3) mẫu gốc D. Nguồn: `noc_base4.gif`.](hinh/package/noc_base4.png)
![Hình 8.113. (3) mẫu gốc E. Nguồn: `noc_base5.gif`.](hinh/package/noc_base5.png)
![Hình 8.114. (3) mẫu bung đúng. Nguồn: `noc_dev.jpg`.](hinh/package/noc_dev.jpg)
![Hình 8.115. (3) mẫu bung SAI khi thiếu 10 trên R3. Nguồn: `noc2_dev.jpg`.](hinh/package/noc2_dev.jpg)
![Hình 8.116. (4) mẫu nén có mã thường ở biên. Nguồn: `compose_com1b.gif`.](hinh/package/compose_com1b.png)
![Hình 8.117. (4) mẫu nén chỉ màu đăng ký (không mã thường). Nguồn: `compose_com1a.gif`.](hinh/package/compose_com1a.png)
![Hình 8.118. (4) mẫu gốc A. Nguồn: `compose_base1.gif`.](hinh/package/compose_base1.png)
![Hình 8.119. (4) mẫu gốc B. Nguồn: `compose_base2.gif`.](hinh/package/compose_base2.png)
![Hình 8.120. (4) mẫu gốc C. Nguồn: `compose_base3.gif`.](hinh/package/compose_base3.png)
![Hình 8.121. (4) mẫu gốc D. Nguồn: `compose_base4.gif`.](hinh/package/compose_base4.png)
![Hình 8.122. (4) mẫu gốc E. Nguồn: `compose_base5.gif`.](hinh/package/compose_base5.png)
![Hình 8.123. (4) mẫu bung Compose. Nguồn: `compose_dev.jpg`.](hinh/package/compose_dev.jpg)
![Hình 8.124. (4) mẫu bung SAI khi không Compose. Nguồn: `compose_dev2.jpg`.](hinh/package/compose_dev2.jpg)

### 6-14. Ví dụ vẽ mẫu shaping

Help chỉ có ảnh ví dụ ba kiểu: single jersey shaping, half cardigan shaping, 2x2 shaping (mở bằng nút trong trang help; ảnh nằm ở dạng bật lên, chưa trích).

**Ý nghĩa cho KnitAI (toàn file):** đây là thuật toán giảm/tăng mũi nguyên chiếc của KnitPaint; các **dãy màu** là một dạng "lịch giảm" nén. Với module tính dáng và nhảy size (trước v1.5): mỗi bước giảm = một mẫu gốc; dãy màu cho biết thứ tự (200 nền, 201 giảm trái, 203/205 bước giảm khác, 198/199 khe hở). Luật cần: khe hở giữa hai nửa cổ V phân loại theo ngưỡng 2 inch (≈ 5 cm).
