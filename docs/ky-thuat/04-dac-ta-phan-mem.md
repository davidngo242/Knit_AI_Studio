# 04. Đặc tả phần mềm

Bản 1.0, 07/12/2026 19:00 (giờ VN), theo mã nguồn trên `main` (`b933147`); đối chiếu lại một phần 09/12/2026 với `main` (`bdcef72`) cho K3, K9, mục 5, 8, 11, 12, 13; đối chiếu lại 09/12/2026 mục 1, 3, 4 (K2, K5), 9, 10 theo AG-026, AG-039, AG-049 (David duyệt 09/12); cập nhật mục 8 ngày 11/12/2026 theo PR #103 (`26811c8`, G0 09/12). Yêu cầu và tiêu chí chấp nhận nằm ở spec A4; file này ghi **cách hệ thống làm**. Khi code đổi, sửa file này cùng PR.

> **Ý chính**
> - AI chỉ hiểu ý và tư vấn; lưới, kiểm lỗi, BMP luôn do engine tất định tạo ra.
> - Engine Python chạy theo thứ tự cố định: về lưới (K2) → giảm màu (K3) → khử nhiễu (K6, K7) → ép số màu/hàng (K5) → kiểm float (K8) → xuất.
> - Ảnh ra lưới do engine Python làm (`POST /api/grid/from-image`), Web UI đã gọi từ 23/12/2026. Engine trên trình duyệt (`frontend/src/lib/knit/engine.ts`) còn lo hình tự vẽ từ mô tả, khử chấm lẻ, kiểm sợi dài và sửa tay tức thời.
> - Lỗi có 3 mức: Lỗi, Cảnh báo, Cần xác minh (vượt ngưỡng còn là số tạm).
> - Mỗi mẫu là một thư mục file; SQLite chỉ là chỉ mục, hỏng thì dựng lại.
> - Hết đóng băng tính năng từ 15/12/2026 (David gỡ c18). Tuần 15–18/12 chỉ làm việc phần mềm trong [kế hoạch tuần 2](../g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md); cuối tuần xuống xưởng.

## 1. Kiến trúc

| Lớp | Công nghệ | Thư mục |
|---|---|---|
| Giao diện | Next.js 16 + Canvas, song ngữ Việt/Anh | `frontend/` (đọc `frontend/AGENTS.md` trước khi sửa) |
| Máy chủ | Python FastAPI | `backend/app/` |
| Engine | numpy, OpenCV, scikit-learn; thuần hàm, có test | `backend/engine/` |
| Hồ sơ máy | JSON | `presets/machines.json` |
| Chạy | Launcher `KnitAI-Studio.exe`, `scripts\start.ps1` (`-Rebuild` sau khi pull); không Docker, chưa có bản cài | `scripts/` |

Nguyên tắc: AI chỉ hiểu ý và tư vấn; lưới, kiểm lỗi, BMP luôn do engine tất định. Máy chủ kiểm lại giới hạn cứng trước khi ghi file; trình duyệt cũng kiểm (`frontend/src/lib/knit/checks.ts`) để phản hồi nhanh.

**Hiện trạng: 2 engine** (ranh giới từ 23/12/2026, UI-012; trước đó AG-039):

| Engine | Ở đâu | Ai dùng | Cách làm |
|---|---|---|---|
| Engine Python K2–K8 | `backend/engine/`, gọi qua `POST /api/grid/from-image` (`app/api/grid.py`, `image_to_grid`) | **Tạo mẫu mới từ ảnh** (tải lên, Image AI, vùng tách, biến tấu mẫu thư viện) qua `lib/knit/photoGrid.ts`: gửi `rows`, `mask`, tắt K5–K7; mất kết nối thì báo lỗi, không tự lùi về engine trình duyệt. `POST /api/ai/image/generate` cũng chạy `image_to_grid` nhưng Web UI chỉ lấy ảnh `image` | Mục 3, 4 |
| Engine trình duyệt | `frontend/src/lib/knit/engine.ts` | Hình tự vẽ từ mô tả (`drawDesign`); 3 phương án, Studio, kiểm sợi dài | Canvas hạ dần ½ về lưới 3× rồi lấy màu đa số mỗi ô; gom màu theo RGB; CCA `denoise` port đúng `denoise.remove_small_clusters` (AG-011) |

**Bộ luật kiểm lỗi** (AG-011, Python `engine/locate.py` là chuẩn; cùng ca `tests/shared/knit_check_cases.json`, `denoise_cases.json`, so bằng `scripts/eval/compare_py_ts_checks.py`):

| Kiểm tra | Python `check_grid` | TS `checks.ts` (xem trước) |
|---|---|---|
| Khổ kim (`BED_WIDTH` / `bed_width`, lỗi chặn) | Có, bật bằng `CheckLimits.from_preset(..., check_width=True)`; `/api/grid/*`, `/api/subpatterns` bật; `tech_sheet` không bật (xuất đã chặn ở `api/export.py`) | Có |
| Float, số màu/hàng, ô lẻ/cụm nhỏ (`SMALL_CLUSTER` / `small_cluster`, không chặn) | Có | Có |
| Lưới rỗng | Engine trả `[]`, API chặn 422 (AG-008) | Lỗi chặn |
| Lớp mũi: bắt sợi liền nhau, sai giường, sợi lộ mặt phải, mã ngoài bảng | Ở `dat_check.py` + `passes.py`, đo trên file sắp xuất (`03` mục 2.8) | Có, báo sớm |
| Bo 1×1 lệch (`ribBad`, Tin) | Không | Chỉ ở TS |

Web UI chưa gọi `/api/grid/check`, `/api/subpatterns` (Studio dùng 5 mẫu dấu cứng `STAMPS`), `/api/library`, `/api/export/pack`, `/api/export/techsheet` (mục 10); màn Xuất xưởng gọi `POST /api/export/package` với lưới do trình duyệt giữ.

## 2. Mô hình dữ liệu

- **Lưới màu**: mảng 2D `int` (số hàng × số kim); phần tử là chỉ số trong bảng màu sợi; **hàng 0 của mảng là hàng trên cùng màn hình** (frontend, API, `bmp_export` lật khi ghi BMP), tức hàng dệt cuối cùng. **Số hàng hiển thị cho người dùng** (Studio, thông báo API, phiếu thông số): hàng 1 = hàng dệt đầu tiên ở dưới cùng ảnh, đếm từ dưới lên = số hàng − chỉ số mảng (`locate.knit_row_no`, `checks.ts rowNo`). Riêng `subpatterns.build_text` và `shaping` (profile) còn dùng thứ tự dệt (phần tử 0 = hàng dệt đầu tiên): phải lật dọc trước khi ghép vào lưới màn hình.
- **Bảng màu**: danh sách mã hex; chỉ số là mã sợi/màu, không phải mã mũi.
- **Lớp loại mũi** (`stitch_codes`): tách khỏi lớp màu (David chốt c13). Mẫu con có `kind = color` (khe màu) hoặc `kind = stitch` (bo, vặn thừng ghi mã mũi 0–255).
- **Mã mũi 0–255**: 44 mã có tên, 7 nhóm (Miss, Knit, Tuck, Transfer, Move, Cable, Feeder) và nhóm "Chưa gán"; nguồn duy nhất `frontend/src/lib/knit/stitch-codes.json`; Option Line ở `option-lines.json`. Chỗ lệch với KnitPaint: file 02 mục 6.
- **Mẫu (dự án)**: một thư mục gồm `pattern.json` (lưới, bảng màu, thông số), `thumb.png`, `exports/`. Đây là dữ liệu gốc.

## 3. Pipeline engine

Ảnh vào → K2 về lưới → K3 giảm màu → K6, K7 khử nhiễu → K5 ép số màu/hàng → K8 kiểm float → Xuất BMP, phiếu, gói

Thứ tự thực thi thật của engine Python (`backend/app/api/grid.py`, `image_to_grid`; mô tả ở `backend/engine/__init__.py`); đảo thứ tự sinh viền màu giả và báo float sai. **K5 chạy sau K6, K7** (cố ý, David duyệt 09/12, AG-026) để bước khử nhiễu không làm hàng vượt lại giới hạn cò sợi:

| Bước | Module | Yêu cầu | Việc |
|---|---|---|---|
| 1, 2 | `color_vote.py` (`image_to_labels`) | K2, K3 | Bù tỷ lệ cỡ kim, giữ 4 × 4 điểm mỗi mũi, Bilateral, tách màu CIELAB, mỗi mũi lấy màu đa số; hai màu cách nhau dưới `merge_delta_e` (ΔE, mặc định 10) coi là một |
| 3 | `denoise.py` | K6, K7 | Khử cụm nhỏ, lọc Mode giữ nét (bật/tắt bằng `denoise`, `smooth`) |
| 4 | `quantize.py` | K5 | Ép số màu/hàng `enforce_row_color_limit` (bật/tắt bằng `enforce_row_limit`), rồi đánh số lại bảng màu |
| 5 | `float_check.py`, `locate.py` | K8 | Quét float, gom lỗi có vị trí (`check_grid`) |
| 6 | `export_pack.py`, `bmp_export.py`, `tech_sheet.py` | EX4, EX5 | Xuất BMP, phiếu thông số, gói zip |

`PIPELINE_ORDER` trong `engine/__init__.py` chỉ là thứ tự module lần đầu được gọi; K4 (`map_to_yarn_palette`) có hàm nhưng chưa nối vào luồng.

Module ngoài pipeline: `commands.py` (4 lệnh KnitPaint + kẻ nét), `subpatterns.py` (mẫu con), `shaping.py` (SH1), `preview.py` (ảnh xem trước nearest, không làm mịn).

![Hình 4.1. Engine chạy thật trên một ảnh thử tự tạo (nền đỏ, hình ê-líp kem, sao navy, dải vàng, cộng nhiễu như ảnh chụp). Từ trái sang: ảnh vào; K2 về lưới 72 kim × 86 hàng (mật độ 7G tạm); K3 giảm còn 4 màu; K5 ép tối đa 3 màu/hàng rồi K6, K7 khử nhiễu, khung đỏ là các đoạn float dài hơn 4 kim do K8 báo (122 đoạn, phần lớn là sợi kem và navy trôi qua hình sao). Hình cho thấy vì sao ảnh nhiều mảng xen nhau cần kiểu mặt sau khác hoặc chỉnh mẫu. Hình dựng bằng `scripts/docs/build_ky_thuat_figures.py` theo cách cũ (K2, K3 kiểu 1 điểm/mũi; K5 trước K6, K7); API hiện chạy như bảng trên.](hinh/pipeline-engine.png)

## 4. Thuật toán

| Mã | Cách làm (theo code) | Tham số | Trạng thái |
|---|---|---|---|
| K1 | Hồ sơ máy theo preset (mục 9). Kiểm khổ theo `usable_needles` nếu có, không thì `bed_needles`; lưới rộng hơn bị chặn khi xuất | file 01 mục 5 | Có; số liệu `pending_workshop` |
| K2 | `color_vote._to_sub`: kéo ảnh về `4·rows × 4·needles` (`INTER_AREA` khi thu, `INTER_LINEAR` khi phóng), `cv2.bilateralFilter(d=5, sigmaColor=30, sigmaSpace=3)`. Ảnh phẳng (≤ 16 màu) không lọc, giữ đúng từng màu: ảnh lớn hơn lưới thì mỗi điểm lấy màu chiếm nhiều diện tích nhất, ảnh nhỏ hơn dùng `INTER_NEAREST`. Không gửi `rows` thì số hàng tính theo tỉ lệ mật độ (file 01 mục 1.3); có `rows` thì ảnh kéo vừa khít, nơi gọi tự cắt theo hình mảnh | | Có, có test |
| K3 | `color_vote.image_to_labels`: CIELAB, `KMeans(init="k-means++", n_init=2)` ra 14 sắc độ; nhập các sắc độ của cùng màu khi ranh giới là chuyển dần (ánh sáng), không phải mép hình; bỏ màu lai ở mép (gần như không có lõi, giáp cả hai màu gốc); chọn tối đa K màu theo độ khác và diện tích, chỉ tính trong hình mảnh; hình có màu ngoài K không bị gán vào đúng màu bao quanh nó; mỗi mũi lấy màu chiếm nhiều điểm nhất. **Không dithering**. Giới hạn: hai màu cùng sắc, sáng tối gần nhau trên ảnh chụp không đều sáng có thể bị nhập làm một; hình xám rất nhạt trên nền trắng có viền nhòe cũng vậy. Họa tiết từ ảnh vào kho (`motif_blocks.from_image`) dùng cùng cách, thêm bước gom màu thừa theo dáng (`_fit_yarns`): mảng chạm nền về màu của hình, chi tiết nằm trong hình (mắt, cửa kính) phải khác màu quanh nó | K = 2–8 | Có, có test |
| K4 | `map_to_yarn_palette`: gán màu gần nhất theo ΔE | | Có hàm, chưa nối API/UI (hoãn: xưởng không có bảng mã màu cố định) |
| K5 | `colors_per_row`, `enforce_row_color_limit`: hàng vượt Krow thì gộp màu thừa về màu gần nhất. Trong `image_to_grid` chạy **sau** K6, K7 | Krow | Có |
| K6 | CCA 4-lân cận tìm cụm cùng màu nhỏ hơn Amin, gộp vào màu bao quanh nhiều nhất | Amin 1–6 | Có |
| K7 | Lọc Mode 3×3, bỏ qua điểm thuộc nét liên tục | | Có |
| K8 | Từng hàng, từng màu c: đoạn trôi = số mũi khác màu giữa hai mũi màu c liền kề; phần trước mũi đầu và sau mũi cuối không tính. Ngưỡng theo `back_style` (float dùng Lmax, birdseye/ladder dùng `float_limits`, bag không kiểm) | Lmax | Có |
| K9 | Bản tạm trên trình duyệt (`frontend/src/lib/knit/engine.ts`, `autoTuck`): chia đều đoạn float, chèn mũi `11` trên kim mã 1 và `12` trên kim mã 2 (`02` mục 2.1), không đặt hai mũi bắt sợi cạnh nhau, chưa so le hàng chẵn/lẻ. Bật sẵn ở Phương án B, có nút ở Studio và Xuất xưởng. Engine Python chưa có. Bản so le chính thức chờ G0 | | Một phần (thử nghiệm, chỉ frontend) |
| K10 | Birdseye tự động | | Chưa code, thử nghiệm |
| K11 | Quãng kéo carrier intarsia <30 / 30–80 / >80 | | Hoãn code trên lưới ảnh (chờ N7). Trên `.DAT` đo theo từng cò: khe trên 13 kim và quãng từ 30 kim là Vàng (`engine/passes.py`) |

### 4.1 Mức lỗi (`engine/locate.py`)
Mức lấy từ `presets/check_rules.json` (`03` mục 2.8):
- `error` (Đỏ): không dệt được hoặc vượt giới hạn cứng.
- `warning` (Vàng): sửa hoặc ký nhận mới xuất được.
- `info` (Tin): để biết. Mức `verify` cũ đã bỏ; ngưỡng còn tạm thì ghi trong câu báo.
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

### 6.1 Font pixel bo cổ 12G (`engine/pixel_font.py`, P3 tuần 2)

Thử nghiệm, chưa dệt kiểm chứng. Chữ hoa tiếng Việt có dấu cho bo cổ (IN5), sẽ được P4 ghi vào vùng chữ của `.DAT` bo cổ cũ.

- Chữ gốc: font 5×7 của `subpatterns` (A–Z, 0–9). Thêm Đ, Ơ, Ư (rộng 6), “-”, “.”. Chữ có dấu ghép theo tách Unicode (NFD): dấu mũ hoặc dấu trăng, rồi dấu thanh (huyền, sắc, hỏi, ngã) xếp chồng lên trên, mỗi phần cách 1 hàng; dấu nặng dưới chữ, cách 1 hàng. Đủ 93 chữ hoa, không chữ nào trùng hình.
- `render_text(text, stroke_x=2, stroke_y=3, spacing=1, full_height=False)`: mặt nạ 0/1 `(hàng, kim)`, hàng 0 trên cùng màn hình như `dat_io`. Mỗi điểm font thành `stroke_x` mũi × `stroke_y` hàng, không khử răng cưa; dưới 2 bị từ chối (IN5: đậm nét 2 mũi). Mặc định 2 × 3 vì mũi 12G rộng hơn cao khoảng 1,4 lần (47 × 67 / 10 cm, tạm). `full_height=True` chừa chỗ cho mọi dấu để nhiều dòng chữ thẳng hàng (16 điểm = 48 hàng).
- `fit_text`, `collar_capacity`: so chữ với bo cổ 40×8 cm = 53 hàng × 188 kim theo mật độ 12G tạm; có mật độ thật thì truyền vào. `stroke_runs` đo nét mảnh nhất (mũi, hàng). CLI: `python -m engine.pixel_font "VIỆT NAM"`.
- Chưa kiểm float: chữ 2 × 3 rộng 10 mũi nên nền sau chữ trôi tới 10 mũi, vượt ngưỡng 12G tạm 5–7 nếu dệt jacquard mặt sau float; kiểm ở P5 (K8) và Auto Process.

## 7. Tính dáng và nhảy size (`engine/shaping.py`, SH1)

- Vào: số đo khổ phẳng (cm) và mật độ (`Density`: kim và hàng / 10 cm, cờ `provisional`; `density_from_swatch` quy từ miếng thử).
- Ra: thân trước, thân sau, tay: số kim bắt đầu, số hàng, bảng từng đoạn (bo, thân, nách, cổ, vai, mũ tay) với lịch "s kim mỗi k hàng × n lần", profile từng hàng (mặt nạ lên lưới), cảnh báo (vượt kim giường, số đo vô lý, không đủ hàng để giảm).
- Hai kiểu tạo dáng (`Rules.style`): `gradual` giảm dần từng kim (mặc định 7G); `block` gập từng nấc, vai ngang, cổ cắt khi may (mặc định 12G, theo file 03 mục 2.3b). Cổ thân trước: tròn, U, V. Thân mở giữa: `half_body`. Bo, nẹp, khăn: `plan_band`.
- Mảnh tay khép ống: khổ mảnh = 2 × số đo bắp tay, cửa tay đo phẳng. `seam_messages` so đường mũ tay với nách, lệch quá 2,5 cm thì gợi ý cao mũ tay.
- Quy tắc giảm (`Rules`) và gia số size là tham số cấu hình, mặc định ghi "tạm". Công thức: file 01 mục 6.
- API `/api/shaping`: `GET /defaults`, `POST /density`, `POST /plan`, `POST /grade`, `POST /pieces` (cả bộ mảnh, nhiều size một lần, mảnh sai số đo báo lỗi riêng).
- Trên màn hình: bước 2 Tạo mẫu mới và Studio (Phiếu dệt) gọi các API này (màn Tính dáng riêng đã gỡ khỏi điều hướng 22/12); hình mảnh thành mặt nạ lưới của Studio (`frontend/src/lib/knit/pieceShape.ts`). Hoa văn đặt trên mảnh là vật thể riêng (`frontend/src/lib/knit/motif.ts`): dời, phóng thu, lật, lặp, đổi màu; đổi size hoặc số đo thì hoa văn giữ chỗ so với tâm và mép trên, nền lặp đều được nối tiếp, bo gấu bám mép dưới. Áo nhiều mảnh thì cột ảnh nhỏ bên trái lưới hiện đủ mảnh, bấm để chuyển: mảnh đã vẽ mở lại bản đã lưu; mảnh chưa vẽ thì thân, tay mặc sẵn nền lặp và màu bo gấu của mảnh đang mở, các bo để trơn (`dress` trong `pieceShape.ts`). Mảnh chỉ mở xem thì không lưu; đã sửa thì tự lưu trước khi chuyển.

## 8. Xuất gói (`engine/export_pack.py`)

- Tên gói `<7G|12G>-<mã bài>-<Tên bài>` (bỏ dấu, chữ hoa, chỉ A–Z/0–9), ví dụ `12G-A1-TAYTREN`; để trống mã bài thì `12G-<Tên bài>`.
- Gói của màn Xuất xưởng (`POST /api/export/package`, `app/api/export.py`): `<tên>.bmp`, `.DAT` mỗi mảnh một file, `<tên>-phieu-thong-so.pdf` (lùi về `.html` nếu thiếu reportlab), `<tên>-luoi.json`, `<tên>-mockup.png` khi có ảnh mô phỏng.
- Gói nhiều profile (`engine/export_pack.py`, `build_export_pack`, dùng qua `POST /api/export/pack`): tên ở đây **không** theo quy ước `<7G|12G>-<mã bài>-<Tên bài>` mà là `safe_name(title)` (tiêu đề bỏ dấu, ký tự lạ thành `_`, tối đa 60 ký tự); gồm `<tên>_<profile>.bmp` cho từng profile (`EXPORT_PROFILES` trong `engine/bmp_export.py`, file 03 mục 5: `apex3` đã đặt `confirmed=True` sau G0 09/12, `hq_pds` và `raynen` chưa nạp thử; đã bỏ profile `rgb24`; cả ba dùng `bit_depth=8`, `index_offset=1`, `max_code=99`, bảng 256 màu có RGB riêng biệt qua `colour_table_rgb`, vượt mã 99 báo lỗi và API trả HTTP 422), `<tên>_phieu-thong-so.html` (cột `"Mã"` trên phiếu của `/pack` và `"Mã BMP"` trên phiếu của `/package` đều in `bmp_code = i + code_offset`), thêm `.pdf` nếu có reportlab.
- Phiếu thông số (`tech_sheet.py`): tên mẫu, máy, cỡ kim, mật độ, kim × hàng, bảng màu sợi, cảnh báo float còn lại, khách hàng và loại sợi (không bắt buộc). Giá trị `pending_workshop` được đánh dấu trên phiếu.
- Ô ngoài hình mảnh: ở `/api/export/package` (`app/api/export.py`), ô ngoài mảnh (`-1` ở đầu vào) nhận chỉ số `k = len(palette)` trước offset (màu trắng `OUTSIDE_RGB`), nên mã BMP thật ghi trong BMP, `<tên>-luoi.json` (`outside_code`) và phiếu thông số là `len(palette) + 1` (với `index_offset=1`; tối đa 98 màu trong mảnh để `outside_code ≤ 99`); quy ước mã ngoài mảnh vẫn chờ xưởng chốt.

## 9. Hồ sơ máy (`presets/machines.json`)

Mỗi preset (`7G`, `12G`) có: `gauge`, `needles_per_inch`, `needle_pitch_mm`, `bed_needles`, `machines` (danh sách, **mỗi máy một mục riêng**: `model`, khổ inch/cm, `yarn_carrier_rails`, `max_yarn_carriers`, `max_racking_inch`; `null` = chưa biết. GD-H122S: 16 cò sợi, racking 2 inch; WSG122SV: 8 ray theo ảnh máy, số cò và racking chưa biết; không gộp số máy này sang máy kia, AG-049), `products`, `yarn_types`, `density_per_10cm` (wales, courses), `max_colors_per_row`, `float_max_stitches`, `float_limits` (birdseye, ladder), `min_cluster_stitches`, tùy chọn `usable_needles`.
Mọi trường số dạng `{value, range, pending_workshop, source}`: `range` là giới hạn cứng, `value` là mặc định, `pending_workshop = true` là số tạm. Hiện chưa có kiểm nào dùng `max_yarn_carriers` (cảnh báo vàng số cò theo hồ sơ máy đã chốt ở spec A5, hoãn tới sau G0). Thêm cỡ kim khác chỉ cần thêm preset. Stitch Value của máy không đi vào `density_per_10cm`.
Đổi mật độ hoặc ngưỡng ở đây chỉ có tác dụng với mẫu vẽ mới: mẫu đã lưu mang số riêng (`pins`, file 17 mục 3.4) và gửi kèm khi tính hình (`density` của `/api/shaping/pieces`) và khi xuất (`density` của `/api/export/package`, `/garment`; thiếu thì phiếu in số của preset).

## 10. API (`backend/app/api/`)

Cột "Web UI gọi" đối chiếu `frontend/src/lib/api.ts` ngày 09/12 (AG-039). "Chưa" = đã có backend và test, Web UI chưa nối.

| Nhóm | Đường dẫn | Web UI gọi |
|---|---|---|
| Lưới | `POST /api/grid/from-image` (nhận thêm `rows`, `mask`), `POST /api/grid/check` (nhận `back_style`) | `from-image` (Tạo mẫu mới từ ảnh, 23/12); `check` chưa |
| Xuất | `POST /api/export/package`, `/techsheet`, `/pack` | `package` (màn Xuất xưởng); `techsheet`, `pack` chưa |
| Lệnh | `POST /api/commands/apply`, `/plan`; `GET /api/commands/tools` | `apply`, `plan` |
| Máy | `GET /api/machines`, `GET /api/machines/{preset_id}` | `GET /api/machines` |
| Dự án | `/api/projects` (CRUD, `lock`) | Có |
| Hồ sơ bài dệt | `/api/projects/{id}/program` (`GET`, `PUT`), `/check`, `/export`, `/log` (file 03 mục 2.9) | Chưa (đã có hàm gọi trong `api.ts`, nối ở bước 3) |
| Thư viện lưới | `/api/library` (thêm, lọc theo thẻ, ảnh nhỏ, nhân bản) | Chưa (màn Thư viện dùng `/api/projects`) |
| Mẫu con | `/api/subpatterns`, `POST /{sid}/insert` | Chưa (Studio dùng `STAMPS` cứng) |
| Tính dáng | `/api/shaping` (mục 7) | Có |
| AI | `/api/ai/status`, `/parse`, `/explain`, `/providers...`, `/tasks`, `/image...`, `/segment...` | Có (ảnh AI: chỉ lấy `image`, bỏ trường `engine`) |
| Cài đặt | `/api/settings/storage`, `/storage/reindex` | Có |
| Số đo thật | `GET`, `POST /api/settings/measured`; `POST /api/settings/measured/forget` | Có |
| Sức khỏe | `GET /api/health` | Có |

## 11. Lớp AI (`backend/app/ai/`)

- Văn bản (`service.py`, `rules.py`, `providers.py`): bộ luật tiếng Việt tích hợp luôn chạy trước và là mặc định; module ngoài (Ollama, Gemini free tier, Claude API, dịch vụ tương thích OpenAI) chỉ bổ sung trường bộ luật chưa hiểu, qua kiểm schema; lỗi, hết giờ, JSON sai thì giữ kết quả bộ luật. Chọn module riêng cho "hiểu mô tả" và "giải thích lỗi".
- Ollama: mặc định `qwen3.5:9b` (David chọn 25/12), luôn gửi `think: false`, giữ model 30 phút, chờ tối đa 60 giây (lượt đầu phải nạp model); tên model có đuôi `cloud` bị từ chối vì chạy ngoài máy. Chưa đo trên máy xưởng.
- Ô nhờ AI ở Studio (`POST /api/commands/plan`): chỉ mẫu đã lưu có `share.external_ai: true` mới gửi ra module ngoài máy; còn lại dùng bộ luật và báo lý do (`programs.external_ai_ok`, theo `external_ai_allowed`; David chốt 25/12: chưa chọn là đóng). App chưa có nút mở quyền nên hiện mọi mẫu đều đóng. Ollama hay LM Studio trỏ sang máy khác cũng là ngoài máy. Bước Mô tả hoa văn (`/api/ai/parse`, `/api/motifs/draw`) chưa có rào này.
- Ảnh (`image.py`): khe riêng, mặc định Không dùng; ComfyUI trên máy, Recraft, Gemini tạo ảnh (nhãn trả phí). Gửi lên đám mây phải xác nhận, chỉ gửi mô tả và bảng màu; giới hạn 20 lượt/ngày. Ảnh AI luôn qua engine lưới.
- Tách vùng trang phục (`segment.py`): SegFormer clothes bản ONNX lượng tử (~28 MB), onnxruntime CPU; tải khi người dùng bấm, lưu `%AppData%\KnitAI\models`; ảnh không ra Internet.
- Khóa và cấu hình AI ở `%AppData%\KnitAI`, không trả về trình duyệt, không đồng bộ.
- Quyết định chưa có trong code: Mức A (tự sửa) tắt ở nhánh Vector/Font 12G, chỉ bật ở nhánh Ảnh chụp 7G (David 07/12). Hiện `backend/` và `frontend/` chưa có cài đặt Mức A hay nhánh Vector/Font riêng.

## 12. Lưu trữ (`backend/app/db.py`, `app/library/store.py`)

Local-first: mỗi mẫu một thư mục là dữ liệu gốc (`pattern.json`; mẫu đã lưu theo khuôn mới thêm hồ sơ bài dệt `program.json` và nhật ký `log.jsonl`, file 03 mục 2.9); SQLite chỉ là chỉ mục trên từng máy (`%AppData%\KnitAI\index.db`), hỏng thì quét thư mục dựng lại; không đặt SQLite trong thư mục đồng bộ. Thư mục thư viện chọn được (ổ máy, ổ mạng, Google Drive for Desktop), mặc định `Documents\KnitAI Library`. Khóa mẫu bằng file `.lock`. Xóa mẫu là xóa mềm: thư mục mẫu được chuyển vào `<thư viện>/.trash/<thư mục>-<thời điểm>` (`db.delete_project`), khôi phục bằng cách chép lại ra thư viện rồi quét lại chỉ mục.

Số đo thật của mảnh đã dệt (Studio › Thước) nằm ở `real-measures.json` ngay trong thư mục thư viện (`app/library/measured.py`), tối đa 500 lần đo, mới nhất đứng đầu. Mỗi lần ghi cỡ kim, kiểu dệt (vải trơn, hoa văn nhiều màu, bo 1×1), trước hay sau giặt, số kim, số hàng, rộng, cao; app suy ra mật độ mỗi 10 cm. Mẫu khác cùng cỡ kim và kiểu dệt dùng lại lần đo mới nhất. Mẫu chỉ đổi số kim, số hàng khi người dùng bấm **Tính lại mảnh theo số thật**. File hỏng thì báo lỗi, không ghi đè.

## 13. Kiểm thử và quy tắc

- Mọi thay đổi `backend/engine/`: chạy `pytest -q` trong `backend/`, ghi số pass/fail; không sửa hay nới test cho qua khi thuật toán sai.
- Mọi thay đổi `frontend/`: `npm run lint` và `npm run build`.
- Frontend: `npm test` (`node:test`, thư mục `frontend/tests/`), CI chạy cùng lint và build. Bộ ca dùng chung luật kiểm Python/TypeScript ở `tests/shared/knit_check_cases.json` (`backend/tests/test_shared_checks.py`, `frontend/tests/shared_checks.test.ts`).
- Đóng băng tính năng (c18, David 07/12) đã gỡ ngày 15/12/2026. Tính năng mới trên `main` tới 18/12 chỉ lấy từ [kế hoạch tuần 2](../g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md); đầu ra `.DAT` mang nhãn thử nghiệm tới khi dệt đạt ở xưởng.
