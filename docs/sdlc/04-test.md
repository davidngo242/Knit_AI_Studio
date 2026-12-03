# 04 · Test (03/12/2026)

| Hạng mục | Lệnh / cách | Kết quả |
|---|---|---|
| Backend | `backend/.venv/Scripts/python -m pytest -q` | 127 pass |
| Lint frontend | `npm run lint` | 0 lỗi, 0 cảnh báo |
| Build frontend | `npm run build` | OK, route `/` tĩnh |
| E2E trình duyệt | backend + `next start`, DB tạm | Đạt các luồng dưới |

E2E đã chạy:
1. Mở app khi backend chưa chạy → dải đỏ + "Thư viện cần máy chủ"; bấm Thử lại khi backend lên → thư viện tự nạp 6 mẫu ví dụ (AC1.3, AC1.5).
2. Tạo mới › Mô tả: "bo cổ polo 12G chữ “AN PHAT” nền đỏ đô, 40x8 cm, có hình con mèo" → AI hiểu: chữ AN PHAT, bo cổ polo, màu đỏ đô, 12G, 40×8 cm; "Chưa hiểu: mèo" (AC2.3).
3. Bước 3 tự điền hình mảnh/cỡ kim/kích thước có nhãn "AI điền"; lưới 188 kim × 54 hàng (AC2.4).
4. 3 phương án: B "AI khuyên dùng" (0 float sau khi chèn 542 mũi bắt sợi); chọn B → lưu nháp, mở Studio.
5. Studio: chấm 1 mũi → "Có thay đổi chưa lưu"; Ctrl+Z hoàn tác; AI kiểm › "AI giải thích" trả lời (bộ luật tư vấn).
6. Xuất xưởng: tạo gói .zip 46 KB, mẫu chuyển "Đã xuất" trong thư viện (AC5.2, AC5.3).
7. Biến tấu "Thân áo họa tiết thoi" + "đổi màu Noel" → giữ hình, đổi bảng Noel, ra 3 phương án.
8. Kết nối AI: liệt kê 5 module, chọn module theo việc, chỉ hiện module đã cấu hình.

Chưa kiểm: màn điện thoại (< 900 px) trên máy thật; nạp file BMP vào APEX3/HQ-PDS/Raynen (chờ P1); module Gemini/Claude/OpenAI với khóa thật (không có khóa).
