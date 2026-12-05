# 06 · Reviewer

- AI không chạm vào lưới: kết quả module ngoài chỉ điền ý bộ luật còn thiếu, qua schema Pydantic; lưới, kiểm lỗi, BMP là engine tất định. Đúng nguyên tắc spec A5.
- Khóa API: chỉ ở máy chủ; `public_view` không trả giá trị khóa, chỉ 4 ký tự cuối; `backend/data/` và `.env` đã trong `.gitignore`.
- Máy chủ kiểm lại khi xuất (độ dài hàng, chỉ số màu, mã màu hex, khổ máy, số màu/hàng) nên client sai không ghi ra BMP sai.
- Điểm cần theo dõi: thư viện chưa có đăng nhập/phân quyền (ngoài phạm vi bản nội bộ); dữ liệu mẫu lưu JSON trong SQLite, giới hạn 12 MB/mẫu.
