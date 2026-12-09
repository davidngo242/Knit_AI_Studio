# 04. Đặc tả phần mềm

Bản 1.0, 07/12/2026 19:00 (giờ VN), theo mã nguồn trên `main` (`b933147`); đối chiếu lại một phần 09/12/2026 với `main` (`bdcef72`) cho K3, K9, mục 5, 8, 11, 12, 13. Yêu cầu và tiêu chí chấp nhận nằm ở spec A4; file này ghi **cách hệ thống làm**. Khi code đổi, sửa file này cùng PR.

> **Ý chính**
> - AI chỉ hiểu ý và tư vấn; lưới, kiểm lỗi, BMP luôn do engine tất định tạo ra.
> - Engine chạy theo thứ tự cố định: về lưới (K2) → giảm màu (K3–K5) → khử nhiễu (K6, K7) → kiểm float (K8) → xuất.
> - Lỗi có 3 mức: Lỗi, Cảnh báo, Cần xác minh (vượt ngưỡng còn là số tạm).
> - Mỗi mẫu là một thư mục file; SQLite chỉ là chỉ mục, hỏng thì dựng lại.
> - Đang đóng băng tính năng mới tới khi có kết quả cổng G0; vẫn sửa lỗi và đồng bộ tài liệu.

## 1. Kiến trúc

| Lớp | Công nghệ | Thư mục |
|---|---|---|
| Giao diện | Next.js 16 + Canvas, song ngữ Việt/Anh | `frontend/` (đọc `frontend/AGENTS.md` trước khi sửa) |
| Máy chủ | Python FastAPI | `backend/app/` |
| Engine | numpy, OpenCV, scikit-learn; thuần hàm, có test | `backend/engine/` |
| Hồ sơ máy | JSON | `presets/machines.json` |
| Chạy | Launcher `KnitAI-Studio.exe`, `scripts\start.ps1` (`-Rebuild` sau khi pull); không Docker, chưa có bản cài | `scripts/` |

Nguyên tắc: AI chỉ hiểu ý và tư vấn; lưới, kiểm lỗi, BMP luôn do engine tất định. Máy chủ kiểm lại giới hạn cứng trước khi ghi file; trình duyệt cũng kiểm (`frontend/src/lib/knit/checks.ts`) để phản hồi nhanh.

## 2. Mô hình dữ liệu

- **Lưới màu**: mảng 2D `int` (số hàng × số kim); phần tử là chỉ số trong bảng màu sợi; **hàng 0 của mảng là hàng trên cùng màn hình** (frontend, API, `bmp_export` lật khi ghi BMP), tức hàng dệt cuối cùng. **Số hàng hiển thị cho người dùng** (Studio, thông báo API, phiếu thông số): hàng 1 = hàng dệt đầu tiên ở dưới cùng ảnh, đếm từ dưới lên = số hàng − chỉ số mảng (`locate.knit_row_no`, `checks.ts rowNo`). Riêng `subpatterns.build_text` và `shaping` (profile) còn dùng thứ tự dệt (phần tử 0 = hàng dệt đầu tiên): phải lật dọc trước khi ghép vào lưới màn hình.
- **Bảng màu**: danh sách mã hex; chỉ số là mã sợi/màu, không phải mã mũi.
- **Lớp loại mũi** (`stitch_codes`): tách khỏi lớp màu (David chốt c13). Mẫu con có `kind = color` (khe màu) hoặc `kind = stitch` (bo, vặn thừng ghi mã mũi 0–255).
- **Mã mũi 0–255**: 44 mã có tên, 7 nhóm (Miss, Knit, Tuck, Transfer, Move, Cable, Feeder) và nhóm "Chưa gán"; nguồn duy nhất `frontend/src/lib/knit/stitch-codes.json`; Option Line ở `option-lines.json`. Chỗ lệch với KnitPaint: file 02 mục 6.
- **Mẫu (dự án)**: một thư mục gồm `pattern.json` (lưới, bảng màu, thông số), `thumb.png`, `exports/`. Đây là dữ liệu gốc.

## 3. Pipeline engine

Ảnh vào → K2 về lưới → K3–K5 giảm màu → K6, K7 khử nhiễu → K8 kiểm float → Xuất BMP, phiếu, gói

Thứ tự bắt buộc (`backend/engine/__init__.py`, `PIPELINE_ORDER`); đảo thứ tự sinh viền màu giả và báo float sai:

| Bước | Module | Yêu cầu | Việc |
|---|---|---|---|
| 1 | `resample.py` | K2 | Bù tỷ lệ cỡ kim, đưa ảnh về lưới |
| 2 | `quantize.py` | K3, K4, K5 | Giảm màu, ánh xạ màu sợi, ép số màu/hàng |
| 3 | `denoise.py` | K6, K7 | Khử cụm nhỏ, lọc Mode giữ nét |
| 4 | `float_check.py`, `locate.py` | K8 | Quét float, gom lỗi có vị trí |
| 5 | `export_pack.py`, `bmp_export.py`, `tech_sheet.py` | EX4, EX5 | Xuất BMP, phiếu thông số, gói zip |

Module ngoài pipeline: `commands.py` (4 lệnh KnitPaint + kẻ nét), `subpatterns.py` (mẫu con), `shaping.py` (SH1), `preview.py` (ảnh xem trước nearest, không làm mịn).

![Hình 4.1. Engine chạy thật trên một ảnh thử tự tạo (nền đỏ, hình ê-líp kem, sao navy, dải vàng, cộng nhiễu như ảnh chụp). Từ trái sang: ảnh vào; K2 về lưới 72 kim × 86 hàng (mật độ 7G tạm); K3 giảm còn 4 màu; K5 ép tối đa 3 màu/hàng rồi K6, K7 khử nhiễu, khung đỏ là các đoạn float dài hơn 4 kim do K8 báo (122 đoạn, phần lớn là sợi kem và navy trôi qua hình sao). Hình cho thấy vì sao ảnh nhiều mảng xen nhau cần kiểu mặt sau khác hoặc chỉnh mẫu.](hinh/pipeline-engine.png)

## 4. Thuật toán

| Mã | Cách làm (theo code) | Tham số | Trạng thái |
|---|---|---|---|
| K1 | Hồ sơ máy theo preset (mục 9). Kiểm khổ theo `usable_needles` nếu có, không thì `bed_needles`; lưới rộng hơn bị chặn khi xuất | file 01 mục 5 | Có; số liệu `pending_workshop` |
| K2 | `cv2.bilateralFilter(d=5, sigmaColor=40, sigmaSpace=5)` rồi `cv2.resize(..., INTER_AREA)` về `rows × needles`. Số hàng từ số kim theo tỉ lệ mật độ (file 01 mục 1.3) | | Có, có test |
| K3 | Đổi sang CIELAB (`cv2.COLOR_RGB2LAB`, không dùng OKLab), `KMeans(init="k-means++", n_init=4)`; bỏ cụm rỗng; **không dithering**; không có trọng số biên | K = 2–8 | Có |
| K4 | `map_to_yarn_palette`: gán màu gần nhất theo ΔE | | Có hàm, chưa nối API/UI (hoãn: xưởng không có bảng mã màu cố định) |
| K5 | `colors_per_row`, `enforce_row_color_limit`: hàng vượt Krow thì gộp màu thừa về màu gần nhất | Krow | Có |
| K6 | CCA 4-lân cận tìm cụm cùng màu nhỏ hơn Amin, gộp vào màu bao quanh nhiều nhất | Amin 1–6 | Có |
| K7 | Lọc Mode 3×3, bỏ qua điểm thuộc nét liên tục | | Có |
| K8 | Từng hàng, từng màu c: đoạn trôi = số mũi khác màu giữa hai mũi màu c liền kề; phần trước mũi đầu và sau mũi cuối không tính. Ngưỡng theo `back_style` (float dùng Lmax, birdseye/ladder dùng `float_limits`, bag không kiểm) | Lmax | Có |
| K9 | Bản tạm trên trình duyệt (`frontend/src/lib/knit/engine.ts`, `autoTuck`): chia đều đoạn float, chèn mũi `11`, không đặt hai mũi bắt sợi cạnh nhau, chưa so le hàng chẵn/lẻ. Bật sẵn ở Phương án B, có nút ở Studio và Xuất xưởng. Engine Python chưa có. Bản so le chính thức chờ G0 (mã 11 hay 12: `AG-023`) | | Một phần (thử nghiệm, chỉ frontend) |
| K10 | Birdseye tự động | | Chưa code, thử nghiệm |
| K11 | Quãng kéo carrier intarsia <30 / 30–80 / >80 | | Hoãn code (chờ N7) |

### 4.1 Mức lỗi (`engine/locate.py`)
- `error` (Lỗi): chắc chắn không dệt được hoặc vượt giới hạn cứng.
- `warning` (Cảnh báo): vượt ngưỡng xưởng đã xác nhận.
- `verify` (Cần xác minh): vượt ngưỡng mặc định còn là số tạm (`pending_workshop`).
- `check_grid` kiểm float, số màu mỗi hàng, ô lẻ/cụm nhiễu; sắp theo mức rồi hàng; kết quả ghi kiểu mặt sau đã dùng.

## 5. Lệnh engine (`engine/commands.py`)

Bốn lệnh theo thao tác KnitPaint và một lệnh kẻ nét, thuần numpy, để UI và AI gọi như công cụ (schema `app/commands_schema.py` có 6 `op`: `repeat`, `insert`, `delete`, `mask`, `change`, `line`):
- **Base Pattern Repeat**: Force (phủ cả vùng) / Clipper (chỉ thay ô mang mã đích), danh sách mã đích, Except đảo danh sách.
- **Insert/Delete**: chèn hoặc xóa N hàng/kim, chế độ nhân bản dòng sát bên.
- **Mask**: khóa mã trên lớp màu hoặc lớp mũi; mọi lệnh khác, kể cả AI, bỏ qua ô khóa; xóa dải có ô khóa thì chặn cả lệnh (kiểm bằng thuộc tính trên 40 lưới ngẫu nhiên).
- **Color Change/Exchange/Except**: một hoặc nhiều cặp, By Line.
- **Line** (`op: line`, `draw_line`): kẻ đoạn thẳng liền hoặc nét đứt 1x1/2x2 trên lớp màu hoặc lớp mũi; tab Lệnh trên Studio chưa có nút gọi lệnh này.
- Force/Clipper và mật độ cm → hàng là quy ước tạm của KnitAI, chưa đối chiếu KnitPaint thật.
- AI lập kế hoạch lệnh: `app/ai/commands_plan.py` (bộ luật hiểu "bo 1x1/2x2", "dài/ngắn thêm N cm", "giữ/khóa", "đổi nền"...). Module ngoài phải trả đúng schema, được chạy thử; lỗi thì quay về bộ luật.

## 6. Mẫu con (`engine/subpatterns.py`)

Ô lặp 2D gồm các khe (slot). Khi chèn, ánh xạ khe → chỉ số màu (hoặc None = trong suốt). Có rib, vặn thừng, jacquard hình học, chữ 7 hàng. Mọi kích thước là số tạm chờ thợ.

## 7. Tính dáng và nhảy size (`engine/shaping.py`, SH1)

- Vào: số đo khổ phẳng (cm) và mật độ (`Density`: kim và hàng / 10 cm, cờ `provisional`; `density_from_swatch` quy từ miếng thử).
- Ra: thân trước, thân sau, tay: số kim bắt đầu, số hàng, bảng từng đoạn (bo, thân, nách, cổ, vai, mũ tay) với lịch "s kim mỗi k hàng × n lần", profile từng hàng (mặt nạ lên lưới), cảnh báo (vượt kim giường, số đo vô lý, không đủ hàng để giảm).
- Quy tắc giảm (`Rules`) và gia số size là tham số cấu hình, mặc định ghi "tạm". Công thức: file 01 mục 6.
- API `/api/shaping`: `GET /defaults`, `POST /density`, `POST /plan`, `POST /grade`.

## 8. Xuất gói (`engine/export_pack.py`)

- Tên gói `<7G|12G>-<mã bài>-<Tên bài>` (bỏ dấu, chữ hoa, chỉ A–Z/0–9), ví dụ `12G-A1-TAYTREN`; để trống mã bài thì `12G-<Tên bài>`.
- Gói của màn Xuất xưởng (`POST /api/export/package`, `app/api/export.py`): `<tên>.bmp`, `<tên>-phieu-thong-so.pdf` (lùi về `.html` nếu thiếu reportlab), `<tên>-luoi.json`, `<tên>-mockup.png` khi có ảnh mô phỏng.
- Gói nhiều profile (`engine/export_pack.py`, `build_export_pack`): `<tên>_<profile>.bmp` cho từng profile (file 03 mục 5; mỗi profile có trường `index_offset`, hiện cả `apex3`, `hq_pds`, `raynen` đều để mặc định `0` chờ P1), `<tên>_phieu-thong-so.html`, thêm `.pdf` nếu có reportlab.
- Phiếu thông số (`tech_sheet.py`): tên mẫu, máy, cỡ kim, mật độ, kim × hàng, bảng màu sợi, cảnh báo float còn lại, khách hàng và loại sợi (không bắt buộc). Giá trị `pending_workshop` được đánh dấu trên phiếu.
- Ô ngoài hình mảnh ghi mã màu kế tiếp (màu trắng) tạm, chờ xưởng.

## 9. Hồ sơ máy (`presets/machines.json`)

Mỗi preset (`7G`, `12G`) có: `gauge`, `needles_per_inch`, `needle_pitch_mm`, `bed_needles`, `machine` (models, khổ inch/cm, `max_yarn_carriers`, `max_racking_inch`), `products`, `yarn_types`, `density_per_10cm` (wales, courses), `max_colors_per_row`, `float_max_stitches`, `float_limits` (birdseye, ladder), `min_cluster_stitches`, tùy chọn `usable_needles`.
Mọi trường số dạng `{value, range, pending_workshop, source}`: `range` là giới hạn cứng, `value` là mặc định, `pending_workshop = true` là số tạm. Thêm cỡ kim khác chỉ cần thêm preset. Stitch Value của máy không đi vào `density_per_10cm`.

## 10. API (`backend/app/api/`)

| Nhóm | Đường dẫn |
|---|---|
| Lưới | `POST /api/grid/from-image`, `POST /api/grid/check` (nhận `back_style`) |
| Xuất | `POST /api/export/package`, `/techsheet`, `/pack` |
| Lệnh | `POST /api/commands/apply`, `/plan`; `GET /api/commands/tools` |
| Máy | `GET /api/machines`, `GET /api/machines/{preset_id}` |
| Dự án | `/api/projects` (CRUD, `lock`) |
| Thư viện lưới | `/api/library` (thêm, lọc theo thẻ, ảnh nhỏ, nhân bản) |
| Mẫu con | `/api/subpatterns`, `POST /{sid}/insert` |
| Tính dáng | `/api/shaping` (mục 7) |
| AI | `/api/ai/status`, `/parse`, `/explain`, `/providers...`, `/tasks`, `/image...`, `/segment...` |
| Cài đặt | `/api/settings/storage`, `/storage/reindex` |
| Sức khỏe | `GET /api/health` |

## 11. Lớp AI (`backend/app/ai/`)

- Văn bản (`service.py`, `rules.py`, `providers.py`): bộ luật tiếng Việt tích hợp luôn chạy trước và là mặc định; module ngoài (Ollama, Gemini free tier, Claude API, dịch vụ tương thích OpenAI) chỉ bổ sung trường bộ luật chưa hiểu, qua kiểm schema; lỗi, hết giờ, JSON sai thì giữ kết quả bộ luật. Chọn module riêng cho "hiểu mô tả" và "giải thích lỗi". Ollama hoãn tới sau G0.
- Ảnh (`image.py`): khe riêng, mặc định Không dùng; ComfyUI trên máy, Recraft, Gemini tạo ảnh (nhãn trả phí). Gửi lên đám mây phải xác nhận, chỉ gửi mô tả và bảng màu; giới hạn 20 lượt/ngày. Ảnh AI luôn qua engine lưới.
- Tách vùng trang phục (`segment.py`): SegFormer clothes bản ONNX lượng tử (~28 MB), onnxruntime CPU; tải khi người dùng bấm, lưu `%AppData%\KnitAI\models`; ảnh không ra Internet.
- Khóa và cấu hình AI ở `%AppData%\KnitAI`, không trả về trình duyệt, không đồng bộ.
- Quyết định chưa có trong code: Mức A (tự sửa) tắt ở nhánh Vector/Font 12G, chỉ bật ở nhánh Ảnh chụp 7G (David 07/12). Hiện `backend/` và `frontend/` chưa có cài đặt Mức A hay nhánh Vector/Font riêng.

## 12. Lưu trữ (`backend/app/db.py`, `app/library/store.py`)

Local-first: mỗi mẫu một thư mục là dữ liệu gốc; SQLite chỉ là chỉ mục trên từng máy (`%AppData%\KnitAI\index.db`), hỏng thì quét thư mục dựng lại; không đặt SQLite trong thư mục đồng bộ. Thư mục thư viện chọn được (ổ máy, ổ mạng, Google Drive for Desktop), mặc định `Documents\KnitAI Library`. Khóa mẫu bằng file `.lock`. Xóa mẫu là xóa mềm: thư mục mẫu được chuyển vào `<thư viện>/.trash/<thư mục>-<thời điểm>` (`db.delete_project`), khôi phục bằng cách chép lại ra thư viện rồi quét lại chỉ mục.

## 13. Kiểm thử và quy tắc

- Mọi thay đổi `backend/engine/`: chạy `pytest -q` trong `backend/`, ghi số pass/fail; không sửa hay nới test cho qua khi thuật toán sai.
- Mọi thay đổi `frontend/`: `npm run lint` và `npm run build`.
- Frontend: `npm test` (`node:test`, thư mục `frontend/tests/`), CI chạy cùng lint và build. Bộ ca dùng chung luật kiểm Python/TypeScript ở `tests/shared/knit_check_cases.json` (`backend/tests/test_shared_checks.py`, `frontend/tests/shared_checks.test.ts`).
- Đang đóng băng tính năng mới trên main tới khi có kết quả cổng G0 (David 07/12); vẫn cho sửa lỗi và đồng bộ tài liệu.
