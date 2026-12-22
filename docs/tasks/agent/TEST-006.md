# TEST-006 Thử lại AG-096, AG-097 (PR #259) trên `main`, chỉ ghi, không sửa code

- **Điều kiện chạy:** `main` có PR #259 (`git pull`, `scripts\start.ps1 -Rebuild`). Chưa có thì dừng, báo David. Mỗi lúc chạy MỘT phiếu (luật chung README).
- **Bổ sung 22/12:** mục C (AG-098, gói xuất Studio có `.DAT`) đã thêm, làm cả A, B, C.
- **Mức khó / model đề xuất:** Dễ, thử tay và đo, không sửa code. Sonnet đủ; suy luận nhanh. David chọn model thật.
- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`. Mỗi kết quả có bước bấm và số đo (Playwright `boundingBox()`) hoặc ảnh; không kiểm được thì ghi "không kiểm được" và lý do.
- **Vì sao:** PR #259 sửa AG-096, AG-097 bằng ước tính bề rộng chữ theo phông Fira; container của Claude không có trình duyệt nên chưa đo thật. Cần đo lại đúng các số TEST-005 đã đo.
- **Nguồn:** `docs/test-log/ISSUES-da-dong.md` mục AG-096, AG-097 (số đo cũ); `frontend/src/components/KnitApp.tsx` (`groups`, `<details className="machine">`, `bnavLabel`); `frontend/src/app/globals.css` (`.navgrp`, `.machine`, hai khối `@media` cuối file); `frontend/src/lib/i18n/en.ts`; báo cáo cũ `docs/test-log/thu-rail-ma-dieu-khien-2026-12-21.md`.
- **Phạm vi:** nhánh `ag/test-006`, 1 PR chỉ gồm `docs/test-log/thu-lai-ag-096-097-<YYYY-MM-DD>.md` và ảnh trong `docs/test-log/img/`. Lỗi còn hoặc lỗi mới thì thêm mục AG mới cuối `ISSUES.md`, ghi "Tái phát AG-096/097" nếu đúng lỗi cũ.

## Việc làm (mỗi mục ghi đạt/lỗi, số đo, mã AG)

Mỗi mục thử tiếng Việt rồi English, giao diện sáng và tối nếu đổi được.

### A. Rail trái (AG-096), cửa sổ `1366×768` và `1920×1080`

1. **Không cuộn dọc:** `.rail` có `scrollHeight <= clientHeight`; ghi `bottom` của `.machine`, "Tài liệu kỹ thuật", "Giải thích màn hình" (mong đợi `<= 768` ở `1366×768`).
2. **Huy hiệu nhóm 2:** "DÁNG & SIZE" + "từ tuần 3" (EN "SHAPE & SIZE" + "from week 3") cùng một dòng: `.navgrp.sep` đầu tiên cao một dòng, `em` cùng `y` với chữ nhóm, `scrollWidth <= clientWidth`. Chữ huy hiệu `>= 11px`.
3. **Nhãn mục:** EN "Shape & grading" một dòng ở `1366×768`; mọi mục `.nav a` cao `>= 44 px`.
4. **Tương phản:** dòng phụ mục đang chọn màu `#fff` trên `--rail-active` (`>= 4.5:1`) ở giao diện sáng và tối.
5. **Thẻ máy gập:** mặc định chỉ hiện "Máy mặc định" + "Weihuan WSG122SV · Jinhao GD-H122S · 7G/12G". Bấm (chuột và Enter/Space bằng bàn phím) thì mở ra 3 dòng: "Nạp qua KnitPaint: .DAT → .000", "Số liệu máy là tạm, chờ xưởng", "Khổ 48 inch: 7G = 336 kim, 12G = 576 kim"; mũi tên đổi hướng. Khi mở ở `1366×768`, rail có cuộn được tới 2 nút chân không (ghi hành vi thật).

### B. Màn hẹp (AG-097), cửa sổ `390×844` và `800×768`

6. **Thanh trên:** ở `390×844`, nút ngoài cùng phải ("Giải thích" / "Explain") có `right <= 375` (hoặc bề rộng khả dụng thật); trang không có thanh cuộn ngang (`document.documentElement.scrollWidth <= innerWidth`). Logo còn, tên "KnitAI Studio" ẩn nhưng trình đọc màn hình vẫn đọc (ghi tên truy cập của `.appbar`). Ở `800×768` nút vẫn có icon và chữ như cũ.
7. **Thanh dưới:** 5 ô nhãn ngắn "Thư viện, Tạo mới, Studio, Nhảy size, Xuất" (EN "Library, New, Studio, Size grading, Export"), không cắt đáy chữ, mỗi ô cao `>= 44 px`; rê chuột hiện nhãn đầy đủ (`title`). Bấm từng ô chuyển đúng màn.

### C. Gói xuất Studio (AG-098)

9. **Gói có `.DAT`:** mở một mẫu 2–3 màu, bật chèn mũi bắt sợi, vào Xuất xưởng tải gói. Zip có `<tên>.DAT`, `.bmp`, phiếu PDF, `-luoi.json`, ảnh mô phỏng. Danh sách trên màn (Việt và English) khớp file trong zip.
10. **Phiếu khớp file:** số sợi dài, số mũi bắt sợi trên phiếu bằng số ở Studio.
11. **Mã điều khiển:** ở Studio Chuyên sâu chấm một ô mã 243: Xuất xưởng báo lỗi đỏ, không tải được. Đổi ô đó sang 99: chỉ báo vàng, tải được.

### D. Test tự động

8. Trong `frontend/` chạy `npm test`, `npm run lint`; ghi số pass/fail (gồm `tests/ag_096_097_rail.test.ts`).

File log `thu-lai-ag-096-097-<ngày>.md`: bảng (mục | các bước | số đo/kết quả | đạt/lỗi | mã AG), cuối file 3 dòng tóm tắt cho David. Không tự đổi trạng thái mục AG cũ.

## KHÔNG làm

- Không sửa code (`frontend/`, `backend/`), `ISSUES.md` mục cũ, `ISSUES-da-dong.md`, `docs/STATE.md`, `CLAUDE.md`, `docs/tasks/`. Lỗi chỉ ghi, Claude sửa.
- Không đo màn "Dáng & nhảy size" bên trong; phiếu này chỉ về rail và thanh trên/dưới.
- Không dùng ảnh, logo, file khách; không gửi gì lên dịch vụ AI online.

## Tiêu chí đạt

Đủ mục 1–11 (mục không làm được ghi lý do); mỗi lỗi có mã AG và số đo; diff PR chỉ gồm file log và ảnh; `git status` sạch file rác.

- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
