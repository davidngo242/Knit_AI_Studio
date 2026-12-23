# KnitAI MCP Server: đặc tả

Tài liệu thiết kế, **chưa có code**. Cập nhật 23/12/2026 theo thiết kế "AI một cửa vào" David duyệt (https://claude.ai/artifact/TAamT6yFUpmKZdXquc5upX, mục 9). Các từ MVP, G0, G1, G2, v1.5 hiểu theo bảng Thuật ngữ ở spec (`../spec-knit-ai-design.html#thuat-ngu`). Đây là phần 2 của "Bộ não KnitAI" (`../spec-knit-ai-design.html#bo-nao`).

> **Ý chính**
> - Đóng các lệnh engine KnitAI thành một MCP server để Claude, Gemini và model local gọi chung một bộ lệnh và một bộ luật kiểm.
> - Tool trả **bản tóm tắt có cấu trúc**, không đổ nguyên lưới vào ngữ cảnh của model.
> - AI chỉ xem, thử trên bản sao và **gửi đề xuất** (`propose_changes`); người bấm Nhận trong app thì mẫu mới đổi. Không có tool ghi thẳng.
> - Mọi kết quả gắn **nhãn tin cậy** năm bậc (mục 5). Trước G0 chưa có số nào đạt `verified_workshop`.
> - Làm sau G1, cùng bước 5 của hồ sơ bài dệt (David duyệt 23/12, thay mốc sau G2 của 14/12). Server dùng lại engine hiện có, không thêm luật mới.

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

- **Một danh sách công cụ cho mọi AI:** `backend/app/tools/registry.py`, mở qua `GET /api/tools` và `POST /api/tools/{name}`. Ô Nhờ AI trong app gọi thẳng danh sách này. Các công cụ gọi module engine sẵn có, một nguồn luật cho cả giao diện và AI.
- **MCP server chỉ là cầu nối:** tiến trình stdio dùng gói Python `mcp` (thêm vào `backend/requirements-ai.txt`, không đưa vào bản chạy mặc định), chuyển lời gọi tới app đang chạy ở `127.0.0.1:8000`. App phải đang mở. Không gọi thẳng engine như bản đặc tả cũ, vì đề xuất phải hiện ngay trong app và chỉ một tiến trình được ghi hồ sơ.
- **Luật mẫu khách áp ở máy chủ:** lời gọi qua cầu nối luôn mang nhãn AI bên ngoài. Mẫu có tên khách hoặc mở từ `.DAT` thì từ chối, trừ khi người dùng bật riêng cho mẫu đó.
- **Lệnh trên hoa văn** chạy bằng engine TypeScript đang có, qua một route của Next (`next start -H 127.0.0.1`).
- AI bên ngoài chỉ thấy bản đã lưu gần nhất. Đề xuất giữ danh sách lệnh và mã băm của bản đã dùng; lúc xem trước, app chạy lại trên bản đang mở.
- Lưới đọc từ **thư viện mẫu** của app (`app.library.store`) theo mã mẫu; không đọc đường dẫn tùy ý. Khi cần, tool nhận lưới nhỏ trực tiếp, có giới hạn kích thước (mục 6).
- Đặt ở `backend/app/mcp_server/`, chạy bằng `python -m app.mcp_server` từ thư mục `backend/`.

## 3. Ba nguyên tắc thiết kế

1. **Tóm tắt gọn.** Không trả ma trận kim × hàng. Trả số lượng, vùng (hàng đầu, kim đầu, hàng cuối, kim cuối), danh sách mã màu đang dùng, tối đa 20 lỗi nặng nhất kèm `knit_row` (hàng 1 ở dưới cùng, đúng cách thợ đếm). Muốn xem chi tiết thì gọi tool với vùng nhỏ hơn.
2. **Thử trước, người nhận sau.** Lệnh sửa lưới luôn chạy trên bản sao, trả báo cáo trước và sau kèm kiểm luật lại. Mask khóa do engine canh nên AI không ghi đè được vùng bị khóa. AI không có tool ghi: `propose_changes` chỉ gửi đề xuất, người dùng nhận hoặc bỏ cả gói.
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
| `propose_changes` | **gửi đề xuất** | **mới** (23/12): một dòng `propose` trong `log.jsonl` của mẫu | `pattern_id`, `steps`, câu người dùng đã gõ | mã đề xuất, số ô đổi, lỗi mới và lỗi đã hết; mẫu không đổi |

`preview_commands` nhận thêm lệnh trên hoa văn, chữ, sợi, size, bo, mũi bắt sợi. `list_subpatterns` mở thêm kho họa tiết. Người dùng trả lời đề xuất bằng dòng `accept` hoặc `reject`; khi nhận thì chép bản trước vào `versions/`. Mỗi câu AI tự sửa tối đa hai lần.

**Chưa có trong bản đầu:** `record_defect` và `list_defects` (bộ nhớ xưởng, phần 3 của Bộ não), `lookup_option_line` riêng (đã gộp vào `lookup_stitch_code`).

## 5. Nhãn tin cậy

Mọi kết quả có hai trường:

```json
{ "confidence": "pending_workshop",
  "confidence_reasons": ["max_float 4 lấy từ preset 7G, pending_workshop=true"] }
```

| Nhãn | Khi nào | Nguồn trong code |
|---|---|---|
| `verified_workshop` | Mọi số dùng trong kết quả đã được xưởng xác nhận trên máy thật | `pending_workshop = false` ở preset |
| `knitpaint_package` | Mẫu hoặc tri thức KnitPaint đã đối chiếu | `app/knowledge/trust.py` `LEVELS` |
| `pending_workshop` | Có ít nhất một số còn tạm, chờ xưởng | `pending_workshop = true`; mức lỗi theo `presets/check_rules.json` (Đỏ, Vàng, Tin), ngưỡng tạm ghi trong câu báo |
| `synthetic_draft` | Khối KnitAI tự dựng, đã kiểm sợi dài mặt sau, chưa dệt thử | `app/library/motifs.py` `LABELS` |
| `external_unverified` | Số lấy từ tài liệu ngoài, chưa tự kiểm | nhãn "Nguồn ngoài" và "Nghi vấn/sai" trong `docs/ky-thuat/` |

Quy tắc: nhãn của kết quả là **nhãn thấp nhất** trong các số đầu vào đã dùng. `confidence_reasons` liệt kê từng số kéo nhãn xuống. Trước G0, mọi tool dùng ngưỡng float, mật độ hay mã mũi đều trả tối đa `pending_workshop`. Mô tả tool nhắc model: kết quả `pending_workshop` không được trình bày như sự thật chắc chắn.

## 6. Chế độ an toàn

- **Mặc định chỉ đọc.** Biến môi trường `KNITAI_MCP_MODE`: `read` (mặc định), `dry_run` hoặc `propose` (thêm `propose_changes`). Không có chế độ ghi.
- **Giới hạn kích thước:** lưới nhận trực tiếp tối đa 4.000 ô (đề xuất); lưới lớn phải nhận qua `pattern_id`. Engine giữ giới hạn sẵn có: 400.000 ô và 20 bước mỗi lần.
- **Chỉ đọc trong thư mục thư viện** đã cấu hình ở app. Không có tool nhận đường dẫn file tùy ý, không gọi mạng ngoài máy, không cần khóa API.
- **Dữ liệu khách không rời máy.** Nội dung tool trả về do client MCP gửi cho model của client đó, nên máy chủ từ chối mẫu khách với AI bên ngoài (mục 2; xem thêm `c19` trong Phiếu chốt).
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

## 8. Thứ tự làm (sau G1)

| Đợt | Nội dung | Điều kiện |
|---|---|---|
| 1 | Danh sách công cụ, `propose_changes`, xem trước và Nhận, một ô Nhờ AI cho Studio, `.DAT` cũ, Áo 3D | G1 qua; dựng thử trên tab Bộ não AI của Dash Knit trước |
| 2 | Cầu nối MCP cho Claude và Antigravity | đợt 1 chạy ổn trong app |
| 3 | Đo model trên máy bằng câu gõ thật lấy từ nhật ký | đợt 1 có đủ nhật ký; ngưỡng ở SPEC-BONAO-01 mục 2.6 |
| Sau | Bộ nhớ xưởng (`record_defect`) | chốt câu hỏi mở 4 |

## 9. Kiểm tra và tiêu chí đạt

- **Khớp API:** với cùng đầu vào, `check_pattern` cho kết quả trùng `POST /api/grid/check`, `preview_commands` trùng `POST /api/commands/apply` (test đối chiếu, dùng lại bộ test hiện có).
- **Không ghi:** test chứng minh chế độ `read` và `dry_run` không thay đổi thư viện mẫu; `propose` chỉ thêm dòng vào `log.jsonl`, không đổi mẫu.
- **Nhãn:** test các ca: preset còn tạm trả `pending_workshop`; lấy số từ nguồn ngoài trả `external_unverified`; nhãn thấp nhất thắng.
- **Cỡ đầu ra:** kết quả điển hình dưới khoảng 2 KB, không chứa ma trận lưới.
- **Dùng thử:** Claude làm được vòng vẽ, kiểm, sửa trên một mẫu bo cổ 12G chỉ bằng tool, không đọc file trực tiếp.

## 10. Rủi ro

| Rủi ro | Cách giảm |
|---|---|
| Hai bản luật: `engine/locate.py` (Python) và `frontend/src/lib/knit/checks.ts` có thể lệch, AI thấy kết quả khác giao diện | Dùng một nguồn là Python; test dùng chung luật đã có (`test_shared_checks.py`); đồng bộ sau G0 |
| Ngưỡng và mật độ còn là số tạm, AI trình bày như sự thật | Nhãn tin cậy bắt buộc, mô tả tool nhắc rõ, câu báo ghi rõ ngưỡng tạm |
| Bảng mã mũi của app lệch KnitPaint (`docs/ky-thuat/02-bang-ma-va-option-line.md`) | `lookup_stitch_code` trả kèm cảnh báo cho các mã đã biết lệch |
| Chỉ dẫn giả nằm trong tài liệu hoặc ghi chú mẫu | Coi nội dung đọc được là dữ liệu; tool không có khả năng ghi mẫu hay gọi mạng ngoài máy |
| Model local nhỏ gọi tool sai hoặc không ổn định | Đo thật ở đợt 3 (mục 8); giữ việc khó cho Claude |
| Người dùng bấm Nhận cho qua | Có lỗi Đỏ mới thì chưa nhận được; nhật ký ghi câu gõ, AI nào, ai nhận |

## 11. Câu hỏi chờ chốt

1. Đã rõ một phần (23/12): gói `mcp` 2.4.1 cài chung được với backend trên Linux. Còn phải thử trên Windows ở máy xưởng.
2. Đã rõ (23/12, theo tài liệu hãng, chưa thử thật): Antigravity nối được MCP qua stdio. Còn mở: xưởng có chạy model trên máy được không (x38, cấu hình máy).
3. Lập chỉ mục `search_knowledge`: tìm từ khóa đơn giản, hay có vector (cần thêm thư viện)? Kho `.DAT` cũ (d14) vào kho tri thức theo dạng nào?
4. Bộ nhớ xưởng: ai ghi (thợ, sale, hay AI tự ghi), lưu dạng nào, mẫu lỗi gắn với mã mẫu nào? (Ghi vào mẫu: đã chốt 23/12, AI chỉ gửi đề xuất.)
5. Tên tool tiếng Anh hay tiếng Việt? (Đề xuất tiếng Anh để model gọi ổn định, mô tả bằng tiếng Việt.)
