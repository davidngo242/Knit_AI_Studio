# KnitAI Studio

Web app AI hỗ trợ thiết kế và tiền chế bản mẫu máy dệt kim phẳng vi tính. MVP tập trung 2 cỡ kim **7G** và **12G**, xuất ảnh lưới `.bmp` không nén để nạp vào Shima Seiki APEX3, Hengqiang HQ-PDS và Raynen KnitCAD, kèm mô phỏng sợi len và phiếu thông số (Tech Sheet).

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
```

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
```

## Biến môi trường

| Biến | Mặc định | Ý nghĩa |
| --- | --- | --- |
| `KNITAI_PRESETS_PATH` | `presets/machines.json` | Đường dẫn file hồ sơ máy |
| `KNITAI_CORS_ORIGINS` | `http://localhost:3000` | Danh sách origin, cách nhau bằng dấu phẩy |
| `NEXT_PUBLIC_API_URL` | `http://localhost:8000` | URL backend cho frontend |

## Xuất BMP (EX4)

- `backend/engine/bmp_export.py`: xuất BMP không nén 8-bit indexed / 24-bit.
- `samples/bmp/`: file mẫu hiệu chuẩn để nạp thử vào CAD (xem README trong thư mục). Sinh lại: `cd backend; python -m scripts.make_bmp_samples`.
