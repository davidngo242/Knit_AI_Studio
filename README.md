# KnitAI Studio

Web app AI hỗ trợ thiết kế và tiền chế bản mẫu máy dệt kim phẳng vi tính. MVP tập trung 2 cỡ kim **7G** và **12G**, xuất `.DAT` cho KnitPaint và ảnh lưới `.bmp` không nén để nạp vào Shima Seiki APEX3, Hengqiang HQ-PDS và Raynen KnitCAD, kèm mô phỏng sợi len, mặc thử áo 3D và phiếu thông số (Tech Sheet).

## Cấu trúc

```
frontend/              Next.js (App Router) + Tailwind CSS
backend/               Python FastAPI
  app/                 API (main.py, api/, schemas.py, config.py)
  engine/              Thuật toán lưới dệt, theo thứ tự bắt buộc:
                       resample → quantize → denoise → float_check → export_pack
  tests/               Pytest
presets/machines.json  Hồ sơ máy 7G/12G (K1). Giá trị có "pending_workshop": true
                       là placeholder, chờ khảo sát xưởng.
docs/                  Spec, tài liệu kỹ thuật, SDLC (bản đồ: docs/README.md)
samples/               Mẫu hiệu chuẩn tự sinh (bmp/)
scripts/               start.ps1, stop.ps1, launcher KnitAI-Studio.exe, script dựng tài liệu
tests/shared/          Bộ ca kiểm lưới dùng chung Python và TypeScript
```

## Chạy trên Windows (cách dùng ở xưởng)

- Bấm đúp `KnitAI-Studio.exe` ở thư mục gốc (hoặc chạy `scripts\start.ps1`). Lần đầu tự tạo môi trường Python, cài thư viện và build giao diện; các lần sau chỉ khởi động backend (cổng 8000) và frontend (cổng 3000) rồi mở trình duyệt.
- Sau khi `git pull`: chạy `scripts\start.ps1 -Rebuild` để build lại giao diện; có thư viện giao diện mới thì script tự cài.
- Tắt app: `scripts\stop.ps1` hoặc biểu tượng "Tắt KnitAI Studio" (`KnitAI-Studio.exe --shortcuts` tạo lại biểu tượng Desktop).

## Chạy local

Backend (cổng 8000):

```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
uvicorn app.main:app --reload
pytest -q
```

Frontend (cổng 3000):

```bash
cd frontend
cp .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev
npm test          # unit test frontend (node:test, thư mục tests/)
npm run lint && npm run build
```

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `KNITAI_PRESETS_PATH` | `presets/machines.json` | Đường dẫn file hồ sơ máy |
| `KNITAI_CORS_ORIGINS` | `http://localhost:3000` | Danh sách origin, cách nhau bằng dấu phẩy |
| `NEXT_PUBLIC_API_URL` | `http://127.0.0.1:8000` (code); `.env.example` ghi `http://localhost:8000` | URL backend cho frontend |
| `KNITAI_APP_DIR` | `%AppData%\KnitAI` | Thư mục ứng dụng của máy: cấu hình, chỉ mục, khóa AI, model |
| `KNITAI_DB_PATH` | `<app dir>/index.db` | File chỉ mục SQLite |
| `KNITAI_LIBRARY_DIR` | `Documents\KnitAI Library` (hoặc theo Cài đặt) | Thư mục thư viện mẫu, ưu tiên hơn cấu hình |
| `KNITAI_AI_CONFIG_PATH` | `<app dir>/ai_config.json` | Cấu hình và khóa AI văn bản |
| `KNITAI_AI_PROVIDER` | `rules` | Module AI văn bản mặc định khi chưa có cấu hình |
| `KNITAI_AI_TIMEOUT` | `25` (giây), Ollama `60` | Hết giờ gọi module AI văn bản |
| `KNITAI_IMAGE_AI_CONFIG_PATH` | `<thư mục ai_config>/image_ai.json` | Cấu hình Image AI |
| `KNITAI_IMAGE_AI_TIMEOUT` | `120` (giây) | Hết giờ gọi Image AI |
| `KNITAI_SEG_MODEL_PATH` | `<app dir>/models/...` | File model ONNX tách vùng trang phục |
| `KNITAI_PDF_FONT` | tự tìm font hệ thống | Font TTF có tiếng Việt cho phiếu thông số PDF |
| `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `RECRAFT_API_KEY` | (trống) | Khóa tùy chọn; có thể nhập trong Cài đặt thay vì biến môi trường |

## Xuất BMP (EX4)

- `backend/engine/bmp_export.py`: xuất BMP không nén 8-bit indexed cho các profile CAD (`apex3`, `hq_pds`, `raynen`: mã bắt đầu từ 1, 256 RGB riêng biệt, tối đa mã 99 theo G0 09/12; 24-bit chỉ còn trong hàm cấp thấp `encode_bmp`, không profile nào dùng).
- `samples/bmp/`: file mẫu hiệu chuẩn để nạp thử vào CAD (xem README trong thư mục). Sinh lại: `cd backend; python -m scripts.make_bmp_samples`.
