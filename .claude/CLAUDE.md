# Graphify (bản đồ code của repo)

Repo có bản đồ code dựng bằng Graphify ở `graphify-out/` (không commit, mỗi máy tự dựng). Cách cài: `docs/graphify.md`.

- Khi có `graphify-out/graph.json`: tra bản đồ trước khi grep hoặc đọc file code. Gọi CLI qua `bash scripts/graphify/gfy.sh <lệnh>` nếu `graphify` không có trong PATH. Tra nhanh `file:line`: `graphify def NAME`, `graphify callers NAME`, `graphify callees NAME`, `graphify importers FILE`, `graphify tests NAME`, `graphify outline FILE`. Câu hỏi rộng: `graphify query "<câu hỏi>"`; quan hệ: `graphify path "A" "B"`; khái niệm: `graphify explain "X"`. Chỉ mở file ở đúng dòng bản đồ chỉ ra.
- Hook mở phiên (`scripts/graphify/session_start.sh`) tự cài Graphify và tự cập nhật bản đồ. Nếu vẫn chưa có `graphify-out/graph.json` hoặc lệnh `graphify` không chạy: làm như bình thường (grep, đọc file), không tự cài bằng tay.
- Dựng hoặc cập nhật bản đồ chỉ bằng `graphify update .` (chỉ phân tích code, không tốn token). Không chạy `/graphify .` trên cả repo: lượt đó gửi tài liệu và ảnh cho model, tốn hạn mức.
- Bản đồ không chứa spec, tài liệu, ảnh và file `.DAT`. Với spec vẫn grep theo ID mục (`#b2`, `#p3`...) rồi đọc đúng mục.
- Sau khi sửa code, chạy `graphify update .` để bản đồ không cũ.
