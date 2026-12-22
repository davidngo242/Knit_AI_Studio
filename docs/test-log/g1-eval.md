# G1-EVAL · Kết quả đo bộ 20 câu (Bước 2, offline `rules`)

- **Phiếu:** `G1-EVAL` (Bước 2 — đo bộ luật tích hợp mặc định)
- **Ngày giờ đo (giờ VN):** `14/12/2026 17:17` (`TZ=Asia/Ho_Chi_Minh`)
- **Máy đo:** `devbox` (Ubuntu 24.04 Linux VM)
- **Commit `main` đã đo:** `f13cbfd` (`f13cbfdea8591d922ef741413f7b1fa7831a6e31`)
- **Nguồn bộ câu:** `docs/test-log/g1-eval-cau-hoi.md` (Claude duyệt PR #144 ngày 14/12/2026; giữ nguyên file, không chạy mục 4 `C01..C06`)
- **Chế độ chạy:** offline, bộ luật mặc định (`provider == "rules"` xác nhận cho **20/20 câu** ở cả 2 vòng; script cô lập `KNITAI_APP_DIR` vào thư mục tạm trống, đặt `KNITAI_AI_PROVIDER=rules` và xóa biến môi trường khóa API trước khi nạp app)
- **Lệnh chạy tái hiện:**
  ```bash
  backend/.venv/bin/python scripts/eval/g1_eval_run.py --rounds 2
  ```

---

## 1. Tóm tắt kết quả (2 vòng)

| Chỉ số | Vòng 1 | Vòng 2 | Chênh lệch 2 vòng | Ghi chú |
|---|---|---|---|---|
| **Tổng điểm (`Q01..Q20`)** | **16/20** | **16/20** | 0 (khớp 100%) | **Chưa đạt ngưỡng G1 (`≥ 17/20`)** — thiếu 1 câu |
| **Điểm riêng AI hiểu câu tiếng Việt (`Q01..Q18`)** | **14/18** | **14/18** | 0 (khớp 100%) | Tách riêng `Q19..Q20` (vốn chỉ kiểm câu trả lời mẫu qua đầu vào có cấu trúc) |
| Nhóm 1 · Tạo mẫu mới (`Q01..Q08`, `/api/ai/parse`) | 6/8 | 6/8 | 0 | Trượt `Q01`, `Q03` |
| Nhóm 2 · Sửa / biến tấu mẫu (`Q09..Q12`, `/api/ai/parse`) | 3/4 | 3/4 | 0 | Trượt `Q11` |
| Nhóm 3 · Lệnh chỉnh lưới (`Q13..Q18`, `/api/commands/plan`) | 5/6 | 5/6 | 0 | Trượt `Q16` |
| Nhóm 4 · Hỏi tư vấn lỗi (`Q19..Q20`, `/api/ai/explain`) | 2/2 | 2/2 | 0 | `provider == "rules"` cho cả 2 câu |

- **Tính tái hiện:** Vòng 1 và Vòng 2 cho kết quả JSON trả về và trạng thái `Đạt`/`Không` **giống nhau 100%** trên toàn bộ `Q01..Q20`.

---

## 2. Bảng kết quả chi tiết `Q01..Q20`

| Mã | Nhóm / API | Câu hỏi nguyên văn | Kết quả thực (rút gọn) | Vòng 1 | Vòng 2 | Ghi chú |
|---|---|---|---|---|---|---|
| **Q01** | Tạo mới (`parse`) | `Bo cổ polo 12G chữ "KNIT" nền xanh navy chữ trắng 40x8 cm, 2 màu` | `piece='polo'`, `gauge='12G'`, `motif='text'(True)`, `text='KNIT'`, `palette='navy'`, `colors=['#efe6d2', '#1f3a5f', '#d9a441', '#b3362f']`, `color_names=['Trắng']`, `size=40.0x8.0`, `n_colors=2`, `unknown=[]` | **Không** | **Không** | Fail `colors[0] == '#1f3a5f'` (thực tế `'#efe6d2'`) và `'#f6f5ef' in colors[:2]`. Do `PALETTE_WORDS` bắt `"navy"` trước nên lỡ `"xanh navy"` và hút `"trắng"` về `#efe6d2` Kem trong `PALETTES['navy']` → **AG-061** |
| **Q02** | Tạo mới (`parse`) | `ao len 7g bong tuyet do trang 3 mau` | `piece='body'`, `gauge='7G'`, `motif='snow'(True)`, `palette=None`, `colors=['#b3362f', '#f6f5ef', '#1f3a5f']`, `n_colors=3`, `unknown=[]` | Đạt | Đạt | Khớp đủ trường, không cần sửa |
| **Q03** | Tạo mới (`parse`) | `bo co 12g sọc ngang xanh navy trắng 38x7.5 cm` | `piece=None`, `gauge='12G'`, `motif='stripe'(True)`, `palette='navy'`, `colors=['#efe6d2', '#1f3a5f', '#d9a441', '#b3362f']`, `color_names=['Trắng']`, `size=38.0x7.5`, `unknown=[]` | **Không** | **Không** | Fail 2 tiêu chí: (1) `piece == 'polo'` (thực tế `None` vì `"sọc","trắng"` bật `accented=True` nên `"bo co"` không khớp `"bo cổ"` → **AG-062**); (2) `'#f6f5ef' in colors[:3]` (chỉ có `'#efe6d2'` → **AG-061**) |
| **Q04** | Tạo mới (`parse`) | `thân áo cổ V họa tiết Noel 7G 45x58 cm` | `piece='vneck'`, `gauge='7G'`, `motif='snow'(False)`, `palette='noel'`, `colors=['#b3262e', '#f5f1e6', '#2f6b3a']`, `size=45.0x58.0`, `unknown=[]` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q05** | Tạo mới (`parse`) | `bo tay kẻ caro xanh rêu vàng 12G 22x7 cm` | `piece='cuff'`, `gauge='12G'`, `motif='check'(True)`, `palette='forest'`, `colors=['#c9a227', '#2f5d50', '#f0ead8']`, `size=22.0x7.0`, `unknown=[]` | Đạt | Đạt | Khớp tiêu chí (`#c9a227` theo bộ `forest`) |
| **Q06** | Tạo mới (`parse`) | `làm bo cổ giống mẫu hôm trước nhé` | `piece='polo'`, `gauge=None`, `motif='diamond'(False)`, `palette=None`, `text=None`, `width_cm=None`, `conf='thấp'` | Đạt | Đạt | Nhận đúng `piece='polo'`, không bịa trường khác, `confidence='thấp'` |
| **Q07** | Tạo mới (`parse`) | `áo sát nách 7G hình tuần lộc đỏ kem` | `piece='vest'`, `gauge='7G'`, `motif='diamond'(False)`, `colors=['#b3362f', '#efe6d2', '#1f3a5f']`, `unknown=['tuần lộc']`, `conf='trung bình'` | Đạt | Đạt | Nhận đúng `unknown=['tuần lộc']`, `motif_found=False`, giữ đủ Đỏ & Kem |
| **Q08** | Tạo mới (`parse`) | `khăn quàng hoa nhí pastel 7G` | `piece='scarf'`, `gauge='7G'`, `motif='flower'(True)`, `palette='pastel'`, `colors=['#e9b8c8', '#fdf6e3', '#9cc9c9']`, `width_cm=None`, `unknown=[]` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q09** | Sửa mẫu (`parse`) | `đổi sang tông biển, nền xanh dương` | `motif='diamond'(False)`, `palette='sea'`, `colors=['#1d4e89', '#f2f2ec', '#58a4b0']`, `unknown=[]` | Đạt | Đạt | Giữ đúng `base_motif='diamond'`, nền `#1d4e89` |
| **Q10** | Sửa mẫu (`parse`) | `chuyển sang 7G cỡ 50x10 cm, giữ logo "BÌNH AN" màu vàng nền đen` | `gauge='7G'`, `motif='text'(True)`, `text='BÌNH AN'`, `colors=['#1d1d1f', '#d9a441', '#1f3a5f']`, `size=50.0x10.0`, `unknown=[]` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q11** | Sửa mẫu (`parse`) | `đổi thành 2 màu trắng với xanh navy, nền trắng` | `motif='stripe'(False)`, `palette='navy'`, `colors=['#efe6d2', '#1f3a5f', '#d9a441', '#b3362f']`, `color_names=['Trắng']`, `n_colors=2`, `unknown=[]` | **Không** | **Không** | Fail `colors[0] == '#f6f5ef'` (thực tế `colors[0] == '#efe6d2'`). Dù gõ `"nền trắng"`, `"navy"` vẫn kích hoạt `palette_id='navy'` rồi hút `#f6f5ef` thành `#efe6d2` → **AG-061** |
| **Q12** | Sửa mẫu (`parse`) | `doi sang mau den trang, giam con 2 mau, kim 12` | `motif='snow'(False)`, `palette='bw'`, `gauge='12G'`, `colors=['#1d1d1f', '#f5f5f0', '#8a8f98']`, `n_colors=2`, `unknown=[]` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q13** | Lệnh (`plan`) | `giữ logo, đổi nền sang đỏ` | `steps=[{"op":"mask","layer":"color","codes":[1]}, {"op":"change","layer":"color","mode":"change","pairs":[[0,2]]}]`, `unknown=[]`, `error=''` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q14** | Lệnh (`plan`) | `phủ bo 1x1 vào vùng bo cổ` | `steps=[{"op":"repeat","layer":"stitch","tile":[[1,2]],"area":[16,0,19,15],"mode":"force"}]`, `unknown=[]`, `error=''` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q15** | Lệnh (`plan`) | `thân dài thêm 3 cm` | `steps=[{"op":"insert","axis":"row","at":16,"count":20,"repeat":true}]`, `notes=['Đổi cm → hàng/kim dùng mật độ 6.7 hàng/cm, 4.7 kim/cm của preset (TẠM, chờ xưởng đo mật độ thật)']`, `unknown=[]` | Đạt | Đạt | `round(3 * 6.7) = 20`, chèn tại hàng `16`, có `notes` mật độ `TẠM` |
| **Q16** | Lệnh (`plan`) | `ngắn bớt 6 hàng và hẹp bớt 4 kim` | `steps=[{"op":"delete","axis":"row","at":10,"count":6}]`, `notes=[]`, `unknown=[]`, `error=''` | **Không** | **Không** | Fail `[(s['op'], s.get('axis'), s.get('count')) for s in steps] == [('delete', 'row', 6), ('delete', 'col', 4)]` — thực tế chỉ sinh `[('delete', 'row', 6)]`, rơi mất bước xóa `4` kim và không báo vào `unknown` → **AG-063** |
| **Q17** | Lệnh (`plan`) | `hoan doi trang va do` | `steps=[{"op":"change","layer":"color","mode":"exchange","pairs":[[1,2]]}]`, `unknown=[]`, `error=''` | Đạt | Đạt | Khớp tiêu chí Đạt |
| **Q18** | Lệnh (`plan`) | `bỏ khóa màu rồi đổi nền sang trắng` | `steps=[{"op":"mask","layer":"color","clear":true}, {"op":"change","layer":"color","mode":"change","pairs":[[0,1]],"area":[4,2,12,14]}]`, `unknown=[]`, `error=''` | Đạt | Đạt | Khớp tiêu chí Đạt (`selection=[4,2,12,14]`) |
| **Q19** | Tư vấn (`explain`) | `Báo 3 đoạn float dài hơn 6 mũi ở 12G là sao và xử lý thế nào?` | `title='3 đoạn sợi ngầm dài hơn 6 mũi'`, `fix` 3 mục (có nút `"Tự chèn mũi bắt sợi"`), `machine_note='Ngưỡng 6 mũi cho 12G là số tạm, chờ thợ máy xác nhận (P1 câu 5).'`, `provider='rules'` | Đạt | Đạt | Kiểm câu trả lời mẫu qua JSON cấu trúc |
| **Q20** | Tư vấn (`explain`) | `Có hàng dùng 5 màu vượt 4 cò sợi thì sửa cách nào?` | `title='Có hàng dùng 5 màu, vượt 4 cò sợi'`, `fix` 2 mục, `machine_note='Số cò thật của máy chờ khảo sát (P1 câu 4).'`, `provider='rules'` | Đạt | Đạt | Kiểm câu trả lời mẫu qua JSON cấu trúc |

---

## 3. Phân tích nguyên nhân các câu `Không` và lưu ý

4 câu không đạt (`Q01`, `Q03`, `Q11`, `Q16`) đều xuất phát từ **3 lỗi thực sự trong bộ luật Python** (đã ghi thành 3 mục `Bug` trạng thái `Mới` trong `docs/test-log/ISSUES.md`; phiếu này chỉ đo, chưa sửa code):

1. **`AG-061` (ảnh hưởng 3 câu `Q01`, `Q03`, `Q11`) — `PALETTE_WORDS` (`"navy"`) chiếm trước `"xanh navy"` và hút màu Trắng `#f6f5ef` thành Kem `#efe6d2`:**
   - `backend/app/ai/rules.py:48,140-145` dò `PALETTE_WORDS` trước `COLOR_WORDS`. Khi gặp `"navy"`, hàm đặt `out.palette_id = "navy"` và đánh dấu vùng ký tự `"navy"` vào `t.used`, khiến vòng lặp màu lẻ (`:165-171`) bỏ sót `"xanh navy"`.
   - Sau đó nhánh `if out.palette_id:` (`:177-184`) hút màu còn lại (`"trắng"`, `#f6f5ef`) về màu gần nhất trong `PALETTES["navy"]` (`:22`: `["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f"]`), tức **`#efe6d2` (Kem)** — đồng thời đẩy `#efe6d2` lên `colors[0]` ở cả `Q01` (vốn yêu cầu `"nền xanh navy"`) lẫn `Q11` (vốn yêu cầu `"nền trắng"`).
2. **`AG-062` (ảnh hưởng `Q03`) — Cơ chế kiểm dấu nhị phân `_Text.accented` bỏ sót cụm gõ không dấu trong câu gõ lẫn:**
   - `backend/app/ai/rules.py:95-100` bật `self.accented = True` ngay khi cả câu có ít nhất một dấu tiếng Việt, rồi ép mọi từ khóa phải khớp bản có dấu. Vì `Q03` gõ `"bo co 12g sọc ngang..."` (lẫn không dấu và có dấu), từ khóa `"bo cổ"` không khớp `"bo co"` → `piece = None`.
3. **`AG-063` (ảnh hưởng `Q16`) — `commands_plan.plan_rules` bỏ sót vế chỉnh kích thước thứ hai sau `"và"`:**
   - `backend/app/ai/commands_plan.py:130` không tách cụm theo `"và"`, còn regex chỉnh kích thước ở `:205` dùng `re.search` một lần trên mỗi cụm. Với `"ngắn bớt 6 hàng và hẹp bớt 4 kim"`, chỉ có `"ngắn bớt 6 hàng"` được chuyển thành lệnh `delete row`, còn `"hẹp bớt 4 kim"` bị nuốt hoàn toàn không tạo bước `delete col` và không báo vào `unknown`.

### Ghi chú đối chiếu bộ câu (`docs/test-log/g1-eval-cau-hoi.md`)
- Cả 4 câu `Không` đều do hạn chế có thật của code bộ luật chứ không phải lỗi chính tả hay sai kỳ vọng trong `docs/test-log/g1-eval-cau-hoi.md`. Không phát hiện sai sót nào cần sửa ở `g1-eval-cau-hoi.md` (giữ nguyên file theo đúng yêu cầu phiếu).
- Chỉ cần xử lý dứt điểm `AG-061` (sửa `Q01`, `Q11`, một nửa `Q03` → tăng ít nhất `+2` điểm lên `18/20`), hoặc kết hợp `AG-061..AG-063` (`20/20`), bộ luật offline sẽ vượt ngưỡng `≥ 17/20` của cổng G1.
