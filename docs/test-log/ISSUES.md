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
| AG-023 | Tài liệu lệch code | Nghi vấn | Chờ G0/xưởng | autoTuck và AI giải thích dùng mã 11 (Front tuck) cho float mặt sau trong khi tài liệu tham khảo nêu mã 12 (Back tuck) |
| AG-099 | Bug | Trung bình | Mới | PR #263 (TEST-007): `detectMotifs` và `eachCell` cắt cụt họa tiết nằm đè vùng bo gấu (`rib="hem"`) khi tạo mẫu từ ảnh hoặc kéo vào hàng `1..ribN` |
| AG-100 | Bug | Trung bình | Mới | PR #266 (TEST-007): Kéo/bấm `"Mẫu con"` ở bước 1 (`Họa tiết`) không chuyển sang bước `2 Bố trí` (bước 2–5 vẫn khóa), dải `"Mẫu con"` vẫn hiện ở bước 3–4 Cơ bản |
| AG-101 | Bug | Thấp | Mới | PR #263/#266 (TEST-007): Chế độ English trong Studio sót nhãn công cụ `(V)` (`"Chọn, kéo, phóng hoa văn (V)"`), `"Chọn hoa văn"` và chuỗi `status` cũ đã lưu trong state |
| AG-102 | Bug | Thấp | Mới | PR #264/#265 (TEST-007): Chế độ English của `.DAT` thiếu regex `DatResizeError` trong `dat.ts`, lệch chuỗi `Vượt khổ máy (576 kim)` và chưa dịch `v.label` trong `#datVer`/bước 5 |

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

### AG-023 autoTuck và AI giải thích dùng mã 11 (Front tuck) cho float mặt sau trong khi tài liệu tham khảo nêu mã 12 (Back tuck)
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Nghi vấn
- Vị trí:
  - Code: `frontend/src/lib/knit/engine.ts:259-260`, `backend/app/ai/rules.py:244`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 2 dòng 33; `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md` mục 3 Ví dụ 2
- Cách tái hiện: Kiểm tra hàm `autoTuck` trong `frontend/src/lib/knit/engine.ts` và hàm `explain` (`kind == "float"`) trong `backend/app/ai/rules.py`, đối chiếu với Ví dụ 2 trong tài liệu tham khảo bảng mã KnitPaint.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `engine.ts:259-260` khi xử lý float mặt sau luôn ghi cứng mã **`11`** (`Front tuck`); `rules.py:244` cũng giải thích dùng mã **`11`** (*"engine chia đều mũi bắt sợi (mã 11) vào giữa đoạn dài"* — đồng thời câu này vẫn ghi tên nút cũ `"Để AI chèn mũi bắt sợi"`, khác nhãn nút hiện tại).
  - Trong tài liệu: `bang-ma-knitpaint-va-option-line.md` mục 3 Ví dụ 2 mô tả bắt sợi đoạn float mặt sau chèn **`12` (`Back tuck`)** ở giường sau; còn `02-bang-ma-va-option-line.md:33` ghi mã `12` chưa có trong 12 file `pm.zip` và ghi chú `K9 vẫn thử nghiệm` (`[Nội bộ/giả định]`).
- Bằng chứng:
  - `engine.ts:259`: `if (p >= 0) { S[r][p] = 11; add.push([r, p, 11]); cur.push([r, p, 11]); }`.
  - `rules.py:244`: `"Bấm “Để AI chèn mũi bắt sợi”: engine chia đều mũi bắt sợi (mã 11)..."`.
  - `02-bang-ma-va-option-line.md:33`: `| 11, 12 | Front tuck, back tuck | | khớp | 12 không có trong pm.zip; K9 vẫn thử nghiệm |`.
- Gợi ý giải pháp: Giữ nguyên mã `11` chờ xưởng xác nhận K9 khi dệt thử ở G0 xem máy dùng `11` hay `12` cho mũi bắt sợi mặt sau Jacquard.
- Trạng thái: Chờ G0/xưởng

### AG-099 PR #263 (TEST-007): `detectMotifs` và `eachCell` cắt cụt họa tiết nằm đè vùng bo gấu (`rib="hem"`) khi tạo mẫu từ ảnh hoặc kéo xuống dưới
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#263` commit `383c82f`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/knit/layout.ts:94`, `frontend/src/lib/knit/motif.ts:65`, `frontend/src/lib/knit/engine.ts:45-46,81-104`
- Cách tái hiện:
  1. Ở `#tao-moi` → `Từ ảnh`, tải ảnh `synth-motif-263.png` (`80×80`, nền kem, chữ xanh navy `LOVE`, 2 hình thoi đỏ), chọn `Áo len cổ tròn · Thân trước`, `12G`, `80×80`, `3` màu (`B. Cân bằng, dễ dệt`).
  2. Vào `#studio` → tab `Hoa văn`, bấm `"Nhận diện họa tiết"`.
  3. Chọn `Hình thoi ×2` rồi đổi sang `Lặp kín` hoặc kéo 1 bản xuống hàng `1..27`.
- Thực tế / Mong đợi:
  - Thực tế: `buildProject` (`engine.ts:81-104`) đổ ảnh lên cả `80×80` ô (gồm hàng `1..27`, là vùng `rib="hem"` có `ribN=27`). Nhưng `detectMotifs` (`layout.ts:94`) loại trừ `!isRibRow(P, r)` nên cắt đôi 2 hình thoi ở hàng 28: chỉ nhận phần đỉnh `9×7` (`Hình thoi ×2`), để lại 17 hàng đáy chết cứng trong `Lớp nền (không kéo)`. Ở `Lặp kín`, họa tiết chỉ rải từ hàng 28 trở lên; khi kéo 1 bản xuống hàng `1..27`, `eachCell` (`motif.ts:65`, `bottom = P.H - P.ribN`) cắt sạch pixel nên chỉ còn khung chọn màu xanh rỗng.
  - Mong đợi: không để ảnh tải lên bị cắt nửa ở biên bo gấu khi nhận diện hoặc kéo thả — hoặc tách/cấm vẽ vùng bo gấu ngay lúc dựng từ ảnh, hoặc cho họa tiết nằm đúng trong vùng thân áo phía trên bo.
- Bằng chứng: `frontend/src/lib/knit/layout.ts:94`, `frontend/src/lib/knit/motif.ts:65`, `frontend/src/lib/knit/engine.ts:45-46,81-104`; báo cáo `docs/test-log/thu-studio-dat-2026-12-22.md` (mục 3, 4). Ảnh: `docs/test-log/img/test-007-pr263-after-detect-vi.png`, `docs/test-log/img/test-007-pr263-rep-fill-vi.png`, `docs/test-log/img/test-007-pr263-drag-vi.png`, `docs/test-log/img/test-007-pr263-overlap-vi.png`.
- Gợi ý giải pháp: Khi `buildProject` tạo lưới từ ảnh cho mảnh có `rib === "hem"`, giữ dải bo trơn (chỉ ánh xạ ảnh vào vùng thân `0..H-ribN`) hoặc báo rõ cho người dùng biết phần nằm trong vùng bo không nhận diện làm họa tiết di động được.
- Trạng thái: Mới

### AG-100 PR #266 (TEST-007): Kéo/bấm `"Mẫu con"` ở bước 1 (`Họa tiết`) không chuyển sang bước `2 Bố trí` và dải `"Mẫu con"` vẫn hiện ở bước 3–4 Cơ bản
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#266` commit `0119fe7`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/views/StudioView.tsx:623-627,805,845-850` (đối chiếu `toMove()`)
- Cách tái hiện:
  1. Mở mẫu `Áo len cổ tròn · Thân trước · Ảnh mảnh len bông tuyết` (`7G`, `140×248`) ở `#studio` (đang ở bước `1 Họa tiết`, bước 2–5 khóa).
  2. Kéo nút `"Vặn thừng 6×8"` từ dải `"Mẫu con (kéo thả)"` thả lên lưới mũi dệt (hoặc bấm `"Jacquard thoi"` rồi bấm lên lưới).
  3. Quan sát thanh 5 bước `.ssteps`; sau đó bấm `Tiếp` sang bước `3 Cách dệt` và `4 Kiểm tra` ở chế độ `Cơ bản`.
- Thực tế / Mong đợi:
  - Thực tế: mẫu con được chèn trực tiếp (`"Đã đặt mẫu con: Vặn thừng 6×8. Engine đã kiểm lại."` / `"Đã đặt mẫu con: Jacquard thoi. Engine đã kiểm lại."`), **nhưng thanh bước vẫn ở `1 Họa tiết` và bước 2–5 vẫn bị khóa** (`stampAt` ở `StudioView.tsx:623-627` không gọi `toMove()`). Ngoài ra ở bước `3 Cách dệt` và `4 Kiểm tra` (chế độ `Cơ bản`), dải `"Mẫu con (kéo thả)"` vẫn hiện và bấm/kéo chèn màu được dù công cụ chính đã giới hạn còn `I, H`.
  - Mong đợi (`TEST-007.md` mục 9): `"Kéo một mẫu con lên lưới ở bước 1: phải sang bước Bố trí"`; dải `"Mẫu con"` nên khớp với `SSTEPS[sstep - 1].tools.includes("stamp")`.
- Bằng chứng: Đo trình duyệt trên `127.0.0.1:3000/?pr=266#studio`; báo cáo `docs/test-log/thu-studio-dat-2026-12-22.md` (mục 9). Ảnh: `docs/test-log/img/test-007-pr266-step1-vi.png`.
- Gợi ý giải pháp: Gọi `toMove()` (hoặc mở khóa bước 2 rồi chuyển sang bước 2 khi đặt `stamp` ở bước 1 nếu đó là hành vi mong đợi); chỉ hiện dải `"Mẫu con (kéo thả)"` khi `stepTools(sstep).includes("stamp")`.
- Trạng thái: Mới

### AG-101 PR #263/#266 (TEST-007): Chế độ English trong Studio sót nhãn công cụ `(V)`, `"Chọn hoa văn"` và chuỗi `status` cũ đã lưu trong state
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#263` `383c82f` và PR `#266` `0119fe7`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/StudioView.tsx:46,255,764`; `frontend/src/lib/i18n/en.ts:1297,1300`
- Cách tái hiện:
  1. Mở `#studio`, ở bước có công cụ `V` (trên PR `#263`, hoặc bước `2 Bố trí` trên PR `#266`), chuyển sang `English` ở chân rail.
  2. Rê chuột / đọc `title`/`aria-label` nút công cụ `(V)` và chữ cuối thanh trạng thái khi chọn công cụ `(V)`.
  3. Trên PR `#263`: nhận diện họa tiết (sinh thông báo số đoạn sợi dài ở thanh trạng thái khi đang ở tiếng Việt), rồi chuyển sang `English`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. Nút `(V)` vẫn ghi **`"Chọn, kéo, phóng hoa văn (V)"`** (`StudioView.tsx:764`, thiếu key trong `en.ts`).
    2. Thanh trạng thái khi chọn `(V)` vẫn ghi **`"Chọn hoa văn"`** (`TN.move` tại `StudioView.tsx:46`, thiếu key trong `en.ts`; `en.ts:1297` chỉ có bản dịch câu dài trong popover `?`).
    3. Thông báo **`"Hoa văn có 10 đoạn sợi dài, xem ở AI kiểm"`** vẫn giữ nguyên tiếng Việt sau khi đổi VI→EN (dù `en.ts:1300` đã có khóa dịch, vì `setStatus` tại `:255` lưu chuỗi đã dịch vào state thay vì key + vars).
  - Mong đợi: mọi nhãn công cụ và chữ thanh trạng thái trong Studio đều hiển thị tiếng Anh khi ở chế độ `English`.
- Bằng chứng: `grep` trên `wt-pr266` xác nhận `en.ts` thiếu 2 key trên và có `:1300`; báo cáo `docs/test-log/thu-studio-dat-2026-12-22.md` (mục 4, 9). Ảnh: `docs/test-log/img/test-007-pr263-after-detect-en.png`, `docs/test-log/img/test-007-pr263-overlap-en.png`.
- Gợi ý giải pháp: Thêm 2 key `"Chọn, kéo, phóng hoa văn (V)"` và `"Chọn hoa văn"` vào `en.ts`; lưu `status` dạng `{ key, vars }` hoặc dịch lại qua `t()` khi render.
- Trạng thái: Mới

### AG-102 PR #264/#265 (TEST-007): Chế độ English của `.DAT` thiếu regex `DatResizeError` trong `dat.ts`, lệch chuỗi `Vượt khổ máy (576 kim)` và chưa dịch `v.label`
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#264` `2b8dbad` và PR `#265` `c394489`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/i18n/dat.ts:8-75`; `frontend/src/components/views/DatResizePanel.tsx:64`; `frontend/src/components/views/DatItemView.tsx:194,275`; `backend/app/library/dat_items.py:189,209,216`
- Cách tái hiện:
  1. Kiểm `frontend/src/lib/i18n/dat.ts` đối chiếu với các thông báo lỗi `DatResizeError` trả về `422` từ `GET /api/projects/{pid}/dat/repeat`, `POST /dat/resize`, `POST /dat/grade`.
  2. Gọi `POST /api/projects/{pid}/dat/grade` trên mẫu tự sinh vượt `576` kim (`w=566, period=20` → `L=602, XL=622`) và kiểm cách `DatResizePanel.tsx:64` gọi `t(s.reason)`.
  3. Gọi `POST /dat/resize` (`w=302`) và `POST /dat/grade` (`S/L/XL`) rồi kiểm `DatItemView.tsx:194,275` hiển thị `v.label`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `dat.ts:8-75` không có regex dịch nào cho các lỗi `DatResizeError` (`"Mảnh còn màu package (mã từ 200), cần Dev. trong KnitPaint trước khi đổi khổ"`, `"Khổ mới lệch 2 kim so với nguyên chu kỳ 4 kim: chọn 298 hoặc 302 kim"`, `"Khổ ... kim vượt khổ máy..."`, `"Khổ quá hẹp..."`, `"Khung bản vẽ không đủ chỗ..."`), nên mọi lỗi `422` hiện nguyên tiếng Việt ở chế độ `English`.
    2. `dat_items.py:209` trả `reason = f"Vượt khổ máy ({maxn} kim)"` (có số `576` đã nội suy); `DatResizePanel.tsx:64` gọi `t(s.reason)` không thể khớp `en.ts:1463` (`"Vượt khổ {m} kim"`).
    3. `dat_items.py:189,216` lưu `v.label` tiếng Việt (`"Khổ 302 kim (gốc 286, +4 chu kỳ)"`, `"Size S · 270 kim (gốc M 286)"`), và `DatItemView.tsx:194` (`#datVer`) / `:275` (bước 5) render thẳng không qua hàm dịch.
  - Mong đợi: lỗi, lý do bỏ qua size và nhãn bản tự sinh hiện tiếng Anh đầy đủ khi ở chế độ `English`.
- Bằng chứng: `grep` trên `dat.ts` và kết quả `TestClient` (mục 5, 6, 8 trong `docs/test-log/thu-studio-dat-2026-12-22.md`): `MAU4_PIECE2: 422 {"detail":"Mảnh còn màu package (mã từ 200), cần Dev. trong KnitPaint trước khi đổi khổ"}`, `w=300: 422 {"detail":"Khổ mới lệch 2 kim so với nguyên chu kỳ 4 kim: chọn 298 hoặc 302 kim"}`, `skipped: [{'size': 'L', 'reason': 'Vượt khổ máy (576 kim)'}, ...]`, `label='Khổ 302 kim (gốc 286, +4 chu kỳ)'`, `label='Size S · 270 kim (gốc M 286)'`.
- Gợi ý giải pháp: Bổ sung các mẫu regex `DatResizeError`, lý do `Vượt khổ máy ({n} kim)` và nhãn `Khổ ... kim (...)` / `Size ... · ... kim (...)` vào `frontend/src/lib/i18n/dat.ts`, rồi bọc `datText(..., lang)` tại `DatResizePanel.tsx:64` và `DatItemView.tsx:194,275`.
- Trạng thái: Mới

