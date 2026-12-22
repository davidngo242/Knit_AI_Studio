# Hồ sơ mốc: kết quả từng vai

Mỗi mốc lớn một mục có ngày, bên trong chia theo vai; mốc mới thêm lên trên, không ghi đè mốc trước. Vai BA của mốc này: `01-ba-yeu-cau.md`.

## Bản dùng thử v0.4 (03/12/2026)

### Design

Nguồn: `docs/ui-ux/mockup.html` (prototype đã duyệt). Bản thật giữ nguyên CSS, bố cục và luồng của prototype; chỉ thêm phần thể hiện AI và màn Kết nối AI.

#### Luồng
Thư viện → Tạo mới (4 bước: áo & cỡ kim → bộ mảnh & số đo → nguồn → nạp hoa văn) → Đang dựng → Chọn 1 trong 3 phương án → Studio → Xuất xưởng. Cài đặt › Kết nối AI mở từ thanh trái.

#### Quy ước hiển thị "AI làm gì, engine làm gì"
| Chỗ | Nhãn | Ý nghĩa |
|---|---|---|
| Bước 4 (mô tả, biến tấu) | Khung "AI hiểu là" + dòng "Hiểu bởi …" | Mỗi chip là một ý AI rút ra. Chip xanh đậm kèm tên module = module ngoài điền; còn lại do bộ luật. Chip vàng "Chưa hiểu: …" = AI không đoán bừa |
| Bước 2 | Ô số đo nét đứt + "Sửa" / "Về gợi ý" | Bộ mảnh và số đo theo size là gợi ý của bộ luật (số tạm, chờ bảng size xưởng); ô sửa tay in đậm. Nhãn "AI điền" cũ đã bỏ (20/12/2026) |
| Đang dựng | Nhãn "Engine" từng bước | Thuật toán tất định, cùng đầu vào ra cùng lưới |
| Phương án | "AI khuyên dùng" + dòng "Vì sao" | Chọn theo luật: ít lỗi nhất, hòa thì giữ nhiều màu |
| Studio › AI kiểm | Nút "AI giải thích" | Hỏi module AI vì sao lỗi và cách sửa; không tự sửa lưới |
| Kết nối AI | Thẻ module: loại, chi phí, quyền riêng tư, trạng thái | Kết nối / Kiểm tra kết nối / Ngắt; chọn module cho từng việc |

#### Trạng thái
Mất máy chủ: dải đỏ trên cùng + nút Thử lại; tạo mới và Studio vẫn chạy (engine trong trình duyệt, bộ hiểu mô tả rút gọn), lưu/xuất bị khóa có lời nhắc.

### Dev

#### Backend (FastAPI, `backend/`)
- `app/ai/rules.py` bộ hiểu tiếng Việt tất định; `app/ai/providers.py` module cắm được (rules, ollama, gemini, claude, openai); `app/ai/service.py` gọi module, chỉ điền ý bộ luật chưa có, kiểm schema, lỗi thì quay về luật.
- `app/db.py` + `app/api/projects.py`: thư viện local-first (09/12): mỗi mẫu một thư mục, mặc định `Documents\KnitAI Library`; SQLite chỉ là chỉ mục ở `%AppData%\KnitAI\index.db`, không commit.
- `app/api/export.py`: gói .zip (BMP 8-bit qua `encode_bmp`, phiếu thông số PDF (lùi HTML nếu thiếu reportlab), lưới JSON, ảnh mô phỏng). Máy chủ kiểm lại giới hạn cứng.

#### Frontend (Next.js 16, `frontend/`)
- Một route `/`, điều hướng bằng hash như prototype. `components/KnitApp.tsx` (khung), `components/store.tsx` (trạng thái chung), `components/views/*` (7 màn).
- `lib/knit/*`: engine port từ prototype (resample → quantize → denoise → float → autoTuck), vẽ lưới, 3 phương án, kiểm lỗi, lưu/nạp.
- `lib/api.ts`: gọi API, lỗi trả tiếng Việt.

#### Chạy
`scripts\start.ps1` (lần đầu tự cài và build). Hoặc chạy tay theo README.

### Test (03/12/2026)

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

### QA

Đối chiếu tiêu chí chấp nhận ở `01-ba-yeu-cau.md`:
- Đạt: AC1.3, AC1.5, AC2.3, AC2.4, AC4.3, AC4.4 (hỏi lại khi rời trang còn thay đổi), AC5.2, AC5.3, AC6.1.
- Lỗi phát hiện và đã sửa trong vòng QA: Ollama hiện "Đã kết nối" dù chưa kiểm tra → đổi thành "Đã cấu hình, bấm Kiểm tra"; biến tấu hiện chip "bông tuyết" gây hiểu nhầm là đổi hình → ẩn chip hình/chữ ở chế độ biến tấu.
- Rủi ro còn lại: số liệu máy là số tạm (chờ P1); ngưỡng float mặc định có thể cần chỉnh sau dệt thử.

### Reviewer

- AI không chạm vào lưới: kết quả module ngoài chỉ điền ý bộ luật còn thiếu, qua schema Pydantic; lưới, kiểm lỗi, BMP là engine tất định. Đúng nguyên tắc spec A5.
- Khóa API: chỉ ở máy chủ; `public_view` không trả giá trị khóa, chỉ 4 ký tự cuối; `backend/data/` và `.env` đã trong `.gitignore`.
- Máy chủ kiểm lại khi xuất (độ dài hàng, chỉ số màu, mã màu hex, khổ máy, số màu/hàng) nên client sai không ghi ra BMP sai.
- Điểm cần theo dõi: thư viện chưa có đăng nhập/phân quyền (ngoài phạm vi bản nội bộ); dữ liệu mẫu lưu JSON trong SQLite, giới hạn 12 MB/mẫu. (09/12: nay mỗi mẫu là một thư mục file, SQLite chỉ là chỉ mục; xem `docs/ky-thuat/04-dac-ta-phan-mem.md` mục 12.)

### End-user (người thiết kế ở xưởng)

Kịch bản thử: "Khách gửi ảnh logo, cần bo cổ polo 12G trong 10 phút."
1. Chạy `scripts\start.ps1`, trình duyệt tự mở.
2. Tạo mẫu mới › Chụp / Tải ảnh có sẵn › kéo ảnh vào › Tiếp tục.
3. Chọn Sản phẩm › Chi tiết (vd Áo polo › Bo cổ polo), 12G, sửa kích thước nếu cần › Tạo 3 phương án.
4. Chọn phương án có nhãn "AI khuyên dùng" › Studio: xem tab AI kiểm; nếu có cảnh báo float bấm "Tự chèn mũi bắt sợi".
5. Xuất xưởng › gõ mã sợi › Tạo gói .zip › gửi thợ máy file .bmp và phiếu thông số.

Phản hồi giả định cần xác nhận với xưởng: tên gọi mã mũi theo KnitPaint của xưởng; có cần phương án thứ 4 "giữ nguyên ảnh".
