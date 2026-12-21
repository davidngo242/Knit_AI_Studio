# TEST-004 Thử lại AG-091 đến AG-095 (Tạo mẫu mới 4 bước) sau khi PR #236 và PR sửa AG-095 merge

- **Điều kiện chạy:** CHỈ chạy sau khi PR #236 (sửa AG-091..094) VÀ PR sửa AG-095 (`globals.css`) đã merge vào `main`. Chạy trên `main` mới nhất (`git pull`, `scripts\start.ps1 -Rebuild`). Chưa merge đủ thì dừng, báo David.
- **Mức khó / model đề xuất:** Vừa, thử tay và đo, không sửa code. Sonnet đủ; suy luận nhanh. David chọn model thật.
- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`. Mỗi kết quả có bước bấm và số đo hoặc ảnh; không kiểm được thì ghi "không kiểm được" và lý do.
- **Vì sao:** TEST-003 ghi AG-091..095 (`docs/test-log/ISSUES.md`). PR #236 sửa AG-091..094, PR riêng sửa AG-095 (checkbox "Use" thẳng hàng, thanh nút chân bước 1 gọn ở `1366×768`). Cần xác nhận lỗi đã hết.
- **Nguồn:** mục AG-091..095 trong `docs/test-log/ISSUES.md` (cách tái hiện và số đo cũ); `docs/tasks/agent/TEST-003.md` (cách chạy app, mục 3, 4, 6); `frontend/src/components/views/WizardView.tsx`, `frontend/src/components/KnitApp.tsx:53`, `frontend/src/app/globals.css` (`.kitc`, `.kitpick`, `.wz-foot`).
- **Phạm vi:** nhánh `ag/test-004`, 1 PR chỉ gồm `docs/test-log/thu-lai-ag091-095-<YYYY-MM-DD>.md` và ảnh trong `docs/test-log/img/`. Lỗi mới thì thêm mục AG cuối `ISSUES.md` (theo `antigravity-test-log-prompt.md`).

## Việc làm (mỗi mục ghi đạt/lỗi, số đo, mã AG)

Thứ tự ưu tiên: 1 (Back/Forward với `#tao-moi/3`) trước, rồi AG-091, 092, 094, 093, 095.

1. **Back/Forward (ưu tiên, AG-091/092):** đi `#tao-moi/1` → 2 → 3 (bước 3 chưa chọn nguồn) rồi Back, Forward nhiều lần; gõ thẳng `#tao-moi/3` khi bước 2 còn lỗi (xóa trắng tên mẫu) rồi Back/Forward. Mong đợi: màn hình, URL hash, `wz.step` và dòng phụ thanh trái ("Đang ở bước n/4") luôn cùng một bước, không tự nhảy.
2. **AG-091:** xóa trắng `#pname` ở bước 2, gõ `#tao-moi/3` và `#tao-moi/4`, rồi gõ lại tên hợp lệ; ở bước 3 chưa chọn nguồn gõ `#tao-moi/4` rồi bấm thẻ nguồn. Mong đợi: bị đưa về bước còn thiếu (hash cũng đổi), sửa xong vẫn đứng yên tới khi bấm Tiếp tục.
3. **AG-092:** dòng phụ "Tạo mẫu mới" đúng "Đang ở bước n/4" ở cả bước 1–4, khi nhảy URL, bấm bước đã xong, Back/Forward.
4. **AG-094:** chọn một khối trong Kho họa tiết (nếu kho trống thì ghi "không kiểm được", kèm cách đọc code `WizardView.tsx` thay thế), bấm chip gợi ý ở bước 4 Mô tả AI: `blockPick` phải được xóa.
5. **AG-093 (English):** placeholder bước 4 (kho mẫu và mô tả AI) không còn tiếng Việt; số thập phân ở bước 1, 2, 4 dùng dấu chấm (`3.63 mm`, `+0.5/size`).
6. **AG-095:** English, cửa sổ `1366×768`. Đo bằng Playwright hoặc DevTools: (a) `top` của 6 `.kitchk` ở `#tao-moi/2` phải bằng nhau (cũ `[385,385,385,403,403,403]`); (b) `.wz-foot` ở `#tao-moi/1` có `bottom ≤ 768` (cũ `731..792`). Đo thêm tiếng Việt cùng cỡ và `1920×1080` để chắc không lệch ngược.
7. **Test tự động:** trong `frontend/` chạy `npm test`, `npm run lint`, ghi số pass/fail.

File log `thu-lai-ag091-095-<ngày>.md`: bảng (mục | các bước | số đo/kết quả | đạt/lỗi | mã AG), cuối file 3 dòng tóm tắt cho David. Mục nào đạt: ghi "đạt, đề nghị Claude đổi trạng thái"; không tự đổi trạng thái mục AG cũ.

## KHÔNG làm

- Không sửa code (`frontend/`, `backend/`), `ISSUES.md` mục cũ, `docs/STATE.md`, `CLAUDE.md`, `docs/tasks/`. Lỗi còn lại chỉ ghi, Claude sửa.
- Không dùng ảnh, logo, file khách; không gửi gì lên dịch vụ AI online.

## Tiêu chí đạt

Đủ mục 1–7 (mục không làm được ghi lý do); mỗi lỗi còn lại hoặc lỗi mới có mã AG và bằng chứng; diff PR chỉ gồm file log và ảnh; `git status` sạch file rác.

- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
