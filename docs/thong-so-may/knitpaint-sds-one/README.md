# KnitPaint ở xưởng (ghi nhận 09/12/2026)

Nguồn: 11 ảnh màn hình David chụp trên máy có KnitPaint ở xưởng (bản đầy đủ trong thư mục chia sẻ `thong-so-may/knitpaint-sds-one/anh-hop-thoai-2026-12-09/`; repo giữ 5 ảnh chọn lọc đã thu nhỏ ở `anh-2026-12-09/`) và 3 ảnh G0 tối 09/12 (`../g0-img/`). Nhãn tin cậy: xem `docs/ky-thuat/README.md`.

## 1. Phần mềm và máy

| Mục | Giá trị | Ảnh |
|---|---|---|
| Sản phẩm, bản | SDS-ONE KnitPaint **A-51**, 29/09/2006 | `anh-2026-12-09/07.jpg` |
| Hệ điều hành | Windows XP (thông tin build ghi Windows 2000 5.0 SP3) | 07 |
| Máy chọn (Select Machine, **thật**) | **SES122S**: Machine Type S, danh sách "SES 2 cam", **Gauge 12**, **Bed Length 120**, Monitor CRT | `../g0-img/10-select-machine.jpg` |
| Carrier Option | Normal (máy dưới 15 cò sợi) | 07 |
| `.flg` KnitPaint lưu | SES122S, Gage 12, BedSize 120, NumCams 2, MaxCarrier 8 | G0 |
| Help | Contents, Help Topics, Auto Manual, Automatic Software Help, Package Software Guide, WHOLEGARMENT Help, Shaping Pattern Guide, Lecture Help | |

Hộp "SES234S, 230 / S / 12G / 4 cam" trong ảnh Help chỉ là hình minh họa của help, không phải cài đặt xưởng. Help trong bộ cài là A-56 (2007): mọi chi tiết ở `docs/ky-thuat` 06–15 cần đối chiếu A-51.

## 2. Cài đặt vẽ và phát triển mẫu

**Area** (`anh-2026-12-09/02.jpg`): vùng làm việc 1024 × 2048; chế độ 0 Dot, điểm bắt đầu 0, 0.

**Draw Option Line** (`01.jpg`): Mode Automatic (Pattern Area); Intarsia Mode tắt; RIB Drawing bật, RIB Type **1×1**, Left Edge **Front Stitch**; Cast Off Drawing, Draw Yarn Feeder Point, Simple Drawing on Option Line bật; Waste Draw bật, sợi đệm **D.Jersey**; **Patt. Dev. Start Ndl No. = 21**.

**Package Development** (`03.jpg`, `06.jpg`): Development = Paint Color; Reference Directory `D:\SYSD\`; OptionLine Draw Method Normal; Compose Normal; Package Pattern Pickup = No (`D:\PK_TEMP\`); Draw Yarn Feeder Point = No; Vertical Division Auto Drawing Paint Color (R-1 Bar) = Yes; Links Patt. Auto Draw = Links Color 99 Only; L-1 Special Process Normal; Shadow tắt; Composition Color: L-3 Bar Code No. = **31**, các Group 1–7 chưa tick.

Bảng mã trên thanh màu: 2, 3 (loop), 4–5 (chéo), 6–9 (chuyển 1P), 10, 11 (V), 12 (∧), 13 (xám), 14–15 (chéo), 16 (—).

## 3. Máy dệt

12G khổ 48 inch × 12 kim/inch = **576 kim**; thợ gọi tròn "500 kim". Vùng kim dệt được thực tế (kim cuối, mẫu rộng nhất dùng kim nào tới kim nào) **chưa biết**; màn PAT DEVELOPMENT của WEI HUAN dùng kim 85–394 (~310 kim). Câu hỏi nằm trong Phiếu chốt (x43).

## 4. Dùng cho KnitAI

1. Bảng mã, Option Line, số cò bám theo **SES (2 cam) / SES122S** trên A-51; `SES122Si` chỉ là máy ảo trong `.fls` của `pm.zip`.
2. Với SES122S + Carrier Option Normal, tùy chọn "Yarn out with R carrier no. 8" (chỉ Extension over 15) không áp dụng.
3. Giá trị mặc định tham khảo khi sau G0 viết bộ ghi `.DAT`: Option Line tự động, bo 1×1, mép trái mũi trước, sợi đệm D.Jersey, kim bắt đầu 21. Chỉ là cài đặt thợ đang dùng, chưa có `.DAT` do họ vẽ để đối chiếu.
4. Giới hạn bề rộng mẫu cần số kim dệt được thực tế, không phải 576.

## 5. Còn thiếu

- Một cặp file thật cùng mẫu: `.dat` (vd BODY1) và `.000` đã ra máy.
- Bản chép thư mục `D:\SYSD\`.
- Vùng kim dệt được thực tế của máy 12G và 7G.
