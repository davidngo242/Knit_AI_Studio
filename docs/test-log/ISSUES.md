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
| AG-096 | Bug | Thấp | Đã sửa một phần | TEST-005 (PR #238/#241): Rail trái hồi quy tương phản dòng phụ mục đang chọn (`#d7e3ff` trên `#2a63d6`, `4.23:1`), huy hiệu `10.5px` và nhóm 2 gập 2 dòng, thẻ `.machine` đẩy 2 nút cuối quá `768 px` ở `1366×768` |
| AG-097 | Bug | Thấp | Mới | TEST-005 (PR #241): Màn hẹp `390×844` tràn cắt nút `"Giải thích"`/`"Explain"` trên `.appbar` và cắt đáy nhãn 2–3 dòng trong `.bnav` 5 cột (`800×768` đạt) |
| AG-098 | Bug | Cao | Mới | Gói xuất bỏ cả lớp mũi, phiếu ghi sai số sợi dài (xác nhận 22/12); TEST-005 (PR #240): `#xuat` và `checks.ts` chưa cảnh báo khi có mã điều khiển `99/231/232/243` (`"Không đi ra máy"` / `"Chưa kiểm trên máy xưởng"`) trên lớp mũi; gói `.zip` chỉ xuất lưới màu `g.m` |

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

### AG-096 TEST-005 (PR #238/#241): Rail trái hồi quy tương phản dòng phụ mục đang chọn (`4.23:1`), huy hiệu `10.5px` và nhóm 2 gập 2 dòng, thẻ `.machine` đẩy 2 nút cuối quá `768 px` ở `1366×768`
- Ngày giờ (giờ VN), máy: 21/12/2026 12:44 (UTC+7), devbox (`TEST-005`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/app/globals.css:58,516-520`; `frontend/src/components/KnitApp.tsx:86` (thanh rail trái)
- Cách tái hiện:
  1. Mở `http://localhost:3000` ở `1366×768` và `1920×1080`, cả Tiếng Việt lẫn English.
  2. Đo `boundingBox()` của `.navgrp`, `.navgrp.sep`, thẻ `em`, các mục `.nav a` và phần chân rail (`.machine`, `Tài liệu kỹ thuật`, `Giải thích màn hình`).
  3. Đối chiếu màu `.nav a[aria-current="page"] small` (`globals.css:520`) với `--rail-active` (`globals.css:19,29`) và mục 3 của `docs/tasks/ui/UI-007.md:7`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. **Hồi quy tương phản `UI-007`:** `globals.css:520` đặt `.nav a[aria-current="page"] small{color:#d7e3ff}`, ghi đè `color:#fff` ở `:58`. Ở giao diện sáng (`--rail-active:#2a63d6`), tỉ lệ tương phản giảm còn **4.23:1** (`< 4.5:1` WCAG AA; giao diện tối `#2a4f9e` đạt `6.02:1`).
    2. **Chữ huy hiệu nhỏ hơn `11px`:** `.navgrp em` (`globals.css:518`) dùng `font-size:10.5px`.
    3. **Huy hiệu nhóm 2 gập dòng thứ 2:** ở cả 4 tổ hợp (`1366×768` & `1920×1080`, VI & EN), huy hiệu `"chặng riêng · từ tuần 3"` / `"separate stage · from week 3"` xuống dòng thứ 2 (`.navgrp.sep h=51.25 px`, `em` ở `y=342.5`, `.navgrp w=173` ở `1366` / `188` ở `1920`, EN `em w=150.05 px`). Ở `1366×768` EN, nhãn `#tinh-dang` (`Shaping & size grading`) cũng gập 2 dòng (`h=79.5 px` so với `57.75 px` ở `1920`).
    4. **Tràn dọc rail ở `1366×768`:** thẻ `.machine` (`KnitApp.tsx:86`) đẩy 2 nút cuối vượt `768 px` (phải cuộn dọc `.rail`): VI `.machine bottom=868.25`, `Tài liệu kỹ thuật bottom=974.25`, `Giải thích màn hình bottom=1028.25`; EN `bottom=890.0 / 996.0 / 1050.0` (ở `1920×1080` vừa trọn, `bottom=1062`).
  - Mong đợi: dòng phụ mục đang chọn giữ `color:#fff` (`>= 4.5:1`, đúng `UI-007`); chữ huy hiệu `>= 11px`; cân nhắc rút gọn/nới rộng để huy hiệu nhóm 2 không gập dòng xấu và các nút chân rail dễ tiếp cận hơn ở `1366×768`.
- Bằng chứng: `frontend/src/app/globals.css:19,29,58,516-520`; `frontend/src/components/KnitApp.tsx:86`; báo cáo `docs/test-log/thu-rail-ma-dieu-khien-2026-12-21.md` (mục 2, 3, 4). Ảnh: `docs/test-log/img/test-005-rail-1366-vi.png`, `docs/test-log/img/test-005-rail-bottom-1366-vi.png`, `docs/test-log/img/test-005-rail-1366-en.png`, `docs/test-log/img/test-005-rail-1920-en.png`.
- Gợi ý giải pháp: Bỏ dòng `.nav a[aria-current="page"] small{color:#d7e3ff}` ở `globals.css:520` để quay về `#fff` (`:58`); tăng `.navgrp em` lên `11px`; rút gọn chữ huy hiệu nhóm 2 (hoặc cho nằm gọn dưới nhãn có chủ đích) và giảm padding/gap trong `.rail` nếu muốn vừa khít `768 px`.
- Trạng thái: Đã sửa một phần (tương phản dòng phụ về #fff, huy hiệu 11px). Còn: huy hiệu nhóm 2 gập dòng, rail tràn 768 px ở 1366×768 (cần David chốt kiểu rail)

### AG-097 TEST-005 (PR #241): Màn hẹp `390×844` tràn cắt nút `"Giải thích"`/`"Explain"` trên `.appbar` và cắt đáy nhãn 2–3 dòng trong `.bnav` 5 cột (`800×768` đạt)
- Ngày giờ (giờ VN), máy: 21/12/2026 12:44 (UTC+7), devbox (`TEST-005`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/app/globals.css:319-328` (`.appbar`, `.bnav`)
- Cách tái hiện:
  1. Mở `http://localhost:3000` ở kích thước `800×768` rồi thu xuống `390×844`, cả Tiếng Việt lẫn English.
  2. Đo vị trí `right`, `width`, `height` của các nút trong `.appbar` và 5 liên kết trong `.bnav`.
- Thực tế / Mong đợi:
  - Thực tế: Ở `800×768` hiển thị đạt (`.bnav` `y=711, h=57`, 5 mục `w=160, h=56`, không cắt chữ). Ở `390×844` (bề rộng khả dụng `375 px` trừ thanh cuộn):
    1. `.appbar`: nút ngoài cùng bên phải `"Giải thích"` (`x=310.44, w=81.88, right=392.31 > 375`) / `"Explain"` (`x=307.11, w=95.27, right=402.38 > 375`) tràn cắt mép phải và sinh thanh cuộn ngang.
    2. `.bnav`: 5 mục nằm 1 hàng (`w=75, h=72.5`) nhưng nhãn dài gập 2–3 dòng và bị cắt ở đáy (`"Dáng & nhảy size"` cắt mất `"size"` ở VI; `"Shaping & size grading"` gập 3 dòng cắt mất `"size grading"` ở EN).
  - Mong đợi: *(Lưu ý: app chính chỉ dùng trên máy tính theo chốt 08/12; ghi lại theo yêu cầu mục 6 của `TEST-005`.)* Ở `<= 400 px`, nút `.appbar` không tràn ra ngoài màn hình và nhãn `.bnav` ngắn gọn/không bị cắt đáy.
- Bằng chứng: `frontend/src/app/globals.css:319-328`; báo cáo `docs/test-log/thu-rail-ma-dieu-khien-2026-12-21.md` (mục 6). Ảnh: `docs/test-log/img/test-005-narrow-390-vi.png`, `docs/test-log/img/test-005-narrow-390-en.png`.
- Gợi ý giải pháp: Nếu cần hỗ trợ màn `390 px`, ẩn nhãn chữ hoặc rút gọn gap/padding nút trên `.appbar` dưới `@media(max-width:480px)` và dùng nhãn ngắn riêng cho `.bnav` (hoặc `overflow: visible` + `min-height` đủ dòng).
- Trạng thái: Mới

### AG-098 TEST-005 (PR #240): `#xuat` và `checks.ts` chưa cảnh báo khi có mã điều khiển `99/231/232/243` trên lớp mũi; gói `.zip` chỉ xuất lưới màu `g.m`
- Ngày giờ (giờ VN), máy: 21/12/2026 12:44 (UTC+7), devbox (`TEST-005`)
- Loại: Bug
- Mức độ: Cao (nâng từ Nghi vấn 22/12/2026)
- Xác nhận 22/12/2026 (Claude): gói xuất mất toàn bộ lớp mũi, không riêng mã điều khiển. Lưới thử 60 × 40, 2 màu, sọc 10 kim, ngưỡng 5: có 160 sợi dài, chèn 160 mũi bắt sợi, phiếu ghi 0; lưới màu `g.m` trong file không đổi nên đọc lại vẫn đủ 160 sợi dài. Sửa cần chốt cách đưa lớp mũi ra máy (BMP mỗi ô chỉ chứa một mã).
- Vị trí: `frontend/src/components/views/ExportView.tsx:112-117`; `frontend/src/lib/knit/checks.ts`; màn `#xuat`
- Cách tái hiện:
  1. Tạo mẫu từ ảnh mẫu sẵn (`Ảnh mảnh len bông tuyết`), vào `#studio` → `Chuyên sâu` / `Expert`.
  2. Chấm 4 mã nhóm `control` (`99, 231, 232, 243`) bằng Bút (`P`) lên lớp mũi (`g.S` / `sedits`), kiểm `AI kiểm` và mở màn `#xuat` Tab 1 (VI & EN).
  3. Gọi HTTP `POST /api/export/package` và kiểm tra danh sách file và các khóa trong `*-luoi.json` của gói `.zip`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. Trong `stitch-codes.json`, mã `99` có ghi chú `"Chưa kiểm trên máy xưởng"` và mã `231, 232, 243` đều có ghi chú `"Không đi ra máy"`.
    2. Cả `AI kiểm` lẫn màn `#xuat` (VI & EN) **không hiển thị cảnh báo hay chặn xuất** nào nhắc tới `99, 231, 232, 243` (lỗi `Float dài` hàng 177 kim 28 xuất hiện do chấm `99` ghi đè 1 mũi bắt sợi tự động, không phải do kiểm mã điều khiển).
    3. `ExportView.tsx:112-117` chỉ gửi `grid: g.m` (chỉ số màu sợi), không gửi `g.S`/`sedits`. File `*-luoi.json` trong `.zip` (`200 OK`) chỉ có khóa `['sheet', 'outside_index', 'outside_code', 'code_offset', 'grid', 'machine_profile']` (`has_sedits=False`, `has_stitch=False`); hiện chưa có xuất `.DAT` thân áo.
  - Mong đợi (nghi vấn cần David/Claude chốt thiết kế): không khẳng định lỗi engine; cần chốt xem khi sau này nối xuất `.DAT` (hoặc ngay ở `#xuat` hiện tại) có nên cảnh báo/ghi chú khi bản vẽ chứa mã có nhãn `"Không đi ra máy"` / `"Chưa kiểm trên máy xưởng"` hay không.
- Bằng chứng: `frontend/src/components/views/ExportView.tsx:112-117`; kiểm HTTP `POST /api/export/package` (`200 OK`, 4 file `.bmp`, `-phieu-thong-so.pdf`, `-luoi.json`, `-mockup.png`, không chứa `sedits`/mã mũi); `POST /api/projects` (`201`) → `GET /api/projects/{id}` (`200`) xác nhận `data.sedits == [[0,0,99],[0,1,231],[0,2,232],[0,3,243]]` vẫn lưu đúng. Ảnh: `docs/test-log/img/test-005-control-vi.png`, `docs/test-log/img/test-005-control-en.png`, `docs/test-log/img/test-005-export-vi.png`, `docs/test-log/img/test-005-export-en.png`.
- Gợi ý giải pháp: Ghi rõ ở `#xuat` (hoặc `checks.ts` dạng thông tin/cảnh báo) nếu bản vẽ có `sedits` chứa mã nhóm `control` (`99/231/232/243`), nhắc người dùng rằng gói BMP hiện chỉ xuất màu sợi và các mã `231/232/243` mang nhãn `"Không đi ra máy"`.
- Trạng thái: Mới
