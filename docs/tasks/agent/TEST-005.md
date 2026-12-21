# TEST-005 Thử rail chia nhóm (PR #238, #241) và nhóm mã "Điều khiển" 99/231/232/243 (PR #240), chỉ ghi, không sửa code

- **Điều kiện chạy:** chạy trên `main` có PR #238, #240, #241 (`git pull`, `scripts\start.ps1 -Rebuild`; bản build cũ còn rail phẳng thì chưa đạt điều kiện). Chưa đủ thì dừng, báo David. Không cần chờ TEST-004; hai phiếu độc lập, mỗi lúc chạy MỘT phiếu (luật chung README).
- **Mức khó / model đề xuất:** Vừa, thử tay và đo, không sửa code. Sonnet đủ; suy luận nhanh. David chọn model thật.
- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`. Mỗi kết quả có bước bấm và số đo hoặc ảnh; không kiểm được thì ghi "không kiểm được" và lý do. Không suy diễn nghĩa mã ngoài ghi chú đã có trong app và tài liệu.
- **Vì sao:** PR #238 và #241 (21/12) đưa rail trái về giống prototype; PR #240 thêm nhóm mã `control` (AG-017, một phần). Ba PR chưa có phiếu thử tay. Cần xác nhận hiển thị đúng ở hai ngôn ngữ, hai cỡ cửa sổ.
- **Nguồn:**
  - Rail: `frontend/src/components/KnitApp.tsx` (mảng `nav`, `groups`, khối `rail-foot`, `<nav className="bnav">`), `frontend/src/app/globals.css` (`.navgrp`, `.rail-foot .lang`, `.bnav`), `frontend/src/lib/i18n/en.ts` (khóa "chặng riêng · từ tuần 3", "Khổ 48 inch...", "Nạp qua KnitPaint...").
  - Máy: `presets/machines.json` (7G = 336 kim; 12G = 576 kim theo dòng ghi chú của app), `docs/STATE.md` dòng UI-KHOP.
  - Prototype đối chiếu: https://claude.ai/artifact/VYExaB4Fjpc2n1FCCr6k9b (mở được thì so; không mở được ghi "không kiểm được", chỉ đối chiếu theo mô tả dưới đây).
  - Mã: `frontend/src/lib/knit/stitch-codes.json` (nhóm `control`, mã 99, 231, 232, 243), `frontend/src/lib/knit/stitchCodes.ts`, `frontend/src/components/views/StudioView.tsx` (thanh nhóm mã `codegroups`, dòng "Nhóm: ... · ghi chú"), `docs/ky-thuat/02-bang-ma-va-option-line.md` (mục AG-017 21/12), `docs/test-log/ISSUES.md` AG-017.
- **Phạm vi:** nhánh `ag/test-005`, 1 PR chỉ gồm `docs/test-log/thu-rail-ma-dieu-khien-<YYYY-MM-DD>.md` và ảnh trong `docs/test-log/img/`. Lỗi mới thì thêm mục AG cuối `ISSUES.md` (theo `antigravity-test-log-prompt.md`).

## Việc làm (mỗi mục ghi đạt/lỗi, số đo, mã AG)

Cửa sổ `1366×768` và `1920×1080` cho mục A; mục B chỉ cần một cỡ. Mỗi mục thử tiếng Việt rồi English.

### A. Rail trái (PR #238, #241)

1. **Bốn nhóm:** rail có đúng 4 nhãn nhóm theo thứ tự: "Thiết kế hoa văn" (kèm huy hiệu "MVP"), "Dáng & size" (kèm huy hiệu "chặng riêng · từ tuần 3"), "Ra xưởng", "Cài đặt". Mục dưới nhãn: Thư viện mẫu, Tạo mẫu mới, Studio | Dáng & nhảy size | Xuất xưởng | Kết nối AI. Ghi thứ tự thật. English: nhãn và huy hiệu đã dịch ("Pattern design", "Shape & size", "separate stage · from week 3", "To the workshop", "Settings"), không sót tiếng Việt.
2. **Huy hiệu và nhãn không tràn:** huy hiệu nằm cùng dòng nhãn nhóm, không bị cắt hay xuống dòng ở cả hai cỡ cửa sổ, cả hai ngôn ngữ (ghi chiều rộng rail và `scrollWidth` của `.navgrp`).
3. **Mục đang chọn:** bấm lần lượt 5 mục + Kết nối AI; đúng một mục có `aria-current="page"`; dòng phụ mục đang chọn đọc được (màu chữ phụ sáng, không chìm trên nền xanh). Dòng phụ Tạo mẫu mới đúng ("4 bước, AI gợi ý" hoặc "Đang ở bước n/4").
4. **Thẻ máy mặc định:** chân rail ghi đủ: "Máy mặc định", "Weihuan WSG122SV · Jinhao GD-H122S · 7G/12G", "Nạp qua KnitPaint: .DAT → .000", "Số liệu máy là tạm, chờ xưởng", "Khổ 48 inch: 7G = 336 kim, 12G = 576 kim". Đối chiếu 336 và 576 với `presets/machines.json` và tài liệu; số nào lệch thì ghi. English: dòng khổ ghi "48-inch bed: 7G = 336 needles, 12G = 576 needles". Thẻ không đẩy hai nút "Tài liệu kỹ thuật", "Giải thích màn hình" ra khỏi màn ở `1366×768` (cuộn được hay bị cắt thì ghi).
5. **Nút ngôn ngữ gộp khối:** "Tiếng Việt" và "English" là một khối liền, chung viền bo, vạch ngăn giữa; bấm đổi ngôn ngữ ngay, trạng thái đang chọn (`aria-pressed`) đúng, bàn phím Tab/Enter dùng được, giữ ngôn ngữ sau khi tải lại trang (nếu app đang làm vậy; ghi hành vi thật).
6. **Thanh dưới màn hẹp:** thu cửa sổ rộng ≤ 900 px (hoặc giả lập điện thoại 390 px; breakpoint theo `globals.css`): rail biến mất, thanh dưới hiện đủ 5 mục (Thư viện, Tạo mới, Studio, Dáng & nhảy size, Xuất xưởng) trên một hàng, không cắt chữ, không cuộn ngang, mỗi ô cao ≥ 44 px (đo). Nút EN/VI và Kết nối AI nằm ở thanh trên và dùng được. English: chữ ô không tràn.
7. **Đối chiếu prototype:** so rail với prototype ở cùng cỡ: thứ tự nhóm, huy hiệu, thẻ máy, khối ngôn ngữ. Liệt kê chỗ khác (chữ, màu, khoảng cách); chỉ ghi, không sửa. Chỗ prototype có mà app chưa có thì ghi "thiếu", không suy đoán nguyên nhân.

### B. Nhóm mã "Điều khiển" (PR #240, AG-017 một phần)

8. **Nhóm và 4 mã:** trong Studio, bảng "Mã mũi" có nút nhóm "Điều khiển (KnitPaint xử lý)" (English "Control (processed by KnitPaint)") ở cuối dãy nhóm trước "Chưa gán". Bấm nhóm: đúng 4 mã 99, 231, 232, 243, không mã nào khác lọt vào; "Tất cả" vẫn gồm cả 4; "Chưa gán" không còn 99, 231, 232, 243 (đếm số ô trước và sau và ghi số).
9. **Nhãn và ghi chú:** chọn từng mã: dòng "Nhóm: ... · ghi chú" khớp `stitch-codes.json` — 99 "Mã xử lý links"; 231/232 trượt phải/trái trong package (mã điều khiển); 243 "Chỉ định Partial Knit (mã điều khiển)". 231, 232, 243 phải có ghi chú "Không đi ra máy"; 99 phải có "Chưa kiểm trên máy xưởng". Ghi chữ thật hiện ra; English thì đối chiếu `noteEn`.
10. **Đặt mã vào bản vẽ:** vẽ vài ô bằng từng mã trong 4 mã. Ghi: ô có hiện đúng mã và màu (99 `#9b6b6b`, 231 `#7d8fb3`, 232 `#a3b3cf`, 243 `#b28dba`), Hoàn tác/Làm lại, lưu rồi mở lại giữ mã. Có cảnh báo hay không khi mã điều khiển nằm trong mẫu: ghi hành vi thật, không đánh giá đúng sai khi không có nguồn.
11. **Xuất xưởng với mã điều khiển (chỉ quan sát):** với mẫu có ô mã 99/231/232/243, vào Xuất xưởng: ghi app báo gì (cảnh báo, chặn, hay im lặng) và file BMP/.DAT có ra không. Nhãn "không đi ra máy" của PR #240 có khớp hành vi này không; lệch thì ghi AG mức "Nghi vấn", KHÔNG kết luận lỗi engine và không sửa.
12. **Test tự động:** trong `frontend/` chạy `npm test`, `npm run lint`; trong `backend/` chạy `pytest -q backend/tests/test_stitch_code_table.py` (hoặc `pytest -q tests/test_stitch_code_table.py` từ `backend/`). Ghi số pass/fail.

File log `thu-rail-ma-dieu-khien-<ngày>.md`: bảng (mục | các bước | số đo/kết quả | đạt/lỗi/lạ | mã AG), cuối file 3 dòng tóm tắt cho David. Không tự đổi trạng thái mục AG cũ.

## KHÔNG làm

- Không sửa code (`frontend/`, `backend/`), `stitch-codes.json`, `option-lines.json`, `ISSUES.md` mục cũ, `docs/STATE.md`, `CLAUDE.md`, `docs/tasks/`. Lỗi chỉ ghi, Claude sửa.
- Không đoán nghĩa mã 99, 231, 232, 243 ngoài ghi chú trong app và `docs/ky-thuat/02`; nghĩa thật chờ xưởng (AG-017 còn mở phần nhóm mở rộng, 61/71).
- Không dùng ảnh, logo, file khách; chỉ mẫu tự vẽ trong `samples/`. Không gửi gì lên dịch vụ AI online.

## Tiêu chí đạt

Đủ mục 1–12 (mục không làm được ghi lý do); mỗi lỗi hoặc điểm lạ có mã AG và bằng chứng; diff PR chỉ gồm file log và ảnh; `git status` sạch file rác.

- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
