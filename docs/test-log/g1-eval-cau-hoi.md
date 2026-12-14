# G1-EVAL · Bộ 20 câu hỏi mẫu đo cổng G1 (Bước 1)

- **Trạng thái:** Claude đã duyệt Bước 1 ngày 14/12/2026 sau 3 chỉnh (Q06 đổi thành câu mơ hồ, ghi chú chấm Q19..Q20, 2 ghi chú mục 3 đã chốt); **chưa** tạo `docs/test-log/g1-eval.md` chính thức.
- **Mục tiêu G1:** `AI hiểu ≥ 17/20 câu tiếng Việt` chạy bắt buộc trên **bộ luật tích hợp mặc định (`rules`, offline)** trước (spec mục *Lộ trình & các cổng kiểm chứng*; `docs/tham-khao/bo-tai-lieu-g0-07-12.md` mục 6). Khi báo điểm, ghi thêm điểm riêng của `Q01..Q18` (18 câu kiểm AI hiểu câu tiếng Việt), vì `Q19..Q20` chỉ kiểm câu trả lời mẫu (xem mục 3).
- **Cơ cấu (20 câu, hoàn toàn không dùng tên/logo khách — `c19`):**
  - `Q01..Q08` (8 câu): tạo mẫu mới (`POST /api/ai/parse`, `base_motif=null`)
  - `Q09..Q12` (4 câu): sửa/biến tấu mẫu (`POST /api/ai/parse` kèm `base_motif`)
  - `Q13..Q18` (6 câu): lệnh chỉnh lưới (`POST /api/commands/plan` với fixture chuẩn mục 1)
  - `Q19..Q20` (2 câu): hỏi tư vấn lỗi (`POST /api/ai/explain` — ghi chú ở mục 3 cho Claude chốt cách chấm khi duyệt Bước 1)

---

## 1. Fixture mẫu thử chuẩn cho nhóm Lệnh (`Q13..Q18`)

Dùng chung cho `POST /api/commands/plan` (khớp `PlanRequest` trong `backend/app/api/commands.py:76-80` và `PlanContext` trong `backend/app/ai/commands_plan.py:36-44`):

- **`canvas`** (`20` hàng × `16` kim; toàn bộ `valid[r][c] = true`, toàn bộ `S[r][c] = 1`):
  - Nền `m[r][c] = 0` (`Xanh navy`, `#1f3a5f`).
  - Vùng logo/chữ `m[6:10, 4:10] = 1` (`Trắng`, `#f6f5ef`).
  - Bảng màu trong `context.colors` gồm đủ 3 màu (`0` Xanh navy, `1` Trắng, `2` Đỏ).
- **`context`:**
  ```json
  {
    "colors": [
      {"code": 0, "name": "Xanh navy", "hex": "#1f3a5f"},
      {"code": 1, "name": "Trắng", "hex": "#f6f5ef"},
      {"code": 2, "name": "Đỏ", "hex": "#b3362f"}
    ],
    "regions": [{"id": "rib", "label": "bo cổ", "areas": [[16, 0, 19, 15]]}],
    "rows_per_cm": 6.7,
    "needles_per_cm": 4.7,
    "density_provisional": true,
    "rib": "hem",
    "rib_rows": 4,
    "selection": null
  }
  ```
  *(Riêng `Q18` đặt `"selection": [4, 2, 12, 14]`; mọi câu truyền `"mask": {"color": [], "stitch": []}`.)*

---

## 2. Danh sách 20 câu hỏi và tiêu chí "Đạt" kiểm bằng máy

### Nhóm 1: Tạo mẫu mới (`POST /api/ai/parse`, `Q01..Q08`)

| Mã | Câu hỏi nguyên văn | Đầu vào API | Đáp án mong đợi (`DesignIntent`) | Tiêu chí "Đạt" kiểm được bằng máy |
|---|---|---|---|---|
| **Q01** | `Bo cổ polo 12G chữ "KNIT" nền xanh navy chữ trắng 40x8 cm, 2 màu` | `{"text": "...", "base_motif": null}` | `piece="polo"`, `gauge="12G"`, `motif="text"`, `motif_found=true`, `text="KNIT"`, nền `#1f3a5f`, chữ `#f6f5ef`, `width_cm=40`, `height_cm=8`, `n_colors=2`, `unknown=[]` | `piece == "polo" and gauge == "12G" and motif == "text" and motif_found and text == "KNIT" and colors[0] == "#1f3a5f" and "#f6f5ef" in colors[:2] and width_cm == 40.0 and height_cm == 8.0 and n_colors == 2 and not unknown` |
| **Q02** | `ao len 7g bong tuyet do trang 3 mau` | `{"text": "...", "base_motif": null}` | `piece="body"`, `gauge="7G"`, `motif="snow"`, `motif_found=true`, có Đỏ & Trắng, `n_colors=3`, `unknown=[]` | `piece == "body" and gauge == "7G" and motif == "snow" and motif_found and "#b3362f" in colors[:3] and "#f6f5ef" in colors[:3] and n_colors == 3 and not unknown` |
| **Q03** | `bo co 12g sọc ngang xanh navy trắng 38x7.5 cm` | `{"text": "...", "base_motif": null}` | `piece="polo"`, `gauge="12G"`, `motif="stripe"`, `motif_found=true`, màu Xanh navy & Trắng, `38 × 7.5 cm`, `unknown=[]` | `piece == "polo" and gauge == "12G" and motif == "stripe" and motif_found and "#1f3a5f" in colors[:3] and "#f6f5ef" in colors[:3] and width_cm == 38.0 and height_cm == 7.5 and not unknown` |
| **Q04** | `thân áo cổ V họa tiết Noel 7G 45x58 cm` | `{"text": "...", "base_motif": null}` | `piece="vneck"`, `palette_id="noel"`, `motif="snow"`, `gauge="7G"`, `45 × 58 cm`, `unknown=[]` | `piece == "vneck" and palette_id == "noel" and motif == "snow" and gauge == "7G" and width_cm == 45.0 and height_cm == 58.0 and not unknown` |
| **Q05** | `bo tay kẻ caro xanh rêu vàng 12G 22x7 cm` | `{"text": "...", "base_motif": null}` | `piece="cuff"`, `motif="check"`, `motif_found=true`, `gauge="12G"`, có Xanh rêu `#2f5d50` & Vàng (`#c9a227` theo bộ `forest` hoặc `#d9a441`), `22 × 7 cm`, `unknown=[]` | `piece == "cuff" and motif == "check" and motif_found and gauge == "12G" and "#2f5d50" in colors[:4] and ("#c9a227" in colors[:4] or "#d9a441" in colors[:4]) and width_cm == 22.0 and height_cm == 7.0 and not unknown` |
| **Q06** | `làm bo cổ giống mẫu hôm trước nhé` | `{"text": "...", "base_motif": null}` | Câu mơ hồ: chỉ nhận ra `piece="polo"`; không bịa họa tiết, màu, cỡ kim, kích thước; `confidence="thấp"` để app hỏi lại | `piece == "polo" and not motif_found and confidence == "thấp" and gauge is None and width_cm is None and text is None` |
| **Q07** | `áo sát nách 7G hình tuần lộc đỏ kem` | `{"text": "...", "base_motif": null}` | `piece="vest"`, `gauge="7G"`, báo chưa hỗ trợ `"tuần lộc"` (`motif_found=false`), giữ đủ Đỏ & Kem (không bịa họa tiết) | `piece == "vest" and gauge == "7G" and "tuần lộc" in unknown and not motif_found and "#b3362f" in colors[:3] and "#efe6d2" in colors[:3]` |
| **Q08** | `khăn quàng hoa nhí pastel 7G` | `{"text": "...", "base_motif": null}` | `piece="scarf"`, `motif="flower"`, `motif_found=true`, `palette_id="pastel"`, `gauge="7G"`, `width_cm=null`, `unknown=[]` | `piece == "scarf" and motif == "flower" and motif_found and palette_id == "pastel" and gauge == "7G" and width_cm is None and not unknown` |

### Nhóm 2: Sửa / biến tấu mẫu (`POST /api/ai/parse` kèm `base_motif`, `Q09..Q12`)

| Mã | Câu hỏi nguyên văn | Đầu vào API | Đáp án mong đợi (`DesignIntent`) | Tiêu chí "Đạt" kiểm được bằng máy |
|---|---|---|---|---|
| **Q09** | `đổi sang tông biển, nền xanh dương` | `{"text": "...", "base_motif": "diamond"}` | Giữ `motif="diamond"` (`motif_found=false`), `palette_id="sea"`, nền `#1d4e89`, `unknown=[]` | `motif == "diamond" and not motif_found and palette_id == "sea" and colors[0] == "#1d4e89" and not unknown` |
| **Q10** | `chuyển sang 7G cỡ 50x10 cm, giữ logo "BÌNH AN" màu vàng nền đen` | `{"text": "...", "base_motif": "text"}` | `gauge="7G"`, `50 × 10 cm`, `motif="text"`, `text="BÌNH AN"`, nền `#1d1d1f`, có Vàng `#d9a441`, `unknown=[]` | `gauge == "7G" and width_cm == 50.0 and height_cm == 10.0 and motif == "text" and text == "BÌNH AN" and colors[0] == "#1d1d1f" and "#d9a441" in colors[:2] and not unknown` |
| **Q11** | `đổi thành 2 màu trắng với xanh navy, nền trắng` | `{"text": "...", "base_motif": "stripe"}` | Giữ `motif="stripe"`, `n_colors=2`, nền `#f6f5ef`, có `#1f3a5f`, `unknown=[]` | `motif == "stripe" and n_colors == 2 and colors[0] == "#f6f5ef" and "#1f3a5f" in colors[:2] and not unknown` |
| **Q12** | `doi sang mau den trang, giam con 2 mau, kim 12` | `{"text": "...", "base_motif": "snow"}` | Giữ `motif="snow"`, `palette_id="bw"`, `n_colors=2`, `gauge="12G"`, `unknown=[]` | `motif == "snow" and palette_id == "bw" and n_colors == 2 and gauge == "12G" and not unknown` |

### Nhóm 3: Lệnh chỉnh lưới (`POST /api/commands/plan`, dùng fixture mục 1, `Q13..Q18`)

| Mã | Câu hỏi nguyên văn | Đầu vào API | Đáp án mong đợi (`Plan` & chạy thử) | Tiêu chí "Đạt" kiểm được bằng máy |
|---|---|---|---|---|
| **Q13** | `giữ logo, đổi nền sang đỏ` | `{"text": "...", ...}` (`selection=null`) | `steps`: `[mask(codes=[1]), change([[0, 2]])]`, `unknown=[]` | `[s["op"] for s in steps] == ["mask", "change"] and steps[0]["codes"] == [1] and steps[1]["pairs"] == [[0, 2]] and not unknown` |
| **Q14** | `phủ bo 1x1 vào vùng bo cổ` | `{"text": "...", ...}` (`selection=null`) | `steps`: `[repeat(layer="stitch", tile=[[1, 2]], area=[16, 0, 19, 15], mode="force")]`, `unknown=[]` | `len(steps) == 1 and steps[0]["op"] == "repeat" and steps[0]["layer"] == "stitch" and steps[0]["tile"] == [[1, 2]] and steps[0]["area"] == [16, 0, 19, 15] and not unknown` |
| **Q15** | `thân dài thêm 3 cm` | `{"text": "...", ...}` (`rows_per_cm=6.7`, `rib_rows=4`) | `insert` `20` hàng (`round(3 * 6.7)`) tại hàng `16`, có `notes` ghi mật độ tạm, `unknown=[]` | `steps == [{"op": "insert", "axis": "row", "at": 16, "count": 20, "repeat": True}] and any("TẠM" in n for n in notes) and not unknown` |
| **Q16** | `ngắn bớt 6 hàng và hẹp bớt 4 kim` | `{"text": "...", ...}` | Hai bước `delete`: `6` hàng và `4` kim, không sinh `notes` mật độ, `unknown=[]` | `[(s["op"], s.get("axis"), s.get("count")) for s in steps] == [("delete", "row", 6), ("delete", "col", 4)] and not notes and not unknown` |
| **Q17** | `hoan doi trang va do` | `{"text": "...", ...}` | `change` mode `"exchange"`, `pairs=[[1, 2]]`, `unknown=[]` | `len(steps) == 1 and steps[0]["op"] == "change" and steps[0]["mode"] == "exchange" and steps[0]["pairs"] == [[1, 2]] and not unknown` |
| **Q18** | `bỏ khóa màu rồi đổi nền sang trắng` | `{"text": "...", ...}` (`selection=[4, 2, 12, 14]`) | `mask(clear=true)` rồi `change([[0, 1]], area=[4, 2, 12, 14])`, `unknown=[]` | `steps[0] == {"op": "mask", "layer": "color", "clear": True} and steps[1]["op"] == "change" and steps[1]["pairs"] == [[0, 1]] and steps[1].get("area") == [4, 2, 12, 14] and not unknown` |

### Nhóm 4: Hỏi tư vấn lỗi (`POST /api/ai/explain`, `Q19..Q20`)

| Mã | Câu hỏi tự nhiên (ngữ cảnh) | Đầu vào `POST /api/ai/explain` | Đáp án mong đợi (`Advice`) | Tiêu chí "Đạt" kiểm được bằng máy |
|---|---|---|---|---|
| **Q19** | `Báo 3 đoạn float dài hơn 6 mũi ở 12G là sao và xử lý thế nào?` | `{"kind": "float", "gauge": "12G", "count": 3, "value": 8, "limit": 6}` | Giải thích đúng sợi ngầm Jacquard vượt `6` mũi, nêu nút `"Tự chèn mũi bắt sợi"`, nhắc `6` mũi `12G` là số tạm | `provider == "rules" and "3 đoạn" in title and "6 mũi" in title and bool(why) and len(fix) >= 2 and any("Tự chèn mũi bắt sợi" in f for f in fix) and machine_note and "6 mũi" in machine_note and "12G" in machine_note and "tạm" in machine_note` |
| **Q20** | `Có hàng dùng 5 màu vượt 4 cò sợi thì sửa cách nào?` | `{"kind": "row_colors", "gauge": "12G", "count": 1, "value": 5, "limit": 4}` | Nêu đúng vượt `4` cò ở hàng `5` màu, giải thích 1 màu = 1 cò, ≥ 2 cách sửa, `machine_note` nhắc cò thật chờ khảo sát | `provider == "rules" and "5 màu" in title and "4 cò" in title and bool(why) and len(fix) >= 2 and machine_note and "chờ khảo sát" in machine_note` |

---

## 3. Ghi chú chờ Claude chốt khi duyệt Bước 1

1. **Cách chấm nhóm Tư vấn (`Q19..Q20`)** (Claude chốt 14/12: giữ cách chấm này; câu tiếng Việt không đi vào API nên 2 câu này chỉ kiểm câu trả lời mẫu, không kiểm AI hiểu): theo `docs/tasks/agent/G1-EVAL.md`, API hiện chỉ có `POST /api/ai/explain` nhận `ExplainRequest` có cấu trúc (chưa có endpoint hỏi đáp tự do). Bảng trên chấm `Q19..Q20` trực tiếp qua `POST /api/ai/explain` với ngữ cảnh tương ứng; xin Claude xác nhận giữ cách chấm này ở Bước 2.
2. **Câu `Q03` gõ lẫn có dấu + không dấu (`"bo co 12g sọc ngang..."`)** (Claude chốt 14/12: đồng ý): giữ nguyên câu thực tế này trong bộ 20 câu (không sửa câu cho dễ qua) để phản ánh đúng hành vi người dùng thật ở xưởng.

---

## 4. Đề xuất mở rộng gửi Claude: Engine 3 thư viện bối cảnh & tăng tốc fine-tune (KHÔNG tính vào điểm G1)

> **Lưu ý phạm vi:** Phần này **tách biệt hoàn toàn** với 20 câu `Q01..Q20` ở mục 2 và **không tính vào ngưỡng `≥ 17/20` của cổng G1** (giữ nguyên kỷ luật đóng băng `c18` cho tới G0/G1). Mục đích là chốt sớm hướng thiết kế v1.5 cùng David và chuẩn bị dữ liệu sạch ngay sau G0.

### 4.1. Bộ 6 câu thử Bối cảnh (`C01..C06`, chấm riêng cho giai đoạn sau G1)

| Mã | Nhóm bối cảnh | Câu hỏi / tình huống mẫu | Đầu vào ngữ cảnh dự kiến | Hành vi mong đợi (tách biệt G1) |
|---|---|---|---|---|
| **C01** | Thư viện Hoa văn & Khối mũi (`motif_blocks`) | `áo sát nách 7G lấy hình tuần lộc trong kho mẫu xưởng, đỏ kem` | `motif_blocks` có mảnh `tuan_loc_7g` cắt từ file cũ đã kiểm float | Tìm khớp `motif_blocks` (giải được tình huống `Q07` thay vì báo `unsupported`), áp bảng Đỏ–Kem, chạy kiểm float trước khi trả lưới |
| **C02** | Bối cảnh Kỹ thuật & Mặt hàng (`tech_profiles`) | `bo cổ polo 12G chữ "HOA SEN", áp cấu hình Option Line bo cổ chuẩn xưởng` | `tech_profiles` trích từ `.DAT` 12G đã dệt đạt (`SES122S` / `WSG122SV`) | Nạp đúng hồ sơ Option Line (`R6`, `L11`, `L7`, `R2`, `R11` theo loại mảnh đã kiểm chứng), gắn nhãn nguồn hồ sơ và qua validator cứng |
| **C03** | Bối cảnh Kỹ thuật & Mặt hàng (`tech_profiles`) | `thân áo 7G sợi len lông cừu dài thêm 4 cm` | `tech_profiles` có `rows_per_cm` đã đo thật ở G0 Nhịp 2 cho 7G sợi len | Quy đổi `round(4 * rows_per_cm_thật)` bằng số đã kiểm chứng (không còn ghi cảnh báo mật độ `TẠM`) |
| **C04** | Đọc file cũ & kế thừa kỹ thuật | `mở mẫu bo cổ 12G tuần trước, giữ cấu trúc bo và Option Line, chỉ đổi chữ thành "HÒA BÌNH"` | File `.DAT` / mẫu cũ trong thư viện cục bộ (đã dệt đạt) | Giữ nguyên vùng bo + dải Option Line gốc, chỉ tái sinh vùng chữ bằng font 12G và chạy lại kiểm float/khổ kim |
| **C05** | Bối cảnh Ngôn ngữ xưởng (`workshop_lexicon`) | `bo co 12g mau xanh than chu trang, bo 11 10 hang` | `workshop_lexicon` có ánh xạ khẩu ngữ (`xanh than` → `#1f3a5f`, `bo 11` → bo 1×1) | Hiểu đúng `piece="polo"`, `gauge="12G"`, nền `#1f3a5f`, chữ `#f6f5ef`, kèm lệnh phủ bo 1×1 dài 10 hàng |
| **C06** | Cổng Validator chặn gợi ý AI sai cơ khí | Đầu vào giả lập AI gợi ý nháp có mã `118` (chỉ SWG-V) hoặc lưới `600` kim ở `12G` (vượt `576`) | Bản nháp mã mũi + Option Line sinh bởi AI (RAG hoặc fine-tune) | Validator tất định bắt buộc chặn, chỉ rõ mã/cột/hàng vi phạm, cấm xuất file xuống máy cho tới khi sửa và thợ kiểm trên KnitPaint |

### 4.2. Kiến trúc đề xuất đã thống nhất với David (12/12/2026)

1. **Ba thư viện bối cảnh dùng chung toàn xưởng (local-first, mở rộng từ `backend/app/library/store.py`):**
   - `tech_profiles` (hồ sơ Option Line, mật độ thật, khối bắt mũi/bo/kết mũi theo `7G`/`12G` và loại mảnh),
   - `motif_blocks` (mảnh hoa văn/vặn thừng/đục lỗ từ file cũ),
   - `workshop_lexicon` (từ điển khẩu ngữ/màu xưởng và cặp câu hỏi ↔ lệnh đã sửa đúng).
   - **Không đưa lớp Khách hàng/Thương hiệu vào giai đoạn đầu** để bảo đảm `c19` (không rò rỉ logo/mẫu giữa các khách). Khi bật LLM online chỉ gửi nhãn/từ điển kỹ thuật đã tách sạch, tuyệt đối không gửi ảnh hay `.DAT` gốc.
2. **Lộ trình 2 giai đoạn tiến tới Fine-tune riêng (với quy mô kho cũ hiện tại `< 100` file):**
   - **Giai đoạn 1 (Trích xuất + RAG cục bộ + Bánh đà dữ liệu):** dùng ngay trên `< 100` file cũ, đồng thời chuẩn hóa sớm bản ghi mẫu *"Đã dệt đạt"* và **cặp diff** `(bản nháp AI → bản .DAT thợ đã sửa trong KnitPaint và dệt đạt)` ngay sau G0 (Tuần 4–5) để không lãng phí dữ liệu UAT Tuần 6–8.
   - **Giai đoạn 2 (Fine-tune sớm theo 5 đòn bẩy tăng tốc):**
     1. *Fine-tune trên KnitAI Recipe DSL (JSON cấu trúc)* thay vì pixel/byte `.DAT` thô (giảm 10–50 lần nhu cầu dữ liệu).
     2. *Nhân bản dữ liệu tổng hợp có kiểm chứng (Synthetic Augmentation + Back-translation):* cắt 30–50 `.DAT` thật thành khối chức năng → tổ hợp biến thể qua Validator cứng → sinh ngược 5–10 cách nói tiếng Việt xưởng để tạo `3.000–5.000` mẫu sạch chỉ trong 1–2 ngày.
     3. *Bootstrap từ kho `.PAK` / Help KnitPaint chuẩn* đã giải mã trong `docs/ky-thuat/` (gắn nhãn nguồn `verified_workshop` > `knitpaint_package` > `synthetic_draft`; không trộn số liệu `pending_workshop` vào tập chuẩn trước G0 Nhịp 2).
     4. *Tách 2 mô hình nhỏ chuyên biệt:* Model A (`Qwen 3B–7B` QLoRA) sinh Recipe DSL + lệnh + gợi ý nháp Option Line chạy cục bộ được; phần họa tiết mới ưu tiên Vector/SVG → rasterizer không khử răng cưa + quantize/denoise/float-fix trước khi cần Diffusion LoRA.
     5. *Học từ diff sửa của thợ (DPO/SFT):* 100 cặp diff thật trước–sau KnitPaint giá trị hơn hàng nghìn mẫu ngẫu nhiên.
   - **Nguyên tắc an toàn bắt buộc:** mọi gợi ý nháp mã mũi & Option Line từ mô hình fine-tune đều phải đi qua **(1) Validator tất định cứng** và **(2) Thợ mở kiểm lại trong KnitPaint** trước khi chạy máy thật.

