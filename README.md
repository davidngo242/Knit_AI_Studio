# KnitAI Studio

Web app AI hỗ trợ thiết kế mẫu dệt kim phẳng (Next.js + Python FastAPI). MVP: cỡ kim 7G và 12G, xuất BMP không nén cho Shima Seiki APEX3, Hengqiang HQ-PDS, Raynen KnitCAD.

## Backend (Python)

```bash
cd backend
pip install -r requirements.txt
python -m pytest              # chạy test
python -m scripts.make_bmp_samples   # sinh lại file mẫu vào samples/bmp/
```

- `engine/bmp_export.py`: xuất BMP không nén 8-bit indexed / 24-bit (EX4).
- `samples/bmp/`: file mẫu để nạp thử vào các CAD, xem README trong thư mục.
