# Graphify (bản đồ code của repo)

Repo có bản đồ code dựng bằng Graphify ở `graphify-out/` (không commit, mỗi máy tự dựng). Cách cài: `docs/graphify.md`.

- Khi có `graphify-out/graph.json`: tra bản đồ trước khi grep hoặc đọc file code. Gọi CLI qua `bash scripts/graphify/gfy.sh <lệnh>` nếu `graphify` không có trong PATH.
- Ưu tiên lệnh tra nhanh (vài trăm byte, rẻ hơn grep 3–15 lần): `graphify def NAME`, `graphify callers NAME`, `graphify callees NAME`, `graphify importers FILE`, `graphify tests NAME`, `graphify outline FILE`. Trùng tên thì ghi `FILE:NAME`. Chỉ mở file ở đúng dòng bản đồ chỉ ra.
- `graphify query "<câu hỏi>"` tốn khoảng 1.700 token và hay bị cắt: chỉ dùng khi chưa biết bắt đầu từ đâu. Quan hệ: `graphify path "A" "B"` hoặc `graphify chain FROM TO`; khái niệm: `graphify explain "X"`.
- Bản đồ nối giao diện với backend: mỗi đường API là một nút (vd `POST /api/commands/plan`), và hàm frontend gọi API có cạnh `calls` tới hàm xử lý Python. Vì vậy `graphify callers <hàm xử lý>` ra cả hàm frontend, và `graphify path` đi được từ màn hình tới engine.
- Tài liệu Markdown trong bản đồ (chỉ đề mục): `docs/STATE.md`, `docs/g0/`, `docs/ky-thuat/`, `docs/thong-so-may/`. Đọc đúng một mục: `graphify section "<đề mục>"` thay vì đọc cả file.
- Spec là HTML, không có trong bản đồ. Đọc theo mục: `python scripts/spec_section.py b2` (nhiều mục: `a5 p4`; danh sách mục: `--list`). Không đọc cả file spec (khoảng 480 KB, có dòng dài hơn 100 KB).
- Hook mở phiên (`scripts/graphify/session_start.sh`) tự cài Graphify và cập nhật bản đồ; hook sau mỗi lần sửa file cập nhật lại ở nền. Cập nhật tay: `bash scripts/graphify/gfy.sh update` (thêm cả cạnh API). Nếu vẫn chưa có `graphify-out/graph.json` hoặc lệnh `graphify` không chạy: làm như bình thường (grep, đọc file), không tự cài bằng tay.
- Không chạy `/graphify .` trên cả repo: lượt đó gửi tài liệu cho model, tốn hạn mức. Ảnh, `.DAT`, mẫu khách không có trong bản đồ.
