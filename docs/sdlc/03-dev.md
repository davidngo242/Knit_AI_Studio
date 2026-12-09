# 03 · Dev

## Backend (FastAPI, `backend/`)
- `app/ai/rules.py` bộ hiểu tiếng Việt tất định; `app/ai/providers.py` module cắm được (rules, ollama, gemini, claude, openai); `app/ai/service.py` gọi module, chỉ điền ý bộ luật chưa có, kiểm schema, lỗi thì quay về luật.
- `app/db.py` + `app/api/projects.py`: thư viện local-first (09/12): mỗi mẫu một thư mục, mặc định `Documents\KnitAI Library`; SQLite chỉ là chỉ mục ở `%AppData%\KnitAI\index.db`, không commit.
- `app/api/export.py`: gói .zip (BMP 8-bit qua `encode_bmp`, phiếu thông số PDF (lùi HTML nếu thiếu reportlab), lưới JSON, ảnh mô phỏng). Máy chủ kiểm lại giới hạn cứng.

## Frontend (Next.js 16, `frontend/`)
- Một route `/`, điều hướng bằng hash như prototype. `components/KnitApp.tsx` (khung), `components/store.tsx` (trạng thái chung), `components/views/*` (7 màn).
- `lib/knit/*`: engine port từ prototype (resample → quantize → denoise → float → autoTuck), vẽ lưới, 3 phương án, kiểm lỗi, lưu/nạp.
- `lib/api.ts`: gọi API, lỗi trả tiếng Việt.

## Chạy
`scripts\start.ps1` (lần đầu tự cài và build). Hoặc chạy tay theo README.
