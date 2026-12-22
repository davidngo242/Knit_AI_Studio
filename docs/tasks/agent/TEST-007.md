# TEST-007 Chạy test và thử tay 4 PR Studio, .DAT (#263–#266), chỉ ghi, không sửa code

- **Điều kiện chạy:** 4 PR #263, #264, #265, #266 còn mở trên GitHub. Mỗi lúc chạy MỘT phiếu (luật chung README).
- **Mức khó:** Trung bình, chạy test và thử tay, không sửa code. Antigravity tự chọn model.
- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`. Mỗi kết quả có bước bấm, số liệu hoặc ảnh; không kiểm được thì ghi "không kiểm được" và lý do.
- **Vì sao:** máy cloud của Claude không có `node_modules` và gói Python nên 4 PR này chưa chạy `pytest`, `npm test`, lint, build và chưa thử trên trình duyệt (David giao 22/12: "giao cho anti test").
- **Nguồn:** mô tả từng PR; `frontend/src/lib/knit/layout.ts`, `frontend/src/components/MotifPanel.tsx` (#263); `backend/engine/dat_resize.py`, `frontend/src/components/views/DatResizePanel.tsx` (#264); `frontend/src/components/views/DatItemView.tsx` (#265); `frontend/src/components/views/StudioView.tsx` (`SSTEPS`) (#266); prototype và Design System v3 bản 22/12 ở kênh thiết kế giao diện.
- **Phạm vi:** nhánh `ag/test-007` từ `main`, 1 PR chỉ gồm `docs/test-log/thu-studio-dat-<YYYY-MM-DD>.md` và ảnh trong `docs/test-log/img/`. Lỗi thì thêm mục AG mới cuối `ISSUES.md`, ghi số PR.

## Cách lấy code từng PR

Làm trong worktree riêng cho mỗi PR, không đụng thư mục chính:
`git fetch origin pull/<số>/head:test/pr-<số>` rồi `git worktree add ../<tên-repo>-wt-pr<số> test/pr-<số>`. Trong worktree: `cd frontend && npm ci`; backend dùng venv sẵn có của máy (`pip install -r backend/requirements-dev.txt` nếu thiếu gói). Xong thì `git worktree remove`.

#265 xếp chồng trên #264 (nhánh `claude/studio-dat-edit` có cả code #264).

## Việc làm (mỗi mục ghi đạt/lỗi, số liệu, mã AG)

### A. Test tự động, làm cho cả 4 PR

1. `backend/`: `pytest -q` (ghi số pass/fail/skip; với #264 ghi riêng `tests/test_dat_resize.py`).
2. `frontend/`: `npm test`, `npm run lint`, `npm run build`. Ghi số pass/fail và nguyên văn 20 dòng đầu của mỗi lỗi.

### B. #263 Bố trí từng họa tiết (Studio, tab Hoa văn)

3. Tạo mẫu mới có chữ và 2 họa tiết giống nhau, mở Studio, bấm "Nhận diện họa tiết": ghi danh sách (tên, ×N, kích thước); lưới nhìn không đổi.
4. Chọn một họa tiết: đổi Cách đặt (5 kiểu), Cỡ, Khoảng cách, kéo trên lưới; "Dùng gợi ý"; Gộp 2 họa tiết, Tách lại, Ẩn/Hiện; Ctrl+Z sau từng thao tác. Ghi họa tiết nào đè nhau thì có cảnh báo không.

### C. #264 Đổi khổ, nhảy size (Thư viện › mẫu .DAT)

5. Nạp `.DAT` mẫu MAU 4 trong `customer/pm.zip` (chỉ đọc, giải nén ra thư mục tạm ngoài repo, không commit, không gửi lên dịch vụ AI online). Chọn mảnh 3 (bo, chu kỳ 4 kim): đổi khổ 302 rồi 270 kim, mỗi neo Giữa / Gần mép phải / Gần mép trái; ghi khổ mới, nhãn bản, thông báo. Nhập số lệch chu kỳ (vd 300): ghi thông báo.
6. Chọn một mảnh thân có dáng: ghi lý do từ chối. Tab Nhảy size: bảng S–XL, mục "Trùng khổ gốc" / "Vượt khổ", tùy chọn "Tính dáng khi nhảy size" bị khóa; ra .DAT các size đã chọn, ghi số bản mới.
7. Mở các file vừa ra trong KnitPaint (nếu máy có), ghi có mở được không, khổ đọc được. Không có KnitPaint thì ghi "không kiểm được".

### D. #265 Studio .DAT 5 bước

8. Từ Thư viện mở một mẫu `.DAT`: phải vào `#studio/dat/<id>`, thanh 5 bước. Bước 1 ghi chữ "VINA" lưu bản mới; Cắt họa tiết. Bước 2 đổi khổ, nhảy size (như mục C). Bước 3 hiện khóa. Bước 4 bảng cỡ mảnh. Bước 5 tải từng bản và "mỗi mảnh một file (.zip)". Mở link cũ `#thu-vien/dat/<id>`: vẫn vào được.

### E. #266 Studio mẫu vẽ 5 bước

9. Mở một mẫu vẽ: bước 2–4 khóa đến khi bấm Tiếp; mỗi bước ghi tab và công cụ hiện ra; bước 5 sang Xuất xưởng. Kéo một mẫu con lên lưới ở bước 1: phải sang bước Bố trí. Chuyển Cơ bản/Chuyên sâu ở bước 3: ghi công cụ. Phím tắt P, B, V, M ở từng bước: ghi công cụ nào được chọn.

Mỗi mục thử tiếng Việt rồi English. File log: bảng (mục | PR | các bước | kết quả | đạt/lỗi | mã AG), cuối file 3 dòng tóm tắt cho David.

## KHÔNG làm

- Không sửa code, không push vào 4 nhánh `claude/*`, không merge, không đổi trạng thái mục AG cũ, không sửa `docs/STATE.md`, `CLAUDE.md`, `docs/tasks/`. Lỗi chỉ ghi, Claude sửa.
- Không commit file `.DAT` khách hay file ra từ chúng; không gửi file khách lên dịch vụ AI online.

## Tiêu chí đạt

Đủ mục 1–9 (mục không làm được ghi lý do); mỗi lỗi có mã AG; diff PR chỉ gồm file log và ảnh; `git status` sạch.

- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng theo `scripts/dash/README.md`. Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR. Chi tiết: `docs/tasks/START.md` mục 4.
