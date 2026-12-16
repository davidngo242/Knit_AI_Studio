# Graphify (bản đồ code của repo)

Bản đồ ở `graphify-out/` (không commit, mỗi máy tự dựng). Cài và gỡ: `docs/graphify.md`. Gọi CLI qua `bash scripts/graphify/gfy.sh <lệnh>` nếu `graphify` không có trong PATH.

- Tra bản đồ trước khi grep hoặc đọc file code. Lệnh rẻ (vài trăm byte): `graphify def NAME`, `callers NAME`, `callees NAME`, `importers FILE`, `tests NAME`, `outline FILE`. Trùng tên thì ghi `FILE:NAME`. Chỉ mở file ở đúng dòng bản đồ chỉ ra.
- `graphify query "<câu hỏi>"` tốn khoảng 1.700 token và hay bị cắt: chỉ dùng khi chưa biết bắt đầu từ đâu. Quan hệ: `graphify path "A" "B"`, `graphify chain FROM TO`; khái niệm: `graphify explain "X"`.
- Mỗi đường API là một nút (vd `POST /api/commands/plan`); hàm frontend gọi API có cạnh `calls` tới hàm xử lý Python, nên `callers` và `path` đi được từ màn hình tới engine.
- Markdown trong bản đồ (chỉ đề mục): `docs/STATE.md`, `docs/agent/`, `docs/g0/`, `docs/ky-thuat/`, `docs/thong-so-may/`. Đọc một mục: `graphify section "<đề mục>"`.
- Spec là HTML, không có trong bản đồ: `python scripts/spec_section.py <mục>`.
- Chưa có `graphify-out/graph.json` (vd container cloud mở ngoài thư mục repo nên hook không chạy): dựng ngay bằng `CLAUDE_PROJECT_DIR=$PWD bash scripts/graphify/session_start.sh`, rồi `bash scripts/graphify/gfy.sh update .` (khoảng 1 phút, không gọi model). Vẫn lỗi thì làm bình thường bằng grep.
- Không chạy `/graphify .` trên cả repo: lượt đó gửi tài liệu cho model, tốn hạn mức. Ảnh, `.DAT`, mẫu khách không có trong bản đồ.
