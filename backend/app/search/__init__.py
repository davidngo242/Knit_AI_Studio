"""Lõi tìm kiếm dùng chung, chạy offline trên máy xưởng.

Dùng cho kho tri thức kỹ thuật (`app.knowledge`) và có thể dùng lại cho kho họa tiết.
Gồm: chuẩn hóa tiếng Việt có/không dấu (`text`), BM25 (`bm25`), vector nhúng (`embed`),
gộp RRF (`fusion`), xếp hạng lại (`rerank`) và chỉ mục kết hợp (`hybrid`).

Model nhúng và reranker là file ONNX đặt sẵn trên máy (không gọi mạng khi chạy).
Không có model thì tự lùi về bản dự phòng chạy bằng numpy.
"""

from app.search.hybrid import Doc, Hit, HybridIndex, SearchConfig

__all__ = ["Doc", "Hit", "HybridIndex", "SearchConfig"]
