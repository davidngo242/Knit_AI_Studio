# DATA-002 Cập nhật bảng mã và Option Line trong app theo dữ liệu đã kiểm chứng

- **Model: Claude Opus.** Phiếu này chạm kiến thức dệt kim nên chọn model mạnh nhất trước khi làm.
- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md` (không bịa, mỗi thay đổi có nguồn file:dòng hoặc mục tài liệu, không chắc thì để nguyên và ghi lại).

- **Điều kiện:** làm SAU SYNC-001 và DATA-001 (đã xong, `docs/ky-thuat/du-lieu/`). Đây là sửa dữ liệu theo tài liệu, không thêm tính năng (main vẫn đóng băng).
- **File được sửa:** `frontend/src/lib/knit/stitch-codes.json`, `frontend/src/lib/knit/option-lines.json` (format `json.dumps(indent=1)`, giữ thứ tự và màu hiện có), `docs/ky-thuat/02-bang-ma-va-option-line.md` (chỉ ghi chú nguồn), test liên quan. Ngoại lệ phiếu CODE-AUDIT: lần này ĐƯỢC sửa hai file JSON nhưng chỉ theo quy tắc dưới.
- **Chỉ làm những việc sau (nguồn: `ISSUES.md` AG-017, AG-019, AG-020 và `docs/ky-thuat/du-lieu/`, ghi file:mục trong PR):**
  1. Thêm mã còn thiếu có nguồn rõ trong `02`/help KnitPaint: 99, 122–124 (nhóm điểm cò tự động như 121), 231, 232, 243 (mã điều khiển package, đánh dấu không đi ra máy).
  2. Thêm thanh Option Line còn thiếu: R4, R16, L20, R2 (ghi giá trị theo `02` mục 4 và `thanh-option-line.json`).
  3. Sửa R5, R8, R9 thiếu giá trị theo `02` mục 4.
- **KHÔNG đổi:** nghĩa hay màu mã đã có; hướng chuyển của 20/30, 80/90 (chờ G0); R3 (chờ G0); L1, L3, L4, L12–L14, R1, R10, R13 và mã 9, 17/18, 91–95, 118/119, 216/217 (AG-018/020, ghi Nghi vấn, chờ xưởng). Chỗ nào nguồn mâu thuẫn hay thiếu thì để nguyên và ghi vào mô tả PR.
- **Màu mã mới:** chọn màu chưa dùng (script kiểm trùng, bảng mã có kiểm "mỗi mã một RGB riêng"); chữ trên nút tự chọn qua `readableTextColor` (UI-007).
- **Tiêu chí đạt:** `cd backend && pytest -q` không fail; `cd frontend && npm run lint && npm test && npm run build` pass; `python scripts/compare_py_ts_checks.py` không thêm DIVERGE; JSON round-trip đúng format; mỗi mã/thanh mới có `nguon` trong mô tả PR. Một PR, nhánh `ag/data-002`. Không đổi trạng thái `ISSUES.md`.
