# Log kiểm thử KnitAI Studio

File này chỉ giữ mục còn mở; mục đã đóng nằm ở `ISSUES-da-dong.md`. Mã mới = số lớn nhất ở **cả hai file** cộng 1. Trước khi ghi, tìm trùng ở cả hai file. Khi đóng một mục, Claude chuyển cả dòng bảng và khối chi tiết sang file kia. Lỗi đã đóng tái phát: tạo mục mới, ghi "Tái phát AG-0XX".

| Mã | Loại | Mức độ | Trạng thái | Tiêu đề |
|---|---|---|---|---|
| AG-015 | Tài liệu lệch code | Cao | Chờ G0/xưởng (nhãn 20/30 = knit + transfer và mã 80/90 đã có ở PR #66; còn chờ xưởng chốt hướng chuyển; kiểm 14/12) | Mã 20/30 ghi là transfer thuần (thiếu knit +) và bảng mã thiếu cặp transfer thuần 80/90 |
| AG-017 | Tài liệu lệch code | Trung bình | Sửa một phần (PR #66, #125: đã thêm 8, 80, 90, 122–124; 21/12 thêm 99, 231/232/243 vào nhóm `control`; nhóm mở rộng và 61/71 chờ xưởng) | Thiếu nhiều mã KnitPaint trong stitch-codes.json (8, 99, 122–124, nhóm transfer/move, package) và 61/71 không có ở bảng 02 |
| AG-018 | Tài liệu lệch code | Nghi vấn | Sửa một phần (PR #66 sửa 216/217; còn 9, 17/18, 91–95, 118/119 chờ xưởng) | Nhãn và ghi chú phạm vi dòng máy của mã 9, 17/18, 91–95, 118/119, 216/217 lệch với Help KnitPaint |
| AG-019 | Tài liệu lệch code | Cao | Sửa một phần (R6, R7, R11 đã sửa ở PR #66; còn R3 chờ G0/xưởng; kiểm 14/12) | Nghĩa và dải giá trị các cột Option Line R3, R6, R7, R11 trong option-lines.json lệch Help SSG/SIG và pm.zip |
| AG-020 | Tài liệu lệch code | Nghi vấn | Sửa một phần (PR #125: đã thêm R2, R4, R16, L20 và giá trị R5, R8, R9; các cột theo dòng máy chờ xưởng) | Các cột Option Line L1, L3, L4, L12–L14, R1/R2, R8, R10, R13, R15 lệch mô hình/dòng máy và thiếu R4, R16, L20 |
| AG-021 | Tài liệu lệch code | Nghi vấn | Chờ G0/xưởng (KnitPaint xong ở G0 & PR #103; còn HQ-PDS/Raynen) | Bảng màu hiển thị stitch-codes.json và BMP xuất không khớp Table1.cot mặc định của KnitPaint |
| AG-106 | Đề xuất sửa | Trung bình | Mới | Bỏ màn Dáng & nhảy size: thiếu nhảy size cho mẫu vẽ trong app theo số đo, so kim/hàng từng size |
| AG-107 | Đề xuất sửa | Nghi vấn | Mới | Hoa văn nhiều màu phủ hàng bo: sợi dài có thể nằm trước mặt vải ở kim mã 2 |
| AG-108 | Bug | Trung bình | Mới | Tự chèn mũi bắt sợi đè lên mũi sửa tay, file `.DAT` dệt mũi nền ở kim đó mà không báo |
| AG-109 | Đề xuất sửa | Thấp | Mới | Mẫu Studio chèn mũi bắt sợi trước 23/12 giữ mã 11 ở hàng bo, nút Tự chèn không đổi lại |
| AG-110 | Bug | Trung bình | Mới | Bấm Tạo mẫu mới khi đang làm dở bài Tạo mẫu mới: mất số đo, tên, mô tả mà không hỏi |
| AG-111 | Nghi vấn | Trung bình | Mới | Mã mũi 200 (và mã chưa có trong bảng): prototype chặn ở bước 4, app không báo ở bước Kiểm tra lẫn Xuất xưởng |

---

### AG-015 Mã 20/30 ghi là transfer thuần (thiếu knit +) và bảng mã thiếu cặp transfer thuần 80/90
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:187-206`, `frontend/src/components/views/StudioView.tsx:44,218`, `frontend/src/lib/i18n/en.ts:113-114`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (Ý chính dòng 9, mục 2 dòng 37, mục 6 dòng 103); `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md` mục 4 dòng 66
- Cách tái hiện: Kiểm tra cặp `20/30` và tìm mã `80/90` trong 41 phần tử của `stitch-codes.json`, đồng thời kiểm tra `STAMPS.cable` ở `StudioView.tsx`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `stitch-codes.json:187-206` gán `20` = `"Chuyển kim trước → sau"` (`"Transfer front to back"`), `30` = `"Chuyển kim sau → trước"` (`"Transfer back to front"`), `note` ghi *"tài liệu KnitPaint không liệt kê"* (lấy theo `knitout_to_dat_python`); hoàn toàn **không có mã `80`, `90`**; `StudioView.tsx:44` (`STAMPS.cable`) đặt `20/30` vào hàng vặn thừng và dòng 218 vẽ ký hiệu chéo theo `t === 20 || t === 30 || t === 6 || t === 7`.
  - Trong tài liệu `02` mục 2 dòng 37 (`[Đã kiểm chứng]` theo Help KnitPaint): `20, 30` là **`Front/back knit + transfer`** (vừa dệt vừa chuyển), còn transfer thuần (không dệt) là **`80, 90`** (nêu tại mục 6 dòng 103 cần bổ sung sau G0).
- Bằng chứng:
  - `stitch-codes.json:188-195`: `"code": 20, "group": "transfer", "vi": "Chuyển kim trước → sau", "note": "...tài liệu KnitPaint không liệt kê."`; thiếu hẳn `"code": 80` và `"code": 90` trong danh sách 41 mã.
  - `02-bang-ma-va-option-line.md:37`: `| 20, 30 | Front/back knit + transfer | | ghi "transfer F→B/B→F" | **Lệch**: transfer thuần (không dệt) là **80, 90** |`.
- Gợi ý giải pháp: Chờ kiểm tra file `.DAT` thật từ xưởng ở G0 để chốt nghĩa `20/30` và bổ sung `80/90` cùng ký hiệu vẽ trong `StudioView`.
- Bằng chứng thêm (23/12/2026, thấy khi làm AG-023): Help `AutoSoftE.chm/SES/Col_No_explantion/S_col_20_21.htm` ghi `20` = front knit + transfer, `30` = back knit + transfer, chuyển sau khi dệt; bảng khai triển jacquard S.Jersey và mã thật `LIntarsia.dll` dùng `20` để đưa vòng từ trước ra sau, `30` từ sau ra trước. Chưa đối chiếu `80/90`.
- Trạng thái: Chờ G0/xưởng (nhãn 20/30 = knit + transfer và mã 80/90 đã có ở PR #66; còn chờ xưởng chốt hướng chuyển; kiểm 14/12)

### AG-017 Thiếu nhiều mã KnitPaint trong stitch-codes.json (8, 99, 122–124, nhóm transfer/move, package) và 61/71 không có ở bảng 02
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:40-413` (41 mã)
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 2 (dòng 31, 34, 37–38, 41, 43–44, 49–52), mục 6 dòng 103; nguồn cũ `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md` mục 1
- Cách tái hiện: Đối chiếu tập 41 mã trong `stitch-codes.json` với toàn bộ mã liệt kê ở mục 2 của `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Tập mã trong `stitch-codes.json` (41 mã): `[0, 1–7, 9, 11–18, 20, 30, 41, 42, 51, 52, 61, 71, 88, 91–95, 101, 102, 116–119, 121, 150, 216, 217]`.
  - Tài liệu `02` có nhưng code chưa có: `8` (Back knit + move 1P trái, mục 6 dòng 103), `80/90` (transfer thuần — xem AG-015), `99` (Links process code — mã xuất hiện nhiều nhất trong 737 `.PAK`, mục 6 dòng 103), `122–124` (màu 2–4 + điểm cò, dòng 34), nhóm transfer/move theo bước (`21–26, 31–36, 43–49, 53–59, 68, 69`, dòng 38), nhóm split mở rộng (`106–109, 126–129`, dòng 44), mã package (`231, 232` slide, `243` Partial Knit, dòng 49–50). Ngoài ra tài liệu còn liệt kê các mã đang để `[Chưa biết]`: `65–67, 75–77, 85–87, 95–97` (Help tự ghi 2 nghĩa, dòng 41) và 16 mã thấy trong `.PAK` nhưng không có trong Color No. List (`125, 155–159, 167–169, 179, 190, 199, 229, 230, 242, 247, 248`, dòng 52).
  - Chiều ngược lại (code có nhưng bảng mục 2 của `02` không liệt kê): `61, 71` (`stitch-codes.json:244-258`, kế thừa từ tài liệu nguồn cũ `bang-ma-knitpaint-va-option-line.md` mục 1).
- Bằng chứng:
  - Đếm trực tiếp danh sách `"code"` trong `stitch-codes.json:41-412` được 41 mã; đối chiếu dòng 23–52 của `02-bang-ma-va-option-line.md`.
- Gợi ý giải pháp: Sau G0 khi biết đúng loại máy ở Select Machine, bổ sung các mã thiếu thực sự cần thiết (`8, 80, 90, 99`, `122–124`...) và kiểm tra lại nguồn của `61/71`.
- Trạng thái: Sửa một phần (PR #66, #125: đã thêm 8, 80, 90, 122–124; 21/12 thêm 99, 231/232/243 vào nhóm `control`; nhóm mở rộng và 61/71 chờ xưởng)

### AG-018 Nhãn và ghi chú phạm vi dòng máy của mã 9, 17/18, 91–95, 118/119, 216/217 lệch với Help KnitPaint
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Nghi vấn
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:109-116,171-186,267-316,357-376,393-412`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (mục 2 dòng 32, 36, 41, 46, 48 và mục 6 dòng 103)
- Cách tái hiện: So sánh `vi`, `en`, `note` của các mã `9`, `17/18`, `91–95`, `118/119`, `216/217` trong `stitch-codes.json` với cột Help & Ghi chú ở mục 2 của `02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Mã `9` (`stitch-codes.json:110-115`): ghi `"Dệt trái + dịch phải 1 (không links)"` / `"Back knit + move 1 right (no links)"`, còn `02` dòng 32 ghi Help không gắn `"no links"` cho mã `9`.
  - Mã `91–95` (`268-316`): ghi `note` `"Chuỗi 91–95 còn nghi vấn"`, còn `02` dòng 32 ghi Help khớp chuỗi `Back knit + move 1P–5P phải` (riêng mã `95` giao với nhóm `95–97` `[Chưa biết]` do Help ghi 2 nghĩa ở dòng 41).
  - Mã `17/18` (`172-185`): chỉ ghi `kick back`, còn `02` dòng 36 ghi ở SSG/SIG Help còn có nghĩa thứ hai `"loose 2nd stitch (only SIG)"`.
  - Mã `118/119` (`358-376`): `note` chỉ ghi `"Đi kèm cột L13"`, chưa nêu giới hạn **chỉ dùng cho SWG-V, SWG021/041**, không dùng cho máy flat thường (`02` dòng 46).
  - Mã `216/217` (`394-412`): `note` ghi *"tài liệu KnitPaint không có mã này"*, trong khi `02` dòng 48 và mục 6 dòng 103 nêu Help có mã `216, 217` (`Miss + carrier độc lập`), nhưng **chỉ cho LAPIS, SWG021/041**.
- Bằng chứng:
  - `stitch-codes.json:112-113` (`"(không links)"`), `274` (`"Chuỗi 91–95 còn nghi vấn"`), `364` (`"Đi kèm cột L13."`), `400` (`"tài liệu KnitPaint không có mã này."`) đối chiếu `02-bang-ma-va-option-line.md:32,36,41,46,48,103`.
- Gợi ý giải pháp: Gắn phạm vi dòng máy và sửa các `note` sau khi xưởng chốt loại máy trong KnitPaint ở G0.
- Trạng thái: Sửa một phần (PR #66 sửa 216/217; còn 9, 17/18, 91–95, 118/119 chờ xưởng)

### AG-019 Nghĩa và dải giá trị các cột Option Line R3, R6, R7, R11 trong option-lines.json lệch Help SSG/SIG và pm.zip
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Vị trí:
  - Code: `frontend/src/lib/knit/option-lines.json:145-153` (`R3`), `165-173` (`R6`), `175-183` (`R7`), `215-223` (`R11`); `frontend/src/components/views/StudioView.tsx:613-619`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (Ý chính dòng 9, mục 1.4 dòng 16, mục 4 dòng 82, 85, 86, 90, mục 6 dòng 104)
- Cách tái hiện: Đối chiếu 4 cột ưu tiên/được nêu đích danh (`R3, R6, R7, R11`) trong `option-lines.json` với bảng Option Line mục 4 của `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - **`R3`** (`option-lines.json:145-153`): `status: "both"`, `doc: "Bắt buộc ghi cò dẫn sợi (tối đa 16 cò)"`, `ref: "Số cò 1–10; hai cò ghép chữ số..."`. Tài liệu `02` dòng 16, 82 (`[Đã kiểm chứng]` Help + `pm.zip` + `.PAK`): trong bản vẽ gốc KnitPaint, `R3` là **chỉ mục tổ hợp cò `1–127`** (cò thật gán ở `.QFD`), còn `pm.zip` chứa `2–9` (đa số `5`) và `.PAK` chứa `1, 2, 8, 10, 91–95` → hai mô hình (bản vẽ gốc vs sau Auto Process) khác nhau và số `8`/`10` không phải giới hạn thật.
  - **`R6`** (`option-lines.json:165-173`): `status: "both"`, `doc: "Mã 1–44 trỏ bảng độ chặt của máy; 0 giữ mức trước"`. Tài liệu `02` dòng 85: Help SSG/SIG ghi **`0 = số 5`**, dải **`1–70`** (không set-up) hoặc **`1–120`** (có set-up); `.PAK` chứa `1–34, 99, 100, 255`; `pm.zip` có `5` (thân) và `15/24/21/13/14` (bo/bắt/chuyển mũi) → lệch cả dải giá trị (`1–44` vs `1–70/1–120`) lẫn nghĩa của `0`.
  - **`R7`** (`option-lines.json:175-183`): `status: "ref"`, `vi: "Drop sinker"`, `ref: "0 chuẩn, 11 drop sinker"`. Tài liệu `02` dòng 86: Help SSG/SIG ghi **`11/21 set-up needle ON/OFF`, `12 cast-off`** → lệch hoàn toàn nghĩa cột.
  - **`R11`** (`option-lines.json:215-223`): `status: "conflict"`, `doc: "1 = bật, 0 = tắt"`, `ref: "101 = bật, 0 = tắt"`. Tài liệu `02` dòng 90: Help SSG/SIG ghi **`1` SP ON, `2/3` ON + tắt 1 hệ, `4` OFF, `5, 6`**; dữ liệu thật `pm.zip` chỉ có `1` hoặc `4` (không có `101`) và `.PAK` có `1, 4, 99` → cả hai nguồn cũ trong app đều lệch giá trị OFF (`4`).
- Bằng chứng:
  - `option-lines.json:145-223` đối chiếu `02-bang-ma-va-option-line.md:16,82,85,86,90,104`.
- Gợi ý giải pháp: Chờ G0 chốt loại máy và mô hình bản vẽ gốc vs `.QFD`/Auto Process rồi sửa `R3, R6, R7, R11` trong `option-lines.json`.
- Trạng thái: Sửa một phần (R6, R7, R11 đã sửa ở PR #66; còn R3 chờ G0/xưởng; kiểm 14/12)

### AG-020 Các cột Option Line L1, L3, L4, L12–L14, R1/R2, R8, R10, R13, R15 lệch mô hình/dòng máy và thiếu R4, R16, L20
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Nghi vấn
- Vị trí:
  - Code: `frontend/src/lib/knit/option-lines.json:4-143,155-163,185-213,225-244` (24 mục)
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 1.2–1.5 (dòng 14–17), mục 4 (dòng 67–92), mục 6 (dòng 104–105)
- Cách tái hiện: Đối chiếu toàn bộ 24 cột trong `option-lines.json` với bảng 22 dòng cột `L`/`R` ở mục 4 của `02-bang-ma-va-option-line.md` (lưu ý mục 4 dòng 67 ghi rõ nhóm máy SSG/SIG trong tài liệu là suy luận gần nhất, vì loại máy ở xưởng vẫn `[Chưa biết]`).
- Thực tế / Mong đợi (dẫn mục spec):
  - **Khác mô hình / nghĩa theo SSG/SIG**:
    - `L1` (`5-13`) và `R1` (`135-143`) lấy giá trị `6/7` làm `"Hướng chạy xe"`; `02` dòng 17, 71, 81 nêu `6/7` là chế độ Direction khi vẽ Option Line, còn ở SSG/SIG `L1` là loại thao tác (`1/2, 3/7, 8, 9–11, 20, 31–36, 61/62, 200`), còn `R1/R2` là `Jump Economizer` (tối đa 31; JSON gộp nhãn `"Hướng chạy xe / lặp hàng"` ở `R1` và không có mục riêng cho `R2` dù `pm.zip` có `R2 = 102` ở 77,4%).
    - `L3` (`25-33`): code ghi `"0 = chuẩn, 1 = all-needle"`, còn Help (`02` dòng 73) là `0=½P, 1=¼P, 2=0P, 3=1×1 rib`.
    - `L12` (`95-103`): code ghi `"10 = split hook"`, còn `pm.zip` có `L12 = L11 + 10` (`[Chưa biết]` nghĩa, `02` dòng 77).
    - `R10` (`205-213`): code ghi `"Số cò khi đưa vào; 100 + số cò khi rút ra"`, còn Help SSG/SIG (`02` dòng 89) là `41–42 auto gripper, 1–4, 11–14, 21–24, 30/31/33`.
    - `R13` (`225-233`): code ghi `"Apply stitch to transfer"`, còn Help (`02` dòng 91) là `1–70/1–120` chỉ dùng cho mã `"different loop length"`.
    - `R15` (`235-243`, `"Thao tác hook"`): chỉ có từ `knitout_to_dat_python`, không xuất hiện trong bảng SSG/SIG mục 4 của `02`.
  - **Gán chung mọi máy dù tài liệu nêu phụ thuộc loại máy**: `L4` (`35-43`) ghi `10/11` vốn chỉ có ở New SES-S WG (SSG/SIG dùng `0 trái, 1 phải, 130/131/140/141`, dòng 74); `L13, L14` (`105-123`) không có ở SSG/SIG và đổi nghĩa theo loại máy (dòng 14, 78).
  - **Cột thiếu trong code hoặc thiếu giá trị**: `option-lines.json` thiếu hoàn toàn **`R4`** (số hệ thống/hàng `0–5`, `61–64/71–74`, `11/12`, dòng 83), **`R16`** (`1 phải, 2 trái; 81/82 air; 201/202`, dòng 92), **`L20`** (số package `.PAK`, dòng 80). Riêng **`R8`** (`185-193`) có mặt trong JSON (`status: "conflict"`) nhưng thiếu giá trị `31 yarn-out, 32 yarn-in` của Help SSG/SIG (đồng thời lưu ý cột "App" tại `02` dòng 87 ghi `R8` "thiếu" dù JSON đã khai mục `R8`).
- Bằng chứng:
  - Danh sách 24 cột trong `option-lines.json:4-244` và bảng mục 4 dòng 69–92 của `02-bang-ma-va-option-line.md`.
- Gợi ý giải pháp: Sau G0 khi biết loại máy KnitPaint ở xưởng, tách `option-lines.json` theo máy, bổ sung `R4, R16, L20` và mã `31/32` cho `R8`.
- Trạng thái: Sửa một phần (PR #125: đã thêm R2, R4, R16, L20 và giá trị R5, R8, R9; các cột theo dòng máy chờ xưởng)

### AG-021 Bảng màu hiển thị stitch-codes.json và BMP xuất không khớp Table1.cot mặc định của KnitPaint
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Nghi vấn
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:46,54,62,70,78,88,98,122,130,168`, `backend/engine/bmp_export.py:53-58,125-134`, `backend/app/api/export.py:9-10,39`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 3 (dòng 55–63)
- Cách tái hiện: So sánh trường `"color"` của từng mã trong `stitch-codes.json` và bảng màu 8-bit trong `bmp_export.py` với giá trị `Table1.cot` nêu ở mục 3 của `02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `stitch-codes.json` gán màu hiển thị UI riêng (`0: #ffffff`, `1: #e5493a`, `2: #3e9b4f`, `3: #e7c43c`, `4: #36a18f`, `5: #3ebba7`, `6: #f39c6b`, `11: #8e44ad`, `12: #c39bd3`, `16: #9aa5b1`); `bmp_export.py:53-58,125-134` xuất 8-bit dùng bảng màu sợi của mẫu (`index_offset=0`), chưa có profile dùng palette `Table1.cot`; `export.py:9-10,39` gán ô ngoài mảnh `-1` là màu trắng ở cuối palette.
  - Trong tài liệu `02` mục 3 (`[Đã kiểm chứng]` từ `KnitPaint/Table1.cot`): liệt kê `0: #000000`, `1: #ff0000`, `2: #00ff00`, `3: #ffff00`, `4: #0000ff`, `5: #ff00ff`, `6: #00ffff`, `11: #ff67bd`, `12: #906cb4`, `16: #51ffde`, `99: #7f0000`; đồng thời ghi mục 63 rằng cần có thêm biến thể BMP dùng Table 1 khi thử nạp máy (câu hỏi N8) để phân biệt phần mềm đọc theo chỉ số hay theo RGB.
- Bằng chứng:
  - Khác nhau cả 10/10 mã nêu mẫu giữa `stitch-codes.json` (`0=#ffffff`, `1=#e5493a`...) và `02-bang-ma-va-option-line.md:58` (`0=#000000`, `1=#ff0000`...); mã `99` (`#7f0000`) chưa có trong `stitch-codes.json`.
- Gợi ý giải pháp: Giữ nguyên màu UI dễ nhìn; sau khi thử nạp BMP ở G0 (N8), cân nhắc bổ sung tuỳ chọn xuất BMP theo `Table1.cot` nếu phần mềm CAD đọc theo RGB.
- Trạng thái: Chờ G0/xưởng (KnitPaint xong ở G0 & PR #103; còn HQ-PDS/Raynen)

### AG-106 Bỏ màn Dáng & nhảy size: thiếu nhảy size cho mẫu vẽ trong app theo số đo
- Ngày giờ (giờ VN): 22/12/2026, Claude, `main` 9f5c8b1
- Loại: Đề xuất sửa
- Mức độ: Trung bình
- Vị trí: màn `#tinh-dang` đã gỡ; API `POST /api/shaping/grade` còn (`lib/garment/pieces.ts` dùng cho Áo 3D)
- Cách tái hiện: nhảy size chỉ còn cho `.DAT` (Studio `.DAT` bước Bố trí, đổi khổ theo nguyên chu kỳ). Mẫu vẽ trong app đổi size ở Tạo mẫu mới bước 2 (bảng số đo S/M/L/XL) nhưng không có bảng so kim/hàng giữa các size sau khi vẽ.
- Thực tế / Mong đợi: mong đợi David chốt có dựng lại không, hay dùng đường sửa từ `.DAT` đã dệt đạt là đủ.
- Trạng thái: Mới

### AG-107 Hoa văn nhiều màu phủ hàng bo: sợi dài có thể nằm trước mặt vải ở kim mã 2
- Ngày giờ (giờ VN): 23/12/2026 12:45, Claude, thấy khi làm AG-023
- Loại: Đề xuất sửa
- Mức độ: Nghi vấn (suy luận từ Help, chưa dệt)
- Vị trí: `backend/engine/dat_layers.py` (`_course`); hàng bo: `frontend/src/lib/knit/engine.ts` (`isRibRow`, `stitchBase`)
- Cách tái hiện: mẫu Studio có hoa văn hai màu phủ cả hàng bo, xuất `.DAT`, xem hàng bo.
- Thực tế / Mong đợi: kim mã 2 giữ vòng ở giường sau nên sợi không dệt đi qua trước vòng đó. KnitPaint khi tự khai triển jacquard S.Jersey chuyển vòng quanh mũi mã 2 (20 trước, 30 sau) để giấu sợi ra sau vải; file của app không có hai lượt chuyển này. Mong đợi: báo Vàng khi hàng bo có từ hai màu, hoặc vẽ đủ lượt chuyển.
- Bằng chứng: Help `AutoSoftE.chm/Intarsia_Jacquard/Others/structure_dev_table.htm`, dòng mã 2 và ghi chú RE1; `docs/ky-thuat/02` mục 2.1.
- Gợi ý giải pháp: hỏi xưởng có dệt hoa văn trên bo 1×1 không; trước mắt thêm cảnh báo vào bộ luật kiểm chung (bước 1).
- Trạng thái: Mới

### AG-108 Tự chèn mũi bắt sợi đè lên mũi sửa tay, file `.DAT` dệt mũi nền ở kim đó mà không báo
- Ngày giờ (giờ VN): 23/12/2026 12:45, Claude, thấy khi làm AG-023
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/knit/engine.ts` (`autoTuck`); lớp nền gửi khi xuất là `P.sbase`: `frontend/src/components/views/ExportView.tsx`, `frontend/src/lib/garment/fabric.ts`
- Cách tái hiện: Studio 12G nền mã 1, sửa tay sáu mũi thành mã 2 giữa một quãng sợi dài, bấm Tự chèn mũi bắt sợi, xuất `.DAT`.
- Thực tế / Mong đợi: mũi bắt sợi rơi đúng kim đó thì thay luôn mã 2, file dệt mã 1 ở cả sáu mũi, không báo. Mong đợi: kim vẫn dệt mã 2 (mũi bắt sợi khi đó là 12) hoặc mũi bắt sợi tránh sang kim bên.
- Bằng chứng: chạy `autoTuck` rồi `write_piece` trên lưới 40 × 20, đọc lại file: lớp mũi là 11, mã dệt dưới mũi bắt sợi là 1.
- Gợi ý giải pháp: lớp nền gửi khi xuất gồm cả mũi sửa tay không phải bắt sợi; `autoTuck` chọn 11 hay 12 theo lớp đó.
- Cập nhật 23/12/2026 (bước 0 hồ sơ bài dệt): app báo “Đè lên n mũi sửa tay” mỗi lần chèn ở Studio và Xuất xưởng. Cách chèn chưa đổi, sửa ở bước 1.
- Trạng thái: Mới

### AG-109 Mẫu Studio chèn mũi bắt sợi trước 23/12 giữ mã 11 ở hàng bo, nút Tự chèn không đổi lại
- Ngày giờ (giờ VN): 23/12/2026 14:05, Claude, thấy khi chốt AG-023
- Loại: Đề xuất sửa
- Mức độ: Thấp (chỉ mẫu đã lưu có hoa văn phủ hàng bo; phiếu xuất đã cảnh báo)
- Vị trí: `frontend/src/lib/knit/engine.ts` (`autoTuck`); `frontend/src/lib/knit/checks.ts` (`checkGrid`) chưa có luật mũi bắt sợi khác giường, luật này mới có ở máy chủ (`catch_on_other_bed` trong `backend/engine/dat_layers.py`)
- Cách tái hiện: mở ở Studio một mẫu lưu trước 23/12 có mũi 11 trên kim mã 2 ở hàng bo, xem AI kiểm.
- Thực tế / Mong đợi: mũi 11 cũ đã chia ngắn quãng sợi, nên không còn dòng sợi dài và nút Tự chèn không hiện; AI kiểm chỉ báo chung “Bo lệch n mũi”, đếm cả mũi đúng giường. Mong đợi: nêu số mũi sai giường và có nút đổi 11 thành 12.
- Bằng chứng: chạy `autoTuck` trên ba mẫu thử có mũi cũ (12G bo gấu, 7G bo gấu, 12G bo viền): thêm 0 mũi, vẫn 60, 120, 10 mũi sai giường. `retuck` trên các hàng đó thì còn 0.
- Gợi ý giải pháp: đưa luật này vào bộ luật kiểm chung (bước 1), kèm nút sửa. Trong lúc chờ: tô mã 12 ở Lớp mũi, chế độ Chuyên sâu; hoặc dời hoa văn, hàng bị đụng được chèn lại đúng mã.
- Trạng thái: Mới

### AG-110 Bấm Tạo mẫu mới khi đang làm dở bài Tạo mẫu mới: mất số đo, tên, mô tả mà không hỏi
- Ngày giờ (giờ VN): 23/12/2026 15:20, Claude, khi sửa prototype theo bản rà giao diện 22/12 (lỗi 4)
- Loại: Bug
- Mức độ: Trung bình (mất bài nhập dở, không mất file)
- Vị trí: `frontend/src/components/views/LibraryView.tsx:131` (`newDesign`), `LibraryView.tsx:98` (Biến tấu), `StudioView.tsx:88`, `ExportView.tsx:55`: đều gọi `app.setWz(() => freshWz())` không hỏi; nháp tự lưu ở `useDrafts.ts` bị ghi đè ngay sau đó
- Cách tái hiện: Tạo mẫu mới, nhập tên và số đo ở bước 2, sang Thư viện, bấm Tạo mẫu mới (hoặc Biến tấu một mẫu).
- Thực tế / Mong đợi: bước 1 trống, tên và số đo mất. Mong đợi: có bài dở thì hỏi “Làm tiếp / Làm lại từ đầu / Ở lại”, như prototype (sửa 23/12, artifact VYExaB4Fjpc2n1FCCr6k9b, hàm `wzFresh`).
- Bằng chứng: bản rà 22/12 (https://claude.ai/artifact/LYFdYMH6jAUnnpQf79Zny9, bảng “So với app thật”); đọc code ở `main` 4da3eb7. Chưa bấm thử trên app.
- Gợi ý giải pháp: một hàm chung trong `store.tsx` dùng `wizardStarted(wz, freshWz())` để quyết định có hỏi; bốn chỗ trên gọi hàm đó.
- Trạng thái: Mới

### AG-111 Mã mũi 200 (và mã chưa có trong bảng): prototype chặn ở bước 4, app không báo ở bước Kiểm tra lẫn Xuất xưởng
- Ngày giờ (giờ VN): 23/12/2026 15:20, Claude, khi sửa prototype theo bản rà giao diện 22/12 (lỗi 1)
- Loại: Nghi vấn (luật chưa thống nhất)
- Mức độ: Trung bình
- Vị trí: bộ kiểm lỗi Studio và phiếu xuất (`frontend/src/lib/knit/`, đang có luồng khác sửa cho AG-107..109); prototype: `knitChecks`
- Cách tái hiện: ở Studio Chuyên sâu, tô mã 200 lên một ô trong vùng kim, sang bước Kiểm tra rồi Xuất xưởng.
- Thực tế / Mong đợi: bản rà 22/12 ghi app không báo ở cả hai chỗ. Prototype chặn (“Mã chưa có trong bảng của máy SES122S”). Quyết định 16/12 trong STATE: mã 2xx là màu đăng ký package, nên có thể app cố ý cho qua. Cần David chốt: mã 2xx không có trong bảng thì Chặn, Xem lại hay cho qua; rồi để bộ luật chung (bước 1 hồ sơ bài dệt) và prototype theo cùng một mức.
- Bằng chứng: bản rà 22/12 (https://claude.ai/artifact/LYFdYMH6jAUnnpQf79Zny9, lỗi 1, bảng “So với app thật”). Chưa bấm thử trên app.
- Gợi ý giải pháp: ghi mức cho mã ngoài bảng vào bộ luật chung; prototype đổi theo.
- Trạng thái: Mới
