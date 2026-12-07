# Báo cáo Test Baseline — KnitAI Studio (`ag/test-baseline`)

**Ngày lập:** 2026-12-07  
**Nhánh:** `ag/test-baseline` (tạo từ `main` tại commit `29e697d`)  
**Phạm vi:** Thêm bộ test baseline cho backend/frontend, bộ ca test dùng chung Python/TypeScript, kiểm thử luồng chính trên trình duyệt, và báo cáo sai khác / lỗi phát hiện. **Không sửa logic ứng dụng** (tuân thủ đóng băng tính năng tới cổng G0).

---

## 1. Đã làm gì

- Đọc `CLAUDE.md` và `docs/spec-knit-ai-design.html` (bản 2.29, trạng thái hiện tại và cổng kiểm chứng G0).
- Chạy lại toàn bộ test hiện có trên nền sạch của `main` trước khi thêm file mới để lấy kết quả gốc.
- Tạo bộ ca test tất định dùng chung (JSON) tại [`tests/shared/knit_check_cases.json`](file:///home/antigravity/davidngo242/Knit_AI_Studio/tests/shared/knit_check_cases.json) gồm **22 ca** (lưới rỗng `0×0`, 1 mũi `1×1` ở 7G/12G, float đúng ngưỡng / vượt ngưỡng mềm / vượt ngưỡng cứng cho 7G và 12G, mũi đầu/cuối, nhiều đoạn float trên một hàng, nhiều màu chồng lấn, các kiểu mặt sau `float` / `birdseye` / `ladder` / `bag`, số màu/hàng 3/4/5, ô ngoài mảnh `-1`, thứ tự float không sắp xếp).
- Viết thêm test backend:
  - [`backend/tests/test_knit_checks_baseline.py`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/tests/test_knit_checks_baseline.py): kiểm luật float (`find_floats`), kiểm lỗi tổng hợp (`locate.check_grid`, `POST /api/grid/check`), kiểm toàn vẹn bảng mã mũi [`stitch-codes.json`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/stitch-codes.json) và [`option-lines.json`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/option-lines.json), kiểm xuất BMP không nén (`BI_RGB`, 8-bit indexed, 8-bit `index_offset=1`, 24-bit RGB) đối chiếu **byte-for-byte** với cả 9 file mẫu trong `samples/bmp/`, cùng các test padding 24-bit, lưới `1×1`, và `/api/export/pack` / `/api/export/package`.
  - [`backend/tests/test_shared_checks.py`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/tests/test_shared_checks.py): chạy toàn bộ 22 ca từ `tests/shared/knit_check_cases.json` trên engine Python.
- Viết thêm test frontend (không cài thêm `devDependencies`, dùng sẵn Node 22 `node:test` + `typescript`):
  - Bộ nạp ESM nhẹ tại [`frontend/tests/register.mjs`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/tests/register.mjs) và [`frontend/tests/ts-hooks.mjs`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/tests/ts-hooks.mjs), thêm script `"test"` vào [`frontend/package.json`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/package.json#L10).
  - [`frontend/tests/checks.test.ts`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/tests/checks.test.ts): test [`checks.ts`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts) (`checkGrid`, `rowNo`) và `computeGrid`/`autoTuck` với các ca biên: lưới rỗng (`0×0`, `0×2`, `2×0`), 1 mũi (`1×1`) ở 7G/12G, float đúng ngưỡng & vượt ngưỡng cho 7G (`4/5/6`) và 12G (`6/7/8`), kiểu mặt sau (`float`, `birdseye`, `ladder`, `bag`), mũi bắt sợi (`11`/`12`) và bắt sợi liền nhau, khổ giường kim (`336`/`576`), số màu mỗi hàng, mảnh khoét, chế độ `expert`, và bản dịch tiếng Anh.
  - [`frontend/tests/shared_checks.test.ts`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/tests/shared_checks.test.ts): chạy toàn bộ 22 ca từ `tests/shared/knit_check_cases.json` trên engine TypeScript.
- Tạo script đối chiếu hai chiều Python ↔ TS tại [`scripts/compare_py_ts_checks.py`](file:///home/antigravity/davidngo242/Knit_AI_Studio/scripts/compare_py_ts_checks.py).
- Kiểm thử giao diện tại `http://localhost:3000` (luồng: tạo mẫu từ ảnh mẫu tích hợp `Ảnh logo trên bo cổ` → `QA Baseline Bo Co 12G` → Studio → bật chế độ `Float` & `AI kiểm` → chèn mũi bắt sợi tự động → `Xuất xưởng` → bấm `Tạo gói .zip`), lưu 3 ảnh chụp màn hình vào `docs/tasks/ag-reports/` (không dùng bất kỳ dữ liệu hay ảnh khách hàng nào).

---

## 2. Kết quả test

### Kết quả gốc (trước khi thêm test)

| Thành phần | Lệnh chạy | Kết quả | Ghi chú |
|---|---|---|---|
| Backend (`pytest`) | `cd backend && .venv/bin/pytest -q` | **302 passed, 1 skipped**, 1 warning (`22.95s`) | 1 ca skip: `tests/test_segment.py:200` (`Cần KNITAI_SEG_REAL_MODEL trỏ tới file ONNX thật`) |
| Frontend (`test`) | *(chưa có script `test`)* | **Chưa có** | `frontend/package.json` chỉ có `dev`, `build`, `start`, `lint`, `guide` |
| Frontend (`lint`) | `cd frontend && npm run lint` | **Pass** (0 lỗi) | Chạy `eslint` |
| Frontend (`build`) | `cd frontend && npm run build` | **Pass** | Next.js 16.4.6 (Turbopack) + TypeScript check |

### Kết quả sau khi thêm test (lần chạy cuối)

| Thành phần | Lệnh chạy | Kết quả | Ghi chú |
|---|---|---|---|
| Backend (`pytest`) | `cd backend && .venv/bin/pytest -q` | **384 passed, 1 skipped**, 1 warning (`25.44s`) | +82 ca test mới (`test_knit_checks_baseline.py` + `test_shared_checks.py`), skip giữ nguyên `test_segment.py:200` |
| Frontend (`node:test`) | `cd frontend && npm test` | **32 passed, 0 failed** (`4.85s`) | 10 ca trong `checks.test.ts` + 22 ca trong `shared_checks.test.ts` |
| Frontend (`lint`) | `cd frontend && npm run lint` | **Pass** (0 lỗi) | Đã quét cả thư mục `frontend/tests/` |
| Frontend (`build`) | `cd frontend && npm run build` | **Pass** | Build sạch mặc định (không biến môi trường ghi đè) |
| Đối chiếu Python ↔ TS | `backend/.venv/bin/python scripts/compare_py_ts_checks.py` | **12 khớp, 10 lệch / 22 ca** | Liệt kê chi tiết ở Mục 4 |
| API xuất BMP (`TestClient`) | `POST /api/export/package` (`188×54`, `12G`) | **HTTP 200** | Trả về `12G-QABASELINEBOCO12G.zip` (`25.329 bytes`) gồm `.bmp` (`188×54`, 8-bit `BI_RGB`, `11.230 bytes`, `472 ppm`), `.pdf`, `-luoi.json` |

---

## 3. Lỗi phát hiện

1. **Thanh công cụ Studio bị cắt mất nút `Lưu` và `Xuất xưởng` ở độ phân giải desktop 1280px**
   - **Vị trí:** [`frontend/src/app/globals.css#L205-L207`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/app/globals.css#L205-L207) và [`frontend/src/components/KnitApp.tsx#L83`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/components/KnitApp.tsx#L83).
   - **Cách tái hiện:** Mở Studio (`#studio`) trên màn hình `1280×712` với sidebar trái đang mở. Vì `@media (min-width:1200px)` ép `.cad-top{flex-wrap:nowrap}` và `.cad-top>*{flex-shrink:0}`, còn `<main>` của Studio đặt `overflow:hidden`, toàn bộ phần bên phải thanh đầu bị cắt: nút `Lưu` bị xén nửa chữ tại `x=1256..1333px` và nút `Xuất xưởng` bị đẩy ra ngoài màn hình (`x=1343..1467px`). Thanh mẫu con bên dưới cũng tràn ngang.
   - **Minh họa:** Xem ảnh [`2026-12-07-01-create-studio.png`](./2026-12-07-01-create-studio.png) và [`2026-12-07-02-check-errors.png`](./2026-12-07-02-check-errors.png).

2. **Thứ tự danh sách float trong TypeScript phụ thuộc mã màu thay vì vị trí kim (`computeGrid` / `checks.ts`)**
   - **Vị trí:** [`frontend/src/lib/knit/engine.ts#L227-L236`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/engine.ts#L227-L236) và [`frontend/src/lib/knit/checks.ts#L29-L30`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts#L29-L30).
   - **Cách tái hiện:** Với lưới `[[1, 2, 2, 2, 2, 2, 1, 0, 2, 2, 2, 2, 2, 0]]` (ca `unsorted_color_float_order_7g`), `computeGrid` duyệt khóa màu `pos` theo thứ tự số `0` rồi `1`, đẩy đoạn `[0, 8, 12]` vào `g.list` trước `[0, 1, 5]`. Vì không sắp xếp lại `g.list`, `checks.ts` đọc `g.list[0]` và báo sai vị trí float *"đầu tiên ở hàng 1, kim 9"* thay vì kim 2.

3. **`checks.ts` trả toàn bộ `"ok"` cho lưới rỗng (`W=0` hoặc `H=0`)**
   - **Vị trí:** [`frontend/src/lib/knit/checks.ts#L18-L32`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts#L18-L32).
   - **Cách tái hiện:** Truyền lưới `0×0` (hoặc `0×2`, `2×0`) vào `computeGrid` + `checkGrid`: `P.W <= G.maxN` (`0 <= 336`) đánh giá là `ok`, `g.maxc <= G.maxColors` (`0 <= 4`) cũng `ok`. Ngược lại, backend `POST /api/grid/check` ([`backend/app/api/grid.py#L118-L132`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/app/api/grid.py#L118-L132)) và `POST /api/export/package` ([`backend/app/api/export.py#L69-L76`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/app/api/export.py#L69-L76)) đều chặn HTTP 422.

4. **Điều kiện ưu tiên `set.back === "bag"` trong `checks.ts`**
   - **Vị trí:** [`frontend/src/lib/knit/checks.ts#L28-L31`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts#L28-L31).
   - **Cách tái hiện:** Nhánh `if (g.list.length)` đứng trước `else if (set.back === "bag")`. Khi đi qua `computeGrid`, `g.list` luôn rỗng nếu `back === "bag"`, nhưng nếu gọi trực tiếp `checkGrid` với `g.list` khác rỗng và `set.back === "bag"`, hàm vẫn báo cảnh báo `"Float dài"` thay vì bỏ qua như nhánh `bag`.

5. **File mẫu `samples/bmp/jacquard_7g_*.bmp` thực tế có 385 đoạn float > 5 mũi dù README ghi `≤ 5`**
   - **Vị trí:** [`samples/bmp/README.md#L9`](file:///home/antigravity/davidngo242/Knit_AI_Studio/samples/bmp/README.md#L9) và [`backend/scripts/make_bmp_samples.py#L75-L92`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/scripts/make_bmp_samples.py#L75-L92).
   - **Cách tái hiện:** Chạy `find_floats(jacquard_7g()[0], 5)` trả về **385 đoạn float > 5 mũi** (và 551 đoạn > 4 mũi ở ngưỡng mặc định 7G), xuất hiện ngay từ hàng 3 (`length=9` ở khoảng trống giữa các hình thoi lặp 10 mũi và khung chữ `"7G"` rộng 16 mũi ở giữa mảnh).

6. **Thông báo lỗi sai ngữ cảnh khi `saveDoc` thất bại trong `VariantsView.tsx`**
   - **Vị trí:** [`frontend/src/components/views/VariantsView.tsx#L40-L49`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/components/views/VariantsView.tsx#L40-L49).
   - **Cách tái hiện:** Khối `try { doc.serverId = await saveDoc(doc, G); saved = true; } catch { /* báo ở dưới */ }` nuốt mọi lỗi (kể cả lỗi 4xx/5xx khi backend đang online) và hiện toast `"Đã tạo “...”. Chưa lưu được vì chưa kết nối máy chủ."`.

7. **Lỗi / giới hạn ghi nhận khi chạy app và kiểm thử trình duyệt (E2E)**
   - **Không chạy được `scripts/start.ps1` trực tiếp trên máy VM Linux:** `uname -a` là `Linux devbox ... x86_64 GNU/Linux`, không có `pwsh`, và [`scripts/start.ps1`](file:///home/antigravity/davidngo242/Knit_AI_Studio/scripts/start.ps1) dùng cmdlet Windows (`Get-NetTCPConnection`, `.venv\Scripts\python.exe`, `cmd.exe`, `Start-Process`). Đã khởi động thủ công tương đương: `uvicorn app.main:app` (cổng 8000) và `npx next start` (cổng 3000/3001).
   - **Kết nối chéo cổng trong sandbox trình duyệt:** Khi trình duyệt mở `http://localhost:3000`, gọi trực tiếp tới `http://127.0.0.1:8000` hoặc `http://localhost:8000` không tới được VM (`task-168` ghi nhận 0 request), nên giao diện hiện dải cảnh báo mất kết nối. Khi dựng reverse-proxy tạm cùng nguồn trên cổng `3000` (`/api/*` → `127.0.0.1:8000`, phần còn lại → `127.0.0.1:3001`), giao diện kết nối được backend, nạp 6 mẫu thư viện (`POST /api/projects` trả 201 OK 6 lần), chạy hoàn chỉnh Wizard → Studio → `Float` / `AI kiểm` (`536 đoạn float` ở ngưỡng 3) → nút `"Để engine chèn mũi bắt sợi"` (chèn `441` mũi, giảm về `0 đoạn float`) → sang trang `Xuất xưởng`.
   - **Nút `"Tạo gói .zip"` trong trình duyệt sandbox trả HTTP 403 (`Máy chủ báo lỗi 403`):** Thử 2 lần ở màn `Xuất xưởng` (`#xuat`), giao diện báo `Máy chủ báo lỗi 403`. Kiểm tra log cả reverse-proxy (`task-241.log`) lẫn `uvicorn` (`task-168.log`) đều **0 request** đi qua VM ở thời điểm bấm nút, và mã nguồn backend không có endpoint nào trả 403 — lỗi 403 phát sinh ở tầng sandbox proxy của trình duyệt ngoài VM trước khi tới cổng 3000. Do đó bước tạo `.zip` thật của mẫu `188×54` 12G đã được kiểm bù qua FastAPI `TestClient`.

### Ảnh chụp màn hình E2E (`docs/tasks/ag-reports/`)

1. Tạo mẫu → Studio (hiển thị lưới `188×54` 12G, lỗi cắt nút `Lưu` / `Xuất xưởng` ở mép phải `1280×712`):  
   ![Tạo mẫu và Studio](./2026-12-07-01-create-studio.png)
2. Kiểm lỗi trong Studio (chế độ xem `Float` phủ đỏ + tab `AI kiểm` báo `536 đoạn float` ở ngưỡng 3):  
   ![Kiểm lỗi Float và AI kiểm](./2026-12-07-02-check-errors.png)
3. Màn hình `Xuất xưởng` sau khi engine chèn `441` mũi bắt sợi (đạt `0 đoạn float`, tùy chọn `24-bit (chờ P1)` đang khóa, bấm `Tạo gói .zip` nhận lỗi `403` từ proxy sandbox):  
   ![Xuất xưởng và lỗi 403 trên trình duyệt sandbox](./2026-12-07-03-export-bmp.png)

---

## 4. Chỗ Python và TS lệch nhau

Đối chiếu từ mã nguồn và chạy [`scripts/compare_py_ts_checks.py`](file:///home/antigravity/davidngo242/Knit_AI_Studio/scripts/compare_py_ts_checks.py) trên 22 ca dùng chung ghi nhận **10 điểm lệch**:

| # | Khía cạnh | Python (`backend/`) | TypeScript (`frontend/`) | Ca test tiêu biểu |
|---|---|---|---|---|
| 1 | **Mức cảnh báo khi float vượt giới hạn cứng** | [`locate.py#L71-L76`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/engine/locate.py#L71-L76): vượt `max_float_hard` (`> 5` với 7G, `> 7` với 12G) → **`error`** (chặn xuất). | [`checks.ts#L30`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts#L30): mọi float đều là **`warn`** (không chặn, bỏ qua `G.flRange[1]`). | `7g_float_over_hard_6`, `12g_float_over_hard_8` |
| 2 | **Ngưỡng mềm số màu mỗi hàng** | [`locate.py#L45,L98-L104`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/engine/locate.py#L45): lấy `value = 3` → dùng 4 màu/hàng báo `verify`/`warning`. | [`api.ts#L69`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/api.ts#L69) & [`checks.ts#L22`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts#L22): lấy `G.maxColors = range[1] = 4` → dùng 4 màu báo **`ok`**. | `row_colors_4_soft_vs_hard_12g` |
| 3 | **Ô ngoài mảnh (`-1`)** | [`float_check.py#L30-L34`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/engine/float_check.py#L30-L34) & [`locate.py#L98,L108`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/engine/locate.py#L98): coi `-1` là một màu sợi (tính vào số màu/hàng và báo float qua khoảng khoét); `POST /api/grid/check` trả 422 nếu có `< 0`. | [`engine.ts#L224,L233`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/engine.ts#L224): bỏ qua `m[r][x] < 0` khi đếm màu và ngắt đoạn float khi gặp ô ngoài mảnh. | `shaped_mask_minus_one_gap_7g` |
| 4 | **Đánh số hàng (Row index)** | `locate.py` đánh số **0-based từ trên xuống** (`0..H-1`); `tech_sheet.py#L87` dùng **1-based từ trên xuống** (`row + 1`). | [`checks.ts#L13`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/checks.ts#L13) dùng `rowNo = P.H - r` (**1-based từ dưới lên**); `api/export.py#L88` cũng tính từ dưới lên. | `multi_row_floats_7g` |
| 5 | **Thứ tự sắp xếp float** | [`float_check.py#L35`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/engine/float_check.py#L35): sắp theo `(row, start, color)`. | [`engine.ts#L227`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/engine.ts#L227): duyệt theo khóa màu `0, 1, ...`, không sort theo `start`. | `unsorted_color_float_order_7g` |
| 6 | **Lớp mũi & mũi bắt sợi (tuck)** | `locate.py` chỉ quét mảng màu `grid` (chưa đọc lớp mũi `S`, chưa ngắt float bằng mã tuck `11`/`12`, chưa kiểm `adjacent_tuck` hay `ribBad`). | `engine.ts#L233,L240-L241` & `checks.ts#L25-L36`: ngắt float tại mã `11`/`12`, báo lỗi chặn `adjacent_tuck`, báo cảnh báo `rib`. | *(mục tiêu thiết kế)* |
| 7 | **Kiểm cụm nhỏ vs khổ máy** | `locate.py#L107-L114` kiểm `SMALL_CLUSTER`, nhưng chưa kiểm khổ giường `bed_needles` (chỉ kiểm ở `api/export.py#L80-L83`). | `checks.ts#L18-L20` kiểm `bed_width`, nhưng không kiểm `SMALL_CLUSTER` sau khi `computeGrid` chạy xong. | `single_stitch_1x1_7g`, `single_stitch_1x1_12g` |
| 8 | **Ngưỡng float riêng theo kiểu mặt sau** | `locate.py#L41-L44` đọc `preset.float_limits["birdseye" / "ladder"]`. | `api.ts#L57-L74` (`toGauge`) chỉ đọc `float_max_stitches`, bỏ qua `float_limits` (sẽ lệch ngay khi xưởng chốt ngưỡng khác nhau cho `birdseye`/`ladder`). | *(tiềm ẩn sau G0)* |
| 9 | **Lưới rỗng `[]` / `[[]]`** | `find_floats` / `locate.check_grid` trả `[]`, nhưng `POST /api/grid/check` & `POST /api/export/package` trả 422. | `computeGrid` & `checks.ts` chạy qua bình thường và báo `ok`. | `empty_0x0_7g` |
| 10 | **Thuật toán làm sạch `denoise`** | [`denoise.py#L32-L46`](file:///home/antigravity/davidngo242/Knit_AI_Studio/backend/engine/denoise.py#L32-L46): chạy tối đa 4 lượt, ưu tiên gộp cụm nhỏ nhất trước. | [`engine.ts#L186-L211`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/lib/knit/engine.ts#L186-L211): chạy 1 lượt duy nhất theo thứ tự quét trái→phải, trên→dưới. | *(xử lý lưới trước kiểm)* |

Ngoài ra, giữa Studio và màn `Xuất xưởng` trên chính frontend có lệch nhãn nút thao tác tự động chèn mũi bắt sợi: Studio ghi `"Để engine chèn mũi bắt sợi"`, còn `ExportView.tsx#L103` ghi `"Tự bắt sợi"`.

---

## 5. Còn dang dở

- **`scripts/start.ps1` chưa chạy thực tế trên Windows:** Môi trường kiểm thử là Linux không có PowerShell/cmd.exe; cần chạy thử lại luồng đầy đủ (gồm bấm `Tạo gói .zip` tải file thật xuống máy) trên Windows 10/11 bằng `scripts\start.ps1`.
- **Tải `.zip` từ giao diện web trong sandbox trình duyệt:** Bị sandbox proxy ngoài VM chặn HTTP 403 ở bước nhấn `"Tạo gói .zip"`; mới xác minh được sinh gói `.zip` + `.bmp` thành công qua FastAPI `TestClient` ở phía backend.
- **Tùy chọn BMP 24-bit trên UI:** [`ExportView.tsx#L117`](file:///home/antigravity/davidngo242/Knit_AI_Studio/frontend/src/components/views/ExportView.tsx#L117) đang khóa (`disabled`) chờ khảo sát P1; mới test xuất 24-bit ở tầng backend/API và đối chiếu `samples/bmp/*_24bit.bmp`.
- **CI (`.github/workflows/ci.yml`):** Chưa sửa file CI để thêm `npm test` (tránh đụng ngoài phạm vi nếu chưa được yêu cầu).
- **Cổng G0 tại xưởng:** Toàn bộ thông số máy 7G/12G (`presets/machines.json`), bảng mã KnitPaint (`stitch-codes.json`), Option Line (`option-lines.json`) và nạp thử 9 file BMP mẫu vào APEX3 / HQ-PDS / Raynen vẫn đang chờ dữ liệu thực tế từ xưởng.
