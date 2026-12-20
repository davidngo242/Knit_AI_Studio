"""Lõi tìm kiếm dùng chung của KnitAI (RAG): từ khóa, sửa lỗi gõ, theo nghĩa.

Chạy offline mặc định (BM25 + so khớp mờ trên chữ bỏ dấu). Tìm theo nghĩa là phần cắm thêm:
model nhúng qua Ollama trên máy xưởng (hoặc Gemini gói miễn phí, dịch vụ tương thích OpenAI),
chọn ở Cài đặt › Kết nối AI, việc "Tìm theo nghĩa". Model lỗi hay không bật thì vẫn tìm bằng từ khóa.

Dùng: ``HybridIndex`` (rag.index) cho mọi kho cần tìm: kho họa tiết (``app.library.motifs``),
kho tri thức kỹ thuật. Chỉ mục nằm trong bộ nhớ, dựng lại được; vector nhúng lưu đệm ở thư mục
ứng dụng của từng máy (``rag.embed``), không đặt trong thư mục đồng bộ.
"""
