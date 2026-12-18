# Soát app so với backend và engine (trước bản G1)

Ngày soát: 18/12/2026, trên `main` @ 318ff2b. Người soát: Claude (David yêu cầu 18/12: xem giao diện đã theo kịp code chưa, xếp việc nâng cấp cho bản G1).

- **Mốc:** G1, tuần 6 (11–17/01/2027): UAT-01..05, dệt đạt 3 mẫu (spec P3 và Thuật ngữ). Tuần 3–5 sửa theo buổi xưởng và chuẩn bị G1 (`docs/g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md` mục 6).
- **Cách soát:** đối chiếu 54 đường API trong `backend/app/api/*.py` (cộng `/api/health`) với lời gọi trong `frontend/src` (`lib/api.ts`, `lib/knit/*.ts`, `components/**`); đối chiếu các mô-đun `backend/engine/*.py` với chỗ `backend/app` nhập chúng; đọc màn Xuất xưởng, Studio, Thư viện, Wizard ở chỗ có lời gọi. Chỉ đọc code, không chạy app.
- **Mức ưu tiên G1:** **Cần**: thiếu thì một kịch bản UAT hoặc quyết định đã chốt không đạt. **Nên**: giảm rủi ro hoặc theo kế hoạch tuần 3–5, G1 vẫn chạy được nếu chưa làm. **Để sau**: không ảnh hưởng G1.
- **Người làm đề xuất:** Claude Code cho API và engine (Antigravity không sửa `backend/engine/`, theo `docs/tasks/agent/README.md`); Antigravity cho màn hình, bắt đầu khi phần API đã merge.
- **Phiếu:** nháp ở `docs/tasks/ui/` (UI-009 đến UI-013), trạng thái **Nháp**, chưa giao. David chọn phiếu nào thì Claude đổi sang Giao.

## Tóm tắt

Phần đã có màn chạy đúng API: dự án và khóa mẫu, cài đặt kho, AI (hiểu câu, giải thích, nhà cung cấp, vẽ ảnh, tách vùng), tính dáng, lệnh AI (`/api/commands/plan`, `/apply`), xuất gói `.bmp` (`/api/export/package`), ghi chữ vào `.DAT` có sẵn (`/api/dat/inspect`, `/text`).

Chỗ lệch ảnh hưởng G1, xếp theo thứ tự nên làm:

1. **Gói xuất chưa có `.DAT` thân áo** dù c17 (12/12) chốt MVP xuất `.dat`: engine đã có `new_dat`, chưa có API, màn ghi “chưa xuất”. Cần (UI-010).
2. **Chữ trong mẫu vẽ bằng font Arial của trình duyệt** rồi giảm màu, không dùng font pixel 12G (P3) hay mẫu con chữ của backend. UAT-01 đòi nét chữ không đứt. Cần (UI-011).
3. **Kiểm trước khi lên máy (P5) chưa có API**, nên tab Ghi chữ chưa khóa nút tải khi có lỗi đỏ, và file `.DAT` xuất mới cũng chưa được kiểm. Cần (UI-009).
4. **App tự dựng lưới và kiểm lỗi bằng TypeScript**, không gọi engine Python có sẵn (`/api/grid/from-image`, `/api/grid/check`). Hai bộ luật phải giữ khớp tay (AG-011). Nên, đúng việc “nối Web UI sang engine Python” của tuần 3 (UI-012).
5. **Chưa nhập được `.DAT` cũ của xưởng vào Thư viện** (dat2png chỉ có lệnh). UAT-03 cần “1 mẫu cũ của xưởng”; kế hoạch xếp kho `.DAT` cũ ở tuần 8. Nên, chờ David chốt (UI-013).

## 1. API đã có nhưng app chưa dùng

| # | API | Nơi khai báo | App hiện làm gì | Ảnh hưởng G1 | Ưu tiên | Người làm | Phiếu |
|---|---|---|---|---|---|---|---|
| 1.1 | `POST /api/grid/from-image` (ảnh → lưới: giảm màu, khử nhiễu, ép cò, kiểm float) | `backend/app/api/grid.py:39` | Dựng lưới bằng engine TS: `frontend/src/lib/knit/engine.ts:109` (`quantize`), `:216` (`denoise`), `:239` (`computeGrid`) | UAT-02, UAT-05 chạy trên engine TS; sửa thuật toán phải sửa hai nơi | Nên | Claude Code + Antigravity | UI-012 |
| 1.2 | `POST /api/grid/check` (kiểm khổ kim, float, số màu mỗi hàng, ô lẻ) | `backend/app/api/grid.py:126` | Kiểm bằng `frontend/src/lib/knit/checks.ts:17`; backend chỉ kiểm lại giới hạn cứng lúc xuất gói | Kiểm lớp mũi tuck/rib chỉ có ở TS (AG-011, `docs/ky-thuat/04`) | Nên | Claude Code + Antigravity | UI-012 |
| 1.3 | `GET /api/subpatterns`, `GET /{sid}`, `POST /{sid}/insert` (9 mẫu con, có `text_bold_7` chữ A–Z, 0–9 cao 7 hàng) | `backend/app/api/subpatterns.py:23`, `:28`, `:53` | Studio dùng 5 mẫu con viết cứng (`frontend/src/components/views/StudioView.tsx:42`), không có chữ; thừng 6×8 khác thừng 4 kim của backend | Thiếu công cụ chữ đúng kim cho UAT-01 | Cần | Antigravity (API đã có) | UI-011 |
| 1.4 | `POST /api/export/techsheet` (phiếu riêng html/pdf/json) | `backend/app/api/export.py:233` | Phiếu đã nằm trong gói `/api/export/package` | Không | Để sau | | |
| 1.5 | `POST /api/export/pack` (gói nhiều profile CAD) | `backend/app/api/export.py:251` | Gói xuất chỉ dùng profile `apex3` | HQ-PDS, Raynen tạm bỏ (15/12) | Để sau | | |
| 1.6 | `/api/library` (thêm, liệt kê, `tags`, `{pid}`, `thumbnail`, xóa, `duplicate`) | `backend/app/api/library.py:106`–`:157` | Thư viện dùng `/api/projects` (cùng kho, `library.py:3`); “Biến tấu” mở bản sao ở frontend (`LibraryView.tsx:146`); ảnh nhỏ đi kèm danh sách | Không. Hai bộ API cho một kho, nên chốt giữ một (xóa thì phải David duyệt) | Để sau | | |
| 1.7 | `GET /api/commands/tools` | `backend/app/api/commands.py:99` | App có danh sách công cụ riêng | Không | Để sau | | |
| 1.8 | `GET /api/machines/{preset_id}` | `backend/app/api/machines.py:21` | App lấy cả danh sách ở `/api/machines` | Không | Để sau | | |

## 2. Engine đã có nhưng chưa có API

| # | Engine | Nơi | Hiện chạy bằng | Ảnh hưởng G1 | Ưu tiên | Người làm | Phiếu |
|---|---|---|---|---|---|---|---|
| 2.1 | Ghi `.DAT` mới từ lưới (`new_dat`, `write_checked`) | `backend/engine/dat_io.py:328`, `:386` | Chỉ có CLI và test; gói xuất ghi rõ “gói này chưa xuất .DAT thân áo” (`frontend/src/components/views/ExportView.tsx:167`) | c17 chốt MVP xuất `.dat`; UAT-01..03 phải nạp KnitPaint | Cần | Claude Code (API) + Antigravity (bật dòng `.dat`) | UI-010 |
| 2.2 | Kiểm trước khi lên máy P5 (`check_dat`, `check_bytes`) | `backend/engine/dat_check.py:234`, `:266` | CLI `python -m engine.dat_check` | Tab Ghi chữ tải được file dù có lỗi đỏ (`ExportView.tsx:561`); `.DAT` xuất mới cũng cần kiểm | Cần | Claude Code (API) + Antigravity (khóa nút) | UI-009 |
| 2.3 | `.DAT` → ảnh và báo cáo (`dat_to_png`, `describe`) | `backend/engine/dat2png.py:88`, `:153` | CLI `python -m engine.dat2png` | UAT-03 cần mẫu cũ của xưởng; nếu mẫu cũ là `.DAT` thì phải nhập được vào Thư viện | Nên (chờ David chốt) | Claude Code (API) + Antigravity (nút nhập) | UI-013 |
| 2.4 | Bộ file buổi xưởng P6 (`build`) | `backend/engine/workshop_pack.py:143` | CLI `python -m engine.workshop_pack` | Không: G1 dệt mẫu thiết kế mới; CLI đủ cho người chuẩn bị file | Để sau | | |

## 3. Màn gọi API nhưng còn lệch

| # | Màn | Chỗ lệch | Bằng chứng | Ưu tiên | Người làm | Phiếu |
|---|---|---|---|---|---|---|
| 3.1 | Tạo mới (mô tả bằng lời) và Studio | Mẫu `text` vẽ chữ bằng `700 … Arial` trên canvas rồi mới giảm màu: chữ nhỏ dễ đứt nét, khác font pixel 12G (P3, `backend/engine/pixel_font.py`) và mẫu con `text_bold_7` | `frontend/src/lib/knit/design.ts:21` | Cần | Antigravity (+ Claude Code nếu cần API vẽ chữ) | UI-011 |
| 3.2 | Xuất xưởng, tab Ghi chữ | Chưa khóa nút tải theo lỗi đỏ; chỉ cảnh báo khi `diff.outside` ≠ 0 (đúng phiếu UI-008 vì P5 chưa có API) | `ExportView.tsx:554`–`:565` | Cần | Antigravity sau UI-009 phần A | UI-009 |
| 3.3 | Xuất xưởng, tab Ghi chữ | Nhãn “Thử nghiệm, chưa dệt kiểm chứng” vẫn hiện; UI-008 ghi Claude gỡ sau buổi xưởng | `ExportView.tsx:367` | Nên (chỉ gỡ khi buổi xưởng 19–20/12 dệt đạt) | Claude Code | Không cần phiếu |
| 3.4 | Xuất xưởng, gói `.bmp` | Dòng `.dat` để mờ, chờ 2.1 | `ExportView.tsx:167` | Cần | Antigravity sau UI-010 phần A | UI-010 |

## Chưa kiểm được

- Không chạy app và backend trong lượt soát này, nên chưa xác nhận bằng mắt; mọi dòng trên dựa vào code ở `main` @ 318ff2b.
- Chưa đo chữ Arial (3.1) có đứt nét thật sau khử nhiễu hay không; phiếu UI-011 có bước đo trước khi sửa.
- `new_dat` ghi bản vẽ không có Option Line (`dat_io.py:329`); file G0 lần 3 dạng này mở đúng trong KnitPaint, nhưng chưa qua Auto Process ra `.000` và dệt. Buổi xưởng 19–20/12 sẽ cho biết.
