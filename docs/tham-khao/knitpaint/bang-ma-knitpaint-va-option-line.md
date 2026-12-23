# Tài liệu Tham khảo Kỹ thuật: Bảng Mã Màu Mũi (Color Number) & Cột Chức Năng (Option Line) – Shima Seiki KnitPaint

> **ĐÃ THAY THẾ, TÀI LIỆU LỊCH SỬ (ghi chú 09/12/2026):** nguồn chính cho bảng mã và Option Line là `docs/ky-thuat/02-bang-ma-va-option-line.md` (đối chiếu Help SDS-ONE KnitPaint và 12 file `.DAT` thật `pm.zip`), định dạng file ở `docs/ky-thuat/03-dinh-dang-file.md`. Khi khác nhau thì theo `docs/ky-thuat/`. Các điểm trong file này đã bị Help và `pm.zip` bác bỏ hoặc cần sửa:
> - Mã `6`/`7`: Help gọi là **move** 1P trái/phải, không phải transfer.
> - Mã `9`: Help không ghi "không links".
> - `R3`: trong bản vẽ gốc là chỉ mục tổ hợp cò `1–127`; số cò thật lưu ở `.QFD`, không phải "số màu = số cò".
> - `R6`: `0` = số 5; `1–70` (không set-up), `1–120` (có set-up); không phải `1–44`, `0` = giữ nguyên.
> - `R11`: `1` = bật, **`4` = tắt**; không dùng `0`.
> - `L13`/`L14`: không có ở dòng SSG/SIG, nghĩa đổi theo loại máy (vd `L13` = Used Bed ở FIRST/SWG-X, Auto transfer ở máy WG).
> - Mã `12` không phải lệnh chung để bắt float mặt sau (mục 1, Ví dụ 2, mục 4.2 bên dưới đều ghi vậy): kim đang dệt mã `1` bắt sợi bằng `11`, kim đang dệt mã `2` mới dùng `12` (`02` mục 2.1, 23/12/2026).
> - Nhánh `claude/dat-writer-draft` không merge (David 07/12); sau G0 nếu làm `.DAT` sẽ viết mới trên `main`.

> **Mục đích:** Tài liệu tham chiếu chuẩn để đưa vào `docs/` của dự án **Knit_AI_Studio**, phục vụ đối chiếu bảng mã 0–255 trong chế độ **Studio Chuyên sâu**, hoàn thiện bộ ghi `.dat` (`claude/dat-writer-draft`) và chuẩn bị nền cho **v1.5 (mô phỏng luồng máy chạy)**.
>
> **Lưu ý xác minh:** Các mã dưới đây tổng hợp từ tài liệu công khai của hệ **Shima Seiki (SWG-V / SDS-ONE KnitPaint)** và hệ sinh thái mã nguồn mở **CMU Knitout**. Trước khi dùng để chạy máy thật trên **WEI HUAN WSG122SV** hoặc **JINHAO (Jomda) GD-H122S**, bắt buộc đối chiếu lại ít nhất 1 lần với 1 file `.dat` thật xuất từ bản KnitPaint/APEX đang cài tại xưởng.

---

## 1. Bảng Mã Màu Mũi Dệt Chuẩn KnitPaint (Color Number / Stitch Codes)

Trong KnitPaint, mỗi pixel trên vùng thiết kế (Canvas, Layer 0) mang một **chỉ số màu từ `0` đến `255`** (khớp 1-1 với định dạng ảnh **BMP 8-bit Indexed**). Khác với ảnh đồ họa thông thường, ở tầng lập trình dệt (Tầng 2), **chỉ số màu đại diện trực tiếp cho lệnh cơ khí của kim** tại hàng và cột đó.

| Nhóm lệnh | Mã màu | Tên lệnh (KnitPaint) | Ý nghĩa cơ khí trên giường kim chữ V (V-bed) | Ghi chú ứng dụng trong KnitAI |
| :--- | :---: | :--- | :--- | :--- |
| **MISS** | `0` | Miss | Bỏ mũi / ô nền trống | Nền ngoài hình mảnh hoặc vị trí không đan. |
| **MISS** | `16` | No needle selection | Không chọn kim (xe chạy qua không tác động kim) | Phân biệt với `0` ở một số cấu trúc đặc biệt. |
| **MISS** | `116` / `117` | Front / Back miss (with links) | Bỏ mũi mặt trước / mặt sau có xử lý links | Dùng khi giữ nguyên cấu trúc links liền kề. |
| **KNIT** | `1` | Front knit (jersey) | Đan 1 vòng mũi trên **giường kim trước** | Mũi cơ bản mặt phải (trơn). |
| **KNIT** | `2` | Back knit (reversed jersey) | Đan 1 vòng mũi trên **giường kim sau** | Mũi mặt trái; kết hợp `1` và `2` tạo bo Rib. |
| **KNIT** | `3` | Front / back knit (double jersey) | Đan đồng thời **cả 2 giường** (giường lệch 1/4 bước) | Dùng cho hàng đan toàn kim (all needle). |
| **KNIT** | `17` / `18` | Front / Back knit (kick back) | Đan trước / sau có thao tác kick back | Dùng ở biên hoặc cấu trúc đặc thù. |
| **KNIT** | `51` / `52` | Front / Back knit (without links) | Đan trước / sau **tắt tự động chuyển kim** | Dùng khi không muốn phần mềm tự chèn hàng transfer links. |
| **KNIT** | `118` / `119` | Front / Back knit (non auto-transfer) | Đan không tự động transfer (chủ yếu cho WG) | Kết hợp với cột `L13` (`31/51/81/91` hoặc `32/52/82/92`). |
| **TUCK** | `11` | Front tuck | Chập / bắt sợi trên **giường kim trước** | Dùng tạo hoa văn nổi hoặc bắt sợi. |
| **TUCK** | `12` | Back tuck | Chập / bắt sợi trên **giường kim sau** | **Lệnh chính để xử lý Float mặt sau** (`K9` Auto-Tuck). |
| **TUCK** | `41` | Front knit / back tuck (no links) | Giường trước đan, giường sau bắt sợi | Hay dùng trong Jacquard 2 giường / bắt sợi mặt sau. |
| **TUCK** | `42` | Front tuck / back knit (no links) | Giường trước bắt sợi, giường sau đan | Đối xứng với `41`. |
| **TUCK** | `88` | Front / back tuck | Bắt sợi đồng thời cả 2 giường | Tạo cấu trúc giữ sợi hai mặt. |
| **TRANSFER** | `6` | Front knit + Transfer 1P left | Đan giường trước rồi chuyển vòng sang trái 1 vị trí | Tạo dáng giảm/tăng mũi hoặc họa tiết lỗ. |
| **TRANSFER** | `7` | Front knit + Transfer 1P right | Đan giường trước rồi chuyển vòng sang phải 1 vị trí | Đối xứng với `6`. |
| **MOVE** | `61` / `71` | Front knit + Move 1P left / right | Đan trước + dịch 1 bước trái / phải | Lệnh tổ hợp hay dùng trong tạo dáng / linking. |
| **MOVE** | `9` | Back knit + Move 1P right | Đan sau + dịch 1 bước phải (không links) | Dịch mũi giường sau. |
| **MOVE** | `91`–`95` | Back knit + Move 1P–5P right | Đan sau + dịch phải từ 1 đến 5 vị trí kim | Phần mềm tự sinh trình tự racking tương ứng. |
| **CABLE** | `4`, `5` | Normal stitch knit (downside / upside) | Mũi vặn thừng cơ bản (nằm dưới / nằm trên) | Nhóm vặn thừng mặt trước (v2.1). |
| **CABLE** | `14`, `15` | Front stitch knit (downside / upside) | Phân biệt 2 cặp vặn thừng đứng sát nhau | Tránh ghép nhầm khi 2 dây vặn thừng liền kề. |
| **CABLE** | `150` | Cable joint code | Mã nối liên kết mũi vặn thừng | Đặt giữa các nhánh giao nhau của dây vặn thừng. |
| **FEEDER** | `13` | Auto yarn feeder point | Điểm đánh dấu cò dẫn sợi tự động | `121` = Color `1` + Auto yarn feeder point. |

---

## 2. Bảng Cột Chức Năng Option Line (Hai bên trái `L` & phải `R`)

Trong KnitPaint và file `.dat`, bao quanh vùng lưới mũi ở giữa là các cột dọc hẹp gọi là **Option Line** (`L1`–`L20` bên trái và `R1`–`R20` bên phải). Mỗi ô màu tại hàng `y` trên cột Option Line là một **tham số điều khiển phần cứng máy dệt** cho đúng hàng `y` đó.

### 2.1. Cột Option Line bên PHẢI (`R` – Điều khiển sợi, lặp & độ chặt)

| Cột | Tên chức năng | Ý nghĩa & quy tắc ghi mã màu |
| :---: | :--- | :--- |
| **`R1` / `R2`** | **Jump Economizer / Repeat** | Khai báo lặp lại một khối hàng (ví dụ lặp hàng bo cổ hoặc chu kỳ Jacquard) để rút gọn bản vẽ. |
| **`R3`** | **Yarn Carrier Change** | **Bắt buộc:** Mọi lệnh chọn hoặc đổi **bộ dẫn sợi (cò sợi)** cho hàng dệt phải ghi ở `R3` (số màu tương ứng số cò sợi, máy GD-H122S hỗ trợ tối đa 16 cò). |
| **`R6`** | **Stitch Size / Loop Length No.** | Chọn mã **độ chặt/lỏng của vòng mũi** (nhập mã màu `1`–`44` trỏ vào bảng độ chặt trên máy; `0` = giữ nguyên mức trước đó). |
| **`R8`** | **Yarn In / Yarn Out** | Lệnh đưa cò sợi vào vùng đan hoặc rút cò sợi ra vị trí nghỉ ở biên. |
| **`R10`** | **Gripper & Cutter** | Điều khiển cơ cấu kẹp và cắt sợi tự động khi đổi sợi hoặc kết thúc mảnh. |
| **`R11`** | **Stitch Presser (STP)** | Bật (`1`) hoặc tắt (`0`) chân vịt ép mũi giữa 2 giường kim. Lưu ý: thường **tắt** khi dệt `1×1 all needle`. |

### 2.2. Cột Option Line bên TRÁI (`L` – Điều khiển giường kim & lực kéo)

| Cột | Tên chức năng | Ý nghĩa & quy tắc ghi mã màu |
| :---: | :--- | :--- |
| **`L2`** | **Racking Position** | Điều khiển dịch ngang giường kim sau (tạo mũi lệch / racking). Nếu hàng đó đã dùng mã mũi có sẵn lệnh dịch (như `91`–`95`), phần mềm tự tổ chức bước racking nên không cần ghi tay `L2`. |
| **`L10`** | **Knit Takedown** | Chỉnh mức **lực kéo của con lăn kéo vải** cho các hàng đan (Knit) — trỏ vào bảng mức lực kéo trên máy (máy GD-H122S có 31 mức). |
| **`L11`** | **Transfer Takedown** | Chỉnh mức lực kéo con lăn riêng cho các hàng chuyển kim (Transfer) để tránh kéo đứt vòng sợi đang chuyển. |
| **`L13`** | **Special Knit Mode** | Cài chế độ đan đặc biệt (ví dụ ống `1×1 tubular` hoặc kết hợp mã `118`/`119` để tắt auto-transfer). |
| **`L14`** | **Elastic Yarn Advancing Amount** | Điều chỉnh độ căng sợi thun (`1`–`31`, thường đặt mức ~70% cho bo cổ tay/bo chun). |
| **`L17`** | **Racking Adjustment** | Tinh chỉnh vi bước dịch giường kim (`1`–`2`). |

---

## 3. Hai ví dụ đọc hiểu nhanh trên lưới KnitPaint

### Ví dụ 1: Bo cổ Rib 1×1 cơ bản (1 màu sợi)
- **Vùng lưới mũi (Canvas):** Xen kẽ lặp lại `[1, 2, 1, 2, 1, 2, ...]` (một mũi giường trước `1`, một mũi giường sau `2`).
- **Cột Option Line đi kèm trên hàng đó:**
  - `R3 = 1` (dùng cò sợi số 1).
  - `R6 = 10` (mã độ chặt dành riêng cho phần bo, thường chặt hơn phần thân).
  - `L10 = 15` (mức lực kéo con lăn phù hợp cho bo).
  - `R1/R2`: đặt vòng lặp (economizer) nếu muốn máy lặp lại N hàng bo mà không cần vẽ đủ N hàng.

### Ví dụ 2: Một hàng Jacquard 2 màu có xử lý Float bằng Back Tuck
- Giả sử 1 hàng hoa văn (1 course hiển thị) gồm **2 lượt chạy cò sợi**:
  - **Lượt 1 (`R3 = 1` – sợi nền):** Các kim mang màu nền ghi `1` (Front knit); các kim mang màu họa tiết ghi `0` (Miss), nhưng nếu đoạn `0` kéo dài vượt ngưỡng `L_max` thì chèn `12` (Back tuck) xen kẽ ở giường sau để bắt đoạn sợi trôi.
  - **Lượt 2 (`R3 = 2` – sợi họa tiết):** Các kim mang màu họa tiết ghi `1` (Front knit); các kim mang màu nền ghi `0` (Miss) hoặc chèn `12` (Back tuck) ở đoạn trôi dài.
- *(Lưu ý: Nếu xưởng chạy Jacquard mặt sau **Birdseye**, lượt chạy cò sợi sẽ đan xen kẽ `2` ở giường sau theo quy luật mắt chim thay vì để `0`/`12`.)*

---

## 4. Nguồn tham chiếu & Checklist đối chiếu cho Claude

### 4.1. Tài liệu & kho mã nguồn mở đã xác minh
- **SWG-V Color Number Reference Guide:** `https://www.scribd.com/document/898660427/sds-ONE-ALL-COLOR-INPIOOIFJNDKJHDIUHEUHBDU`
- **Shima Seiki Knit CAD Overview (Option Lines & Color Numbers):** `https://www.scribd.com/document/474351470/knit-paint-pdf`
- **Shima Seiki Automatic Software Manual (72 trang):** `https://www.scribd.com/document/739414650/Shima-Seiki`
- **SHIMANAVI – Basic of Knit Programming Master:** `https://lms.shimaseiki.com/course/view.php?id=3785`
- **Python `knitout_to_dat_python` (MIT):** `https://github.com/mhofmann-Khoury/knitout_to_dat_python`
- **Python `virtual_knitting_machine` & `knitout_interpreter`:** `https://github.com/mhofmann-Khoury`
- **MediaInteractionLab `knittingutils` (quy ước stitch/speed/carrier trên SWG):** `https://github.com/MediaInteractionLab/knittingutils`

### 4.2. Checklist 4 điểm cần Claude đánh giá khi đọc file này
1. **Đối chiếu `claude/dat-writer-draft`:** Bảng ánh xạ lệnh mũi → mã màu và các cột Option Line (`R3`, `R6`, `L10`, `L11`, `L2`) trong bộ ghi `.dat` nháp hiện tại có khớp với bảng chuẩn ở Mục 1 và Mục 2 chưa?
2. **Đối chiếu Palette chế độ Chuyên sâu (UI):** Các mã `0–39` hiện tại trong Studio Chuyên sâu có chỗ nào đang gán lệch với chuẩn (`0=Miss`, `1=Front Knit`, `2=Back Knit`, `3=Both Knit`, `11=Front Tuck`, `12=Back Tuck`, `16=No selection`, `4/5=Cable`, `6/7=Transfer`) không?
3. **Đánh giá mức độ sẵn sàng cho `K9` (Auto-Tuck):** Đã đủ rõ để thiết kế tầng chuyển đổi từ *Lưới màu (Tầng 1)* sang *Lưới mũi có chèn `12` (Back Tuck)* ở v1.5 chưa?
4. **Cập nhật câu hỏi xác minh ở `P1`:** Khi anh lấy được 1 file `.dat` thật từ máy ở nhà, cần kiểm chứng chính xác những cột Option Line nào trước tiên (`R3`, `R6`, `L10`)?
