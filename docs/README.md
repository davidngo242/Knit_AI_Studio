# Bản đồ tài liệu KnitAI Studio

Cập nhật 24/12/2026 (giờ VN). Mỗi loại tri thức có **một nơi chính**; nơi khác chỉ trỏ tới, không chép lại.

**Mở hằng ngày:** chỉ một trang, [Dash Knit](https://claude.ai/artifact/QSFsHwgX7TZVf8LoC4qSns) (David 22/12): đang ở đâu, việc tiếp theo, việc chờ anh. Các tài liệu dưới đây mở từ đó khi cần.

**Thuật ngữ MVP, G0, G1, G2, v1.5:** chỉ định nghĩa ở spec, mục "Lộ trình & các cổng kiểm chứng", bảng "Thuật ngữ" (`spec-knit-ai-design.html#thuat-ngu`). Tài liệu khác chỉ trỏ về đó.

## 1. Cho David, người dùng và BA (giữ như hiện tại)

| Tài liệu | Nơi | Dùng để |
|---|---|---|
| Phiếu chốt KnitAI (khảo sát, câu hỏi mở) | Artifact riêng của project (Phiếu chốt) | Mọi câu hỏi còn mở dồn vào đây, David và thợ trả lời theo đợt |
| Spec BA + tiến độ | `spec-knit-ai-design.html` (nguồn chính) và trang spec online | Mục tiêu, phạm vi, yêu cầu và tiêu chí chấp nhận (A1–A4), quyết định (A5), tiến độ (B1–B5), khảo sát xưởng và UAT (P1–P5) |
| User story, kịch bản, kế hoạch test | `sdlc/` | BA, test, QA, kịch bản người dùng |
| Hướng dẫn sử dụng trong app | `huong-dan/ky-thuat.md` (nút "Tài liệu kỹ thuật" trong app, bản hẹp là "Kỹ thuật") | Giải thích cho thợ khi dùng app |
| Thiết kế giao diện | `ui-ux/` | Mockup và phân tích yêu cầu đợt 02/12 (chỉ còn là lịch sử; giao diện hiện hành: `frontend/`, spec A3) |

## 2. Tài liệu kỹ thuật (mới, nguồn chính cho tri thức kỹ thuật)

`ky-thuat/`: xem `ky-thuat/README.md`. Bản đọc dễ: trang Claude [Tài liệu kỹ thuật KnitAI](https://claude.ai/artifact/LtFeQDGpUvvMacxuMxH53u). Nguồn là các file `.md` (Bộ não, Graphify và test đọc trực tiếp); sửa `.md`, chạy `python scripts/docs/build_ky_thuat_html.py` rồi đăng đè lên đúng trang đó. File HTML sinh ra không commit.

| File | Nội dung |
|---|---|
| `ky-thuat/01-dac-ta-ky-thuat-det.md` | Máy dệt kim phẳng, cỡ kim, kiểu dệt, float, sợi và mật độ, quy trình CAD đến máy, bảng ngưỡng, công thức tính dáng, thuật ngữ |
| `ky-thuat/02-bang-ma-va-option-line.md` | Mã màu là lệnh mũi, bảng mã theo loại máy, Option Line, bảng 256 màu, bảng mã Hengqiang, chỗ lệch với app |
| `ky-thuat/03-dinh-dang-file.md` | `.DAT`, `.PAK`, `.000`, `.SEQ`, `.QFD`, `.PID`, `.FIF`; BMP của KnitAI; định dạng hãng khác |
| `ky-thuat/04-dac-ta-phan-mem.md` | Kiến trúc, dữ liệu, pipeline engine, thuật toán K1–K11, lệnh, tính dáng SH1, xuất gói, hồ sơ máy, API, lớp AI, lưu trữ, test |
| `ky-thuat/06-package-khai-niem.md` | Package của KnitPaint: mẫu gốc/nén/bung, Free và Paint Color, Option Line đăng ký, links tự động (từ help Package Software Guide) |
| `ky-thuat/07-package-bai-jacquard-va-cau-truc.md` | Bài jacquard (ladder backing, tubular, blister, transfer), pin-tuck, bind off, cáp có giảm: sơ đồ Knitting và bảng mã từng hàng |
| `ky-thuat/08-package-intarsia-va-paint-color.md` | Bài intarsia, partial transfer, cổ V, cổ tròn, màu thường trong màu đăng ký |
| `ky-thuat/09-package-option-line-va-bai-nang-cao.md` | Bảng thanh Option Line (R1 đến L20), nhóm mã, bài nâng cao (Compose, chia dọc tự vẽ, cộng cò) |
| `ky-thuat/10-shaping-knitpaint.md` | Shaping của KnitPaint: tăng/giảm mũi, bind off, cổ V/tròn, tay áo, dệt tuần tự (bảng mã và ảnh gốc) |
| `ky-thuat/11-wholegarment-package.md` | WG Package: loại máy, kiểu áo, bước wizard, mã Set Up/Ground/Connect, Package Development, số hiệu dữ liệu dệt, carrier |
| `ky-thuat/12-knitpaint-xu-ly-tu-dong-intarsia-jacquard.md` | Auto Process, Dev. intarsia/jacquard, gán carrier, kick back, ladder backing R4=5, flechage, Knit Check |
| `ky-thuat/13-knitpaint-tao-mau-wg-theo-so-do.md` | Tạo mẫu WG theo số đo: kiểu áo, bảng số đo, gauge, màu vẽ cố định, Outline Adjust, WG Knit Set |
| `ky-thuat/14-knitpaint-shaping-integrate-slide-cable.md` | Mẫu shaping, kiểu đường giảm Curve 1–5, Slide Process, tách chuyển mũi/cable, Integrate, Plural Gauges |
| `ky-thuat/15-wholegarment-sweater-first1x1-bang-ma-tung-buoc.md` | Bảng mã từng bước Sweater FIRST 1x1: Connect, cổ V/U, mũ tay phẳng, vai trước/sau, bind off, cổ cao |
| `ky-thuat/16-dac-ta-dau-vao-tinh-dang.md` | Đặc tả đầu vào module tính dáng và nhảy size (đề xuất): đối chiếu SH1 với KnitPaint, ưu tiên P0/P1, luật kiểm, câu hỏi xưởng |
| `ky-thuat/17-ao-3d.md` | Màn Áo 3D: ma nơ canh và nguồn số đo, nối hai chiều với Studio, đọc ảnh, giới hạn |
| `ky-thuat/05-cau-hoi-chot.md` | Câu hỏi kỹ thuật chờ chốt (để cuối, khớp mã câu trên Phiếu chốt) |

Ranh giới với spec: spec ghi **cần gì và đã chốt gì** (yêu cầu, AC, quyết định, tiến độ). `ky-thuat/` ghi **biết gì và làm thế nào** (kiến thức dệt, định dạng, thuật toán), kèm nhãn tin cậy và nguồn.

## 2b. Đặc tả MCP server

`mcp/knitai-mcp-server.md`: đặc tả KnitAI MCP Server (công cụ cho AI gọi, đề xuất và nút Nhận, quyền với mẫu khách, ca kiểm thử, thứ tự làm). Chỉ thiết kế, chưa có code; làm sau G1 (David 23/12).

## 2c. Bộ bài thử hộp đen KnitPaint

`g0/bai-thu-hop-den-knitpaint.md`: 16 bài vẽ/nhập từng thay đổi một trên KnitPaint của David để so file `.DAT` suy ra quy tắc ghi. Bổ sung Cổng G0, không thay G0.

`g0/ket-qua-thu-nap-bmp-2026-12-09.md`: kết quả nạp 6 BMP 8-bit vào SDS-ONE Paint → KnitPaint (09/12) và phân tích 6 file `.DAT` lưu ra.
- `g0/ghi-dat-thu-lan-3.md`: script ghi .DAT cho G0 lần 3 và cách dùng

`g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md`: kế hoạch tuần 2 (15–20/12/2026) sau khi gỡ đóng băng c18: việc phần mềm theo ngày, tờ in buổi xưởng 19–20/12, 7 điều kiện “Sẵn sàng dệt”, đánh giá rủi ro.

## 3. Nguồn và bằng chứng (không phải nơi chính)

| Thư mục | Nội dung |
|---|---|
| `tham-khao/` | Bản lọc và đối chiếu theo từng đợt (NotebookLM 6 chương, bộ 6 tài liệu G0, knitout_to_dat_python, bảng mã của David). Giữ làm lịch sử và trích dẫn; khi có kiến thức mới thì cập nhật `ky-thuat/` |
| `tham-khao/rea-dich-nguoc.md` | REA (dịch ngược): điều kiện và cách dùng khi đánh giá |
| `thong-so-may/` | Ảnh, video và thông số máy thật (quy tắc bằng chứng 03/12) |
| Thư mục chia sẻ của project `tham-khao/knitpaint/` (ngoài git) | Báo cáo đọc bộ cài SDS-ONE KnitPaint, trích nguyên văn help, bảng màu, chỉ mục `.PAK` |
| `customer/` | Dữ liệu và mẫu của xưởng, khách (`pm.zip`, G0.x); được commit từ 17/12/2026, riêng `customer/_out/` (kết quả sinh) ngoài git |

## 4. Giao việc và log kiểm thử

| Thư mục | Nội dung |
|---|---|
| `tasks/` | Giao việc cho agent: `tasks/START.md` (điểm vào), `tasks/README.md`, phiếu UI (`tasks/ui/`), phiếu agent (`tasks/agent/`), prompt Antigravity, báo cáo test (`tasks/ag-reports/`) |
| `test-log/` | `test-log/ISSUES.md`: lỗi và lệch tài liệu còn mở (mã AG-xxx); `test-log/ISSUES-da-dong.md`: mục đã đóng, chỉ tra cứu |

## 5. Tri thức nằm ở đâu, ai đọc

| Tri thức | Nguồn chính | Ai đọc |
|---|---|---|
| Kỹ thuật dệt, KnitPaint | `ky-thuat/*.md`, `ky-thuat/du-lieu/*.json` | Bộ não (`backend/app/knowledge/`), người đọc qua trang Claude |
| Trích help KnitPaint | `tham-khao/knitpaint/*.md` | Bộ não |
| Mã mũi, Option Line, máy | `frontend/src/lib/knit/*.json`, `presets/machines.json` | App, engine, Bộ não |
| Quyết định, tiến độ | `spec-knit-ai-design.html` | Người, Dash Knit |
| Hiện trạng | `STATE.md` | Claude, Antigravity |
| Bằng chứng máy xưởng | `thong-so-may/` | Người |
| Đặc tả Bộ não | `bo-nao/` | Người, Claude |
