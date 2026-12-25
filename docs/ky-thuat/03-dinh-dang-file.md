# 03. Định dạng file

Bản 1.2, 15/12/2026 14:30 (giờ VN; bản 1.1 ngày 12/12, 1.0 ngày 07/12/2026): bộ đọc ghi `.DAT` chính thức `backend/engine/dat_io.py` (mục 2.5). Nhãn tin cậy: xem `README.md`. Gom từ spec P2 ("Định dạng file: điều rút ra"), A5, `tham-khao/tai-lieu-ky-thuat-knitai.md` mục 4, `tham-khao/bo-tai-lieu-g0-07-12.md` mục 1, `tham-khao/knitpaint/doi-chieu-knitout-to-dat.md`, báo cáo đọc bộ cài KnitPaint 07/12 và `backend/engine/bmp_export.py`.

> **Ý chính**
> - `.DAT` của xưởng nén LZSS; giải nén ra header 512 byte, bảng màu, ảnh RLE; hàng đầu file là hàng **đáy**.
> - `.PAK` là mẫu package dựng sẵn của Shima, không nén: dùng tham khảo cho tính dáng và bộ ghi `.DAT`, không cần cho G0.
> - KnitAI **không ghi** `.000`, `.SEQ`, `.QFD` và file chạy máy của hãng khác.
> - BMP của KnitAI: 1 pixel = 1 mũi. **Chỉ BMP 8-bit có bảng màu nạp được** vào SDS-ONE Paint → KnitPaint (24-bit không có số màu, không Send được); số màu giữ nguyên, số 0 = ô trống nên phải xuất kiểu idx1 (mục 2.4).
> - Đã giải mã 6 file `.DAT` thật do KnitPaint xưởng lưu (09/12): cấu trúc LZSS + header + RLE khớp từng ô với BMP gốc (mục 2.4).
> - G0 lần 2–3 (12/12): KnitPaint A-51 mở đúng `.DAT` do KnitAI tự ghi; mọi file KnitPaint lưu lại khớp từng ô; bộ nén của KnitPaint là Okumura LZSS.C và `scripts/g0/write_dat.py` nay ghi giống từng byte (mục 2.4a).

## 1. Họ file Shima SDS-ONE KnitPaint

Vai trò theo help (`KnitPaintE.chm/Supplement/extension.htm`, `Standard/Save.htm`, `Standard/Open.htm`). [Đã kiểm chứng]

| Đuôi | Vai trò | KnitAI |
|---|---|---|
| `.DAT` | Bản vẽ gốc (original drawing) | Có thể ghi (sau G0, mục 2) |
| `.PID` | Ảnh thu nhỏ cho danh mục ảnh; cần cùng tên `.DAT` khi mở bằng picture directory. File thật: 66.432 byte, chữ ký `PICTURE DIRECTORY 01.00` (không bọc LZSS) [Đã kiểm chứng] 09/12 | Chưa cần: mở thẳng `.DAT` không cần `.PID` (suy luận) |
| `.FIF` | File info trong thư mục nhóm: 2.048 byte; `uint16` ở `0x0A`/`0x0C` = rộng, cao ảnh (64×32, 110×80, 190×40); chuỗi `DAT`, `PID` ở `0x60`, `0x66`; tên nhóm ở `0x3F8`. [Đã kiểm chứng] 09/12 | Không ghi |
| `.FLS`, `.FLG` | Thông tin loại máy (FLS cho Paint, FLG cho KnitPaint). `.flg` là **XML** `<KnitProject>` (mục 2.4) [Đã kiểm chứng] 09/12 | Chỉ đọc tham khảo Gage, BedSize |
| `folderdt.grp` | Thông tin thư mục nhóm, do Save As New Group tạo (G0 lần 2–3). Mới đọc được một phần [Đã kiểm chứng] 12/12 | Không ghi |
| `.QFD` | Auto Process Parameters + cài đặt automatic software | Không ghi (hoãn, David 07/12) |
| `.QUS` | Giá trị lần trước của cài đặt automatic software | |
| `.AKD` | Vị trí điều khiển (với FIRST, SWG-X, New SWG-V, New SES-S WG thì nằm trong `.000`) | |
| `.000` | Dữ liệu dệt (kết quả Auto Process), header "SHIMA SEIKI KNICAD" | **Không ghi** ở mọi giai đoạn trước khi có thỏa thuận/kiểm định của hãng |
| `.101`, `.201`, `.666`, `.999` | Pattern, control, yarn adjustment, adjustment data | Không ghi |
| `.SEQ` | Schedule: ghép nhiều `.000` | Không ghi (hoãn bộ sinh `.SEQ`) |
| `.PAK`, `.PDL` | Package base pattern, danh sách thư mục package | Chỉ đọc tham khảo (mục 3) |
| `.COT`, `.PLT` | Bảng màu, palette đã sắp | Table 1: file 02 mục 3 |

"Save As New Group" lưu cùng tên trong một thư mục: `abc.DAT`, `abc.fls`, `abc.FIF`, `abc.PID` (và `abc.FLG`); lưu lại thì thêm nhánh 001, 002. Trên KnitPaint xưởng (G0 lần 2–3, 12/12) mỗi thư mục nhóm có 5 file: `.DAT`, `.FIF`, `.PID`, `folderdt.grp` và một file XML `<KnitProject>` (lần 2 là `.flg`, lần 3 là `.fls`). [Đã kiểm chứng] Help **không** mô tả cấu trúc nhị phân của file nào: bố cục dưới đây là tự đọc file.

## 2. `.DAT`

### 2.1 Lớp bọc ngoài (file thật của xưởng) [Đã kiểm chứng] tự kiểm `pm.zip` 07/12
- Chữ ký ASCII `SDS LZSS COMPRESS Ver 1.00` ở đầu (đệm 0 tới `0x3F`); kích thước giải nén `uint32` ở `0x40`; luồng LZSS từ `0x44`.
- LZSS kiểu Okumura chuẩn [Đã kiểm chứng] 09/12 trên 6 file: vòng đệm 4096 byte khởi tạo **0**, con trỏ ghi bắt đầu 4078; byte cờ đọc từ bit thấp, bit 1 = literal 1 byte, bit 0 = cặp 2 byte `a,b` với vị trí `a | ((b & 0xF0) << 4)`, độ dài `(b & 0x0F) + 3`. Cả 6 file giải ra đúng kích thước khai báo.
- knitout_to_dat_python ghi `.DAT` không bọc LZSS và vẫn được báo là mở được trong KnitPaint [Nguồn ngoài]. KnitPaint xưởng tự lưu kiểu này khi tắt Compress: phần thân giải nén để nguyên, không có chữ ký `SDS` (G0 lần 3, 12/12). [Đã kiểm chứng]
- Bộ nén của KnitPaint A-51 là bản Okumura LZSS.C (cây tìm kiếm nhị phân) với vòng đệm khởi tạo 0: nén lại phần thân của 12 file KnitPaint lưu ở G0 lần 2–3 bằng thuật toán này ra luồng giống từng byte. `scripts/g0/write_dat.py` dùng đúng thuật toán này, có test `backend/tests/test_g0_write_dat.py`. [Đã kiểm chứng] 12/12

### 2.2 Sau giải nén
| Vùng | Nội dung | Nguồn |
|---|---|---|
| `0x000`–`0x1FF` | Header: `uint16 LE` x_min, y_min, x_max, y_max ở `0x00`–`0x06`; số 1000 ở `0x08` và `0x10`; còn lại 0. File `pm.zip`: x_max 4095, y_max 8191 (khung lớn). File KnitPaint lưu từ BMP (G0 09/12): khung vừa ảnh, x_max = rộng − 1, y_max = cao − 1 | [Đã kiểm chứng] `pm.zip`, 6 file G0; khớp knitout_to_dat |
| `0x200`–`0x5FF` | Palette 1.024 byte: 3 mặt phẳng × 256 byte + 256 byte 0 | [Đã kiểm chứng] `pm.zip`. Ba mặt phẳng R, G, B; màu của mã `c` nằm ở ô **`c XOR 1`** (hai ô liền nhau bị đảo; mã pixel không đảo). Khớp 25/26 mã trong 6 file G0 (09/12) và suy ra từ `pm.zip` (mã 0–7 đúng đen, đỏ, lục, vàng, lam, tím, lơ, trắng). Ngoại lệ: mã 0 của `jacquard_7g_8bit` có RGB đen thay vì navy của BMP. `.PAK` cho thấy dạng R[256] G[256] B[256] (mục 3) |
| từ `0x600` | Ảnh RLE: cặp `[mã màu, số lần lặp]`, run ≤ 255, không vắt qua hàng, không trailer. Kích thước giải nén = `0x600` + dữ liệu RLE | [Đã kiểm chứng] `pm.zip`; 6 file G0 giải ra đúng rộng × cao hàng, không dư byte |

### 2.3 Bố cục bản vẽ
- Hàng đầu file là **hàng thấp nhất** (đáy → đỉnh). [Đã kiểm chứng] `pm.zip`
- Một hàng (theo knitout_to_dat): lề 10 + 20 cột Option Line trái (mỗi cột 2 pixel) + đệm 4 + dấu 13 + vùng kim + dấu 13 + đệm 4 + 20 cột Option Line phải + lề 10. File xưởng: L20..L1 ở `xL+0..39`, R1..R20 ở `xR2-2..xR2+37`; mỗi cặp `[nhãn, giá trị]` ghi trái sang phải ở cả hai bên.
- **Thứ tự 2 pixel ở Option Line trái (đã xác nhận 11/12/2026 trên `MAU 1.DAT`, hàng y=500):** file `.DAT` thật của xưởng dùng **[nhãn, giá trị]** (trái sang phải) ở cả hai bên, khớp kết quả kiểm `pm.zip` ở trên. [Đã kiểm chứng] (Lưu ý: mã nguồn `knitout_to_dat_python` ghi ở `tham-khao/knitpaint/doi-chieu-knitout-to-dat.md` mục 3 đặt ô giá trị ở phía ngoài ô nhãn, tức bên trái `[giá trị, nhãn]`; file `.PAK` cũng để bên trái `[nền, giá trị, nền, số thanh]` ở mục 3 — khác với `.DAT` thật của xưởng.)
![Hình 3.1. Bố cục một hàng `.DAT` (sơ đồ theo knitout_to_dat_python, vùng kim vẽ thu ngắn; trên `.DAT` thật của xưởng mỗi cột Option Line là `[nhãn, giá trị]` ở cả hai bên).](hinh/dat-mot-hang.svg)

- Chiều dọc (knitout_to_dat): đệm 5 hàng đáy, 3 hàng khởi động, các lượt dệt, 3 hàng kết, 1 hàng trống, hàng khai báo bề rộng (mã 1), đệm 6 hàng đỉnh. Trong `pm.zip` hàng bề rộng chỉ có ở 81/142 mảnh. [Đã kiểm chứng] số mảnh
- Giá trị Option Line mặc định của xưởng: file 02 mục 4.

### 2.3a Mảnh nào là thân, tay, cổ (22/12/2026)
Code: `backend/engine/piece_kinds.py`, lệnh `python -m engine.piece_kinds FILE_HOẶC_THƯ_MỤC [-o OUT]`, ra ảnh tổng đánh số và báo cáo JSON. Số mảnh trùng số của `dat_text --list`. `.DAT` không ghi tên mảnh, nên nhãn là suy từ dáng và mã mũi, kèm mức chắc / khá / đoán. Thợ chưa chấm nhãn nào.

Đọc 12 `.DAT` 12G của `pm.zip` (107 khung) [Đã kiểm chứng] bằng mắt trên ảnh, trừ chỗ ghi khác:
- **Một khung có thể chứa hai chi tiết:** thân trước và thân sau thường dệt nối nhau trong một khung, ngăn nhau bằng bo gân mới. Đa số thân sau ở dưới (dệt trước); `MAU 9` ngược lại. Thân trước nhận ra nhờ dấu mở cổ ở giữa [Suy luận].
- **Một chi tiết thường được vẽ nhiều lần:** bản còn mã package (2xx) và bản đã khai triển, cùng số kim, số ô mũi gần bằng nhau.

| Nhãn | Dấu hiệu | Căn cứ |
|---|---|---|
| Thân | cao từ 300 hàng, thu vào ở nách rồi loe lại ở hàng cuối | dáng; giống `M1-TH.000` |
| Tay | có bo, đỉnh thu nhỏ dần từng nấc | dáng; giống `M1-TAY.000` |
| Cổ, dệt ống | mã 51/52 từ 15%, rộng hơn 200 kim | giống `M1-CO.000` |
| Cổ, chữ V | đáy liền, trên tách hai cánh | `MAU 1` mảnh 4, 6, 9 giống `T1-CO.000` |
| Cổ, bo gân | dải 1/2 ngang từ 200 kim | giống các file `-N` (`26AT01`, `AT04`); có thể nhầm với bo nách (`AT05-T`) |
| Nẹp/trụ | dệt ống dưới 200 kim, hoặc dải mã 3 thấp | `M1-TRU.000` rộng 160 kim như `MAU 3` mảnh 8; `T1-NEP.000` rộng 302 kim như `MAU 1` mảnh 12–15 |
| Phụ | còn lại | chưa biết |

Ngưỡng chỉnh trên chính 12 file này, chưa thử trên file khác.

### 2.3b Xưởng tạo dáng mảnh 12G thế nào (22/12/2026)
Đo hình ngoài các khung thân và tay trong 12 `.DAT` 12G của `pm.zip`; David xác nhận 22/12 cả 12 mẫu đã dệt đạt. [Đã kiểm chứng] số đo trên file; ý nghĩa may ráp là [Suy luận], chưa hỏi thợ.

| Chỗ | Số đo trên file | Cách `engine/shaping.py` dùng (`style="block"`) |
|---|---|---|
| Nách | 2 nấc, mỗi nấc 10–12 kim một bên, cách nhau khoảng 24–28 hàng, rồi đi thẳng; gần 50 hàng cuối tăng lại 20–36 kim mỗi bên (đo lại 25/12, `18` mục 1, chưa rõ để làm gì) | 2 nấc chia đều số kim cần bỏ, cách 26 hàng |
| Vai | ngang, rộng khoảng 0,83–0,855 khổ ngực | ngang, theo số đo rộng vai |
| Cổ | không tạo dáng, chỉ có dấu mở cổ; cổ cắt khi may | dệt liền tới vai, đường cổ chỉ vẽ làm mốc |
| Tay | khổ bắp tay bằng 0,68–0,79 khổ thân; tăng 1 kim mỗi bên sau 8–10 hàng | khổ mảnh = 2 × số đo bắp tay phẳng; lịch tăng tính từ số đo |
| Mũ tay | 4–5 nấc, mỗi nấc 8 kim một bên, cách nhau khoảng 22–24 hàng; đỉnh rộng 0,62–0,79 khổ tay | nấc 8 kim, khoảng cách theo cao mũ tay; đỉnh mặc định 0,64 |

- Tay `.DAT` rộng gần gấp đôi số đo bắp tay phẳng vì mảnh tay khép ống. Bản tính trước 22/12 lấy nửa vòng nên ra tay hẹp một nửa; đã sửa.
- Chưa có dữ liệu thật 7G: 7G vẫn dùng kiểu giảm dần từng kim, số tạm.

### 2.4 Giải mã 6 file `.DAT` do KnitPaint xưởng lưu (G0, 09/12/2026) [Đã kiểm chứng]
Nguồn: BMP 8-bit của `samples/bmp/` → SDS-ONE Paint A-51 → Send to KnitPaint → Save, máy SES122S. File thật giữ ở thư mục chia sẻ `thong-so-may/g0/thu-nap-bmp-2026-12-09/my-samples/`; ghi chú quan sát và ảnh: `g0/ket-qua-thu-nap-bmp-2026-12-09.md`.

| Mẫu | Khung `.DAT` | Số ô khác BMP gốc | Ghi chú |
|---|---|---|---|
| calibration_8bit | 64×32 | 0 | Khớp từng ô |
| calibration_8bit_idx1 | 64×32 | 332 | Mã 2 (đen) thành **0**: bảng màu BMP có hai ô cùng RGB đen (mã 0 và 2) nên Paint gộp về mã thấp. Đã xác nhận ở G0 lần 2: BMP sinh lại với mọi mục bảng màu khác RGB thì 6 mã 1–6 giữ nguyên (mục 2.4a). Mã 1, 3–6 giữ nguyên |
| jacquard_7g_8bit | 110×80 | 1.800 | Lưu bằng Type **Jacquard**, Jacquard Type **Miss** (ảnh 09): mã 1, 2, 3 thành **101, 102, 103**, mã 0 giữ 0; bảng màu `.DAT` là bảng 256 màu mặc định. Đây là **màu đặc biệt** của KnitPaint (101… cần Dev. rồi mới thành mã mũi, file 12), không phải mã mũi; Type Intarsia thì giữ nguyên mã |
| jacquard_7g_8bit_idx1 | 110×80 | 0 | Khớp từng ô |
| polo_collar_12g_8bit | 190×40 | 0 | Khớp từng ô (mã 0 = trắng là ô trống trong KnitPaint) |
| polo_collar_12g_8bit_idx1 | 190×40 | 0 | Khớp từng ô |

- **Không có cột Option Line, lề, hàng khởi động/kết**: Send to KnitPaint giữ nguyên lưới ảnh (rộng × cao như BMP). Khác với `.DAT` dựng bằng knitout_to_dat/`pm.zip` (khung lớn có Option Line, mục 2.3); KnitPaint mở cả hai kiểu.
- Hàng đầu RLE là hàng đáy ảnh (khớp BMP bottom-up), mã màu trong ảnh = chỉ số bảng màu BMP, không tra lại RGB.
- **Hệ quả cho bộ xuất BMP:** (1) chỉ xuất 8-bit; (2) bắt đầu mã từ 1 (idx1), không dùng 0 cho mũi dệt; (3) **mỗi mã phải có RGB riêng** trong bảng màu, kể cả ô không dùng, vì RGB trùng bị Paint gộp mã; (4) bảng màu BMP không cần theo thứ tự mã KnitPaint.
- Bảng màu trong `.DAT` do Send to KnitPaint ghi chỉ có các mã dùng, màu lấy từ bảng màu BMP, đặt ở ô `mã XOR 1` (mục 2.2). Mã 0 giữ đen/trống, không mang màu BMP. Thứ tự lạ ở các lần xem trước chỉ là do đảo XOR 1. [Đã kiểm chứng] 26 mã/6 file
- `.flg` (XML `KnitProject`): `Machine` 24, `Gage` (12 hoặc 7 theo lúc chọn), `BedSize` 120, `BedType` 1, `NumCams` 2, `MaxCarrier` 8, `CarrierOption` 223, `Name` SES122S, `QusName` `C:\Autodata\SESFIX.qus`, `PatternType` 5, `KnitTop` 1, `KnitLast` 2. `Gage` đổi theo máy chọn trong Select Machine, không theo BMP.
- **Đối chiếu tài liệu help (10/12, files 06, 09, 12):** khớp: Auto Process thêm dữ liệu cố định đầu/cuối nên `.DAT` từ BMP không có; mã > 100 là mã điều khiển hoặc màu đặc biệt, không phải mã mũi (file 09, 12); kiểu `Dat 7Bpp` của Paint hợp với giới hạn 128 màu mẫu gốc. Chưa kiểm chứng: Option Line trong `.DAT` do KnitPaint tự lưu (file này không có cột nào).
- Việc còn lại: thử Auto Process từ `.DAT` ra `.000` với mã 1–5. (Đọc `.DAT` tự ghi bằng KnitPaint đã thử ở G0 lần 3, mục 2.4a.)

### 2.4a G0 lần 2 và lần 3 (12/12/2026) [Đã kiểm chứng]
Máy: KnitPaint A-51 (About: Sep 29 2006), M/C SES122S. File gốc và file KnitPaint lưu lại (`G0.2.zip`, `G0.3.zip`) giữ ở thư mục chung của dự án, không commit; 5 file nhỏ trong đó làm mẫu test ở `backend/tests/fixtures/knitpaint_dat/`. Ghi chép từng file: Phiếu thử G0 lần 2 và lần 3 trên Drive.

**Lần 2: BMP idx1 sinh lại (mọi mục bảng màu khác RGB).** 8 file `.DAT` KnitPaint lưu đều khớp từng ô với BMP gốc.
- Type **Intarsia** giữ nguyên mã: calibration 1–6, jacquard_7g 1–4, polo_collar_12g 1–3. Không còn gộp mã như 09/12, vì mã 0 nay mang màu (0,0,1), khác màu đen của mã 2.
- Type **Jacquard**: KnitPaint hỏi "Change to Jacquard Color(101-106)?", chọn Yes thì **mọi mã cộng 100** (101–106), màu đi theo mã mới. Bản Jacquard và bản Intarsia của cùng file nằm ở hai thư mục riêng, không ghi đè nhau. Kết luận: gửi bằng Intarsia.
- Bảng màu `.DAT` bản Intarsia chép đủ 256 màu của BMP (khác 09/12, khi chỉ có các mã dùng).
- File kiểu cũ (`_8bit`, mã từ 0): nền mã 0 thành ô trống, như 09/12.
- `.flg`: SES122S, BedSize 120, `Gage` 7 cho mẫu jacquard_7g, 12 cho các mẫu còn lại, khớp ghi chép máy thử.

**Lần 3: `.DAT` do `scripts/g0/write_dat.py` ghi.** Cả 3 file (64×32) mở đúng hình, đúng mã (1–5, file 2 là 1–6).
- Hộp Open của KnitPaint chỉ có loại "Image files (*.dat, *.pak)" và "All files (*.*)". Hai kiểu `Dat 8Bpp`, `Dat 7Bpp` là bộ lọc của SDS-ONE Paint (`slogica.dll`, `tham-khao/rea-dich-nguoc.md`), không có ở KnitPaint.
- Khi mở có hộp **Point Selection** (Frame New/Old, chọn New). Tiêu đề cửa sổ có chữ **"(OLD)"** (suy luận: file định dạng cũ; chưa xác nhận).
- Lưu: **Save Old Format File** (Frame All, Compress ON hoặc OFF) và **Save As New Group** (Make folder). Phần thân giải nén của bản ON, bản OFF và bản New Group giống nhau; bản OFF không bọc LZSS (mục 2.1).
- File literal (LZSS không nén) lưu lại có phần thân giống từng byte bản KnitAI ghi. File 1, 2 lưu lại vẫn giữ 334 byte sai ở header và bảng màu do bộ nén cũ của script (ô không ảnh hưởng): KnitPaint không chuẩn hóa lại header hay bảng màu khi lưu. Bộ nén đã sửa ngày 12/12 (PR #139).
- `.PID`: đọc được hết (bảng màu, ảnh thu nhỏ 256×256). `.FIF`, `folderdt.grp`: mới đọc được một phần.

### 2.5 Trạng thái
- **App có ghi được `.DAT` không:** có. KnitPaint xưởng mở đúng cả bản LZSS toàn literal lẫn bản nén thật do script ghi (G0 lần 3, mục 2.4a); bộ nén của script ra giống từng byte KnitPaint. Còn chờ: thử Auto Process ra `.000`. c17 đã chốt 12/12 (David): MVP xuất `.dat`; Option Line mặc định xưởng chưa thử trên KnitPaint.
- Bộ đọc ghi `.DAT` chính thức: `backend/engine/dat_io.py` (P1 tuần 2, 15/12, PR #169), test `backend/tests/test_dat_io.py`. Ghi mới giống từng byte KnitPaint; ghi vào `.DAT` có sẵn chỉ đổi ô trong một vùng (header, bảng màu, lớp bọc và mọi ô ngoài vùng giữ nguyên, chỉ dùng mã đã có trong file gốc); `dat_diff` báo ô đổi theo vùng. `scripts/g0/write_dat.py` nay chỉ là vỏ gọi module. Nhãn “thử nghiệm, chưa dệt kiểm chứng” tới khi buổi xưởng 19–20/12 đạt. Nhánh nháp `claude/dat-writer-draft` vẫn không merge.
- Đọc và xem `.DAT`: `backend/engine/dat2png.py` (P2 tuần 2, 15/12, PR #172), lệnh `python -m engine.dat2png FILE_HOẶC_THƯ_MỤC -o OUT [--scale N] [--no-png]`. PNG 8-bit, giá trị điểm ảnh = mã mũi (không mất mã, `png_codes` đọc lại được), bảng màu = bảng màu trong `.DAT` (mã `c` ở ô `c XOR 1`), hàng trên cùng ở trên như màn KnitPaint. Báo cáo `dat2png_report.csv`/`.json`: khổ, nén, mã mũi (< 100), mã ≥ 100, màu và số ô từng mã; file hỏng ghi lỗi, không dừng. Đọc đạt 22/22 `.DAT` G0; ảnh file hiệu chuẩn khớp ảnh chụp màn KnitPaint G0 lần 2. Còn chạy trên kho `.DAT` cũ đã dệt đạt (để trong `customer/`, không commit).
- Ghi chữ vào `.DAT` có sẵn: `backend/engine/dat_text.py` (P4 tuần 2, 16/12, PR #195), lệnh `python -m engine.dat_text FILE --list` và `python -m engine.dat_text FILE "CHỮ" -o OUT [--piece N] [--x X --y Y] [--ink MÃ] [--stroke-x N] [--stroke-y N] [--spacing N] [--rotate180] [--panel] [--allow-structure-change]`. Tách mảnh bằng nhãn L20..L2 và R2..R20 (ô nhãn L1, R1 của file xưởng mang 6/7), khối nhỏ hơn 30 × 15 là mẫu gốc package nên bỏ qua. Mặc định chỉ ghi cặp mã 1/2; 3, 51, 52 phải bật cho phép; 0, chuyển mũi, 13 và mã ≥ 100 không ghi đè. Thử trên 12 `.DAT` 12G của `pm.zip` (107 mảnh): 56 mảnh ghi được bằng cặp mã 1/2 (đa số trên nền gân), 15 mảnh nền mã 3 phải bật cho phép, 36 mảnh bị từ chối (không đủ chỗ trơn hoặc nền ống 51/52); 127 lần ghi, bộ giải mã độc lập xác nhận 0 ô đổi ngoài vùng chữ. Chưa mở file kết quả trong KnitPaint.
- Kiểm `.DAT` trước khi lên máy: `backend/engine/dat_check.py` (P5 tuần 2, 16/12), lệnh `python -m engine.dat_check FILE_HOẶC_THƯ_MỤC [--source FILE_GỐC] [--gauge 12G] [--json BÁO_CÁO]`, thoát mã 1 khi có lỗi đỏ. Mức của từng luật ở `presets/check_rules.json` (một bộ luật ba mức, 23/12, mục 2.8). **Đỏ:** mảnh rộng hơn số kim giường; mã 100–199 trong vùng kim; quá 4 sợi một hàng; khổ, header, bảng màu, khung mảnh, Option Line hay ô ngoài vùng kim khác file gốc. **Vàng:** số tổ hợp cò R3 vượt MaxCarrier 8; sợi dài mặt sau; sợi lộ mặt phải; một sợi qua khe trống rộng hơn 13 kim; cò kéo từ 30 kim (K11); hai mũi bắt sợi liền nhau; mũi bắt sợi sai giường; mã từ 200 (màu đăng ký package). **Tin:** giá trị R3 lớn hơn 8 (R3 là chỉ mục tổ hợp cò), và mọi mục Vàng có sẵn trong mẫu đã dệt đạt. Không có file gốc thì phần so Option Line ghi rõ là chưa kiểm. Số liệu theo cách đo cũ: Đo 16/12 trên 12 `.DAT` 12G của `pm.zip` (107 mảnh): 0 lỗi đỏ, 13 cảnh báo vàng (11 quãng sợi bỏ qua 7–13 kim ở giữa mảnh, 2 K11 ở MAU 11, dài nhất 47 kim). 15 `.DAT` G0 tìm lại được: 13 file 0 lỗi đỏ; 2 file gửi kiểu Jacquard (mã 101–104, chưa qua Dev.) báo đỏ đúng luật. Thiếu 2 gói G0.2.zip, G0.3.zip nên chưa chạy đủ 22 file. [Đã kiểm chứng] số đo; ngưỡng kim giường, Lmax là số tạm.
- Soi lỗi trước dệt thử (22/12/2026): 12 `.DAT` của `pm.zip` và `MAU 3-KNITAI.DAT` đọc rồi ghi lại giống từng byte; khoảng 5.000 lượt nén ngẫu nhiên đối chiếu với bộ giải mã viết riêng, 0 lỗi. Bộ kiểm thêm: **đỏ** khi hàng có khối Option Line hỏng hoặc thiếu một bên (trước đó hàng này bị bỏ qua mà vẫn báo đạt); **vàng** khi khối hẹp dưới 30 kim không được kiểm; quãng sợi bỏ qua tính cả mũi dệt kèm chuyển/move/tuck (20, 30, 41, 42, 88, 91–95). Ghi chữ từ chối khi không ô nào đổi, cảnh báo khi hàng chữ có nhiều số lặp R1/R2, có R5 = 1 hoặc chữ sát mép mảnh. Trên 12 file: 0 lỗi đỏ mới, 1 cảnh báo vàng mới (MAU 6, khối 17 kim × 510 hàng). [Đã kiểm chứng] số đo. Chưa rõ: mã 80, 90 (chuyển mũi) nằm giữa quãng sợi vẫn ngắt phép đo float; R2 = 102 phủ gần hết nhiều mảnh, nếu là economizer thì chữ lặp theo số lần đặt ở Auto Process Parameter [Chưa biết].
- Mỗi mảnh một file `.DAT` (David 22/12/2026, máy không đọc được file chứa nhiều mảnh): `backend/engine/dat_split.py`, lệnh `python -m engine.dat_split FILE -o THƯ_MỤC_MỚI [--piece N]`, API `POST /api/dat/split`, nút ở Xuất xưởng › Ghi chữ vào bo cổ. Mỗi file giữ khung 4096 × 8192, vị trí, bảng màu, header, vùng kim, 40 cột Option Line, hàng bề rộng và dấu cạnh mảnh đúng như file gốc; ô khác bằng 0. Mảnh còn mã ≥ 200 vào thư mục `chua-Dev/` và mang theo các khối mẫu gốc (cần để Dev.). Khung có hai thân dệt nối nhau giữ một file. Hàng Option Line hỏng thì từ chối tách. Ghi chữ và bộ file buổi xưởng cũng chỉ ra file một mảnh. Đo trên 12 `.DAT` của `pm.zip`: 108 file (107 mảnh, 1 dải 17 kim), 75 đã khai triển, không ô nào của file gốc bị mất, 0 lỗi đỏ. [Đã kiểm chứng] số đo. Chưa mở file tách nào trong KnitPaint, chưa chạy Auto Process.
- Đổi khổ và nhảy size theo nguyên chu kỳ (David chốt 21/12/2026): `backend/engine/dat_resize.py`, lệnh `python -m engine.dat_resize FILE --piece N --list` và `--width W -o OUT [--at center|left|right]`, API `GET /api/projects/{id}/dat/repeat`, `POST .../dat/resize`, `POST .../dat/grade`. Lấy mảnh ra một file như `dat_split`, tìm chu kỳ ngang nhỏ nhất của các cột dệt (mọi hàng của khung, bỏ 4 kim mỗi mép), chèn hoặc cắt nguyên chu kỳ ở một ranh giới chu kỳ; khối Option Line phải, dấu cạnh và hàng bề rộng dời theo, không thêm bớt hàng nên giá trị Option Line mỗi hàng giữ nguyên. Phép tìm chu kỳ cho lệch tối đa 0,5% số ô, nên chữ ngắn trên mảnh lớn lọt qua: cột có ô lệch chu kỳ (chữ, họa tiết riêng) không bao giờ bị chép hay cắt, chỗ thêm bớt dời tới ranh giới chu kỳ gần nhất cách các cột đó từ 12 kim, không còn chỗ thì từ chối. Chỉ mảnh thẳng mép, không lỗ trống từ 3 kim trong hàng; mảnh có dáng (cổ, nách, đầu tay) và mảnh còn mã ≥ 200 bị từ chối. Đo trên 12 `.DAT` của `pm.zip`: 9 mảnh đổi khổ được (bo cổ, bo, chu kỳ 4 kim), 65 mảnh từ chối; bo cổ `MAU 4` mảnh 3 nới 286 → 302 kim và thu 286 → 270 kim (cả 3 vị trí): đọc lại đúng một mảnh, Option Line giữ nguyên, `dat_check` 0 lỗi, 0 cảnh báo. [Đã kiểm chứng] số đo. Chưa mở trong KnitPaint, chưa Auto Process, chưa dệt. Không chạy REA được vì bộ cài KnitPaint không có trong thư mục project (22/12); kiểm bằng file dữ liệu theo nguyên tắc REA. Cách KnitPaint đọc hàng bề rộng khi khổ đổi: [Chưa biết].
- Đọc cách dệt từng vùng và sửa từng mũi (22/12/2026): `backend/engine/dat_stitch.py`, API `GET /api/projects/{id}/dat/stitches` và `POST .../dat/stitches` (`save = false` chỉ kiểm), màn Studio `.DAT` bước 3 Cách dệt. Kết quả là file một mảnh như `dat_split`.
  - Luật ô: mặc định chỉ đổi qua lại mã 1/2; mã 3, 51, 52 phải bật cho phép; ô 0, chuyển mũi, 13 và mã ≥ 100 không sửa. Sau khi sửa, mọi ô ngoài danh sách sửa được so với file gốc; `dat_check` có lỗi đỏ thì không lưu.
  - Hàng khóa: hàng khởi đầu, hàng kết thúc và chỗ nối hai tấm. Nhận ra từ mã 51/52 ở đầu mảnh và cò sợi thải (R3 = 8). Trên 12 `.DAT` của `pm.zip`, mảnh thường mở đầu bằng 7 hàng khởi đầu; 35 trên 107 mảnh là hai tấm nối trong một khung, giữa có 2 hàng sợi thải.
  - Link giữa mã 1 và 2: 12 file này đặt hàng gân mã 1/2 sát ngay hàng toàn mã 1, không có hàng chuyển mũi riêng, nên suy ra KnitPaint tự thêm link. [Nội bộ/giả định] suy từ dữ liệu, phải xem lại trong KnitPaint.
  - Đo trên 107 mảnh, đổi ngẫu nhiên 1 và 2, tối đa 300 mũi mỗi mảnh (11.116 mũi): 91 mảnh sửa được, 0 lỗi đỏ; 16 mảnh có quá ít mũi 1/2 ngoài hàng khóa. 39 mảnh ghi ra file, bộ giải mã viết riêng so từng ô: 0 ô đổi ngoài chỗ sửa; 52 mảnh chỉ kiểm, không ghi. [Đã kiểm chứng] số đo. Đổi mã 3, 51, 52 mới có test tự dựng, chưa thử trên file xưởng.
  - REA: tìm chuỗi trong `PgmLib.dll` không thấy gì về `.DAT`; chưa phân tích `KnitPaint.exe`. Chưa mở bản sửa nào trong KnitPaint, chưa Auto Process, chưa dệt.
- Kế thừa mã knitout_to_dat_python (MIT, pre-alpha v0.0.4) phải giữ LICENSE và ghi nguồn.

### 2.6 Soát lại `pm.zip` bằng bộ giải mã mới (10/12/2026)
Chạy lại trên 12 `.DAT` của kho `pm.zip` (204 mục, 7.619.273 byte giải nén, khớp báo cáo 07/12). [Đã kiểm chứng]
- **Khớp:** 12/12 giải LZSS đúng kích thước khai báo; RLE ra đúng 4096 × 8192, không dư byte; palette đọc theo ô `mã XOR 1` ra đúng mã 0–7 là đen, đỏ, lục, vàng, lam, tím, lơ, trắng.
- **Bộ tách vùng bàn kim (tách từng mảnh trên hàng bằng khối Option Line trái L20..L2 và phải R2..R20, bỏ hai dấu 13 hai đầu):** kết quả **khớp đúng báo cáo 07/12**: 27 mã khác 0 trong bàn kim, 7 mã có ở 12/12 tệp (1, 2, 3, 4, 6, 51, 52). Các mã 101, 102 chỉ nằm ở cột Option Line, không ở bàn kim.
- **Điểm mới khi đọc theo help (file 09, 12):** trong 27 mã có **9 mã ≥ 200 là màu đặc biệt/mã điều khiển, không phải mã mũi**: 201 (146.474 ô, 8/12 tệp), 202 (110.061 ô, 7/12), 203 (5/12), 204 (8/12), 205 (1/12), 211 (4/12), 212 (4/12), 222 (1/12, 23.305 ô), 243 (7/12, 32 ô). Khớp việc kho có 1 tệp `.666` và 3 tệp `.999`: bản vẽ gốc còn màu jacquard/intarsia chờ Dev. Còn lại 18 mã là mã mũi (thường gặp: 1, 2, 3, 6, 51, 52, 16, 80, 90, 31, 7). Soát lại 16/12: các mã 201–205, 211, 212 là **màu đăng ký của Package Software (Free Color Mode)**, nghĩa do từng file tự định nghĩa bằng mẫu gốc nằm ở góc bản vẽ; 243 là Partial Knit trong mẫu gốc; 222 (MAU 7) không có khối định nghĩa, nghĩa thật nằm ở Pack List/`.TBL` trên máy xưởng [Chưa biết]; David 16/12 chốt bỏ qua, theo help là màu đăng ký package, không hỏi xưởng. Chi tiết: `/mnt/project-files/tham-khao/g0-06-12/nghia-ma-211-212-222.md`.
- **Hệ quả:** mã 2xx là mẫu nén (compressed pattern) chưa triển khai: bộ đọc không dịch theo bảng chung mà đánh dấu "màu đăng ký chưa triển khai" hoặc triển khai từ mẫu gốc trong file. "27 mã bàn kim" không nên đọc là 27 mã mũi; bộ đọc `.DAT` của KnitAI phải phân biệt mã mũi với màu đặc biệt (mã ≥ 100 không xuất ra như mã mũi, file 09).

### 2.7 Studio ghi lớp màu và lớp mũi vào một `.DAT` (22/12/2026)
Một ô của bản vẽ chỉ chứa một mã mũi, không chứa màu. Lưới Studio có hai lớp (màu sợi, loại mũi) nên ghi theo kiểu jacquard đã Dev.: mỗi hàng dệt thành nhiều hàng vẽ, mỗi màu một hàng. Code: `backend/engine/dat_layers.py`, dùng trong `POST /api/export/package`.

**Căn cứ:** `MAU 9` mảnh 1 trong `pm.zip` (David xác nhận 12 mẫu cũ đã dệt đạt). Mỗi hàng dệt là 4 hàng vẽ, R3 = 5, 4, 3, 2 (chỉ mục tổ hợp cò); mã 51 ở chỗ màu hiện mặt trước, mã 16 (miss) ở chỗ khác, 52/16 xen kẽ làm mặt sau birdseye. Mảnh 2 của cùng file là bản chưa Dev. (mã 201–204). `MAU 7` mảnh 1 có mã 1 và 16 trên cùng một cò.

| Phần | Cách ghi |
|---|---|
| Hàng dệt | Mỗi màu có trong hàng một hàng vẽ, xếp từ dưới lên |
| Ô của màu đang vẽ | Mã mũi của lớp mũi (1, 2...) |
| Ô của màu khác | 16 (miss), sợi đi sau |
| Mũi bắt sợi 11/12 | Nằm ở hàng của sợi có quãng bỏ qua dài hơn ngưỡng; màu chính của kim đó giữ mũi nền. Kim mã 1 dùng 11, kim mã 2 dùng 12 (`02` mục 2.1) |
| R3 | Mẫu có hồ sơ theo bảng sợi: cò của sợi, nền 5 rồi 4, 3, 2 (mục 2.9). Mẫu cũ: chỉ số màu + 1 (màu đầu là 1) |
| Cột Option Line khác | 0, thợ đặt |

- **Bị từ chối:** mã 100–199, mã điều khiển từ 200 có trong bảng mã và mã dưới 100 ngoài bảng; hàng trống giữa mảnh; lưới có nhiều mảnh rời; lỗi đỏ của `dat_check`. Mã 2xx ngoài bảng là mục Vàng, ký nhận thì xuất được (AG-111). Mã 99 chỉ cảnh báo. Hàng trống ở đầu và cuối lưới bị cắt.
- **Tự kiểm:** ghi xong đọc lại từ byte, hai lớp phải trùng lưới gửi vào thì mới cho tải. Số trên phiếu (kim, hàng, mũi mỗi màu, sợi dài, mũi bắt sợi) đếm từ file đọc lại, không lấy số của trình duyệt.
- **Thợ còn phải làm:** gán R3 với cò thật, đặt các cột Option Line khác, dựng mặt sau (birdseye, ladder, bag) nếu cần, rồi Auto Process. `MAU 9` mảnh 1 dùng ở các hàng này: L12 = 14, L11 = 4, L7 = 13, R2 = 102, R5 = 2 ở mọi hàng vẽ trừ hàng đầu của mỗi hàng dệt, R6 = 6, R11 = 1. Đây là số của mẫu đó, chưa phải mặc định.
- **Chưa kiểm chứng:** mở trong KnitPaint, Auto Process, dệt.

### 2.8 Một bộ luật kiểm, ba mức (23/12/2026)
- **Mức:** Đỏ phải sửa; Vàng sửa hoặc ký nhận (tên và lý do); Tin để biết. Bảng mức và ngưỡng: `presets/check_rules.json`, đọc bằng `backend/engine/rules.py`; màn hình giữ bản sao `RULE_LEVELS` (`checks.ts`), test so hai bên.
- **Đọc lượt vẽ dùng chung:** `backend/engine/passes.py`. Mỗi dòng vẽ là một cò chạy một hàng (`YarnPass`); `from_drawing` đọc từ `.DAT`, `from_layers` dựng từ lớp màu và lớp mũi (cũng là phần ghi `.DAT`), `courses` gom dòng thành hàng dệt, `measure` đo sợi dài, sợi lộ mặt phải, khe trống, quãng kéo cò và mũi bắt sợi theo từng đường sợi. Mũi bắt sợi đặt trên kim không có sợi nào khác đi qua thì so với vòng của kim ở hàng dưới và hàng trên (AG-114, 24/12; chỉ với file do app vẽ, bản vẽ xưởng có lượt chuyển mũi).
- **Máy chủ quyết định:** Studio và Áo 3D hỏi `POST /api/export/check`, máy chủ dựng đúng file sắp xuất rồi kiểm. `/api/export/package` và `/api/export/garment` trả 409 khi còn mục Vàng chưa ký; ghi chữ và sửa mũi `.DAT` trả 422, không lưu. Khóa ký tính từ nội dung mục, nên mẫu đổi thì phải ký lại. Tên và lý do in lên phiếu, ghi vào `-luoi.json` và bản lưu.
- **Studio bước Kiểm tra (24/12):** hỏi cùng API, cùng nội dung với Xuất xưởng rồi ghép vào danh sách của màn hình (`frontend/src/lib/knit/serverIssues.ts`), nên khe cổ và kéo cò (`gap`, `k11`) hiện ngay ở bước này. Mất máy chủ thì ghi rõ mới kiểm trên lưới.
- **Áo 3D (25/12):** tab Cách dệt, bước Mặc thử của Từng bước và màn Xuất cả áo đọc chung một kết luận (`frontend/src/lib/garment/verdict.ts`: bộ kiểm trên màn hình ghép với kết quả máy chủ); chưa có kết quả máy chủ thì ghi "Đang kiểm…" hoặc "Chưa kiểm", không ghi "Đạt". Cùng một luật ở nhiều mảnh gộp một dòng có tên các mảnh, ký một lần; khóa ký gửi lên vẫn đủ từng mục của từng mảnh. Số đo từng mảnh nằm trong "Xem số đo".
- **Mẫu đã dệt đạt:** mục Vàng có sẵn hạ xuống Tin, chỉ phần mới sửa phải ký. 12 `.DAT` của `pm.zip` (107 mảnh, 12G): 0 Đỏ, không phải ký gì.
- **Chưa khóa ký:** đổi khổ, nhảy size, tách mảnh (bước Kiểm tra vẫn hiện mục Vàng); `/api/export/pack` (BMP cũ, màn hình không dùng).
- **Cổ cắt mất hình (`neck_cut`, 24/12):** màn hình tính từ vị trí hoa văn (`frontend/src/lib/knit/neckCut.ts`) vì lưới không còn dấu của hình, gửi kèm mảnh trong hồ sơ (`neck_cut`: tên hình, số mũi mất); máy chủ báo Vàng, phải ký. Mẫu lưu trước đó chưa có mục này: màn hình vẫn báo, máy chủ bắt ký từ lần lưu sau. `.DAT` có sẵn không bị xét.
- **Ba luật từ nguồn ngoài (24/12), chỉ đo trên file app tạo:** [Nguồn ngoài]
  - `narrow_fast` (Vàng): một mép giảm kim tiếp khi chưa đủ 4 hàng, theo cả hai mép cổ. Căn cứ: Power và Almond, máy 10G (eprints.whiterose.ac.uk/141682): cách từ 4 hàng mép đạt 98% số tính, 2–3 hàng 83–86%, tối đa 2 kim một lần. Từ 7 kim một nấc coi là chiết mũi, không đo; một nấc 3–6 kim ngay trước lần giảm 1–2 kim đầu tiên (gập đầu nách) cũng không tính.
  - `rib_multiple` (Vàng): bo 2×2 cả khổ mảnh, cao từ 4 hàng, số kim phải chia hết cho 4; dư 2 vẫn nhận khi cả hai mép là trọn một gân mặt phải. Bo 2×1: chia 3 dư 2. Căn cứ: Stoll 253496_07, `16` luật T-05. Nẹp cổ V theo Stoll chia 3 dư 1: app không biết nẹp nào là cổ V nên vẫn báo, ký nhận được. App hiện chỉ tự vẽ bo 1×1, nên luật này gặp ở mẫu sửa mũi tay.
  - `yarn_count` (Tin): khoảng chi số sợi theo cỡ kim, dữ liệu `yarn_count_nm` ở `presets/machines.json`. Stoll 223788_01 và Abtex ghi khác nhau nên chỉ để nhắc; app chưa có ô nhập chi số sợi nên chưa so được.
  - Bản vẽ `.DAT` của xưởng không đo ba luật này: đầu mảnh là sợi thải, có khung nối hai tấm, nên mép bản vẽ không phải mép mảnh.
  - Áo 7G mặc định (giảm dần) có mục Vàng ở cổ và mũ tay (2 kim mỗi 2 hàng); áo 12G mặc định (gập từng nấc) không có. Chưa kiểm chứng bằng dệt.
- Cách đo cũ giữ ở `backend/engine/old_checks.py` để đối chiếu; `tests/test_old_checks.py` chứng minh dòng vẽ của bản dùng chung giống bản cũ.
- **Chưa kiểm chứng:** ngưỡng sợi dài (12G = 6, 7G = 4) và khe 13 kim là số tạm, chờ dải thử 26–27/12.

### 2.9 Hồ sơ bài dệt `program.json` (23/12/2026)
Nằm cạnh `pattern.json` trong thư mục mẫu, là bản gốc của bản dệt: từng mảnh × size, một bảng sợi cho cả mẫu. Khuôn và luật: `backend/engine/program.py`; đọc, lưu: `backend/app/library/programs.py`; API: `/api/projects/{id}/program`, `/api/programs` (mẫu mới; `/check` kiểm bản đang mở mà không ghi). Studio và Áo 3D lưu, kiểm, xuất qua hồ sơ từ 23/12: `lib/knit/keep.ts`, `lib/knit/docio.ts`, `lib/garment/kho.ts`.

| Phần | Nội dung |
|---|---|
| `schema`, `rev` | Phiên bản khuôn (1) và số lần lưu. File có `schema` mới hơn app thì app từ chối đọc và không ghi đè |
| `pins` | Cỡ kim, mật độ, ngưỡng đã dùng để tính lưới; `machine` (máy sẽ dệt), `codes` (bảng mã, hiện chỉ `knitpaint`) |
| `yarns[]` | `id`, màu, tên, mã sợi, `carriers` (cò), `role` (nền, hoa văn, không còn dùng). Mã `id` giữ nguyên khi đổi màu, thêm bớt mảnh |
| `pieces[]` | `id`, loại, tên, số chiếc, `sizes`: mỗi size một bản dệt. `form: layers` có lớp màu, lớp mũi, lớp mũi nền, `yarns` (sợi của từng chỉ số màu), mặt sau, ngưỡng, cm. `form: drawing` là mảnh của `.DAT` có sẵn: tên file, số mảnh, mã băm, không đổi sang lớp |
| `params[]` | Cột lệnh máy theo khoảng hàng dệt: `col` (L1–L20, R1–R20), `rows` [đầu, cuối) đếm như lớp màu, `on` (`all`, `first`, `not_first`, `transfer`, mã sợi), `value` |
| `edits[]` | Chỗ sửa ở bản dệt so với lần lưu trước: `by`, `proposal` (mã đề xuất của AI, sửa tay thì trống), `anchor`, `step`, `rev`. `anchor` ghi chỗ bám: hoa văn, bo gấu, cổ, mép, giữa mảnh; `step.runs` là `[hàng, kim, số kim, giá trị]`. Quá 80 cụm thì gộp, không ghi chỗ bám (`lib/knit/handEdits.ts`) |
| `design`, `source`, `signs`, `open` | Thiết kế gốc; nơi đổi sang; chữ ký theo mảnh và size; câu hỏi chưa trả lời |
| `locks`, `share.external_ai`, `structures`, `back`, `ends` | Giữ chỗ cho bước sau |

- **Lớp lưới:** `{w, h, rows}`, hàng từ trên xuống, mỗi phần tử `[số hàng giống nhau, "giá trị*số kim,..."]`; -1 là ngoài mảnh.
- **Phần chưa biết giữ nguyên khi lưu**, ở mọi cấp. **Phần chưa ghi được vào `.DAT` thì Đỏ** (`not_written`): `params`, `structures`, `ends`, khóa lạ, sợi có hai cò, bảng mã khác. Riêng mặt sau là Vàng.
- **Bảng sợi:** `presets/yarn_carriers.json`: sợi nền cò 5, rồi 4, 3, 2 theo số mũi; để dành 7, 8, 9. Một sợi giữ một cò ở mọi mảnh, mọi size. Hai sợi không gặp nhau ở size nào thì dùng chung cò được (AG-113, 24/12): đổi màu sau khi nhảy size thì màu mới lấy cò như thường, màu cũ còn ở size chưa tạo lại không chiếm chỗ. Sợi thứ năm trong cùng một size chưa có cò nên Đỏ (`yarn_carrier`). Chỉ áp khi lưu với `carriers: table`; mẫu cũ giữ cách tính cò cũ nên `.DAT` ra giống từng byte (11 mẫu chuẩn). Quy ước cò chờ thợ xác nhận (x51–x53).
- **Mở chỉ đọc.** Lưu ghi `pattern.json` và `program.json` trong một lượt, nên bản app cũ vẫn mở được mẫu. Lưu gửi kèm số lần sửa đang mở (`base_rev`) và dấu `pattern_hash`; nơi khác đã lưu thì báo 409, app hỏi lưu thành mẫu riêng. `pattern_changed`: mẫu vừa bị lưu bằng đường cũ, app hỏi lấy bản nào.
- **Bản đang mở đúng là bản đã lưu** thì kiểm và xuất thẳng từ hồ sơ, không lưu lại. Lưới app tính lại mà khác bản đã lưu thì app báo; gói theo bản đã lưu tới khi bấm Lưu.
- **Nhiều size trong một mẫu (nhảy size, AG-106):** Studio › Phiếu dệt tính các size khác từ mẫu đang mở (`lib/knit/grade.ts`, cùng cách đổi size) rồi thêm vào `pieces[p1].sizes`; `pattern.json` giữ size đang mở. Sửa mẫu rồi lưu thì các size kia Vàng (`design_drift`) tới khi tạo lại. Mẫu nhiều size thì tên file xuất ghi size. Mũi sửa tay ở bo gấu đi theo mép dưới, bo cổ rời giữ bo 1×1 cả mảnh (AG-112, 24/12); chỗ bo rộng thêm hai bên vẫn là bo 1×1, bo kiểu khác thì phải vẽ nối.
- **Các mảnh của một áo (24/12):** mỗi mảnh vẽ ở Studio vẫn là một mẫu riêng trong thư viện (một `program.json` chỉ có một cỡ kim và mật độ, mà bo 12G đi với thân 7G). Các mảnh nhận ra nhau nhờ nhãn máy `bo:<mã áo>:<mảnh>:<số thứ tự size>` ở đầu `tags`; tìm bằng `GET /api/projects?q=bo:<mã áo>:`. Thư viện không hiện nhãn này; từ 2 mẫu cùng mã áo trở lên thì gom thành một thẻ, bấm vào ra từng mẫu (chỉ đổi cách hiện, xóa vẫn từng mẫu). Lịch sử hoàn tác của từng mảnh giữ trong bộ nhớ khi chuyển mảnh (`lib/knit/pieceHistory.ts`), bản mở lại khác lúc rời đi thì bỏ. Áo 3D dùng luôn mã áo làm mã trong nhãn; bo cổ của áo có mã mảnh `collar`. Mẫu cũ chưa có nhãn mở như trước, lần đầu chuyển mảnh mới được ghi thêm nhãn, bản vẽ và bản dệt giữ nguyên. Mã: `frontend/src/lib/knit/kitSet.ts`, `components/PieceRail.tsx`.
- **Đường cũ còn đủ:** Cài đặt › Thư mục và máy › Đường lưu và xuất cũ, chỉ cho trình duyệt đang dùng.
- **Thử chỉ đọc cả thư viện:** `frontend/scripts/check-library.ts` mở từng mẫu, kiểm trên hai đường rồi so, chặn mọi lệnh ghi.
- **Chữ ký** lưu theo mảnh và size, còn hiệu lực khi mục Vàng chưa đổi. Thiết kế đổi mà mảnh chưa tính lại thì Vàng (`design_drift`).
- **Nhật ký** `log.jsonl`: mỗi lần lưu, xuất một dòng; lần xuất ghi mã băm từng `.DAT`. Kết quả dệt (`POST …/program/log`: đạt hay không, ngày, máy, sợi, số đo sau giặt, ghi chú) gắn vào mã băm đó; file chưa từng xuất từ mẫu thì từ chối. Nhập ở Xuất xưởng và tab Kho của Áo 3D. Chưa lưu ảnh.

## 3. `.PAK` (package base pattern)

737 file trong `KnitPaint/.../SHAPE/` của bộ cài (Doubling 396, PPK 60, PC1 32, PF0 30, nhóm FUS/IFFUS/UFUS, CKIC/DKIC...). Đọc toàn bộ 07/12; chỉ mục từng file ở thư mục chia sẻ (`pak-chi-muc.csv`). Không nén, không mã hóa. [Đã kiểm chứng] trừ chỗ ghi khác.

| Vùng | Nội dung |
|---|---|
| `0x000` | `uint16 LE` x1, y1, x2, y2; số 1000 ở `0x08` (cùng kiểu header `.DAT`) |
| `0x040` | `Package File` (729 file) hoặc `NewSDS Package File` |
| `0x200`–`0x4FF` | Palette R[256], G[256], B[256], mỗi mặt lưu dạng word 16-bit đảo byte; sau khi đảo, 244–250/256 mục trùng Table 1 |
| từ `0x600` | Raster không nén, mỗi hàng 2W byte (W = x2 − x1 + 1) |
| Option Line | Mỗi cột 4 byte: trái `[nền, giá trị, nền, số thanh]`, phải `[nền, số thanh, nền, giá trị]`; vùng mẫu giữa thanh L1 và R1 |

- 414 file 1 đoạn, 323 file 2 đoạn (mẫu cơ sở + mẫu nén).
- [Chưa biết]: mỗi điểm là 1 hay 2 byte; vì sao số hàng đọc được chỉ khoảng H/2.
- Kiểm chéo help: thanh tô màu L3 = 10, R3 = 10/11/12, R1 = 11/12/6/7, L1 = 6/7 khớp mô tả package; L20 chứa số package.
- Giá trị: mẫu thật của Shima về cách vẽ giảm kim, doubling, fuse kèm Option Line; dùng đối chiếu khi làm tính dáng v1.5 và khi viết bộ ghi `.DAT`. Không thay được `.DAT` thật (không RLE, không hàng khởi động/kết). Không cần cho G0.

## 4. File chạy máy và lịch

- `.SEQ`: vỏ ASCII `START … END`, `REPEAT=<NNN>`, các dòng `<số> <tên.000> <số lượng>`, 10 byte `FF` cuối. Áo có tay: `Back:1 + Front:1 + Sleeve:2`; sát nách `Front:1 + Back:1`; cổ, nẹp, trụ không vào `.SEQ`. [Đã kiểm chứng] vỏ; quy luật gom [Nguồn ngoài]
- `.QFD`: cố định 2.944 byte; xưởng gần như dùng một preset. [Nguồn ngoài]
- 104 tệp mã máy KNICAD; một số (`.2026`, `.999`, `.666`, `.CHUADAO`) có bảng Stitch Value (bản ghi 18 byte, dải 10–136). Phân nhóm theo offset chưa xác nhận. [Đã kiểm chứng] dải; nhóm [Nguồn ngoài]
- **Soát cấu trúc 104 tệp mã máy (16/12/2026)** [Đã kiểm chứng] trên 104/104 tệp (`/mnt/project-files/tham-khao/g0-06-12/phan-tich-000-knicad.md`): sau vỏ ASCII và `Copyright SHIMA SEIKI KNICAD` là chuỗi khối `80 00 02 TT … 03 03 01`; khối đầu ở `0x1FF` (vỏ CR) hoặc `0x263`/`0xCB+độ dài tên` (nhóm A, vỏ CRLF), **không phải `0x12B`**. Khối tag `f6` nén bằng **đúng LZSS của `.DAT`** (đệm 0, r=0xFEE, sau tag là `uint32` kích thước giải nén): 917/917 khối khớp kích thước khai báo; khối `b0` dùng RLE riêng. Nhóm C không phải "không nén": `.2026/.666/.CHUADAO` cũng có khối `f6`; `10 byte FF` cuối chỉ đúng với vỏ CRLF. Bảng độ chặt `d4` = 2 bảng × 120 bản ghi 18 byte, giá trị 10–136, #09/#10/#11 không cố định giữa các tệp. Bản ghi lượt dệt 44 byte và hàng thao tác theo kim (`e1`) mới hiểu một phần [Chưa biết]: hàng `.DAT`, lượt `f0` và hàng `e1` chưa khớp 1-1. `PL2335-B-M.666` trùng chương trình `PL2335-F-M.000` chứ không phải `B-M.000` (David 16/12: không cần hỏi xưởng).
- `.fls`: 12/12 file ghi `Gage=12`, máy ảo `SES122Si`, MaxCarrier = 8. [Đã kiểm chứng] (`.flg` do KnitPaint xưởng lưu 09/12: máy `SES122S`, cùng Gage 12, BedSize 120, MaxCarrier 8.)
- `.MCN` trong bộ cài (109 file cấu hình máy, chủ yếu FIRST, SWG-V, SWG-X): có `MACH`, `GAGE` (mã số), `CARR`; không có bảng giải nghĩa nên không rút được cỡ kim/khổ. [Chưa biết]

## 5. BMP do KnitAI xuất (EX4)

Code: `backend/engine/bmp_export.py`. [Đã kiểm chứng] đọc mã
- BMP Windows, `BITMAPINFOHEADER` 40 byte, `BI_RGB` (không nén), đúng 1 pixel = 1 mũi; không co giãn, không làm mịn, không dithering.
- 8-bit indexed: lưới chứa chỉ số bảng màu, luôn ghi đủ 256 mục màu. 24-bit: ghi màu BGR của từng mũi (hàm cấp thấp, **không profile xuất nào dùng**).
- **Sửa theo G0 (10/12/2026, `bmp_export.py`):** mọi profile CAD chỉ xuất 8-bit; mã bắt đầu từ 1 (`index_offset=1`, màu 0 của bảng màu app = mã 1; mã 0 là ô trống); 256 mục bảng màu **đều khác nhau về RGB** (mục màu trùng bị dịch 1 bậc RGB, mục không dùng nhận màu đệm riêng) để Paint không gộp mã; không ghi mã từ 100 trở lên (`max_code=99`, tối đa 98 màu + 1 mã ngoài mảnh; quá thì báo lỗi 422). Phiếu thông số in "Mã BMP" đúng mã đã ghi.
- Hàng lưu từ dưới lên, đệm bội số 4 byte. Cạnh tối đa 10.000.
![Hình 3.2. Mẫu BMP hiệu chuẩn của repo `samples/bmp/polo_collar_12g_8bit.bmp` (190 × 40 mũi, phóng to 4 lần, mỗi ô vuông là một mũi). Mẫu tự sinh bằng script, không phải mẫu xưởng.](hinh/mau-polo_collar_12g_8bit.png)
![Hình 3.3. `samples/bmp/jacquard_7g_8bit.bmp` (110 × 80 mũi, 4 màu, phóng to 5 lần).](hinh/mau-jacquard_7g_8bit.png)

- Profile: `apex3` (Shima APEX3/KnitPaint, đã nạp thử G0), `hq_pds` (Hengqiang), `raynen` (Raynen KnitCAD); cả ba 8-bit, cùng luật G0 ở trên (HQ-PDS và Raynen chưa nạp thử). Đã bỏ profile `rgb24`.
- **Đã nạp thử KnitPaint A-51 (G0 09/12/2026):** chỉ số bảng màu được giữ nguyên (N8 đã trả lời), xem mục 2.4. Chưa nạp thử HQ-PDS, Raynen. SDS-ONE Paint mở được BMP ở chế độ FC (RGB) hoặc CT (256 màu); KnitPaint không nhắc BMP trong help. [Đã kiểm chứng] help
- Rủi ro: mã 1, 2 dùng làm "màu sợi" có thể bị CAD hiểu thành lệnh mũi nếu thợ nạp vào lớp chương trình. Cần bảng ánh xạ theo hãng do thợ chốt khi nạp thử.

## 6. Hãng khác [Đã kiểm chứng] web 02/12 trừ chỗ ghi khác

| Hãng | File | Nhập ảnh |
|---|---|---|
| Stoll M1plus / CREATE PLUS | | BMP/TIF/PCX, 1 pixel = 1 mũi, tự giảm màu; CREATE PLUS 2.10 nhập bmp/jpg/png |
| Raynen QiLi KnitCAD | `.KNI`; máy `.001` + CNT/PAT/PRM/SET/YAR | Mở BMP và DAT; nhập BMP có bảng dịch màu sang mã Raynen |
| Hengqiang 制版 980 | Xuất CNT, PAT | [Chưa biết] sổ tay EN 2025 chưa đọc |
| CKS-KNITTING | `.LG` (vd `M001-CO-M_AD_12G.LG`, 29.521 byte) | **Không giống `.DAT` Shima.** Đầu file `LOGICA\0`, chuỗi ` CopyRight LKS  `, sau đó tên `Empty`; phần thân entropy 7,87 bit/byte (đã nén hoặc mã hóa), không có chữ ký `SDS LZSS`. `slogica.dll` của Paint có chuỗi ` CopyRight Logica  ` và lớp `TDrawGridLogica`: cùng họ thư viện Logica, nhưng chưa thấy đuôi `.LG` trong `slogica.dll`. Chưa giải mã được nội dung; cần phần mềm CKS-KNITTING hoặc cặp mẫu `.LG` với hình biết trước. [Đã kiểm chứng] 10/12 trừ chỗ ghi khác |
| Knitout (`.k`) | Văn bản lệnh dệt trung gian | Nguồn mở; tham khảo cho v1.5 |

NotebookLM gán `.kni/.001` cho Hengqiang, kiểm chứng 02/12 gán cho Raynen: [Nghi vấn] có thể cả hai dùng tên giống nhau.

## 7. Nguyên tắc

1. Với Shima, `.DAT` hợp hơn BMP (có bằng chứng `.DAT` từ script ngoài mở được trong KnitPaint). Với Hengqiang, Raynen, BMP vẫn là cửa vào chính.
2. Không tự ghi file chạy máy (`.000`, `.001`, CNT/PAT) trước khi có thỏa thuận hoặc kiểm định của hãng.
3. Không dùng palette hay giá trị Option Line trong code chạy cho tới khi có `.DAT` thật mở thử thành công.

## Ghi chú 09/12/2026: nhập BMP vào KnitPaint (G0)

Đường dùng được: BMP 8-bit → SDS-ONE Paint → Send to KnitPaint → Save `.DAT`. Khi Send chọn **Type Intarsia** (giữ nguyên mã); Type Jacquard/Miss cộng 100 vào mọi mã (09/12 thấy ở mã 1–3; G0 lần 2 thấy 101–106). Mã từ 100 trở lên là mã điều khiển, không phải mã mũi. App phải xuất BMP idx1 (mã bắt đầu từ 1, 0 = ô trống). Nguồn: `docs/g0/ket-qua-thu-nap-bmp-2026-12-09.md`, mục 2.4 ở trên.

