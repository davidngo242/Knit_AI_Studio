# Log kiểm thử KnitAI Studio

| Mã | Loại | Mức độ | Trạng thái | Tiêu đề |
|---|---|---|---|---|
| AG-001 | Bug | Cao | Đã sửa PR #54 | Thanh đầu Studio cắt nút Lưu và đẩy nút Xuất xưởng ra khỏi màn hình ở 1280px |
| AG-002 | Bug | Cao | Đã sửa PR #53 | Engine Python không bỏ qua ô ngoài mảnh (-1) khi quét float và đếm màu/hàng |
| AG-003 | Bug | Cao | Đã sửa (PR claude/fix-ag003) | Frontend không chặn (chỉ báo warn) khi float vượt giới hạn cứng của cỡ kim |
| AG-004 | Bug | Trung bình | Đã sửa PR #59 | Frontend dùng ngưỡng cứng 4 thay vì ngưỡng mặc định 3 cho số màu/hàng |
| AG-005 | Bug | Trung bình | Đã sửa PR #59 | Frontend computeGrid không sắp xếp g.list theo (row, start) nên báo sai kim đầu tiên |
| AG-006 | Bug | Trung bình | Mới | Đánh số hàng không nhất quán giữa locate.py, tech_sheet.py và frontend/export.py |
| AG-007 | Tài liệu lệch code | Trung bình | Mới | Mẫu samples/bmp/jacquard_7g_*.bmp ghi float <= 5 nhưng thực tế có 385 đoạn > 5 |
| AG-008 | Bug | Thấp | Mới | checks.ts báo ok toàn bộ cho lưới rỗng 0x0 và ưu tiên g.list trước chế độ bag |
| AG-009 | Bug | Thấp | Đã sửa PR #59 | Frontend toGauge bỏ qua float_limits riêng theo kiểu mặt sau từ machines.json |
| AG-010 | Bug | Thấp | Mới | VariantsView báo nhầm lỗi mất kết nối khi saveDoc thất bại lúc server đang online |
| AG-011 | Bug | Trung bình | Mới | Tập luật kiểm và thuật toán denoise giữa Python và TypeScript chưa đồng bộ |
| AG-012 | Đề xuất sửa | Thấp | Mới | Lệch nhãn nút tự chèn mũi bắt sợi giữa Studio và màn Xuất xưởng |
| AG-013 | Thiếu test | Thấp | Mới | CI chưa chạy frontend unit test và chưa test được scripts/start.ps1 trên VM Linux |
| AG-014 | Tài liệu lệch code | Trung bình | Đã sửa PR #66 | Mã 6/7 gán nhóm và nhãn transfer thay vì move (và dùng cho hàng chéo vặn thừng) |
| AG-015 | Tài liệu lệch code | Cao | Đã sửa nhãn, thêm 80/90; hướng chuyển chờ G0 | Mã 20/30 ghi là transfer thuần (thiếu knit +) và bảng mã thiếu cặp transfer thuần 80/90 |
| AG-016 | Tài liệu lệch code | Trung bình | Đã sửa PR #66 | Mã 101/102 ghi nhãn split F→B/B→F và ghi chú "không liệt kê" lệch với Help "Front/back split knit" |
| AG-017 | Tài liệu lệch code | Trung bình | Sửa một phần: thêm 8, 80, 90; còn 99, 122–124 | Thiếu nhiều mã KnitPaint trong stitch-codes.json (8, 99, 122–124, nhóm transfer/move, package) và 61/71 không có ở bảng 02 |
| AG-018 | Tài liệu lệch code | Nghi vấn | Mới | Nhãn và ghi chú phạm vi dòng máy của mã 9, 17/18, 91–95, 118/119, 216/217 lệch với Help KnitPaint |
| AG-019 | Tài liệu lệch code | Cao | Sửa R6, R7, R11; R3 chờ G0 | Nghĩa và dải giá trị các cột Option Line R3, R6, R7, R11 trong option-lines.json lệch Help SSG/SIG và pm.zip |
| AG-020 | Tài liệu lệch code | Nghi vấn | Mới | Các cột Option Line L1, L3, L4, L12–L14, R1/R2, R8, R10, R13, R15 lệch mô hình/dòng máy và thiếu R4, R16, L20 |
| AG-021 | Tài liệu lệch code | Nghi vấn | Mới | Bảng màu hiển thị stitch-codes.json và BMP xuất không khớp Table1.cot mặc định của KnitPaint |
| AG-022 | Tài liệu lệch code | Thấp | Mới | Nhãn tiếng Việt/Anh không thống nhất (mặt phải/trước) và có khóa trùng/thừa bị ghi đè trong en.ts |
| AG-023 | Tài liệu lệch code | Nghi vấn | Mới | autoTuck và AI giải thích dùng mã 11 (Front tuck) cho float mặt sau trong khi tài liệu tham khảo nêu mã 12 (Back tuck) |

---

### AG-001 Thanh đầu Studio cắt nút Lưu và đẩy nút Xuất xưởng ra khỏi màn hình ở 1280px
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:41 (UTC+7), VM Linux (Antigravity devbox, kiểm tra trên viewport 1280×712)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `frontend/src/app/globals.css:205-207`, `frontend/src/components/KnitApp.tsx:83`, màn hình `#studio`
- Cách tái hiện:
  1. Mở app tại `http://localhost:3000` ở kích thước cửa sổ desktop `1280×712`.
  2. Tạo mẫu 7G (`Ảnh mảnh len bông tuyết`, `140×248`) hoặc 12G (`Ảnh logo trên bo cổ`, `188×54`) qua Wizard → Phương án → `Chọn và mở Studio`.
  3. Quan sát thanh đầu Studio (`.cad-top`) khi sidebar trái (`236px`) đang mở.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `@media (min-width:1200px)` ép `.cad-top{flex-wrap:nowrap}` và `.cad-top>*{flex-shrink:0}`, còn `<main>` của Studio đặt `overflow:hidden`. Ở `1280×712`, nút `Lưu` nằm ở `x=1256.30..1333.47px` (bị cắt `53.47px`) và nút `Xuất xưởng` nằm ở `x=1343.47..1467.45px` (lọt hẳn ra ngoài viewport `1280px`). Thanh mẫu con bên dưới cũng tràn ngang.
  - Mong đợi (spec A3 — Không gian chỉnh sửa & Xuất xưởng): Người dùng không chuyên thao tác trực tiếp nút `Lưu` và `Xuất xưởng` ngay trên thanh công cụ Studio mà không bị cắt mất nút ở độ phân giải laptop phổ biến `1280px`.
- Bằng chứng:
  - Đo DOM E2E 7G: `viewport 1280x712`, `Lưu: x=1256.30, width=77.17 (right=1333.47 > 1280)`, `Xuất xưởng: x=1343.47, width=123.98 (right=1467.45 > 1280)`.
  - Ảnh: `docs/test-log/img/ag-001-studio-7g-1280.png`, `docs/test-log/img/ag-001-studio-12g-1280.png`.
- Gợi ý giải pháp: Cho phép `.cad-top` xuống dòng gọn hoặc đặt `min-width:0` / thu gọn padding & nhóm nút chế độ ở ngưỡng `1200px–1440px` để `Lưu` và `Xuất xưởng` luôn nằm trọn trong khung nhìn.
- Trạng thái: Đã sửa PR #54 (UI-001)

### AG-002 Engine Python không bỏ qua ô ngoài mảnh (-1) khi quét float và đếm màu/hàng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:43 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `backend/engine/float_check.py:30-34`, `backend/engine/locate.py:98,108`, `backend/app/api/grid.py:135`
- Cách tái hiện:
  - Chạy `cd backend && .venv/bin/pytest -rx -q tests/test_knit_checks_log.py tests/test_shared_checks.py`
  - Hoặc truyền lưới có phần khoét cổ `-1`: `grid = np.array([[-1, 0, 1, 1, -1, -1, 1, 1, 0, -1]])` vào `find_floats(grid, 4)` và `check_grid(grid, lim)`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `find_floats` coi `-1` như một mã màu sợi nên báo sai đoạn float dài 6 mũi cho màu `0` bắc ngang qua phần khoét cổ `-1` (và float cho chính `-1`), `locate.check_grid` đếm thành 3 màu/hàng và tạo `SMALL_CLUSTER` cho ô `-1`; đồng thời `POST /api/grid/check` chặn mã `< 0` với HTTP 422 dù `POST /api/export/package` (`backend/app/api/export.py:51,73`) dùng `-1` là quy ước ô ngoài mảnh.
  - Mong đợi (spec A4 K5/K8 & `04-dac-ta-phan-mem.md` mục 2): Ô ngoài mảnh (`-1`) không dệt, không được tính là màu sợi, và phải ngắt đoạn float khi sợi gặp rìa khoét cổ/nách (giống cách `frontend/src/lib/knit/engine.ts:224,233` đang làm).
- Bằng chứng:
  - Pytest strict xfail: `XFAIL tests/test_knit_checks_log.py::test_xfail_ag002_find_floats_ignores_outside_mask_minus_one`, `XFAIL tests/test_knit_checks_log.py::test_xfail_ag002_locate_check_grid_ignores_outside_mask_minus_one`, `XFAIL tests/test_shared_checks.py::test_shared_knit_check_case_python[shaped_mask_minus_one_gap_7g]`.
  - Parity script: `shaped_mask_minus_one_gap_7g | Py maxc=3 | TS maxc=2 | Py floats=1 ['FLOAT:error', 'SMALL_CLUSTER:verify'] | TS floats=0`.
- Gợi ý giải pháp: Chuẩn hóa quy ước `-1` = ngoài mảnh trong `find_floats`, `find_small_clusters`, `locate.check_grid` (bỏ qua `< 0`, ngắt đoạn float qua `-1`) và cho phép `/api/grid/check` nhận `-1` giống `/api/export/package`.
- Trạng thái: Đã sửa PR #53

### AG-003 Frontend không chặn (chỉ báo warn) khi float vượt giới hạn cứng của cỡ kim
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `frontend/src/lib/knit/checks.ts:28-30` (đối chiếu `backend/engine/locate.py:71-76,88`)
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (xem các ca todo `7g_float_over_hard_6`, `12g_float_over_hard_8`, `two_colors_overlapping_floats_7g` trong `frontend/tests/checks.test.ts` và `shared_checks.test.ts`).
  - Hoặc tạo lưới 7G `[[0, 1, 1, 1, 1, 1, 1, 0]]` (float 6 mũi > `flRange[1]=5`).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `checks.ts` luôn trả `l: "warn"` cho mọi độ dài float, không kiểm `G.flRange[1]` nên nút `Tạo gói .zip` ở màn `Xuất xưởng` vẫn bật cho xuất. Trong khi đó `backend/engine/locate.py` trả `severity="error"` (chặn).
  - Mong đợi (spec A1 Mức cảnh báo & `04-dac-ta-phan-mem.md` mục 4.1): Phân tách rõ giữa ngưỡng mặc định (`warn`/`info`) và giới hạn cứng (`err` hoặc chốt rõ chính sách chặn giữa Python và TS).
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-003: checks.ts always emits warn for floats without checking G.flRange[1]`, `'warn' !== 'err'`.
- Gợi ý giải pháp: Sau khi xưởng chốt giới hạn cứng `L_max` ở G0, thống nhất giữa `locate.py` và `checks.ts` xem vượt `flRange[1]` là lỗi chặn (`err`) hay chỉ cảnh báo.
- Trạng thái: Đã sửa (PR claude/fix-ag003)

### AG-004 Frontend dùng ngưỡng cứng 4 thay vì ngưỡng mặc định 3 cho số màu/hàng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/api.ts:69`, `frontend/src/lib/knit/checks.ts:22-24` (đối chiếu `backend/engine/locate.py:45,98-104`)
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `row_colors_4_soft_vs_hard_12g`) hoặc `backend/.venv/bin/python scripts/compare_py_ts_checks.py`.
  - Kiểm tra lưới 4 màu trên 1 hàng (`[[0, 1, 2, 3, 0, 1, 2, 3]]`, 12G).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `toGauge()` gán `maxColors: m.max_colors_per_row.range[1]` (`4`) thay vì `value` (`3`), nên 4 màu/hàng được TS báo `ok` trong khi `locate.py` báo `ROW_COLORS` mức `verify` (hoặc `warning`).
  - Mong đợi (spec A4 K5 & `04-dac-ta-phan-mem.md` mục 9): Hai đầu Python và TS dùng cùng ngưỡng mềm `value` (`3`) để cảnh báo và ngưỡng cứng `range[1]` (`4`) để chặn.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-004: 4 colors in row passes ok instead of warning on TS`.
  - Parity script: `row_colors_4_soft_vs_hard_12g | Py ['ROW_COLORS:verify', ...] | TS col=ok`.
- Gợi ý giải pháp: Để `GaugeInfo` giữ cả `colorsDefault` (`value`) và `maxColors` (`range[1]`), cho `checks.ts` báo `warn`/`info` khi `g.maxc > G.colorsDefault` và `err` khi `g.maxc > G.maxColors`.
- Trạng thái: Đã sửa PR #59

### AG-005 Frontend computeGrid không sắp xếp g.list theo (row, start) nên báo sai kim đầu tiên
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/knit/engine.ts:227-236`, `frontend/src/lib/knit/checks.ts:29-30`
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `unsorted_color_float_order_7g` trong `checks.test.ts` và `shared_checks.test.ts`).
  - Lưới `[[1, 2, 2, 2, 2, 2, 1, 0, 2, 2, 2, 2, 2, 0]]` (7G): đoạn float ở kim 2 (màu 1) đứng trước đoạn float ở kim 9 (màu 0).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `computeGrid` duyệt khóa màu `pos` theo thứ tự số `0` trước `1`, đẩy `[0, 8, 12]` trước `[0, 1, 5]`. Vì không sort lại `g.list`, `checks.ts` lấy `g.list[0]` và báo *"đầu tiên ở hàng 1, kim 9"* (lệch so với `find_floats` ở Python trả `start=1`, tức kim 2).
  - Mong đợi (`backend/engine/float_check.py:24,35` & `04-dac-ta-phan-mem.md` mục 4 K8): Danh sách float sắp xếp theo `(row, start)` để hiển thị đúng vị trí lỗi đầu tiên.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-005: g.list is ordered by colour key rather than (row, start)`, `actual: [8, 1]`, `expected: [1, 8]`.
- Gợi ý giải pháp: Sắp xếp `list.sort((a, b) => a[0] - b[0] || a[1] - b[1])` cuối `computeGrid` (hoặc theo thứ tự `rowNo` nếu hiển thị từ dưới lên).
- Trạng thái: Đã sửa PR #59

### AG-006 Đánh số hàng không nhất quán giữa locate.py, tech_sheet.py và frontend/export.py
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/engine/locate.py:58,103`, `backend/engine/tech_sheet.py:110`, `backend/app/api/export.py:88`, `frontend/src/lib/knit/checks.ts:13`
- Cách tái hiện:
  - Chạy `cd backend && .venv/bin/pytest -rx -q tests/test_knit_checks_log.py -k ag006`.
  - Kiểm tra cùng lưới 3 hàng có lỗi ở hàng trên cùng (`r=0`): `locate.py` ghi `Hàng 0` (0-based trên→dưới), `tech_sheet.py` in `{i["row"] + 1}` = `1` (1-based trên→dưới), còn `checks.ts` (`rowNo = P.H - r`) và `api/export.py:88` (`len(per_row) - idx`) tính = `3` (1-based dưới→lên).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Ba nơi báo 3 số hàng khác nhau cho cùng 1 mũi lỗi.
  - Mong đợi (`tech_sheet.py:120` & `api/export.py:124` — *"Hàng dệt đầu tiên nằm ở dưới cùng ảnh"*): Thống nhất một quy ước đánh số hàng hiển thị cho thợ máy giữa phiếu thông số và giao diện Studio.
- Bằng chứng:
  - Pytest strict xfail: `XFAIL tests/test_knit_checks_log.py::test_xfail_ag006_locate_row_numbering_is_bottom_up_1based` (`assert 0 == 3` fail).
- Gợi ý giải pháp: Giữ tọa độ nội bộ 0-based trên→dưới nhưng chuẩn hóa hàm đổi ra số hàng dệt (1-based dưới→lên) ở cả `tech_sheet.py` và thông báo `locate.py` (hoặc ghi rõ tọa độ trên phiếu).
- Trạng thái: Mới

### AG-007 Mẫu samples/bmp/jacquard_7g_*.bmp ghi float <= 5 nhưng thực tế có 385 đoạn > 5
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí: `samples/bmp/README.md:9`, `backend/scripts/make_bmp_samples.py:75-92`
- Cách tái hiện:
  - Chạy `cd backend && .venv/bin/pytest -rx -q tests/test_knit_checks_log.py -k ag007`
  - Hoặc chạy `.venv/bin/python -c "from scripts.make_bmp_samples import jacquard_7g; from engine.float_check import find_floats; g,_=jacquard_7g(); print(len(find_floats(g,5)), find_floats(g,5)[:3])"`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `find_floats(jacquard_7g()[0], 5)` trả về **385 đoạn float > 5 mũi** (và 551 đoạn > 4 mũi ở ngưỡng mặc định 7G), ngay từ hàng 3 (`length=9` giữa các đỉnh hình thoi lặp 10 mũi và dải hộp chữ `"7G"` dài 16 mũi).
  - Mong đợi (spec A4 K1 & `samples/bmp/README.md:9`): Mẫu hiệu chuẩn `jacquard_7g` giữ `float ≤ 5 kim` đúng như mô tả gửi thợ máy nạp thử ở G0, hoặc tài liệu phải ghi đúng thực tế lưới.
- Bằng chứng:
  - Pytest strict xfail: `XFAIL tests/test_knit_checks_log.py::test_xfail_ag007_jacquard_7g_sample_keeps_floats_le_5`.
  - Output mẫu: `[FloatRun(row=3, start=6, length=9, color=1), FloatRun(row=3, start=16, length=9, color=1), ...]`.
- Gợi ý giải pháp: Cập nhật lại mô tả `samples/bmp/README.md` (hoặc sửa mẫu hiệu chuẩn `jacquard_7g` sau khi qua G0 nếu cần mẫu thật không vượt float).
- Trạng thái: Mới

### AG-008 checks.ts báo ok toàn bộ cho lưới rỗng 0x0 và ưu tiên g.list trước chế độ bag
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/knit/checks.ts:18-32`
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `empty grids` và `empty_0x0_7g`).
  - Truyền `P` có `W=0, H=0` vào `computeGrid` + `checkGrid`, hoặc truyền `g.list = [[0, 1, 5]]` kèm `set.back = "bag"` trực tiếp vào `checkGrid`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Với `0×0`, `checkGrid` trả `ok` cho cả 4 mục (`Khổ lưới với máy`, `Số màu mỗi hàng`, `Bo 1×1`, `Float dài`); với `g.list` có sẵn + `set.back="bag"`, nhánh `if (g.list.length)` chạy trước `else if (set.back === "bag")` nên vẫn báo cảnh báo float.
  - Mong đợi: Lưới rỗng (`W <= 0 || H <= 0`) phải báo lỗi chặn như API backend (`422`), và khi `set.back === "bag"` thì `checkGrid` luôn coi là không kiểm float kể cả khi gọi độc lập.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-008: checks.ts accepts empty 0x0 grid as ok and checks g.list.length before set.back==='bag'`.
- Gợi ý giải pháp: Kiểm tra `P.W < 1 || P.H < 1` đầu `checkGrid` để trả `err`, và đổi thứ tự nhánh thành `if (set.back === "bag") ... else if (g.list.length) ...`.
- Trạng thái: Mới

### AG-009 Frontend toGauge bỏ qua float_limits riêng theo kiểu mặt sau từ machines.json
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/api.ts:57-74`, `frontend/src/lib/knit/types.ts:7-22` (đối chiếu `backend/engine/locate.py:41-44` & `presets/machines.json`)
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `toGauge should preserve per-back-style float_limits from MachinePreset`).
  - Nạp `MachinePreset` có `float_limits.birdseye.value = 9` qua `toGauge()`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `toGauge` chỉ lấy `m.float_max_stitches.value`, hoàn toàn bỏ qua `float_limits` (`birdseye`, `ladder`), nên UI sẽ dùng sai ngưỡng float nếu xưởng chốt ngưỡng riêng cho từng kiểu mặt sau ở G0.
  - Mong đợi (`docs/ky-thuat/04-dac-ta-phan-mem.md` mục 4 K8 & mục 9): Ngưỡng float theo `back_style` đồng bộ giữa preset backend và UI frontend.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-009: frontend/src/lib/api.ts toGauge drops float_limits for birdseye/ladder`.
- Gợi ý giải pháp: Thêm trường `floatLimits` vào `MachinePreset`/`GaugeInfo` ở `api.ts` và `types.ts`, đồng bộ với `CheckLimits.from_preset`.
- Trạng thái: Đã sửa PR #59

### AG-010 VariantsView báo nhầm lỗi mất kết nối khi saveDoc thất bại lúc server đang online
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:41 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/VariantsView.tsx:40-49`, màn hình `#phuong-an` → `#studio`
- Cách tái hiện:
  1. Chạy app có kết nối backend (`app.online === true`, thư viện nạp 6 mẫu bình thường).
  2. Tại `#phuong-an`, bấm `Chọn và mở Studio` khi `POST /api/projects` trong `saveDoc` bị lỗi HTTP (trong phiên E2E bị sandbox trả 403 trước khi tới VM).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `VariantsView.tsx:41` nuốt mọi exception từ `saveDoc`, giữ `saved = false`, mở Studio ở trạng thái `Chưa lưu`, và hiện toast `"Đã tạo “...”. Chưa lưu được vì chưa kết nối máy chủ."` dù server đang online và API khác (`GET /api/machines`, `GET /api/projects`) vẫn chạy `200 OK`.
  - Mong đợi: Hiển thị đúng thông báo lỗi từ `ApiError.message` khi server online nhưng lưu thất bại, chỉ báo mất kết nối khi `app.online === false` hoặc `err.status === 0`.
- Bằng chứng:
  - Log proxy E2E (`task-331.log`) xác nhận backend trả `200`/`201` cho màn Thư viện, nhưng Studio vẫn ghi `Chưa lưu` (`docs/test-log/img/ag-001-studio-7g-1280.png`).
- Gợi ý giải pháp: Bắt `e` trong `catch (e)` của `VariantsView.tsx:41` để phân biệt lỗi mạng (`status === 0`) với lỗi HTTP (`4xx`/`5xx`) trong toast.
- Trạng thái: Mới

### AG-011 Tập luật kiểm và thuật toán denoise giữa Python và TypeScript chưa đồng bộ
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/engine/locate.py:79-117`, `backend/engine/denoise.py:31-51`, `frontend/src/lib/knit/checks.ts:16-40`, `frontend/src/lib/knit/engine.ts:186-243`
- Cách tái hiện:
  - Chạy `backend/.venv/bin/python scripts/compare_py_ts_checks.py` (10/22 ca lệch).
  - Truyền lưới `1×1` (`[[0]]`) vào cả hai bên: Python báo `SMALL_CLUSTER`, TS không báo; truyền lưới `337` kim 7G: TS báo `bed_width` lỗi chặn, `locate.check_grid` ở Python không kiểm khổ kim (chỉ `api/export.py:80-83` mới kiểm).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: (1) `locate.py` kiểm `SMALL_CLUSTER` nhưng chưa kiểm khổ kim và chưa đọc lớp mũi `S` (tuck `11`/`12`, `adjacent_tuck`, `ribBad`); (2) `checks.ts` kiểm khổ kim & lớp mũi nhưng bỏ qua `SMALL_CLUSTER`; (3) `denoise.py` chạy tối đa 4 lượt ưu tiên cụm nhỏ nhất trước, còn `engine.ts` chạy 1 lượt quét tuyến tính.
  - Mong đợi (`04-dac-ta-phan-mem.md` mục 3–4): Kết quả kiểm lỗi giữa bản xem trước nhanh trên trình duyệt và bản kiểm lại ở backend thống nhất về điều kiện chặn.
- Bằng chứng:
  - Parity script: `single_stitch_1x1_7g | Py ['SMALL_CLUSTER:verify'] | TS col=ok`, `Summary: 12 match, 10 diverge out of 22 cases`.
- Gợi ý giải pháp: Ghi rõ trong spec những kiểm tra nào chỉ chạy ở Python vs TS, hoặc bổ sung kiểm khổ kim vào `locate.check_grid` và đồng bộ rule sau G0.
- Trạng thái: Mới

### AG-012 Lệch nhãn nút tự chèn mũi bắt sợi giữa Studio và màn Xuất xưởng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:42 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/StudioView.tsx:646` và `frontend/src/components/views/ExportView.tsx:103`
- Cách tái hiện:
  1. Ở Studio (`#studio`), hạ ngưỡng float xuống 3 để hiện cảnh báo `Float dài` trong tab `AI kiểm`: nút hành động ghi `"Để engine chèn mũi bắt sợi"`.
  2. Sang màn `Xuất xưởng` (`#xuat`) khi vẫn còn float: nút gọi cùng hàm `autoTuck` lại ghi `"Tự bắt sợi"`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Cùng một thao tác gọi `autoTuck` nhưng hai màn hình dùng 2 nhãn nút khác nhau (và bản `AI kiểm` dài, gây khó nhận biết nhanh cho thợ).
  - Mong đợi (spec A3): Thống nhất một nhãn ngắn gọn, dễ hiểu giữa Studio và `Xuất xưởng`.
- Bằng chứng:
  - `StudioView.tsx:646`: `{t("Để engine chèn mũi bắt sợi")}` (`docs/test-log/img/e2e-12g-float-check.png`); `ExportView.tsx:103`: `{t("Tự bắt sợi")}`.
- Gợi ý giải pháp: Đồng bộ cả hai chỗ dùng chung một nhãn (ví dụ `"Tự chèn mũi bắt sợi"`).
- Trạng thái: Mới

### AG-013 CI chưa chạy frontend unit test và chưa test được scripts/start.ps1 trên VM Linux
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:45 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Thiếu test
- Mức độ: Thấp
- Vị trí: `.github/workflows/ci.yml`, `scripts/start.ps1`, `frontend/package.json`
- Cách tái hiện:
  - Trên nền `main` gốc (`873f4cd`), `frontend/package.json` chưa có script `test` và `.github/workflows/ci.yml` chỉ chạy `npm run lint` + `npm run build`.
  - Chạy E2E trên VM Linux: không thể thực thi `scripts/start.ps1` (dùng PowerShell Windows `Get-NetTCPConnection`, `.venv\Scripts\python.exe`, `cmd.exe`), và trong sandbox trình duyệt nút `Tạo gói .zip` (7G và 12G) bị proxy sandbox ngoài VM chặn HTTP 403 (`0` request tới uvicorn/proxy; đã kiểm bù xuất 7G/12G 8-bit & 24-bit qua FastAPI `TestClient`).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Đã thêm `npm test` chạy 36 ca cho frontend không cần cài dependency ngoài, nhưng CI chưa kích hoạt `npm test`, và luồng bấm tải `.zip` qua `scripts/start.ps1` cần kiểm lại trên máy Windows thật.
  - Mong đợi: CI chạy tự động cả `pytest -q` lẫn `npm test`; luồng `scripts/start.ps1` → tạo mẫu → kiểm lỗi → tải `.zip` 7G/12G được xác nhận trên Windows.
- Bằng chứng:
  - Ảnh lỗi 403 trên sandbox trình duyệt ở màn `Xuất xưởng` 7G: `docs/test-log/img/e2e-7g-export.png` (0 request ở `task-331.log`).
  - Kết quả kiểm bù API `TestClient`: `7G-QATESTLOG7GBODY.zip` (`140×248` 8-bit `BI_RGB`, `35.798 B`) và `12G-QABASELINEBOCO12G.zip` (`188×54` 8-bit `BI_RGB`, `11.230 B`) đều xuất hợp lệ.
- Gợi ý giải pháp: Thêm `run: npm test` vào job `frontend` trong `.github/workflows/ci.yml` và nhờ David chạy thử lại nút `Tạo gói .zip` trên Windows bằng `scripts\start.ps1`.
- Trạng thái: Mới

### AG-014 Mã 6/7 gán nhóm và nhãn transfer thay vì move (và dùng cho hàng chéo vặn thừng)
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:93-108`, `frontend/src/lib/i18n/en.ts:184-185`, `frontend/src/components/views/StudioView.tsx:218`, `backend/engine/subpatterns.py:12-13,177-180`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (Ý chính dòng 9, mục 2 dòng 30, mục 6 dòng 103); nguồn cũ `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md` mục 1
- Cách tái hiện: Đối chiếu định nghĩa `code: 6`, `code: 7` trong `stitch-codes.json` và mã khe `cable_simple` trong `subpatterns.py` với bảng mã mục 2 của `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `stitch-codes.json:93-108` đặt mã `6` và `7` ở `"group": "transfer"`, nhãn `"Dệt phải + chuyển sang trái 1"` / `"Front knit + transfer 1 left"` và `"Dệt phải + chuyển sang phải 1"` / `"Front knit + transfer 1 right"`; `StudioView.tsx:218` vẽ chung ký hiệu chéo cho `20, 30, 6, 7`; `subpatterns.py:12-13,180` gán mã `6` cho khe `"Hàng chéo"` của `cable_simple` (`stitch_codes=(1, 2, 6)`); `en.ts:184-185` còn khóa cũ `"Dệt phải + chuyển sang phải/trái": "Knit + transfer to the right/left"`.
  - Trong tài liệu `02` mục 2 dòng 30 (`[Đã kiểm chứng]` theo Help KnitPaint, và mã `6` xuất hiện ở cả 12 file `pm.zip`): ghi `6, 7` là **`Front knit + move 1P trái/phải`** (nhóm dịch chuyển/racking); mục 6 dòng 103 liệt kê việc cần sửa `"transfer"` thành `"move"` sau G0.
- Bằng chứng:
  - `stitch-codes.json:94-97`: `"code": 6, "group": "transfer", "vi": "Dệt phải + chuyển sang trái 1", "en": "Front knit + transfer 1 left"`.
  - `02-bang-ma-va-option-line.md:30`: `| 6, 7 | Front knit + **move** 1P trái/phải | 6 có | ghi "transfer" | **Lệch**: help gọi là move; cần sửa nhãn |`.
- Gợi ý giải pháp: Sau G0 khi đối chiếu bản KnitPaint thật ở xưởng, đổi nhóm/nhãn mã `6`/`7` sang `move` và rà lại mã dùng trong `cable_simple` cùng khóa `en.ts`.
- Trạng thái: Đã sửa PR #66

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
- Trạng thái: Đã sửa nhãn, thêm 80/90; hướng chuyển chờ G0

### AG-016 Mã 101/102 ghi nhãn split F→B/B→F và ghi chú "không liệt kê" lệch với Help "Front/back split knit"
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:317-336`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (Ý chính dòng 9, mục 2 dòng 44, mục 6 dòng 103); `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md` mục 4 dòng 67
- Cách tái hiện: So sánh `code: 101`, `code: 102` trong `stitch-codes.json` với dòng 44 mục 2 của `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `stitch-codes.json:317-336` đặt `101`/`102` vào `group: "transfer"`, nhãn `"Chia mũi trước → sau (split)"` / `"Split front to back"` và `"Chia mũi sau → trước (split)"` / `"Split back to front"`, kèm ghi chú *"Theo knitout_to_dat_python; tài liệu KnitPaint không liệt kê"*.
  - Trong tài liệu `02` mục 2 dòng 44: Help KnitPaint có liệt kê `101, 102` là **`Front/back split knit`** (thuộc nhóm `101, 102, 106–109, 126–129`), và mục 6 dòng 103 ghi cần sửa nhãn `"split F→B"` thành `"split knit"` sau G0.
- Bằng chứng:
  - `stitch-codes.json:318-325`: `"code": 101, "en": "Split front to back", "note": "Theo knitout_to_dat_python; tài liệu KnitPaint không liệt kê."`.
  - `02-bang-ma-va-option-line.md:44`: `| 101, 102 | Front/back **split knit** (nhóm 101, 102, 106–109, 126–129) | | ghi "split F→B" | Sửa nhãn |`.
- Gợi ý giải pháp: Sau G0, sửa nhãn `101/102` theo bảng KnitPaint xưởng và cập nhật lại ghi chú nguồn cho khớp Help.
- Trạng thái: Đã sửa PR #66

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
- Trạng thái: Sửa một phần: thêm 8, 80, 90; còn 99, 122–124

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
- Trạng thái: Mới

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
- Trạng thái: Sửa R6, R7, R11; R3 chờ G0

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
- Trạng thái: Mới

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
- Trạng thái: Mới

### AG-022 Nhãn tiếng Việt/Anh không thống nhất (mặt phải/trước) và có khóa trùng/thừa bị ghi đè trong en.ts
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Thấp
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:44-61,96-129,166-255,270-311`, `frontend/src/lib/i18n/en.ts:97-98,101,113-114,182-185,497,923-925`, `frontend/src/lib/knit/stitchCodes.ts:22-28`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 2 (dòng 25–48)
- Cách tái hiện: Tìm các chuỗi nhãn của `stitch-codes.json` bên trong `frontend/src/lib/i18n/en.ts` và đối chiếu cách dịch `Front`/`Back` giữa các mã trong `stitch-codes.json`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong `en.ts`, có 8 khóa viết tay trùng hệt khóa `vi` của `stitch-codes.json` nhưng khác bản tiếng Anh (`97` `"Tuck back"` vs `"Back tuck"`, `98` `"Tuck front"` vs `"Front tuck"`, `101` `"Miss (yarn runs past)"` vs `"Miss (yarn passes)"`, `113-114` mũi tên `→` vs `to`, `182` `"Knit (right side)"` vs `"Front knit (jersey)"`, `183` `"Purl (wrong side)"` vs `"Back knit (reverse jersey)"`, `497` `"Empty (not knitted)"` vs `"Empty (no stitch)"`) và bị `...CODE_EN` ở dòng `923` ghi đè toàn bộ; ngoài ra dòng `184-185` (`"Dệt phải + chuyển sang phải/trái"`) là khóa thừa không còn khớp chuỗi có số `1` trong `stitch-codes.json:96,104`.
  - Trong `stitch-codes.json`, cùng khái niệm `Front` / `Back` (giường kim trước / sau trong Help KnitPaint) được dịch hai kiểu khác nhau: nhóm `1, 2, 6, 7, 9, 61, 71, 91–95` dùng *"mặt phải / mặt trái"*, còn nhóm `11, 12, 14, 15, 17, 18, 41, 42, 51, 52, 116–119, 216–217` dùng *"mặt trước / mặt sau"*.
- Bằng chứng:
  - `en.ts:97-98,101,113-114,182-185,497,923` và `stitch-codes.json:52,60,120,128,174,182`.
- Gợi ý giải pháp: Dọn các khóa dịch tay bị ghi đè/thừa trong `en.ts` và thống nhất quy ước dịch `Front`/`Back` (mặt trước/sau hay phải/trái) khi rà lại bảng mã sau G0.
- Trạng thái: Mới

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
- Trạng thái: Mới
