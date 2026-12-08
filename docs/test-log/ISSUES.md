# Log kiểm thử KnitAI Studio

| Mã | Loại | Mức độ | Trạng thái | Tiêu đề |
|---|---|---|---|---|
| AG-001 | Bug | Cao | Đang xử lý (UI-001) | Thanh đầu Studio cắt nút Lưu và đẩy nút Xuất xưởng ra khỏi màn hình ở 1280px |
| AG-002 | Bug | Cao | Đã sửa PR #53 | Engine Python không bỏ qua ô ngoài mảnh (-1) khi quét float và đếm màu/hàng |
| AG-003 | Bug | Cao | Mới | Frontend không chặn (chỉ báo warn) khi float vượt giới hạn cứng của cỡ kim |
| AG-004 | Bug | Trung bình | Mới | Frontend dùng ngưỡng cứng 4 thay vì ngưỡng mặc định 3 cho số màu/hàng |
| AG-005 | Bug | Trung bình | Mới | Frontend computeGrid không sắp xếp g.list theo (row, start) nên báo sai kim đầu tiên |
| AG-006 | Bug | Trung bình | Mới | Đánh số hàng không nhất quán giữa locate.py, tech_sheet.py và frontend/export.py |
| AG-007 | Tài liệu lệch code | Trung bình | Mới | Mẫu samples/bmp/jacquard_7g_*.bmp ghi float <= 5 nhưng thực tế có 385 đoạn > 5 |
| AG-008 | Bug | Thấp | Mới | checks.ts báo ok toàn bộ cho lưới rỗng 0x0 và ưu tiên g.list trước chế độ bag |
| AG-009 | Bug | Thấp | Mới | Frontend toGauge bỏ qua float_limits riêng theo kiểu mặt sau từ machines.json |
| AG-010 | Bug | Thấp | Mới | VariantsView báo nhầm lỗi mất kết nối khi saveDoc thất bại lúc server đang online |
| AG-011 | Bug | Trung bình | Mới | Tập luật kiểm và thuật toán denoise giữa Python và TypeScript chưa đồng bộ |
| AG-012 | Đề xuất sửa | Thấp | Mới | Lệch nhãn nút tự chèn mũi bắt sợi giữa Studio và màn Xuất xưởng |
| AG-013 | Thiếu test | Thấp | Mới | CI chưa chạy frontend unit test và chưa test được scripts/start.ps1 trên VM Linux |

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
- Trạng thái: Đang xử lý (phiếu UI-001)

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
- Trạng thái: Mới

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
- Trạng thái: Mới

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
- Trạng thái: Mới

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
- Trạng thái: Mới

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
