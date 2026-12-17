# Tuần 2 (15–20/12/2026): phần mềm chuẩn trước, cuối tuần xuống xưởng

Bản 1.0, 15/12/2026. Nguồn quyết định: David 15/12/2026 (giờ Việt Nam):

- 11:40: “giờ là tập trung xử lý trước các việc về code và phần mềm cho chuẩn chỉnh đã. xong sau đó mới đảm bảo giảm thiểu chạy lỗi trên máy dệt thật thì mới bắt đầu cho dệt thật”
- 11:41: “mở khóa đi, update lại toàn bộ kế hoạch lộ trình chi tiết vào các tài liệu và dash knit. mục tiêu trong tuần này sẽ xử lý hết trước các vấn đề về phần mềm và code. cuối tuần chỉ xuống xưởng chạy theo thôi. đánh giá chi tiết vào”

Spec ghi quyết định ở A5 (dòng 15/12, gỡ c18) và mục Lộ trình. File này là kế hoạch chi tiết và đánh giá; spec chỉ tóm tắt và trỏ về đây.

## 1. Tóm tắt

- **Gỡ c18 (đóng băng tính năng từ 07/12)** từ 15/12. `main` nhận tính năng mới, nhưng chỉ những việc có trong mục 3 tới hết thứ Sáu 18/12.
- **Thứ tự:** phần mềm chuẩn → giảm lỗi chạy máy (bộ kiểm trước khi lên máy) → mới dệt thật.
- **Đường ra máy thật:** KnitAI ghi `.DAT` → KnitPaint mở, Auto Process ra `.000` → chép `.000` vào máy Weihuan WSG122SV (ghép `.SEQ` trên máy) → dệt. KnitAI không tự ghi `.000`. HQ-PDS, Raynen tạm bỏ qua (trao đổi 15/12); vẫn giữ bộ xuất `.bmp` nhưng không phải mục tiêu tuần này.
- **Buổi xưởng thứ Bảy 19/12 và Chủ nhật 20/12:** gộp phần còn lại của G0: Auto Process một `.DAT` KnitAI, nạp máy, dệt 1 miếng bo cổ 12G, đo mật độ trên chính miếng đó, hỏi thợ các câu còn mở, rồi họp duyệt G0.

## 2. Hiện trạng trên `main` lúc lập kế hoạch (`209fdce`, 15/12 12:00)

| Việc | Hiện trạng |
|---|---|
| Ghi `.DAT` | Chỉ có script một lần `scripts/g0/write_dat.py` (222 dòng, ngoài lõi). Bộ nén giống từng byte KnitPaint (PR #139), test `backend/tests/test_g0_write_dat.py`. Chưa có chế độ ghi vào `.DAT` có sẵn. |
| Đọc `.DAT` / `dat2png` | Chưa có trong `backend/`. Script giải mã G0 nằm ngoài repo. |
| Chữ bo cổ | `backend/engine/subpatterns.py`: font 5×7, nét 1 mũi, chỉ A–Z, 0–9, không dấu. Chưa đạt IN5 (nét tối thiểu, tiếng Việt có dấu). |
| Hai engine | Web UI vẫn dùng `engine.ts`, chưa gọi `/api/grid/from-image`. Luật kiểm Python và `checks.ts` đã khớp ở AG-011 (PR #163; so sánh 22/24). |
| Kiểm trước máy | Có quét float, kiểm số cò, khổ kim. Chưa có kiểm trên file `.DAT` (MaxCarrier theo máy, quãng chạy cò intarsia K11, Option Line, mã ≥ 100 ngoài cột chức năng). |
| Test | `pytest -q` 505 pass, 1 skip, 1 xfail; `npm test` 67 pass (PR #166). |
| Issue mở | 15 mục AG theo TEST-001; nặng: AG-015 (hướng 20/30, chờ xưởng), AG-019 (R3, chờ xưởng), AG-048 (frontend chưa nhả khóa mẫu), AG-050 (chọn “Bo cổ rời” ra 7G). |

## 3. Kế hoạch theo ngày

Người làm: **Claude Code** (repo, lõi `backend/engine/`), **Antigravity** (phiếu UI và sửa lỗi ngoài lõi, theo `docs/tasks/agent/README.md`), **Chat Duet** (điều phối, tài liệu, Dash Knit), **David** (file xưởng, lịch xưởng, quyết định).

| Ngày | Claude Code | Antigravity | David |
|---|---|---|---|
| **T3 15/12** | P1 bắt đầu: chuyển `scripts/g0/write_dat.py` thành module `backend/engine/dat_io.py` (đọc và ghi), giữ test giống từng byte. | BUG-005 (AG-050 “Bo cổ rời” ra 7G, AG-048 nhả khóa mẫu). | Báo thợ máy lịch T7–CN. `.DAT` cũ đã dệt đạt (ưu tiên 2–3 bo cổ polo 12G kèm `.000` nếu có, và kho 10–20 bài): lấy ở xưởng T7–CN, không thúc trước. |
| **T4 16/12** | P1 xong: chế độ ghi vào `.DAT` có sẵn + công cụ so ô (`dat_diff`). P2: `dat2png` (CLI) đọc kho `.DAT` cũ. | BUG-005 xong, mở PR. | Không có hạn gửi `.DAT` bo cổ cũ (David chỉ ở xưởng được cuối tuần); P1, P4 dùng dữ liệu hiện có. |
| **T5 17/12** | P3: font pixel 12G có dấu theo IN5. P4: API ghi chữ vào `.DAT` bo cổ. P5 phần 1: kiểm trước máy trên file `.DAT`. | UI-008: màn “Ghi chữ vào bo cổ” ở Xuất xưởng, gọi API P4 (nhận khi P4 đã merge). | Xem ảnh xem trước chữ trên bo cổ, chọn chữ và vị trí cho miếng dệt thử. |
| **T6 18/12** | P5 phần 2: quãng chạy cò intarsia (K11); chạy bộ kiểm trên toàn kho `.DAT` cũ, chỉnh tới khi 0 lỗi giả. P6: sinh bộ file buổi xưởng. **17:00 khóa bản**: sau giờ này chỉ sửa lỗi chặn buổi xưởng. | UI-008 xong nếu kịp. | Duyệt tờ in buổi xưởng (P6). |
| **T7 19/12** | | | Xưởng: mục 5. |
| **CN 20/12** | | | Đo mật độ lần 2; họp duyệt G0 (hoặc sáng T2 21/12). |

Chat Duet: viết phiếu, theo dõi PR, cập nhật spec B4 và Dash Knit mỗi khi có mốc; T6 soạn tờ in buổi xưởng cùng P6.

## 4. Việc phần mềm và tiêu chí xong

| Mã | Việc | Xong khi | Mức |
|---|---|---|---|
| **P1** | Bộ ghi `.DAT` chính thức trên `main` (c17), 2 chế độ: ghi mới và ghi vào `.DAT` có sẵn (A5 12/12). | Ghi mới: giống từng byte 5 file KnitPaint như test hiện có. Ghi vào file có sẵn: giải lại file ra, **mọi ô ngoài vùng chữ trùng file gốc**, header, bảng màu, cột chức năng, Option Line giữ nguyên byte; vùng chữ chỉ chứa mã màu đã có trong file gốc. `pytest -q` xanh. | Bắt buộc |
| **P2** | Đọc `.DAT` và `dat2png` (đưa từ tuần 8 lên). | Đọc đúng mọi file G0 và kho cũ David gửi; ảnh PNG khớp KnitPaint (hướng, màu). | Bắt buộc phần đọc; ảnh PNG có thể lùi |
| **P3** | Font pixel bo cổ 12G: không khử răng cưa, nét theo IN5, có tiếng Việt có dấu. | Test hiển thị đủ bảng chữ hoa có dấu; không nét nào mảnh hơn mức IN5; chiều cao chữ vừa bo cổ 40×8 cm. | Bắt buộc chữ không dấu; dấu có thể lùi |
| **P4** | API ghi chữ vào `.DAT` bo cổ cũ (gọi P1 + P3), trả file và báo cáo so ô. | Một lệnh ra `.DAT` mới + bảng “số ô đổi, trong vùng nào”; ô đổi ngoài vùng chữ = 0. | Bắt buộc |
| **P5** | Bộ kiểm trước khi lên máy, chạy trên `.DAT`: MaxCarrier theo hồ sơ máy (cảnh báo vàng, A5 07/12), khổ kim ≤ số kim giường, mã ≥ 100 chỉ ở cột chức năng, Option Line trùng file gốc, float theo ngưỡng 12G tạm, quãng chạy cò intarsia K11. | Chạy trên toàn kho `.DAT` đã dệt đạt: **0 lỗi đỏ** (có lỗi đỏ trên bài đã dệt đạt là bộ kiểm sai, sửa bộ kiểm). File bo cổ KnitAI: 0 lỗi đỏ. | Bắt buộc 4 kiểm đầu; K11 có thể chỉ cảnh báo |
| **P6** | Bộ file buổi xưởng và tờ in. | Thư mục gồm: file gốc bo cổ, file KnitAI có chữ, báo cáo so ô và báo cáo kiểm của từng file, tờ in mục 5. | Bắt buộc |
| UI-008 | Màn “Ghi chữ vào bo cổ” (Antigravity, `docs/tasks/ui/UI-008.md`, nhận sau khi P4 merge). | Chọn file, gõ chữ, xem trước, tải `.DAT`; `npm run lint`, `npm run build` qua. | Cắt được: buổi xưởng dùng API/CLI |
| BUG-005 | AG-050, AG-048 (Antigravity, `docs/tasks/agent/BUG-005.md`). AG-022 chờ David chọn thuật ngữ (AG-058). | Theo phiếu. | Cắt được |

**Tiến độ:** 15/12 14:30: P1 có module `backend/engine/dat_io.py` (PR #169): ghi mới, ghi vào file có sẵn, `dat_diff`; `pytest -q` 539 pass, 1 skip, 1 xfail. Ghi vào file có sẵn mới thử trên bo cổ mẫu G0 (190×40); còn thử trên `.DAT` bo cổ cũ đã dệt đạt khi David gửi (hạn tối 16/12 đã bỏ 16/12: lấy ở xưởng 19–20/12), file đó sẽ thành mẫu test cho P4. 15/12 17:50: P2 có lệnh `python -m engine.dat2png` (PR #172): đọc cả thư mục `.DAT`, xuất PNG đúng hướng và màu như KnitPaint, báo cáo đọc CSV/JSON; đọc đạt 22/22 `.DAT` G0; `pytest -q` 563 pass, 1 skip, 1 xfail. Còn chạy trên kho `.DAT` cũ (lấy ở xưởng 19–20/12).

15/12 18:00: P3 có module `backend/engine/pixel_font.py` (PR #173): đủ 93 chữ hoa tiếng Việt có dấu (ghép dấu lên font 5×7 sẵn có, không dùng Tiny5), mỗi điểm font thành 2 mũi × 3 hàng, chữ cao nhất 48 hàng vừa bo cổ 53 × 188 (mật độ 12G tạm); `pytest -q` 684 pass, 1 skip, 1 xfail. Chưa nối P4, chưa kiểm float sau chữ (P5).

**Lùi sang tuần 3 (21–27/12), không làm tuần này:** nối Web UI sang engine Python `/api/grid/from-image` (AG-011 đã đồng bộ luật kiểm, buổi xưởng không cần ảnh → lưới), sao lưu thư viện mỗi đêm, UX 3 phương án Cơ bản, lưu vết sửa tay, AG-060.

16/12 21:39: P4 có module `backend/engine/dat_text.py` và API `/api/dat/inspect`, `/api/dat/text` (PR #195). Thử trên 12 `.DAT` 12G của `pm.zip` (107 mảnh): 56 mảnh ghi được bằng cặp mã 1/2 (đa số trên nền gân), 15 mảnh nền mã 3 phải bật cho phép, 36 mảnh bị từ chối (không đủ chỗ trơn hoặc nền ống 51/52); 127 lần ghi, bộ giải mã độc lập xác nhận 0 ô đổi ngoài vùng chữ. Chưa có `.DAT` bo cổ cũ, chưa mở file kết quả trong KnitPaint.

16/12 22:00: P5 có module `backend/engine/dat_check.py` (lệnh `python -m engine.dat_check`): đủ 4 kiểm đầu, thêm float và K11 ở mức cảnh báo vàng. Đo 16/12 trên 12 `.DAT` 12G của `pm.zip` (107 mảnh): 0 lỗi đỏ, 13 cảnh báo vàng (11 quãng sợi bỏ qua 7–13 kim ở giữa mảnh, 2 K11 ở MAU 11, dài nhất 47 kim). 15 `.DAT` G0 tìm lại được: 13 file 0 lỗi đỏ; 2 file gửi kiểu Jacquard (mã 101–104, chưa qua Dev.) báo đỏ đúng luật. Thiếu 2 gói G0.2.zip, G0.3.zip nên chưa chạy đủ 22 file. 2 file P4 đã ghi chữ (MAU 1, MAU 3) so với file gốc: 0 lỗi đỏ.

**Thứ tự cắt khi trễ:** UI-008 → ảnh PNG của P2 → K11 (để cảnh báo) → dấu tiếng Việt của P3 (miếng thử dùng chữ không dấu) → BUG-005. **Không cắt:** P1, phần so ô của P4, 4 kiểm đầu của P5, P6. Thiếu một trong các mục này thì buổi xưởng chỉ chạy Auto Process và đo mật độ trên bài cũ, không dệt file KnitAI.

## 5. Buổi xưởng 19–20/12 (tờ in)

Mang theo: laptop có bộ file P6, USB, thước, bàn hơi; người có mặt: David, thợ máy, thợ KnitPaint.

**Trước khi bật máy (bắt buộc đủ 7 điều kiện “Sẵn sàng dệt”):**

1. File KnitAI có chữ chỉ khác file bo cổ gốc trong vùng chữ (báo cáo so ô in kèm: ô đổi ngoài vùng = 0).
2. Bộ kiểm P5: 0 lỗi đỏ; mọi cảnh báo vàng đã đọc cùng thợ.
3. KnitPaint mở file đúng hướng, đúng màu, Auto Process chạy không báo lỗi; thợ KnitPaint xem lại kết quả Auto Process.
4. Bài gốc (chưa sửa) chạy Auto Process ra `.000` trước để làm mốc so sánh; giữ `.000` gốc để quay lại.
5. Thợ máy đứng máy suốt lượt đầu, chạy tốc độ thấp, sợi thử, chỉ 1 miếng.
6. Dừng ngay khi có tiếng lạ, đứt sợi, kẹt xe chạy, cò chạy sai vị trí. Không chạy lại file lỗi; ghi lại và mang về sửa.
7. Không nạp vào máy bất kỳ `.000` nào không do KnitPaint xưởng sinh ra.

**Thứ Bảy 19/12:**

1. Bài bo cổ gốc: mở trong KnitPaint, Auto Process, ghi lại các thông số Auto Process thợ dùng (chụp màn hình).
2. File KnitAI có chữ: mở, so với bài gốc trên màn KnitPaint, Auto Process, ghi lỗi hoặc cảnh báo nếu có.
3. Chép `.000` vào máy Weihuan WSG122SV, ghép `.SEQ` nếu cần (chụp màn hình FILE OPERATION, MACH. TUNE).
4. Dệt 1 miếng bo cổ 12G từ file KnitAI. Chụp ảnh mặt phải, mặt trái; ghi chữ có đọc rõ không, có sợi nổi dài, lỗ, đứt.
5. Đo mật độ ngay sau khi hơ (số mũi và số hàng trên 10 cm, đo trên phần trơn của miếng), để miếng nghỉ qua đêm.
6. Hỏi thợ 3 câu còn mở (`docs/thong-so-may/g0-to-in-thu-nap.md` mục 3): hướng chuyển mã 20/30 và 80/90; cột R3, R6 của Option Line là số cò thật hay chỉ mục và giá trị ở thân, bo; số kim giường 12G thật (đang tạm 576) và ngưỡng sợi nổi thợ chấp nhận.
7. Tùy chọn, nếu còn thời gian và thợ đồng ý: dệt 1 miếng 7G từ bài cũ để đo mật độ 7G.

**Chủ nhật 20/12:**

1. Đo lại mật độ miếng đã nghỉ khoảng 24 giờ; ghi cả hai số (sau hơ và sau nghỉ).
2. Họp duyệt G0 (CN tối hoặc sáng T2 21/12): **Go** (đi tiếp tuần 3), **Pivot** (đổi hướng, ví dụ chỉ dùng `.bmp`), **Stop** (dừng nhánh xuất máy, giữ công cụ mockup).

Kết quả ghi vào Phiếu thử trên Drive, `docs/thong-so-may/`, spec P3 (dệt thử) và `presets/machines.json` (mật độ, tuần 3).

## 6. Sau buổi xưởng: tuần 3–8

| Tuần | Việc |
|---|---|
| **3** (21–27/12) | Sửa theo kết quả buổi xưởng; nạp mật độ và số kim thật vào `machines.json`; nối Web UI sang engine Python; sao lưu thư viện mỗi đêm. |
| **4** (28/12–03/01) | UX 3 phương án Cơ bản, lưu vết sửa tay, hoàn thiện mockup và phiếu thông số; Option Line theo câu trả lời của thợ (R3, R6). |
| **5** (04–10/01) | Chuẩn bị G1: dệt thử thêm 1–2 mẫu (Jacquard 2–3 màu, mẫu biến tấu) qua cùng 7 điều kiện “Sẵn sàng dệt”. AI tiếng Việt đã 20/20 trên bộ luật tích hợp (14/12), chỉ đo lại nếu bật LLM. |
| **6** (11–17/01) G1 | UAT-01..05, đủ 3 mẫu dệt đạt. |
| **7** (18–24/01) | Đệm, sửa theo G1. |
| **8** (25–31/01) | Biến tấu một mẫu từ kho `.DAT` cũ (dat2png đã làm ở tuần 2). |
| **G2** (sau tuần 8) | Như cũ: xưởng dùng hằng tuần và có thợ KnitPaint cam kết thì mở v1.5. |

## 7. Đánh giá

### 7.1 Có làm kịp không

- Quỹ thời gian: chiều T3 đến 17:00 T6, khoảng 3,5 ngày, một người vibecode với 2 agent. P1, P2 (phần đọc), P4 có nền vững vì cấu trúc `.DAT` đã giải mã và bộ nén đã khớp từng byte; đây là việc chuyển và mở rộng code đã chạy, không phải nghiên cứu mới. Đánh giá: **kịp**.
- P3 (font có dấu) và P5 (bộ kiểm) là phần dễ trễ: font có dấu cần vẽ tay từng glyph và chỉnh theo nét tối thiểu; K11 phụ thuộc cách đọc cột cò, mà R3, R6 còn chờ thợ. Đánh giá: **kịp bản tối thiểu** (chữ không dấu nếu cần, K11 chỉ cảnh báo).
- Nối Web UI sang engine Python **không kịp và không cần** cho buổi xưởng; đã lùi sang tuần 3.
- Hạn mức Claude Code là điểm nghẽn có thật (đã hết tuần trước). Việc ngoài repo (tài liệu, tờ in, Dash Knit) để Chat Duet làm; Claude Code chỉ làm P1–P6.

### 7.2 Rủi ro

| Rủi ro | Mức | Giảm thế nào |
|---|---|---|
| Thiếu `.DAT` bo cổ cũ đã dệt đạt (P1 chế độ ghi vào file có sẵn, P4 và miếng dệt thử đều cần) | Cao | David lấy ở xưởng T7–CN (không có hạn trước đó); phần mềm P1–P6 làm bằng dữ liệu hiện có (`samples/bmp`, 22 `.DAT` G0, 12 `.DAT` 12G của `pm.zip`). Không lấy được thì buổi xưởng chỉ chạy Auto Process + đo mật độ trên bài cũ, không dệt file KnitAI; không tự tạo bo cổ mới từ đầu để dệt. |
| `.DAT` ghi sai làm máy chạy sai, gãy kim, kẹt xe chạy | Cao, hậu quả lớn | Chỉ đổi ô màu trong vùng chữ của bài đã dệt đạt; báo cáo so ô; bộ kiểm P5; KnitPaint Auto Process là lớp kiểm thứ hai; 7 điều kiện “Sẵn sàng dệt”; không tự ghi `.000`. |
| Gộp tính năng vào `main` khi chưa qua máy thật | Trung bình | Đầu ra `.DAT` gắn nhãn “thử nghiệm, chưa dệt kiểm chứng” tới khi buổi xưởng đạt; bộ kiểm chạy trên kho bài cũ như dữ liệu chuẩn; mỗi PR ghi số test. |
| Phình phạm vi khi vừa gỡ đóng băng | Trung bình | Tới 17:00 T6 chỉ làm P1–P6, UI-008, BUG-005. Việc mới ghi vào tuần 3. |
| Chữ không đọc được ở 12G (chữ nhỏ, sợi nổi trong chữ) | Trung bình | Xem trước trên ảnh P2 và màn KnitPaint; chọn chữ ngắn, cao tối thiểu theo IN5; kiểm float trước khi dệt. |
| Mật độ đo một miếng, nghỉ chưa đủ 24 giờ | Thấp | Đo hai lần (sau hơ, sau khoảng 24 giờ); ghi rõ điều kiện; tuần 5 đo thêm trên mẫu G1. |
| Thợ máy, thợ KnitPaint không có mặt cuối tuần | Trung bình | David chốt lịch khi tiện (tối đa trước T6 18/12); thiếu thợ thì không dệt, chỉ hỏi câu và chạy Auto Process. |
| Bộ kiểm báo lỗi giả trên bài cũ, hoặc bỏ sót | Trung bình | Bài đã dệt đạt là chuẩn: lỗi đỏ trên bài đó nghĩa là bộ kiểm sai. Thiếu kho bài cũ thì bộ kiểm chỉ ở mức cảnh báo, ghi rõ trong báo cáo. |

### 7.3 Việc chỉ David quyết

1. Lấy `.DAT` bo cổ 12G cũ đã dệt đạt (và kho 10–20 bài) ở buổi xưởng T7–CN 19–20/12 (không có hạn trước đó).
2. Chốt lịch xưởng T7 19/12, CN 20/12 và thợ có mặt.
3. Chữ cho miếng dệt thử: **đã chốt 17/12, chữ KHÔNG dấu, in hoa** (phần dấu tiếng Việt của P3 không dùng tuần này). Vị trí chữ trên bo cổ: **để ngẫu nhiên** (David chốt 17/12), không cố định trước.
4. Ngày họp duyệt G0 (CN tối 20/12 hay sáng T2 21/12).
5. Duyệt các tiêu chí G0 bổ sung ở mục 1 (Auto Process ra `.000`, dệt đạt 1 miếng bo cổ từ file KnitAI) là đề xuất, chưa chốt.
