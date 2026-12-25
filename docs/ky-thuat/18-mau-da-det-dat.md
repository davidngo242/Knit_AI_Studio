# 18. Mẫu đã dệt đạt làm chuẩn để so

Bản 1.0, 25/12/2026. David: phân tích và xử lý bài dệt là phần quan trọng nhất của engine và AI. Nguồn: 12 bản vẽ `.DAT` 12G của xưởng, David xác nhận 22/12 cả 12 đã dệt đạt. Ở đây chỉ có số rút ra. Nhãn tin cậy: xem `README.md`.

> **Ý chính**
> - App so mảnh mới với số chung của 12 mẫu và báo ở mức Tin (luật `baseline`). **Khác chưa phải là lỗi**, không cần ký.
> - Chuẩn này chỉ nói được về 12G. Chưa có mẫu 7G, chưa có mẫu nào dùng mũi bắt sợi, chỉ một mẫu dệt nhiều màu trên một hàng (mặt sau mắt chim).
> - 12 mẫu không thả sợi sau vải một mặt lần nào, mà app xuất hoa văn nhiều màu theo kiểu đó. Phải dệt thử mới biết.

## 1. 12 mẫu giống nhau ở đâu [Đã kiểm chứng] số đo trên file

69 mảnh đã khai triển, chi tiết vẽ lại chỉ đếm một lần. Phân bố từng số: `presets/knitted_baseline.json` (`[giá trị, số lần, số mảnh, số mẫu]`).

| Điều đo | Số chung | Dựa trên |
|---|---|---|
| Sợi thả sau vải một mặt | không có | 12 mẫu |
| Sợi thả giữa hai mặt vải | 1–3 kim | 1 mẫu (mắt chim 4 màu) |
| Mũi bắt sợi | không có | 12 mẫu |
| Sợi trên một hàng | 1–2; có 3 (3 mẫu), 4–5 (1 mẫu) | 12 mẫu |
| Cò (R3) dệt vải | 5 nhiều nhất, 3, 4, 6, 9; cò 8 luôn là sợi thải | 12 mẫu; cò 2 chỉ 1 mẫu |
| Nách | mỗi bên 2 nấc, mỗi nấc 10 hoặc 12 kim, cách 22–26 hàng | thân cả 12 mẫu; một thân có nấc cách 12–16 hàng |
| Từ nách lên vai | đi thẳng, rồi khoảng 41–51 hàng cuối tăng lại 20–36 kim mỗi bên | thân cả 12 mẫu |
| Tay | tăng 1 kim, cách 4–24 hàng, thường 8–12 | 12 mẫu |
| Mũ tay | nấc 4–8 kim, thường 8, cách 16–28 hàng | 12 mẫu |
| Bo gấu 1×1 | thân 61 hàng (có 64, 77), tay 27–29 hoặc 61 hàng | 12 mẫu |
| Khổ rộng nhất | thân 332, tay 256, cổ 488 kim | |

**Đoạn tăng lại ở vai** là điều mới: `03` mục 2.3b ghi thân "đi thẳng tới vai", đo lại thì gần 50 hàng cuối nở ra, phần lớn đúng bằng số kim đã giảm ở nách. Để làm gì thì [Chưa biết]: hỏi thợ trước khi đổi cách app tính dáng.

## 2. Khung hàng gầy, hàng kết và cột máy

Số của 71/74 mảnh đã khai triển (3 mảnh kia không theo khung này). File app tự xuất chưa có phần này, thợ đặt. [Đã kiểm chứng] số trên file; ý nghĩa cột ở `02` mục 4.

| Đoạn, từ dưới lên | R3 | R6 | L6 | L7 | L11 | L12 | R11 |
|---|---|---|---|---|---|---|---|
| Hàng dấu màu 1, 2, 3, 4 và hàng 1/2 | 8, 0 | | | | | | |
| 2 hàng sợi thải, mã 2 cách kim | 8 | 21 | 13 | 13 | 3 | 13 | 4 |
| 1 hàng lên kim | cò nền | 13 | 13 | 13 | 3 | 13 | 4 |
| 2 hàng ống 51, 52 cách kim | cò nền | 14 | 14 | 13 | 3 | 13 | 4 |
| Bo gấu | cò nền | 15 | 14 | 13 | 3 | 13 | 4 |
| Thân vải | cò của sợi | 5 (có 3, 4, 6) | 0 | 13 | 4 | 14 | 1 |
| Hàng kết | cò 7 hoặc cò nền | 24 | 0 | 13 | 7 | 17 | 4 |
| 4 hàng sợi thải (58/74 mảnh) | 8 | 21 | 0 hoặc 13 | 13 | 7 | 17 | 4 |

- Hai cò trong một hàng dệt: hàng vẽ thứ hai có R5 = 2 và chạy cùng chiều hàng vẽ trước (6.303/6.332 hàng).
- R5 = 1 đi với R9 = 1 ở hàng chỉ chuyển mũi.

## 3. App so thế nào

Code: `backend/engine/baseline.py`; gọi trong `dat_check.check_dat`, nên có ở Studio bước Kiểm tra, Áo 3D, Xuất xưởng và khi kiểm `.DAT`. Dựng lại số: trong `backend/`, `python -m engine.baseline THƯ_MỤC_MẪU_ĐẠT`; chỉ đưa vào mẫu 12G đã dệt đạt.

- Cắt hàng thải, hàng lên kim, hàng kết theo Option Line rồi mới đo.
- Điều chỉ gặp vài lần trong một mẫu (đầu sợi, khe xẻ) không tính là thói quen.
- Mảnh sửa từ `.DAT` có sẵn: chỉ báo chỗ mới sinh ra. Mảnh còn mã package (từ 200): không so.
- Loại mảnh lấy theo tên trong app; `.DAT` xưởng thì đọc theo dáng (`piece_kinds`).

## 4. Thử (25/12)

| Phép thử | Kết quả |
|---|---|
| Bỏ một mẫu ra, so nó với 11 mẫu còn lại | 61/69 mảnh không bị báo; 8 mảnh kia đúng là khác (rộng nhất, nhiều màu duy nhất, mã 8/9 duy nhất...) |
| Cài lỗi vào một tay đã dệt đạt | bắt đủ 5/5: mũi bắt sợi, cò lạ, độ chặt lạ, bỏ 10 kim, mũ tay giảm nhanh gấp ba |
| 9 file buổi xưởng 26–27/12 | miếng đo, bo cổ, sửa mũi, mắt chim, ống: không có gì khác. Dải sợi dài: thả tới 12 kim và 1.120 mũi bắt sợi, thang: thả 3 kim, đều chưa mẫu đạt nào có và là điều đang cần thử |
| Áo app tự sinh | báo sợi thả sau vải một mặt, mũi bắt sợi, thân không nở lại ở vai, bo gấu thấp hơn, mũ tay giảm cách 8 hàng (mẫu đạt từ 16) |

Ngưỡng chỉnh trên chính 12 file này nên tỷ lệ 61/69 có phần lạc quan; cần mẫu mới để kiểm.

## 5. Chưa so được

- Cỡ 7G, mũi bắt sợi, hoa văn nhiều màu mặt sau trơn, thang, ống: chưa có mẫu đạt.
- Sợi, độ căng, tốc độ thật, kết quả Auto Process: không có trong `.DAT`.
- Chưa mở KnitPaint để đối chiếu: máy đám mây không có KnitPaint nên không chạy REA cho phần này.

Buổi xưởng 26–27/12 mà dải sợi dài hoặc thang dệt đạt thì đưa vào chuẩn: đó là mẫu đầu tiên có mũi bắt sợi và sợi thả.
