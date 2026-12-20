# Kho tri thức kỹ thuật (RAG tra tài liệu)

Bản 1.0, 20/12/2026. Tra cứu offline trên tài liệu kỹ thuật dệt, bảng mã KnitPaint, Option Line và hồ sơ máy, trả đoạn kèm nguồn và nhãn tin cậy để AI dẫn nguồn khi trả lời. Phần "thư viện bối cảnh" trong `dac-ta-engine-boi-canh-va-fine-tune.html` mục 2.1; nhãn theo mục 2.3.

## Thành phần

| Phần | File | Việc |
|---|---|---|
| Lõi tìm kiếm dùng chung | `backend/app/search/` | Chuẩn hóa tiếng Việt có/không dấu, BM25, vector, gộp RRF, xếp hạng lại. Kho họa tiết dùng lại được |
| Cắt đoạn | `backend/app/knowledge/chunker.py` | Theo tiêu đề; bảng giữ nguyên, bảng dài chia theo dòng và lặp dòng tiêu đề; câu dẫn đi kèm bảng; mỗi đoạn mang đường dẫn mục cha |
| Nguồn, nhãn | `backend/app/knowledge/sources.py`, `trust.py` | Nhãn thấp nhất thắng (nguồn, tiêu đề cha, trong đoạn) |
| Kho, lưu trữ | `backend/app/knowledge/service.py` | SQLite `<thư mục app>/index/knowledge.sqlite`, tự dựng lại khi tài liệu đổi |
| API | `GET /api/knowledge/search?q=&k=5&mode=hybrid&rerank=true&context=false`, `GET /api/knowledge/info`, `POST /api/knowledge/reindex` | `context=true` trả khối ngữ cảnh đánh số [n] cho model |
| Đo | `backend/app/knowledge/eval_set.json` (40 câu), `eval_heldout.json` (25 câu giữ riêng) | `python -m app.knowledge eval` |

Nguồn đang lập chỉ mục: `docs/ky-thuat/*.md`, `docs/ky-thuat/du-lieu/*.json`, `docs/tham-khao/knitpaint/*.md` (tài liệu lịch sử, hạ nhãn và xếp sau), `presets/machines.json`, `presets/tech_profiles/*.json` và `<thư viện>/.context/` khi có.

## Nhãn tin cậy

| Trong tài liệu | Nhãn 5 bậc |
|---|---|
| Nguồn `docs/ky-thuat/` không ghi nhãn, hoặc [Đã kiểm chứng] | `knitpaint_package` |
| [Nội bộ/giả định], [Nội bộ]; hồ sơ máy có `pending_workshop: true` | `pending_workshop` |
| [Nguồn ngoài], [Nghi vấn], [Chưa biết]; tài liệu ghi "ĐÃ THAY THẾ" | `external_unverified` |
| Hồ sơ máy không còn số tạm | `verified_workshop` |

Mỗi kết quả có `cite` dạng `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:109 (5. Bảng ngưỡng và nguồn gốc)`, `trust`, `trust_reasons`.

## Model chạy offline

| Biến | Giá trị |
|---|---|
| `KNITAI_EMBED` | `auto` (mặc định: có model thì dùng), `onnx`, `ngram` |
| `KNITAI_RERANK` | `auto` (mặc định), `onnx`, `lexical`, `off` (máy yếu) |
| `KNITAI_EMBED_MODEL_DIR`, `KNITAI_RERANK_MODEL_DIR` | mặc định `<thư mục app>/models/embed`, `.../rerank` |
| `KNITAI_KNOWLEDGE_INDEX` | đổi chỗ file chỉ mục |

Tải model một lần trên máy xưởng: `python scripts/rag/fetch_models.py` (multilingual-e5-small lượng tử hóa, cross-encoder mMiniLMv2 đa ngôn ngữ, mỗi cái khoảng 120 MB), rồi `python -m app.knowledge build --force` trong `backend/`. Chưa có model thì tự dùng bản dự phòng: vector n-gram ký tự (bắt gõ thiếu dấu, sai chữ, không hiểu đồng nghĩa) và rerank theo từ khóa.

## Số đo 20/12/2026 (bản dự phòng, chưa có model ONNX)

749 đoạn, dựng 1,3 s, nạp lại từ SQLite 0,5 s, 11 ms/câu.

| Cấu hình | 40 câu: Hit@1 / Hit@5 / MRR@10 | 25 câu giữ riêng: Hit@1 / Hit@5 / MRR@10 |
|---|---|---|
| BM25 | 0,75 / 0,95 / 0,841 | 0,92 / 0,96 / 0,940 |
| Vector n-gram | 0,57 / 0,82 / 0,675 | 0,76 / 0,92 / 0,827 |
| Kết hợp RRF | 0,80 / 0,93 / 0,851 | 0,92 / 0,96 / 0,930 |
| Kết hợp + rerank từ khóa | 0,75 / 0,97 / 0,853 | 0,88 / 0,96 / 0,926 |
| Cắt cứng 800 ký tự (so sánh) + kết hợp + rerank | 0,50 / 0,80 / 0,640 | 0,68 / 0,88 / 0,761 |

Đọc số: cắt theo cấu trúc là phần tăng rõ nhất. Bản rerank dự phòng chỉ tăng Hit@3–5, không tăng Hit@1; phần "hiểu nghĩa" thật cần model ONNX, chưa đo được vì máy cloud không tải được model. Câu thử do Claude viết, đa số dùng đúng từ trong tài liệu nên BM25 đã mạnh; cần thêm câu thợ và sale gõ thật (UAT) để đo đúng phần vector.
