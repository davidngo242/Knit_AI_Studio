# Bộ bài thử hộp đen trên KnitPaint

Bản 1.1, 09/12/2026 (giờ VN). Bản 1.1 rút nhóm C vì G0 đã có kết quả; loại máy xưởng đã biết (SES122S, Gauge 12, Bed Length 120, SES 2 cam). Chỉ là tài liệu, chưa có code. Nhãn tin cậy: xem `docs/thong-so-may/README.md`.

> **Ý chính**
> - 14 bài nhỏ (1 bài đối chứng + 13 bài), **mỗi bài chỉ đổi đúng một thứ** so với bài đối chứng. David vẽ trên KnitPaint có bản quyền, lưu `.DAT` (và `.000` nếu chạy được Auto Process), gửi lại; Claude so từng cặp file để suy ra quy tắc.
> - Mục đích: biết KnitPaint **ghi gì** vào file khi đổi một mã mũi, một ô Option Line hay một chỉ số BMP. Việc này **bổ sung** Cổng G0, không thay G0 (G0 vẫn là nạp thử vào máy thật ở xưởng).
> - Mặc định không dịch ngược, không gửi bộ cài: chỉ so file do chính David tạo ra từ bản quyền của mình. Ngoại lệ (David 09/12): được dùng REA khi cần đánh giá, xem `tham-khao/rea-dich-nguoc.md`.
> - Kết quả suy ra từ file là [Suy luận] cho tới khi G0 nạp máy xác nhận. Không có bài nào chứng minh được "máy dệt đúng".

## 1. Quy ước chung

| Mục | Quy ước |
|---|---|
| Phần mềm | KnitPaint A-51, máy **SES122S** (Machine Type S, SES 2 cam, Gauge 12, Bed Length 120, Carrier Option Normal), cùng loại máy cho cả bộ trừ T13; chụp màn hình hộp thoại |
| Cài đặt xưởng đang dùng | Draw Option Line: Automatic, RIB 1×1, Left Edge Front Stitch, Waste Draw D.Jersey, **Patt. Dev. Start Ndl No. = 21**; Area 0 Dot, 1024×2048; Package Development Paint Color, OptionLine Normal, L-3 Bar 31 (`thong-so-may/knitpaint-sds-one/`). Giữ nguyên các cài đặt này cho cả bộ và ghi lại nếu đổi |
| Canvas | Mọi bài dùng cùng kích thước **20 cột × 10 hàng** (trừ bài ghi khác); vùng vẽ bắt đầu ở góc trái dưới |
| Nền | Bài đối chứng T00: vẽ đầy **mã 1** (hoặc mã mũi cơ bản của loại máy nếu 1 không phải mũi cơ bản; ghi lại mã đã dùng) |
| Một thay đổi | Mỗi bài mở lại T00, **đổi một ô hoặc một thông số**, lưu thành tên mới. Không sửa gì khác, không bấm Auto Process giữa chừng trừ bài ghi rõ |
| Vị trí ô đổi | Ô ở cột 10, hàng 5 tính từ đáy (nằm giữa vùng vẽ, xa mép) |
| Option Line | Để trống (0), trừ bài T06–T09 |
| Cách lưu | Save As vào thư mục riêng `thu-hop-den/`, tên đúng như bảng (`T00.DAT`, `T01.DAT`, ...), **mỗi bài một lần lưu mới**, không Save đè lên bài cũ |
| Đóng mở lại | Sau khi lưu T00 và T05, đóng KnitPaint, mở lại file, lưu thành `T00-m.DAT` và `T05-m.DAT` để xem mở/lưu lại có làm file đổi không (nhiễu nền) |
| Chụp ảnh | Mỗi bài 1 ảnh màn hình cửa sổ vẽ, thấy rõ ô đổi và thanh trạng thái |

## 2. Các bài

Mỗi bài so với T00, trừ khi ghi khác.

### Nhóm A. Mã mũi (đổi một mã ở ô cột 10 hàng 5)

| Bài | Thay đổi duy nhất | Muốn biết |
|---|---|---|
| T00 | Đối chứng (nền mã 1) | File gốc để so; kích thước file, header, palette ở trạng thái mặc định |
| T01 | Ô đổi sang **mã 2** | Một mã khác đổi đúng 1 pixel/chỉ số hay thêm gì khác vào file |
| T02 | Ô đổi sang **mã 20** | Mã 20 (knit + transfer) được ghi như màu thường, hay có thêm dữ liệu |
| T03 | Ô đổi sang **mã 30** | Khác T02 đúng ở đâu (hướng chuyển 20 vs 30) |
| T04 | Ô đổi sang **mã 80** | Mã 80 ghi thế nào |
| T05 | Ô đổi sang **mã 90** | Khác T04 đúng ở đâu (hướng chuyển 80 vs 90) |

### Nhóm B. Option Line (đổi một ô, cột R3 ở hàng 5)

| Bài | Thay đổi duy nhất | Muốn biết |
|---|---|---|
| T06 | R3 hàng 5 = **5** | Cách ghi R3 trong `.DAT`; "5 đa số" có thật là giá trị phổ biến không |
| T07 | R3 hàng 5 = **8** | Có chặn hay cảnh báo ở 8 không (tài liệu cũ coi 8 là giới hạn) |
| T08 | R3 hàng 5 = **9** | R3 dùng tới 9 được ghi và nhận không; hộp thoại có phàn nàn không |
| T09 | R1 hàng 5 = **6** (chế độ Direction, phải), R3 để 0 | Cách ghi R1 độc lập với R3; có đổi hàng khác không |

Nếu KnitPaint không cho nhập giá trị nào (báo lỗi), **chụp thông báo** thay cho file; đó cũng là kết quả.

### Nhóm C. Nhập BMP (rút gọn 09/12: phần chỉ số, 0 = trống, 24-bit đã có kết quả ở `ket-qua-thu-nap-bmp-2026-12-09.md`)

Đường nhập: BMP 8-bit → SDS-ONE Paint → Send to KnitPaint. Chỉ làm hai bài chưa có kết quả:

| Bài | Thay đổi duy nhất | Muốn biết |
|---|---|---|
| T10 | Một BMP 8-bit (ô đổi có chỉ số 2, các ô còn lại 1), Send với **Type Intarsia** rồi lưu | Intarsia giữ nguyên mã (kỳ vọng theo kết quả 09/12) |
| T11 | Cùng BMP như T10, Send với **Type Jacquard**, lưu | Jacquard cộng 100 vào mã 1–3 (đã thấy ở một file) có đúng mọi ô không, ô nền thế nào |

Bài cặp RGB trùng (đã thấy mã 2 đen thành 0 ở `calibration_8bit_idx1`) chỉ thử lại khi có thời gian: BMP hai ô cùng RGB nhưng khác chỉ số, Send Intarsia.

### Nhóm D. Thông số khác

| Bài | Thay đổi duy nhất | Muốn biết |
|---|---|---|
| T12 | Canvas **21 cột** thay vì 20 (vẫn 10 hàng, vẽ đầy mã 1) | Bề rộng ghi ở đâu trong header/hàng khai báo; có hàng "bề rộng" (mã 1) không |
| T13 | Đổi **loại máy** ở Select Machine sang loại SES khác (hoặc đổi Gauge 12 thành 7), mở lại T00 | Bảng mã/Option Line đổi nghĩa có làm file đổi; có cảnh báo không |

## 3. David gửi gì, Claude làm gì

David gửi: các file `T00…T13.DAT` (+ `T00-m.DAT`, `T05-m.DAT`), ảnh màn hình, và `.000` nếu chạy được Auto Process (làm riêng cho T00 và T05, không bắt buộc). Lưu vào `/mnt/project-files/thong-so-may/knitpaint-thu-hop-den/<ngày>/`, ghi một dòng vào `thong-so-may/README.md` (quy tắc bằng chứng). Không đưa `.DAT` mẫu xưởng vào git.

Claude làm, theo thứ tự:

1. So T00 với T00-m: đo "nhiễu nền" (header, thời gian, thứ tự). Mọi chênh lệch phải vượt mức này mới tính.
2. Giải nén LZSS từng file, so từng cặp (T00 với Txx): chỉ ra byte/pixel/ô khác.
3. Lập bảng: mã đã vẽ → giá trị ghi trong file; ô Option Line → vị trí và giá trị ghi; chỉ số BMP → mã sau nhập.
4. Ghi vào `ky-thuat/02`, `03` kèm nhãn [Suy luận từ N cặp file] và các câu còn mở (x39, N8, thứ tự 2 pixel Option Line trái).

## 4. Ranh giới và rủi ro

- Một bài chỉ chứng minh cho **loại máy và bản KnitPaint đã dùng**; máy khác có thể ghi khác.
- Ghi đúng vào `.DAT` chưa có nghĩa máy dệt đúng; G0 nạp máy vẫn bắt buộc.
- Ở KnitPaint đời cũ, bản vẽ gốc dùng chỉ mục (R3 là tổ hợp cò 1–127); số cò thật nhập ở Auto Process và nằm trong `.QFD`, nên nhóm B chỉ cho biết **chỉ mục**, không cho biết số cò thật.
- Nếu `.DAT` nén LZSS giải không ra, vẫn so được kích thước và thống kê byte nhưng kết luận yếu hơn; báo lại, không đoán.
- Không có gì ở đây cần code mới. (Đóng băng tính năng c18 đã gỡ ngày 15/12/2026; xem [kế hoạch tuần 2](ke-hoach-tuan-2-phan-mem-truoc-xuong.md).)

## 5. Câu hỏi còn mở

1. Loại máy ở Select Machine (x39) đã biết từ ảnh G0: SES122S, Machine Type S, SES 2 cam, Gauge 12, Bed Length 120. Còn chọn loại SES nào cho bài T13.
2. Mã nền T00: mã 1 có là mũi cơ bản của loại máy đó không? Nếu không, David chọn mã cơ bản và ghi vào ghi chú.
3. Có chạy được Auto Process trên máy tính hiện tại để lấy `.000` không?
4. Bộ này làm trước hay song song với G0 tuần 1–2? Đề xuất: làm T00–T09 trước (khoảng 1–2 giờ); T10–T13 dùng BMP trong thư mục G0 trên Drive.
