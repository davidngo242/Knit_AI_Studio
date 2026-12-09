# KnitAI Studio: giao diện (Next.js)

Giao diện web của KnitAI Studio. Hướng dẫn chạy toàn bộ app, biến môi trường và cấu trúc repo: [`../README.md`](../README.md). Quy ước code Next.js cho agent: [`AGENTS.md`](AGENTS.md) (đọc trước khi sửa code).

```bash
npm install
npm run dev       # http://localhost:3000, cần backend ở cổng 8000
npm test          # unit test (node:test, thư mục tests/)
npm run lint
npm run build
npm run guide     # dựng lại src/lib/guide/guide.generated.json từ docs/huong-dan/ky-thuat.md
```

- Màn hình: `src/components/views/` (điều hướng bằng hash, `src/components/store.tsx`).
- Engine phía trình duyệt, kiểm lỗi, bảng mã: `src/lib/knit/` (`stitch-codes.json`, `option-lines.json`).
- Song ngữ Việt/Anh: `src/lib/i18n/`.
- Gọi API backend: `src/lib/api.ts` (`NEXT_PUBLIC_API_URL`, mặc định `http://127.0.0.1:8000`).
