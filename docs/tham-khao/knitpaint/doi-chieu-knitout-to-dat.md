# Đối chiếu knitout_to_dat_python với bản nháp .dat và tài liệu bảng mã KnitPaint

> **TÀI LIỆU LỊCH SỬ (ghi chú 09/12/2026):** bản đọc mã ngày 03/12. Sau đó (07/12) đã tự kiểm 12 file `.DAT` 12G thật của xưởng (`pm.zip`) và đọc Help KnitPaint; kết quả và nguồn chính ở `docs/ky-thuat/02-bang-ma-va-option-line.md` và `docs/ky-thuat/03-dinh-dang-file.md`. Nhánh `claude/dat-writer-draft` không merge (David 07/12); sau G0 nếu làm `.DAT` sẽ viết mới trên `main`.

Ngày: 03/12/2026. Trạng thái: **đối chiếu bằng cách đọc mã nguồn, chưa chạy thư viện và chưa có file .dat thật của xưởng**. Mọi mục dưới đây là "theo nguồn", không phải đặc tả chính thức của Shima Seiki.

## 1. Nguồn và license

- Kho: <https://github.com/mhofmann-Khoury/knitout_to_dat_python>, bản đọc: commit `ed58aef` (gói 0.0.4). Là bản Python của trình biên dịch knitout-to-dat (CMU Textiles Lab) do Megan Hofmann, Northeastern University Khoury ACT lab.
- **License: MIT**, `Copyright (c) 2025 Megan Hofmann, Northeastern University Khoury ACT lab` (đã đọc file `LICENSE` trong kho, khớp với tài liệu tổng hợp).
- Điều kiện MIT: giữ nguyên dòng bản quyền và nội dung license trong mọi bản sao hoặc phần đáng kể của mã/dữ liệu.
- **PR này không sao chép mã hay dữ liệu từ kho đó vào mã chạy của app.** Chỉ đưa vào các sự thật đã đọc (vị trí cột, giá trị mã) dưới dạng tài liệu đối chiếu. Khi sau này kế thừa thật (nhất là bảng palette 768 byte, bảng giá trị Option Line), phải thêm `third_party/knitout_to_dat_python/LICENSE` và ghi nguồn ở đầu file dùng nó.
- Nhánh `claude/dat-writer-draft` đã chép bảng mã và giá trị từ cùng nguồn (qua trang tài liệu của thư viện): khi nào merge nhánh đó thì cũng phải thêm ghi nguồn và license như trên. **Chưa merge** khi chưa kiểm với file .dat thật.

## 2. Cấu trúc file .dat theo mã nguồn (`knitout_to_dat_converter.py`)

| Phần | Theo knitout_to_dat_python | Bản nháp của mình (`engine/dat_format.py`) | Khớp? |
| :-- | :-- | :-- | :-- |
| Header 0x200 byte, little-endian | x_min=0, y_min=0, x_max=rộng−1, y_max=cao−1 (uint16 ở 0x00, 0x02, 0x04, 0x06); số 1000 ở 0x08 và 0x10; còn lại 0 | Giống hệt | Khớp |
| Palette 0x400 byte | **768 byte palette cố định** (cùng một bảng cho mọi file) rồi đệm 0 đến 1024 byte | Palette mặc định là 768 byte **0**; chỉ giữ nguyên khi đọc rồi ghi lại | **Lệch** |
| Dữ liệu từ 0x600 | Từng hàng: cặp byte [mã màu, độ dài], run ≤ 255, run không vắt qua hàng, không có trailer | Giống hệt | Khớp |
| Thứ tự hàng | Hàng đầu file là **hàng thấp nhất** của bản vẽ (3 hàng khởi động trước, rồi các lượt dệt, rồi 3 hàng kết, rồi hàng khai báo bề rộng ở trên cùng); bộ đọc ngược lại tìm hàng bề rộng từ cuối file | Ghi "chưa biết" | **Bổ sung được** (suy ra từ mã, chưa kiểm KnitPaint thật) |
| Bố cục một hàng | Lề ngoài 10 + 20 cột Option Line trái (mỗi cột 2 pixel) + đệm 4 + dấu dừng (13) + các khe kim + dấu dừng (13) + đệm 4 + 20 cột Option Line phải + lề 10 | Chưa có (chỉ có container) | **Thiếu** |
| Cấu trúc bản vẽ | Đệm 5 hàng đáy, 3 hàng khởi động (miss phải trước, dệt trái trước, dệt phải sau), các lượt dệt, 3 hàng kết, 1 hàng trống, **hàng bề rộng (mã 1)**, đệm 6 hàng đỉnh | Chưa có | **Thiếu** |
| Palette: ý nghĩa | Không nói; dữ liệu 768 byte không đọc ra thành bộ ba RGB rõ ràng | Ghi "chưa rõ" | Vẫn chưa biết |

Việc cần sửa ở bản nháp trước khi dùng: (1) ghi palette chuẩn thay vì toàn 0; (2) chốt thứ tự hàng đáy→đỉnh; (3) viết bước dựng raster có Option Line và các hàng khởi động/kết. Đây là việc làm sau, khi có .dat thật để so.

## 3. Option Line: vị trí và giá trị theo mã nguồn

Mỗi cột Option Line rộng 2 pixel: **ô nhãn** (mang số thứ tự cột 1–20) và **ô giá trị** ngay bên cạnh (phía ngoài). Trái được đảo thứ tự nên L1 sát lưới nhất; phải thì R1 sát lưới nhất. Riêng **L1/R1 (hướng chạy xe) ghi giá trị ngay trên ô nhãn** thay vì ô bên cạnh (6 = phải, 7 = trái, 1 = chưa chỉ định).

| Cột | Tên (theo mã nguồn) | Giá trị | Tài liệu bảng mã KnitPaint | Kết luận |
| :-- | :-- | :-- | :-- | :-- |
| L1 | Hướng chạy xe | 6 phải, 7 trái, 1 chưa chỉ định | không nhắc | chỉ có ở mã nguồn |
| L2 | Rack pitch (bước racking) | lượng racking; racking phải thì trừ 1 | "Racking Position" | **cùng cột, khác ngữ nghĩa**; tài liệu cho rằng KnitPaint tự lo racking với mã 91–95 |
| L3 / L4 | Căn racking / hướng racking | L3: 0 chuẩn, 1 all-needle; L4: 10 trái, 11 phải | không nhắc | chỉ có ở mã nguồn |
| L5 / L6 | Tốc độ dệt / tốc độ chuyển mũi | tốc độ + 10 (0 giữ nguyên) | không nhắc | chỉ có ở mã nguồn |
| L7 | Dừng máy | 20 | không nhắc | chỉ có ở mã nguồn |
| **L10** | Lực kéo vải khi dệt | **không có trong mã nguồn** | Knit Takedown (31 mức ở GD-H122S) | chỉ tài liệu, **chưa có nguồn thứ hai** |
| L11 | Lực kéo vải khi chuyển mũi | không có | Transfer Takedown | chỉ tài liệu |
| L12 | Cờ AMiss/split | 10 | không nhắc | chỉ có ở mã nguồn |
| L13 | Kiểu chuyển mũi (mã nguồn) hay chế độ dệt đặc biệt (tài liệu) | 0 không slider, 1 sang slider, 3 từ slider | Special Knit Mode (118/119) | **lệch ngữ nghĩa** |
| L14, L17 | không có | | Đẩy sợi thun, tinh chỉnh racking | chỉ tài liệu |
| R1 | Hướng chạy xe | 6 phải, 7 trái | "R1/R2 Jump Economizer / Repeat" | **lệch**; mã nguồn không có R2 |
| **R3** | Cò dẫn sợi | 1–10; hai cò ghép chữ số (12 = cò 1 và 2; 10X, X0 khi có cò 10); hàng chuyển mũi = 0 | "Yarn Carrier Change", đến 16 cò | **khớp về chức năng**, mã nguồn chỉ mã hóa tới cò 10 |
| R5 | Hủy dệt / chỉ chạy xe | 0, 1, 2 | không nhắc | chỉ có ở mã nguồn |
| **R6** | Stitch number | số độ chặt của hàng | "Stitch Size" 1–44, 0 = giữ | **khớp về chức năng** |
| R7 | Drop sinker | 0 hoặc 11 | không nhắc | chỉ có ở mã nguồn |
| R8 | không có | | Yarn In / Yarn Out | **lệch**: mã nguồn dùng R15 (hook) và R10 (gripper) |
| R9 | Xử lý links | 1 = bỏ qua | không nhắc | chỉ có ở mã nguồn |
| R10 | Gripper | số cò khi đưa vào, 100 + số cò khi rút ra | Gripper & Cutter | khớp chức năng |
| R11 | Presser | **101 = bật**, 0 = tắt | 1 = bật, 0 = tắt | **lệch giá trị** |
| R13 | Áp stitch cho chuyển mũi | có tên cột, chưa dùng trong mã | không nhắc | chỉ có ở mã nguồn |
| R15 | Thao tác hook | 0 không, 10 đưa vào, 20 rút ra, 90 nhả | không nhắc | chỉ có ở mã nguồn |

## 4. Mã mũi: chỗ lệch giữa mã nguồn và tài liệu bảng mã

| Mã | Mã nguồn | Tài liệu KnitPaint | Ghi chú |
| :-- | :-- | :-- | :-- |
| 3, 11, 12, 41, 42, 88 | giống nhau | giống nhau | khớp |
| 16 | miss không chọn kim (kick) | không chọn kim | khớp |
| 1, 2 | **không bao giờ ghi ra**; 1 dùng làm "chưa chỉ định hướng", "bỏ links", và dải bề rộng | dệt trước, dệt sau | mã 1 trong vùng kim và mã 1 trong vùng Option Line là hai việc khác nhau: **ý nghĩa của mã phụ thuộc vùng** |
| 51, 52 | dệt trước, dệt sau (mã dùng thật) | dệt không links | khác tên gọi, cần kiểm |
| 116, 117 | không có | miss trước/sau có links | **lệch** |
| 216, 217 | miss trước/sau cò chạy riêng | không có | **lệch** |
| 13 | **dấu dừng trái/phải** của lượt dệt | điểm cò dẫn sợi tự động | **lệch**, nghi cùng một mã dùng hai nghĩa |
| 20, 30 | chuyển kim trước→sau, sau→trước | không có | chỉ mã nguồn |
| 101, 102 | split trước→sau, sau→trước | không có | chỉ mã nguồn |
| 6, 7, 9, 61, 71, 91–95, 4, 5, 14, 15, 17, 18, 118, 119, 121, 150 | không có | có | chỉ tài liệu; **91–95 và 4/5/14/15 còn nghi vấn** |
| 255 | "không có cò" (ở vùng Option Line), không phải mã mũi | không nhắc | |

## 5. Danh sách kiểm khi có file .dat thật (ưu tiên R3, R6, L10)

1. **R3 (cò dẫn sợi)**: hàng chỉ dùng cò 1 có ghi `1` không; hàng hai cò ghi `12` hay khác; cò 11–16 mã hóa thế nào (mã nguồn chỉ tới 10).
2. **R6 (độ chặt)**: giá trị trong dải 1–44 hay khác; hàng bo và hàng thân khác nhau ra sao; `0` có nghĩa giữ nguyên hàng trước không.
3. **L10 (lực kéo vải)**: có đúng là cột L10 không (mã nguồn không dùng), giá trị 0–31 hay khác.
4. Hàng khai báo bề rộng (mã 1) và hai dấu dừng (mã 13): có thật trong .dat KnitPaint đời cũ của xưởng không.
5. Thứ tự hàng đáy→đỉnh, palette 768 byte (có phải bộ ba RGB hay không), hai số 1000 trong header.
6. Mã 51/52 so với 1/2; 116/117 so với 216/217; 4/5/14/15; 91–95; 13 và 121.
7. R11 presser: 1 hay 101; L2/L3/L4 racking khi dùng mã 91–95.
8. Bảng mã nào nằm trong KnitPaint đời cũ (SDS KnitPaint) của xưởng, khác gì so với bản APEX.

Ghi chú phương pháp: chưa cài và chạy `knitout_to_dat_python` (môi trường không cho cài gói từ kho ngoài), nên kết quả ở trên là đọc mã, chưa phải so byte với file do thư viện sinh ra.
