# Sửa spec (`docs/spec-knit-ai-design.html`)

Đọc khi sửa spec. Lõi quy tắc ở `CLAUDE.md`.

## Khi nào sửa
- Nguồn chính của spec là `docs/spec-knit-ai-design.html`. Sửa trực tiếp file này; bản sao ở nơi khác (vd thư mục chia sẻ của project) không phải nguồn chính.
- Đồng bộ spec khi xong một tính năng hoặc mốc lớn, hoặc khi đổi thuật toán hay thông số máy 7G–12G. Fix lỗi nhỏ lặt vặt thì không cần.
- Điểm David đã duyệt thì tự ghi vào spec, không hỏi lại.

## Đọc spec
- File khoảng 480 KB, có dòng dài hơn 100 KB: không đọc cả file. Đọc theo mục: `python scripts/spec_section.py b2` (nhiều mục: `a5 p4`; danh sách: `--list`).

## Phần nào ghi gì
- Spec là tài liệu, không phải file log.
- Phần A (`A1`–`A5`): chỉ sửa khi thiết kế hay thuật toán đổi thực tế; mọi quyết định mới ghi thêm vào `A5`.
- Phần B: `B1` chỉ tóm tắt hiện trạng (không ghi từng bản spec); `B2` chỉ việc còn mở; `B3` chỉ việc chờ xưởng hoặc thợ máy; xong mốc thì thêm dòng vào `B4` kèm ngày giờ và kết quả test; `B5` là phát triển tương lai (v1.5, v2.x).
- Phụ lục: dữ liệu xưởng ở `P1`/`K1`, kết quả dệt thử ở `P3`, lịch sử bản spec chỉ ở `P4`, đánh giá tổng thể ở `P5`.
- Ghi ngày kèm giờ phút (giờ VN). Thẻ "Mới" chỉ giữ cho hai bản gần nhất.

## Kỹ thuật HTML
- Sửa cục bộ, không viết lại toàn bộ file.
- Giữ nguyên các ID gốc (`#t1`, `#t2`, `#t3`, `#b2`, `#b3`, `#b4`, `#p3`; Dashboard tự đếm số liệu từ các ID này) và toàn bộ `<script>` điều hướng, Dashboard tự đếm.
- Dùng thẻ HTML (`<i>`, `<sub>`, `&gt;`, `≤`), không dùng LaTeX `$...$`.
