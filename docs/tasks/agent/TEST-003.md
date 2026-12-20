# TEST-003 Thử tay màn Tạo mẫu mới 4 bước (UI-014, PR #230) trên trình duyệt, ghi lỗi và sửa lỗi frontend

- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`. Mỗi lỗi ghi vào log phải có các bước bấm, ảnh chụp hoặc output tái hiện được; chỉ nghi ngờ thì Mức độ "Nghi vấn". Không chắc thì ghi "không kiểm được" và lý do.
- **Vì sao:** PR #230 (merge 20/12, `b6bd93f`) đổi Tạo mẫu mới sang 4 bước chọn áo trước: Chọn áo & cỡ kim → Bộ mảnh & số đo → Nguồn hoa văn → Nạp hoa văn (David chốt 20/12). lint, build, 83 test và CI qua, nhưng chưa ai thử tay trên trình duyệt. David giao Antigravity thử và sửa (20/12).
- **Nguồn (đọc trước):**
  - `frontend/src/components/views/WizardView.tsx`: tên 4 bước dòng 21; báo lỗi nguồn hoa văn `srcError` dòng 27–32; chặn nhảy cóc theo địa chỉ dòng 103–106; nút Tiếp tục `next` dòng 192–204 (lỗi "Chọn một cách bắt đầu." ở bước 3); thanh bước, nút quay lại bước đã xong dòng 276–285; 3 nguồn `image`/`lib`/`ai` dòng 294–297, khối bước 4 từ dòng 306, 337, 369; ảnh tối đa 15 MB (`MAX_MB`, dòng 22) và lỗi ảnh dòng 164–168.
  - `frontend/src/lib/knit/kit.ts`: size S/M/L/XL, size gốc M (dòng 7–9); số đo là bộ luật tạm (đầu file).
  - `frontend/src/components/KnitApp.tsx:53`: thanh trái ghi "Đang ở bước {n}/4" khi đã chọn nguồn, còn lại "4 bước, AI gợi ý".
  - Hai nút quay về bước 4: `VariantsView.tsx:78` ("Sửa đầu vào") và `ProcessingView.tsx:75` ("Hủy và sửa đầu vào").
  - `frontend/src/components/views/ExportView.tsx:156`: ô Định dạng BMP có "24-bit · Đang phát triển" bị khóa, mặc định 8-bit.
  - `frontend/src/components/help.ts:11–16` (trợ giúp màn Tạo mẫu mới), `frontend/src/lib/i18n/en.ts` (bản English).
  - `docs/STATE.md` dòng UI-014.
- **Luật:** Phần A theo `docs/tasks/antigravity-test-log-prompt.md` mục 1 và mục 3 (`ISSUES.md` ghi thẳng `main`, chỉ thêm cuối file, mã mới tiếp số AG cuối). Phần B theo `docs/tasks/antigravity-tasks-prompt.md` mục 2–4. Phần chuẩn bị theo `START.md`.
- **Phạm vi:** nhánh `ag/test-003`, 1 PR gồm log thử (`docs/test-log/tao-moi-4-buoc-<YYYY-MM-DD>.md`) và các sửa Phần B.

## Phần A: thử tay và ghi lỗi (không có dữ liệu khách)

Chạy app thật (`scripts\start.ps1`, backend + frontend), cửa sổ 1366x768 và 1920x1080, tiếng Việt rồi English. Bắt đầu từ Thư viện → Tạo mẫu mới (hoặc nút "Tạo mẫu mới" ở Studio, Xuất xưởng). Với mỗi mục ghi: các bước bấm, kết quả thấy được, đạt hay lỗi, ảnh nếu lỗi.

1. **Đi đủ 4 bước với từng nguồn hoa văn** (3 lượt, mỗi lượt tới màn Chọn phương án):
   - Nguồn ảnh: nạp một ảnh tự vẽ trong `samples/` hoặc chọn ảnh mẫu có sẵn trên màn.
   - Nguồn kho mẫu: chọn một mẫu gốc trong kho (cần backend chạy), gõ thêm câu đổi màu nếu màn cho.
   - Nguồn mô tả AI: gõ một câu ngắn (ví dụ "bông tuyết nền đỏ") hoặc bấm một gợi ý. Không có máy AI thì ghi rõ màn hiện gì.
   Kiểm: bước 1 đổi áo thì bước 2 đổi bộ mảnh gợi ý theo áo; bước 2 có S/M/L/XL, sửa một số đo rồi đặt lại; ẩn hết mảnh thì báo "Bộ cần ít nhất 1 mảnh"; tên mẫu, khổ lưới ở màn sau khớp áo và mảnh đã chọn ở bước 1–2 (nguồn hoa văn không được đổi áo, cỡ kim, số đo).
2. **Báo lỗi khi chưa chọn:** bấm Tiếp tục ở bước 3 khi chưa chọn nguồn (mong đợi "Chọn một cách bắt đầu."); ở bước 4 với từng nguồn khi chưa nạp ảnh, chưa chọn mẫu gốc, mô tả dưới 3 chữ (thông báo theo `srcError`). Ảnh không phải PNG/JPG/WEBP/BMP và ảnh trên 15 MB: xem thông báo. Lỗi phải hiện cạnh ô, đọc được, không chuyển bước.
3. **Quay lại và nhảy cóc:** bấm một bước đã xong trên thanh bước (có dấu tích) để quay lại, đổi lựa chọn rồi đi tiếp: dữ liệu bước sau còn giữ hay được tính lại đúng không. Gõ thẳng địa chỉ `#tao-moi/4` khi chưa chọn nguồn, `#tao-moi/3` khi bước 2 còn lỗi: mong đợi bị đưa về bước còn thiếu (dòng 103–106). Nút Back/Forward của trình duyệt giữa các bước.
4. **Thanh trái:** dòng phụ của mục Tạo mẫu mới đổi "4 bước, AI gợi ý" → "Đang ở bước n/4" đúng số bước đang đứng, cả khi quay lại bước trước.
5. **Hai nút về bước 4:** ở màn AI đang dựng bấm "Hủy và sửa đầu vào"; ở màn Chọn phương án bấm "Sửa đầu vào". Mong đợi về bước 4, giữ áo, bộ mảnh, số đo và nguồn đã chọn.
6. **English:** đổi ngôn ngữ sang English, đi lại mục 1 với một nguồn và mục 2: tìm chữ chưa dịch, dịch sai số bước (ví dụ còn "3 steps"), chữ tràn hay bị cắt.
7. **Xuất xưởng, BMP 24-bit:** mở Xuất xưởng của một mẫu vừa tạo. Ô Định dạng BMP mặc định 8-bit; lựa chọn "24-bit · Đang phát triển" hiện nhưng không chọn được (cả chuột và bàn phím). Tải BMP 8-bit một lần, xem file tải về có mở được không.
8. **Test tự động:** trong `frontend/` chạy `npm test` và `npm run lint`, ghi số pass/fail.

Mỗi lỗi hoặc điểm lạ thành một mục AG mới trong `docs/test-log/ISSUES.md` (tiêu đề tiền tố `UI-014:`, trạng thái "Mới"; trùng mục cũ thì thêm dòng "Gặp lại ngày ..."). Ảnh lưu `docs/test-log/img/`. File `docs/test-log/tao-moi-4-buoc-<YYYY-MM-DD>.md`: bảng mỗi dòng một phép thử (mục | các bước | kết quả | đạt/lỗi/lạ | mã AG), cuối file 3–5 dòng tóm tắt cho David.

## Phần B: sửa lỗi tìm được (chỉ frontend)

- Được sửa: lỗi giao diện, chữ, dịch, điều hướng, báo lỗi mà Phần A tìm ra, trong `frontend/src/components/views/WizardView.tsx`, `VariantsView.tsx`, `ProcessingView.tsx`, `ExportView.tsx` (chỉ ô Định dạng BMP), `frontend/src/components/KnitApp.tsx` (chỉ dòng thanh trái của Tạo mẫu mới), `frontend/src/components/help.ts` (mục `tao-moi`), `frontend/src/lib/i18n/en.ts`, `frontend/src/lib/knit/kit.ts` (chỉ lỗi hiển thị, không đổi số đo gợi ý) và test trong `frontend/tests/`.
- Mỗi sửa ghi mã AG và nguồn (file:dòng) trong mô tả PR. Không có nguồn cho cách sửa đúng (ví dụ số đo, cỡ kim, mật độ) thì KHÔNG sửa, ghi vào mục "Không chắc / cần Claude hoặc David".
- Lỗi cần sửa ngoài các file trên (backend, engine, store, luồng dựng lưới) thì chỉ ghi AG, không sửa.
- Chuỗi mới bọc `t()` và có bản English trong `en.ts`.

## KHÔNG làm

- Không sửa `backend/`, `stitch-codes.json`, `option-lines.json`, spec, `CLAUDE.md`, `docs/tasks/`, `docs/STATE.md`; không đổi trạng thái mục AG cũ.
- Không đổi luồng 4 bước, thứ tự bước, số đo gợi ý, cỡ kim hay bật BMP 24-bit (David chốt 20/12: 24-bit khóa, ghi "Đang phát triển").
- Không dùng ảnh, logo, file khách (`customer/`); chỉ mẫu tự vẽ trong `samples/`. Không gửi gì lên dịch vụ AI online ngoài cấu hình AI sẵn có của app.

## Tiêu chí đạt

Bảng thử đủ mục 1–8 (mục nào không làm được ghi lý do); mỗi dòng lỗi/lạ có mã AG và bằng chứng; mỗi sửa ở Phần B có mã AG và nguồn; sau khi sửa: `npm run lint`, `npm test`, `npm run build` trong `frontend/` pass, ghi số liệu vào mô tả PR; diff PR chỉ gồm file log và các file Phần B cho phép; `git status` sạch file rác.

- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
