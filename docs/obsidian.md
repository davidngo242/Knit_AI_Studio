# Obsidian: đọc code và tài liệu cùng một chỗ

Nguyên tắc: **Graphify để tìm, Obsidian để đọc.** Claude tra bản đồ bằng `graphify def/callers/outline` (`docs/graphify.md`); người đọc mở Obsidian để lần theo link giữa code và tài liệu. Không có bản sao nào: mọi link trỏ thẳng vào file gốc trong repo.

## Dựng vault (mỗi máy một lệnh)

**Cách chính:** `bash scripts/setup_obsidian.sh`. Chạy lại bao nhiêu lần cũng an toàn, không dùng AI, không xóa file. Script làm: thêm `.obsidian/` vào `.git/info/exclude`; trộn `userIgnoreFilters` vào `.obsidian/app.json` (giữ khóa khác); chạy `obsidian_refresh.sh`; thêm một dòng "Graphify để tìm, Obsidian để đọc" vào `~/.claude/CLAUDE.md` nếu chưa có; cài Obsidian bằng winget nếu máy có, không thì in link. Xong, trong Obsidian chọn Open folder as vault → thư mục repo.

Các bước tay bên dưới là giải thích cho từng việc script làm.

1. Cài Obsidian (https://obsidian.md).
2. Open folder as vault → chọn **chính thư mục repo**. Không tạo vault thứ hai, không chép tài liệu đi nơi khác. `.obsidian/` đã nằm trong `.git/info/exclude` của máy (không commit): chạy `echo ".obsidian/" >> .git/info/exclude` nếu máy khác chưa có.
3. Dựng bản đồ code: `bash scripts/graphify/obsidian_refresh.sh` (không gọi AI, vài chục giây). Ra `graphify-out/obsidian/` (khoảng 4.500 ghi chú), đã gitignore.
4. Ẩn bản đồ khỏi tìm kiếm và Graph View, để các trang tài liệu không bị chìm: đóng Obsidian, mở `.obsidian/app.json` (nếu chưa có thì tạo), đặt
   ```json
   { "userIgnoreFilters": ["graphify-out/", "node_modules/", "frontend/.next/", "customer/"] }
   ```
   Mở lại Obsidian. Muốn xem bản đồ thì xóa dòng `graphify-out/` hoặc mở `graphify-out/obsidian/graph.canvas` bằng cách tạm bỏ lọc.

Sau khi `git pull` code mới: chạy lại `bash scripts/graphify/obsidian_refresh.sh`. Chạy lại **ghi đè** các ghi chú do Graphify sinh (mọi sửa tay trong đó mất), **không xóa** file lạ; ghi chú của hàm đã xóa khỏi code vẫn nằm lại. Ghi chú tay của bạn đừng để trong `graphify-out/obsidian/`.

## Đọc trên điện thoại

Obsidian có bản Android và iOS; `setup_obsidian.sh` không chạy trên điện thoại.

- Chỉ đưa thư mục `docs/` sang điện thoại làm vault riêng, chỉ để đọc. Không đưa cả repo: bản đồ code 4.500 ghi chú làm máy chậm, và `customer/` chứa file khách (luật file khách ở `docs/STATE.md`).
- Đồng bộ bằng plugin Obsidian Git hoặc Syncthing. Cấu hình tay một lần trên điện thoại; `.obsidian/` không đi theo git.
- Link trong mục lục trỏ ra ngoài `docs/` (tới `backend/`, `frontend/`) sẽ không mở được trên điện thoại. Các link tới tài liệu trong `docs/` vẫn dùng bình thường.

## 5 quy tắc dùng chung Graphify và Obsidian

1. **Tra bằng Graphify trước, đọc bằng Obsidian sau.** Claude: `graphify def/callers/outline` rồi mới grep. Người: mở trang này, bấm link tới file gốc. Không bảo Claude đọc `graphify-out/obsidian/` (4.500 ghi chú sinh tự động, chỉ tốn token).
2. **Mỗi thứ một nguồn sự thật.** Code và tài liệu nằm trong repo. `graphify-out/` dựng lại được, không commit, không sửa tay; ghi chú tay để ngoài thư mục đó.
3. **Cập nhật sau khi lấy code mới.** `git pull` xong chạy `bash scripts/graphify/obsidian_refresh.sh`. Chỉ đọc trang này mà không dùng Graph View thì bỏ qua được.
4. **Đổi phần lõi thì sửa mục lục cùng PR.** Kiểm link gãy: `python scripts/docs/check_obsidian_links.py` (thoát mã 1 nếu có link gãy).
5. **Hai máy làm giống nhau.** Vault là chính repo, `.obsidian/` nằm trong `.git/info/exclude`, `userIgnoreFilters` ẩn `graphify-out/` (mục "Dựng vault" ở trên).

## Mục lục: phần lõi của code ↔ tài liệu

Tên hàm lấy từ bản đồ Graphify (22/12/2026); số dòng đổi theo thời gian, tra lại bằng `graphify def TÊN`.

| Phần | Code (file gốc) | Hàm chính | Tài liệu |
|---|---|---|---|
| Tính mảnh từ số đo | [shaping.py](../backend/engine/shaping.py), [api/shaping.py](../backend/app/api/shaping.py), [pieceShape.ts](../frontend/src/lib/knit/pieceShape.ts) | `plan_garment`, `plan_body`, `plan_sleeve`, `grade` | [10-shaping-knitpaint](ky-thuat/10-shaping-knitpaint.md), [03 mục 2.3b](ky-thuat/03-dinh-dang-file.md) |
| Đọc và ghi `.DAT` | [dat_io.py](../backend/engine/dat_io.py) | `read_dat`, `write_dat`, `write_checked`, `write_into` | [03-dinh-dang-file](ky-thuat/03-dinh-dang-file.md) mục 2 |
| Ghi lớp màu và lớp mũi | [dat_layers.py](../backend/engine/dat_layers.py) | `develop`, `read_layers`, `write_piece` | [03 mục 2.7](ky-thuat/03-dinh-dang-file.md) |
| Bộ kiểm lỗi `.DAT` | [dat_check.py](../backend/engine/dat_check.py), [rules.py](../backend/engine/rules.py), [passes.py](../backend/engine/passes.py), [float_check.py](../backend/engine/float_check.py), [datCheck.ts](../frontend/src/lib/knit/datCheck.ts) | `check_dat`, `check_bytes`, `load_limits`, `measure`, `find_floats` | [03 mục 2.8](ky-thuat/03-dinh-dang-file.md), [03 mục 2.5](ky-thuat/03-dinh-dang-file.md), [bảng mã](ky-thuat/02-bang-ma-va-option-line.md) |
| Hồ sơ bài dệt, bảng sợi | [program.py](../backend/engine/program.py), [library/programs.py](../backend/app/library/programs.py), [api/programs.py](../backend/app/api/programs.py), [program.ts](../frontend/src/lib/knit/program.ts) | `merge`, `problems`, `assign_carriers`, `layers_of` | [03 mục 2.9](ky-thuat/03-dinh-dang-file.md) |
| Ghi chữ lên `.DAT` | [dat_text.py](../backend/engine/dat_text.py), [pixel_font.py](../backend/engine/pixel_font.py) | `write_text`, `find_pieces` | [ghi-dat-thu-lan-3](g0/ghi-dat-thu-lan-3.md) |
| Nhận diện và tách mảnh | [piece_kinds.py](../backend/engine/piece_kinds.py), [dat_split.py](../backend/engine/dat_split.py) | `classify`, `plan_split`, `split_files` | [03 mục 2.3a](ky-thuat/03-dinh-dang-file.md) |
| Đổi khổ, nhảy size, sửa mũi | [dat_resize.py](../backend/engine/dat_resize.py), [dat_stitch.py](../backend/engine/dat_stitch.py), [datStitch.ts](../frontend/src/lib/knit/datStitch.ts) | `resize_width`, `grade_plan`, `edit_stitches`, `edit_piece` | [03 mục 2.5](ky-thuat/03-dinh-dang-file.md) |
| Bộ file buổi xưởng, phiếu | [workshop_pack.py](../backend/engine/workshop_pack.py), [tech_sheet.py](../backend/engine/tech_sheet.py), [export_pack.py](../backend/engine/export_pack.py) | `build`, `process_file`, `build_package_sheet` | [kế hoạch tuần 2](g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md), [thông số máy](thong-so-may/README.md) |
| Xuất BMP | [bmp_export.py](../backend/engine/bmp_export.py) | `encode_bmp`, `export_bmp`, `read_bmp_info` | [03 mục 5](ky-thuat/03-dinh-dang-file.md), [kết quả thử nạp BMP](g0/ket-qua-thu-nap-bmp-2026-12-09.md) |
| Bộ não tự vẽ họa tiết | [draw.py](../backend/app/ai/draw.py), [motif_draw.py](../backend/engine/motif_draw.py), [motif_shapes.py](../backend/engine/motif_shapes.py), [pictograms.py](../backend/engine/pictograms.py) | `draw`, `save`, `rasterize`, `match_pictogram` | [đặc tả Bộ não](bo-nao/dac-ta-engine-boi-canh-va-fine-tune.html) (SPEC-BONAO-01 mục 2.9) |
| Kho họa tiết, câu gõ tự do | [motif_blocks.py](../backend/engine/motif_blocks.py), [library/motifs.py](../backend/app/library/motifs.py), [freeform.py](../backend/app/ai/freeform.py) | `extract_from_dat`, `search`, `enrich` | [đặc tả Bộ não](bo-nao/dac-ta-engine-boi-canh-va-fine-tune.html) mục 2.8 |
| Kho tri thức kỹ thuật, tìm kiếm | [knowledge/service.py](../backend/app/knowledge/service.py), [search/hybrid.py](../backend/app/search/hybrid.py) | `KnowledgeBase`, `HybridIndex`, `context_for_llm` | [kho-tri-thuc-ky-thuat](bo-nao/kho-tri-thuc-ky-thuat.md) |

Điểm vào chung: [STATE.md](STATE.md) (hiện trạng, việc tiếp theo), [spec](spec-knit-ai-design.html) (đọc theo mục: `python scripts/spec_section.py a5`), [agent/](agent/pr-va-antigravity.md) (quy trình).
