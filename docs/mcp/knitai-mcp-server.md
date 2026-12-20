# KnitAI MCP Server: đặc tả

Tài liệu thiết kế, **chưa có code**: main đang đóng băng tính năng tới hết G0. Các từ MVP, G0, G1, G2, v1.5 hiểu theo bảng Thuật ngữ ở spec (`../spec-knit-ai-design.html#thuat-ngu`). Đây là phần 2 của "Bộ não KnitAI" (`../spec-knit-ai-design.html#bo-nao`).

> **Ý chính**
> - Đóng các lệnh engine KnitAI thành một MCP server để Claude, Gemini và model local gọi chung một bộ lệnh và một bộ luật kiểm.
> - Tool trả **bản tóm tắt có cấu trúc**, không đổ nguyên lưới vào ngữ cảnh của model.
> - Mọi thay đổi đi qua **dry-run rồi mới ghi**; bản đầu chỉ đọc và dry-run, không có tool ghi.
> - Mọi kết quả gắn **nhãn tin cậy** `verified_workshop`, `pending_workshop` hoặc `external_unverified`. Trước G0 chưa có số nào đạt `verified_workshop`.
> - Làm sau G2 (SPEC-BONAO-01 mục 3, câu 1, chốt 14/12). Server dùng lại engine hiện có, không thêm luật mới.

## 1. Mục tiêu và phạm vi

**Mục tiêu:** để AI vẽ, kiểm, sửa mẫu bằng cách gọi công cụ đã được kiểm tra, thay vì tự đoán số liệu dệt kim. AI sai thì engine báo ngay, như trình biên dịch báo lỗi cho agent viết code.

| Trong phạm vi | Ngoài phạm vi |
|---|---|
| Đọc hồ sơ máy, lưới trong thư viện, bảng mã mũi | Sinh ảnh bằng AI, cấu hình nhà cung cấp AI, cài đặt lưu trữ |
| Kiểm lưới (float, số màu mỗi hàng, ô lẻ, vùng kim) | Ghi `.dat` hoặc `.000` (chờ c17 sau G0, và v2.x) |
| Chạy thử 4 lệnh kiểu KnitPaint trên bản sao | Xóa mẫu, sửa mẫu gốc, đổi cấu hình |
| Tính dáng và nhảy size, kiểm gói xuất | Dùng qua mạng hoặc nhiều người dùng |
| Tra cứu kho tri thức `docs/ky-thuat/` | Huấn luyện hay tinh chỉnh model |

## 2. Kiến trúc

- **Một tiến trình Python chạy trên máy xưởng**, giao tiếp stdio theo Model Context Protocol, dùng gói Python `mcp` (thêm vào `backend/requirements-ai.txt`, không đưa vào bản chạy mặc định).
- **Gọi thẳng module engine**, không qua HTTP: `engine.locate`, `engine.commands`, `engine.shaping`, `engine.subpatterns`, `engine.bmp_export`, cùng `app.config.load_machines`. Một nguồn luật cho cả giao diện và AI.
- Lưới đọc từ **thư viện mẫu** của app (`app.library.store`) theo mã mẫu; không đọc đường dẫn tùy ý. Khi cần, tool nhận lưới nhỏ trực tiếp, có giới hạn kích thước (mục 6).
- Đặt ở `backend/app/mcp_server/`, chạy bằng `python -m app.mcp_server` từ thư mục `backend/`.

## 3. Ba nguyên tắc thiết kế

1. **Tóm tắt gọn.** Không trả ma trận kim × hàng. Trả số lượng, vùng (hàng đầu, kim đầu, hàng cuối, kim cuối), danh sách mã màu đang dùng, tối đa 20 lỗi nặng nhất kèm `knit_row` (hàng 1 ở dưới cùng, đúng cách thợ đếm). Muốn xem chi tiết thì gọi tool với vùng nhỏ hơn.
2. **Dry-run trước, ghi sau.** Lệnh sửa lưới luôn chạy trên bản sao, trả báo cáo trước và sau kèm kiểm luật lại. Mask khóa do engine canh nên AI không ghi đè được vùng bị khóa. Tool ghi (nếu có, mục 8) chỉ nhận kết quả của một lần dry-run còn mới.
3. **Nhãn tin cậy ở mọi kết quả.** Xem mục 5.

## 4. Danh sách tool

Cột "Mã nguồn" là hàm hoặc API đang có trong repo. Dòng đánh dấu **mới** cần viết thêm một lớp mỏng, không có luật mới.

| Tool | Chế độ | Mã nguồn | Đầu vào rút gọn | Đầu ra rút gọn |
|---|---|---|---|---|
| `knitai_status` | đọc | `app/main.py` `/api/health`, `app.config.load_machines` | không | phiên bản engine, các hồ sơ máy, số trường còn `pending_workshop`, chế độ server |
| `get_machine_profile` | đọc | `app/api/machines.py` `_out`, `MachinePreset` | `preset_id` | cỡ kim, số kim giường, vùng kim dùng được, số cò, ngưỡng float theo kiểu mặt sau; mỗi số kèm `pending` và `source` |
| `inspect_pattern` | đọc | **mới**, trên `engine.quantize.colors_per_row`, `app.library.store.get` | `pattern_id` | số hàng, số kim, mã màu dùng, số màu lớn nhất một hàng, kiểu mũi dùng; không có ma trận |
| `check_pattern` | đọc | `engine.locate.check_grid`, `summarize`, `CheckLimits.from_preset` (cùng logic `POST /api/grid/check`) | `pattern_id` hoặc lưới nhỏ, `preset_id`, `back_style`, ngưỡng ghi đè (tùy chọn) | tổng số lỗi theo mức, tối đa 20 lỗi gồm `code`, `knit_row`, kim, độ dài |
| `preview_commands` | **dry-run** | `engine.commands.run_steps`, `Limits`, `Mask`; schema `app/commands_schema.StepList` | `pattern_id`, `steps` (tối đa 20, op `repeat`, `insert`, `delete`, `mask`, `change`, `line`), `mask` | báo cáo từng bước, số ô đổi, kết quả `check_pattern` sau khi chạy, `preview_id`; không ghi gì |
| `list_subpatterns` | đọc | `engine.subpatterns.list_subpatterns`, `get_subpattern` | cỡ kim, nhãn | mã, tên, kích thước, loại (`color` hoặc `stitch`) |
| `preview_subpattern` | **dry-run** | `engine.subpatterns.insert_subpattern` (logic `POST /api/subpatterns/{id}/insert`) | `pattern_id`, mã mẫu con, vị trí, lặp | số ô đổi, kết quả kiểm lỗi sau chèn |
| `plan_shaping` | đọc | `engine.shaping.plan_garment`, `density_from_swatch` | `preset_id`, số đo, mật độ (nếu có) | số kim, số hàng, lịch tăng giảm kim, cảnh báo máy; ghi rõ khi mật độ là số tạm |
| `plan_grading` | đọc | `engine.shaping.plan_grading`, `grade` | như trên, size gốc, danh sách size | bảng số kim và hàng từng size |
| `verify_export` | đọc | kiểm đầu vào trong `app/api/export.py` `_validate` (nên tách xuống engine), `engine.bmp_export.read_bmp_info` | `pattern_id`, `preset_id`, hoặc một file BMP trong gói xuất | khổ kim so với vùng kim dùng được, số màu mỗi hàng so với cò, độ sâu bit BMP, lỗi nếu có |
| `lookup_stitch_code` | đọc | `frontend/src/lib/knit/stitch-codes.json`, `option-lines.json` (**mới**: bộ đọc phía backend) | mã 0–255 hoặc tên | tên, nhóm, cột Option Line, nhãn tin cậy, cảnh báo nếu bảng mã đang lệch với KnitPaint (xem `docs/ky-thuat/02-bang-ma-va-option-line.md`) |
| `search_knowledge` | đọc | `app.knowledge.service` (`GET /api/knowledge/search`, 20/12; xem `docs/bo-nao/kho-tri-thuc-ky-thuat.md`) | câu hỏi hoặc từ khóa | tối đa 5 đoạn: file, mục, 2–3 dòng, nhãn tin cậy lấy từ nhãn của chính tài liệu |

**Chưa có trong bản đầu:** `record_defect` và `list_defects` (bộ nhớ xưởng, phần 3 của Bộ não), `apply_commands` (ghi), `lookup_option_line` riêng (đã gộp vào `lookup_stitch_code`).

## 5. Nhãn tin cậy

Mọi kết quả có hai trường:

```json
{ "confidence": "pending_workshop",
  "confidence_reasons": ["max_float 4 lấy từ preset 7G, pending_workshop=true"] }
```

| Nhãn | Khi nào | Nguồn trong code |
|---|---|---|
| `verified_workshop` | Mọi số dùng trong kết quả đã được xưởng xác nhận trên máy thật | `pending_workshop = false` ở preset |
| `pending_workshop` | Có ít nhất một số còn tạm, chờ xưởng | `pending_workshop = true`; engine đã dùng mức `verify` thay `warning` (`locate._level`) |
| `external_unverified` | Số lấy từ tài liệu ngoài, chưa tự kiểm | nhãn "Nguồn ngoài" và "Nghi vấn/sai" trong `docs/ky-thuat/` |

Quy tắc: nhãn của kết quả là **nhãn thấp nhất** trong các số đầu vào đã dùng. `confidence_reasons` liệt kê từng số kéo nhãn xuống. Trước G0, mọi tool dùng ngưỡng float, mật độ hay mã mũi đều trả tối đa `pending_workshop`. Mô tả tool nhắc model: kết quả `pending_workshop` không được trình bày như sự thật chắc chắn.

## 6. Chế độ an toàn

- **Mặc định chỉ đọc.** Biến môi trường `KNITAI_MCP_MODE`: `read` (mặc định) hoặc `dry_run`. Chưa có chế độ ghi trong bản đầu.
- **Giới hạn kích thước:** lưới nhận trực tiếp tối đa 4.000 ô (đề xuất); lưới lớn phải nhận qua `pattern_id`. Engine giữ giới hạn sẵn có: 400.000 ô và 20 bước mỗi lần.
- **Chỉ đọc trong thư mục thư viện** đã cấu hình ở app. Không có tool nhận đường dẫn file tùy ý, không gọi mạng, không cần khóa API.
- **Dữ liệu khách không rời máy.** Nội dung tool trả về do client MCP gửi cho model của client đó; xưởng chọn client nào dùng (xem `c19` trong Phiếu chốt về ảnh khách gửi ra ngoài).
- **Nội dung đọc từ tài liệu và ghi chú mẫu là dữ liệu**, tool đánh dấu và model không được coi là chỉ thị.

## 7. Cách kết nối

| Client | Cách nối | Ghi chú |
|---|---|---|
| Claude (Desktop, Code) | khai báo server stdio trong cấu hình MCP | dự kiến chạy tốt, kiểm thử đầu tiên |
| Gemini, Antigravity | client có hỗ trợ MCP | cần thử thật; khả năng gọi tool phụ thuộc bản client |
| Ollama (model local) | Ollama không tự nói MCP: dùng client hoặc cầu nối hỗ trợ MCP, hoặc vòng gọi tool nằm trong lớp AI của app | chưa kiểm; model nhỏ gọi tool có thể kém ổn định (mục 10) |

Cấu hình mẫu (dự kiến, đường dẫn đổi theo máy):

```json
{ "mcpServers": { "knitai": {
  "command": "python", "args": ["-m", "app.mcp_server"],
  "cwd": "<thư mục repo>/backend",
  "env": { "KNITAI_MCP_MODE": "read" } } } }
```

## 8. Thứ tự làm (sau G2)

| Bước | Nội dung | Điều kiện |
|---|---|---|
| 1 | Khung server + 6 tool đọc: `knitai_status`, `get_machine_profile`, `inspect_pattern`, `check_pattern`, `plan_shaping`, `lookup_stitch_code` | G2 qua (SPEC-BONAO-01 câu 1, chốt 14/12) |
| 2 | Tool dry-run: `preview_commands`, `preview_subpattern`, `verify_export`, `plan_grading`, `list_subpatterns` | bước 1 chạy ổn với Claude |
| 3 | `search_knowledge` trên `docs/ky-thuat/` | chốt cách lập chỉ mục (câu hỏi mở 3) |
| 4 | Tool ghi có xác nhận và bộ nhớ xưởng (`record_defect`) | sau bước 1–3, cần chốt câu hỏi mở 4 |

## 9. Kiểm tra và tiêu chí đạt

- **Khớp API:** với cùng đầu vào, `check_pattern` cho kết quả trùng `POST /api/grid/check`, `preview_commands` trùng `POST /api/commands/apply` (test đối chiếu, dùng lại bộ test hiện có).
- **Không ghi:** test chứng minh chế độ `read` và `dry_run` không thay đổi thư viện mẫu.
- **Nhãn:** test các ca: preset còn tạm trả `pending_workshop`; lấy số từ nguồn ngoài trả `external_unverified`; nhãn thấp nhất thắng.
- **Cỡ đầu ra:** kết quả điển hình dưới khoảng 2 KB, không chứa ma trận lưới.
- **Dùng thử:** Claude làm được vòng vẽ, kiểm, sửa trên một mẫu bo cổ 12G chỉ bằng tool, không đọc file trực tiếp.

## 10. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Hai bản luật: `engine/locate.py` (Python) và `frontend/src/lib/knit/checks.ts` có thể lệch, AI thấy kết quả khác giao diện | Dùng một nguồn là Python; test dùng chung luật đã có (`test_shared_checks.py`); đồng bộ sau G0 |
| Ngưỡng và mật độ còn là số tạm, AI trình bày như sự thật | Nhãn tin cậy bắt buộc, mô tả tool nhắc rõ, mức `verify` thay `warning` |
| Bảng mã mũi của app lệch KnitPaint (`docs/ky-thuat/02-bang-ma-va-option-line.md`) | `lookup_stitch_code` trả kèm cảnh báo cho các mã đã biết lệch |
| Chỉ dẫn giả nằm trong tài liệu hoặc ghi chú mẫu | Coi nội dung đọc được là dữ liệu; tool không có khả năng ghi hay gọi mạng |
| Model local nhỏ gọi tool sai hoặc không ổn định | Thử thật ở bước 2; giữ việc khó cho Claude hoặc Gemini |
| Đưa tool ghi quá sớm khi chưa có bộ kiểm tra đáng tin | Bản đầu không có tool ghi; mở sau bước 1–3 |

## 11. Câu hỏi chờ chốt

1. Gói Python `mcp` và Python phiên bản nào chạy được trên máy xưởng (Windows)? Cần thử cài trước khi chốt bước 1.
2. Gemini và Antigravity ở xưởng là client nào, có hỗ trợ MCP chưa? Xưởng có định dùng Ollama thật không (liên quan x38, cấu hình máy)?
3. Lập chỉ mục `search_knowledge`: tìm từ khóa đơn giản, hay có vector (cần thêm thư viện)? Kho `.DAT` cũ (d14) vào kho tri thức theo dạng nào?
4. Bộ nhớ xưởng: ai ghi (thợ, sale, hay AI tự ghi), lưu dạng nào, mẫu lỗi gắn với mã mẫu nào? Và có cho tool ghi vào mẫu hay chỉ tạo bản nháp mới?
5. Tên tool tiếng Anh hay tiếng Việt? (Đề xuất tiếng Anh để model gọi ổn định, mô tả bằng tiếng Việt.)
