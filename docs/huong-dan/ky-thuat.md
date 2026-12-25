# Tài liệu kỹ thuật cho người mới và kỹ thuật viên

Nguồn của tab "Kỹ thuật" trong popup Hướng dẫn (tab "Cách dùng" lấy từ `su-dung.md`). Sửa file này, app cập nhật khi build. Viết cho người xưởng đọc; bản đầy đủ cho nhà phát triển ở `docs/ky-thuat/` (01 đặc tả kỹ thuật dệt, 02 bảng mã, 03 định dạng file, 04 đặc tả phần mềm).

## Cách đọc {#doc}

Mỗi ý có nhãn cho biết đáng tin tới đâu:

- [[xuong]] Thấy tận mắt trên máy hoặc ảnh máy xưởng, hoặc phép tính đã kiểm.
- [[hang]] Lấy từ tài liệu hãng hoặc nghiên cứu, chưa tự thử ở xưởng. Dùng để tham khảo, kiểm lại trước khi chạy hàng thật.
- [[tam]] Số do dự án tự đặt để chạy thử. Thợ máy xác nhận hoặc sửa được.
- [[nghi]] Chưa rõ hoặc mâu thuẫn. Đừng dựa vào.

## Máy và cỡ kim {#may}

- Dệt ngang: mỗi kim làm việc riêng, một hàng do một sợi chạy qua khi xe dệt quét giường kim. Máy phẳng có hai giường kim đối nhau hình chữ V. [[hang]]
- Xe dệt điều khiển kim dệt (knit), bắt sợi (tuck), chuyển mũi (transfer), bỏ qua (miss). Cò sợi chạy trên ray, vào và ra bằng lệnh Yarn In / Yarn Out. [[hang]]
- Racking là giường sau trượt ngang so với giường trước, dùng cho chuyển mũi và vặn thừng. [[hang]]
- Cỡ kim xưởng dùng: **7G** (sợi to, mảng màu lớn) và **12G** (sợi mảnh, giữ nét chữ nhỏ). Không có 14G. [[xuong]]
- Khe kim = 25,4 / cỡ kim: 7G ≈ 3,63 mm, 12G ≈ 2,12 mm. [[xuong]]

### Máy ở xưởng {#may-xuong}

| Máy | Điều đã biết | Nhãn |
|---|---|---|
| WEI HUAN WSG122SV | Bộ điều khiển Weihuan, 2 hệ thống đầu đan, 8 ray dẫn sợi (trái/phải). Chạy chuỗi `.SEQ` nối nhiều file `.000`. | [[xuong]] |
| JINHAO (Jomda) GD-H122S | Khổ 48 inch, 16 cò sợi, racking tối đa 2 inch (thông số hãng, chưa có bằng chứng cho WSG122SV). | [[hang]] |
| Khổ 48 inch (122 cm) | Số kim giường suy ra: 7G = 336, 12G = 576. Chưa đếm trên máy. | [[tam]] |

- **Vùng kim dùng được:** máy chỉ dệt trong một đoạn kim (ví dụ bảng PAT DEVELOPMENT của Weihuan ghi kim 85 đến 394, tức 310 kim). Khi hồ sơ máy có khai báo vùng kim dùng được, KnitAI kiểm khổ mẫu theo vùng đó; hiện hồ sơ máy chưa khai báo nên KnitAI đang kiểm theo số kim giường (7G = 336, 12G = 576). Vùng 85–394 hiện hiểu là vùng mẫu đang khai báo, chưa hỏi thợ. [[tam]]
- Số kim = khổ (inch) × cỡ kim. Kích thước thật = số mũi / mũi trên cm.

## Kiểu dệt và mặt sau {#kieu-det}

| Kiểu | Ý chính |
|---|---|
| Plain | Mọi mũi trên một giường. Nền của các kiểu khác. |
| Rib (bo) | Hai giường, cột trước và sau xen kẽ, co giãn tốt. Vặn thừng dùng chuyển mũi và racking. |
| Jacquard | 2–4 màu trên một hàng. Màu không dệt ở mặt trước chạy ở mặt sau. |
| Intarsia | Mảng màu rời, mỗi mảng một cò sợi, không có sợi nổi mặt sau. |
| Bag intarsia | Mặt trước nền và họa tiết, mặt sau đặc đảo màu. |

### Kiểu mặt sau (ô "Kiểu mặt sau" trong Studio) {#mat-sau}

Jacquard xử lý mặt sau theo bốn cách và mỗi cách có ngưỡng float riêng:

- **Sợi nổi:** màu không dùng chạy thẳng ở mặt sau. Dùng ngưỡng float chuẩn.
- **Mắt chim (birdseye)** và **thang (ladder):** mặt sau có mũi khóa sợi, ngưỡng khác sợi nổi. Hiện tạm dùng cùng ngưỡng sợi nổi, chờ thợ. [[tam]]
- **Bag đặc:** mặt sau đặc nên không có float để kiểm. KnitAI tắt kiểm float.

Chọn sai kiểu mặt sau thì cảnh báo float sai theo, nên chọn đúng kiểu xưởng sẽ dệt.

## Float {#float}

Float là đoạn sợi chạy ngang mặt sau qua các kim không dùng nó. Quá dài thì vải kém co giãn và dễ vướng. [[hang]]

- Ngưỡng KnitAI đang dùng: 7G khoảng 3–5 mũi, 12G khoảng 5–7 mũi. [[tam]]
- Đổi ra chiều dài: 5 mũi 7G ≈ 18 mm, 7 mũi 12G ≈ 15 mm, tức hai ngưỡng gần cùng một chiều dài sợi. Nếu xưởng đồng ý có thể đặt ngưỡng theo mm. [[tam]]
- Cách sửa: chèn mũi bắt sợi (tuck) giữa đoạn, thêm một mũi cùng màu, hoặc đổi kiểu mặt sau.

### Đừng nhầm với quãng chạy của cò sợi {#carrier}

Sổ tay Hengqiang có quy tắc riêng cho intarsia: cò sợi phải chạy xa giữa hai mảng cùng màu thì dưới 30 giữ nguyên, 30–80 tự chèn edge tuck, trên 80 báo lỗi (đơn vị chưa rõ). Đây là việc khác với float mặt sau. [[hang]] KnitAI chưa kiểm quy tắc này.

## Sợi và mật độ {#soi}

- Cỡ kim quyết định sợi: sợi quá to cho cỡ kim thì kẹt xe dệt, đứt sợi. [[hang]]
- Độ chặt vải do độ dài vòng sợi quyết định. [[hang]]
- Đổi sợi hoặc đổi cỡ kim: kích thước thật nhân theo tỉ lệ kích thước mũi, còn số mũi và số hàng nhân theo tỉ lệ ngược lại. [[xuong]]
- Mật độ thật (mũi và hàng trên 10 cm) của từng sợi và độ co sau giặt: **chưa có số đo miếng thử đã xác nhận** (khảo sát ban đầu 10/12 ghi máy 7G khoảng 3 kim/cm, 12G khoảng 6–7 kim/cm nhưng chưa rõ cột hay hàng, trước hay sau co nên chưa đổi preset). Cần dệt mẫu thử 7G và 12G để đo. [[tam]]
- Khi thu nhỏ ảnh về lưới mũi, KnitAI giữ biên nét, giảm màu và **tắt rải hạt (dithering)** vì hạt 1 pixel buộc đổi sợi liên tục khi dệt.

## File và bảng mã {#file}

- `.dat`: file thiết kế của KnitPaint (đời cũ). `.000`: file chương trình nạp máy, đầu file ghi "SHIMA SEIKI KNICAD". Chuỗi `.SEQ` nối các `.000` của một đơn (thân, tay…). [[xuong]]
- KnitAI xuất BMP và `.dat` (mỗi mảnh một file) để mở trong KnitPaint. KnitPaint xưởng đã mở đúng file `.dat` ghi thử (12/12); file xuất từ app chưa chạy Auto Process và chưa dệt. KnitAI **không tự biên dịch `.000`**. [[tam]]
- BMP xuất ra không nén, 8-bit có bảng màu, 1 pixel = 1 mũi, mã bắt đầu từ 1 (mã 0 là ô trống), 256 màu RGB riêng biệt và không dùng mã từ 100 trở lên. Đã nạp thử thành công vào **SDS-ONE Paint → KnitPaint A-51 (SES122S)** ngày 09/12 (khi Send chọn **Type Intarsia** để giữ nguyên mã); **HQ-PDS và Raynen chưa nạp thử**, và mã màu vẫn có thể bị CAD hiểu thành lệnh mũi nên cần nạp thử một mẫu trước khi chạy hàng. [[tam]]
- Bảng mã mũi KnitPaint 0–255: đã đối chiếu với Help KnitPaint và 12 file `.DAT` 12G thật của xưởng (07/12). Loại máy chọn trong KnitPaint ở xưởng đã xác nhận là **SES122S** (SES 2 cam, Gauge 12, Bed Length 120, bản A-51); vẫn còn thiếu dữ liệu 7G và cặp `.DAT`/`.000` mẫu mới do thợ vẽ nên mã nâng cao và cột tùy chọn chưa thử trên máy. [[tam]]
- Hengqiang tự gán cò sợi theo mã màu khi không chỉ định: 231→1, 233→3, 235→5, 237→7, 241→9, 243→11, 245→13, 247→15; 211→1, 213→3, 215→5. Chỉ đúng nếu bo mạch máy thật là Hengqiang. Bo Weihuan chưa có bảng này. [[hang]]
- Tên file gói: `<7G|12G>-<mã bài>-<tên bài>`, ví dụ `12G-A1-TAYTREN`. [[xuong]]

## Từ thiết kế đến máy {#quy-trinh}

Luồng ở xưởng: bản vẽ KnitPaint → KnitPaint (Auto, Execute, mô phỏng, Knitting Assist) → `.000` từng chi tiết → `.SEQ` ghép chi tiết → nạp máy Weihuan. Phần `.000` và `.SEQ` thấy trên ảnh máy; cổng nạp (USB, mạng, đĩa) chưa có ảnh xác nhận. [[xuong]] Bước đưa BMP 8-bit (mã từ 1) qua SDS-ONE Paint → Send to KnitPaint (Intarsia) → Save `.DAT` đã thử được ngày 09/12; KnitPaint cũng đã mở đúng `.DAT` do KnitAI ghi (12/12); phần chưa thử là xuất tiếp `.000` và dệt trên máy thật. [[tam]]

Những lỗi KnitAI tự kiểm và cách xử lý xem ở mục "Phần mềm kiểm những gì".

Cụm 1–2 mũi lẻ được dọn bằng thanh "Xóa chấm lẻ" ở bước Họa tiết. Kéo sợi quá xa (quãng cò sợi intarsia) và nét chữ mảnh bị đứt do lọc nhiễu: KnitAI chưa kiểm.

Điểm cơ khí cần canh:

- Chiều racking dương (giường sau sang trái hay phải) chưa chốt cho từng máy, cần kiểm khi thử. [[nghi]]
- Mẫu rất dài có thể tràn bộ nhớ điều khiển. Giới hạn của bo Weihuan chưa biết. [[hang]]
- Đảo chiều xe dệt giữa các lượt liên tiếp dùng cùng cò sợi để sợi không bị kéo căng thành float dài. [[hang]]

## Phần mềm kiểm những gì {#kiem}

Một bộ luật dùng chung cho Studio, Áo 3D và Xuất xưởng. Máy chủ dựng đúng file sắp xuất rồi mới kiểm.

- **Đỏ:** phải sửa. **Vàng:** sửa, hoặc ghi tên người chấp nhận và lý do (in lên phiếu; mẫu đổi thì ký lại). **Tin:** để biết.

### Mục Đỏ {#kiem-do}

| Mục | Nghĩa | Cách sửa |
|---|---|---|
| Khổ lưới với máy | Mảnh rộng hơn giường kim | Giảm số kim hoặc đổi cỡ kim |
| Số màu mỗi hàng | Một hàng vượt số màu tối đa của máy | Giảm màu ở hàng đó |
| Mã mũi | Có ô mang mã điều khiển hoặc mã dưới 100 không có trong bảng mã | Đổi sang mã đúng |
| Cò sợi | Màu chưa gán được cò | Xem lại bảng sợi |

### Mục Vàng {#kiem-vang}

| Mục | Nghĩa | Cách sửa |
|---|---|---|
| Sợi dài mặt sau | Màu chạy ngầm quá ngưỡng | Chèn mũi bắt sợi |
| Sợi lộ mặt phải | Sợi màu khác đi trước kim mã 2 trên hàng bo | Bỏ hoa văn nhiều màu ở hàng bo |
| Mũi bắt sợi liền nhau, sai giường | Dễ thủng vải, hoặc đặt nhầm giường (kim mã 1 dùng 11, mã 2 dùng 12) | Đặt lại mũi bắt sợi |
| Cổ cắt mất hình | Hình nằm trong phần bị cắt cổ | Dời hình xuống |
| Giảm kim quá nhanh | Mép giảm tiếp khi chưa đủ 4 hàng | Giãn nhịp giảm |
| Bội số kim của bo | Số kim không chia đúng cho kiểu bo 2×2, 2×1 | Thêm bớt kim |
| Khe trống, kéo cò xa | Một sợi phải đi quãng quá rộng | Thu hẹp khoảng cách giữa các mảng |
| Mã 2xx ngoài bảng | Nghĩa do KnitPaint của xưởng định nghĩa | Thợ kiểm khi chạy Auto Process |
| Mặt sau chưa vẽ, khác bản đã lưu | File .DAT không chứa kiểu mặt sau đang chọn, hoặc lưới tính lại khác bản lưu | Thợ dựng trong KnitPaint, hoặc lưu lại |

Các ngưỡng nhịp giảm kim, bội số bo lấy từ tài liệu hãng và nghiên cứu, chưa dệt thử ở xưởng. [[hang]]

## Gói gửi thợ máy {#goi}

| File | Dùng làm gì |
|---|---|
| `.DAT` | Bản vẽ KnitPaint của một mảnh. Mỗi màu một hàng vẽ, số cò ở cột R3 |
| `.BMP` | Chỉ lớp màu, 1 điểm ảnh = 1 mũi |
| `-mockup.png` | Ảnh gửi khách |
| `-phieu-thong-so.pdf` | Phiếu in, số đọc lại từ file .DAT |
| `-luoi.json` | Lưới và bảng màu để nạp lại |

- Mỗi mảnh một file `.DAT`. Một áo là nhiều mảnh.
- Cò sợi mặc định: màu nền dùng cò 5, rồi tới 4, 3, 2.
- Thợ máy còn phải đặt Option Line, mặt sau (nếu khác sợi nổi) và chạy Auto Process trong KnitPaint. [[tam]]

## Bảng ngưỡng đang dùng {#nguong}

| Đại lượng | Giá trị | Nhãn |
|---|---|---|
| Float tối đa (mặc định) | 7G: 4 mũi, 12G: 6 mũi; chỉnh được trong khoảng 3–5 và 5–7 | [[tam]] |
| Số màu tối đa mỗi hàng | 2–4 (mặc định 3) | [[tam]] |
| Cụm nhiễu nhỏ nhất | hồ sơ máy 1–6 mũi (7G = 3, 12G = 2); thanh "Xóa chấm lẻ" trong Studio chạy 0–8, 0 = tắt | [[tam]] |
| Số màu sau khi giảm | engine 2–8; thanh "Số màu sợi" trong Studio tối đa 4 | [[tam]] |
| Số kim giường 7G / 12G | 336 / 576 | [[tam]] |
| Vùng kim Weihuan | 85–394 (310 kim) trên ảnh máy; cách hiểu chưa hỏi thợ, chưa khai báo trong hồ sơ máy | [[tam]] |
| Quãng cò sợi intarsia (Hengqiang) | dưới 30 / 30–80 / trên 80 | [[hang]] |
| Mật độ mũi và hàng trên cm | số tạm 7G 2,8 × 4,0; 12G 4,7 × 6,7 (khảo sát 10/12 ghi 7G 3 kim/cm, 12G 6–7 kim/cm nhưng chưa rõ cột/hàng và co giãn; chưa đo miếng thử) | [[tam]] |

Các số "tạm" chờ khảo sát xưởng. Khi xưởng xác nhận, người quản trị sửa file `presets/machines.json` trên máy chủ (app chưa có màn sửa hồ sơ máy).
