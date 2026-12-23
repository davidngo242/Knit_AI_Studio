# STATE: điểm vào cho phiên mới

Cập nhật: 23/12/2026 (giờ VN): David duyệt hồ sơ bài dệt và bộ luật kiểm chung (spec A5, chưa code). Trước đó 22/12: khớp code với prototype 22/12 (Thư viện, máy mặc định, chữ, Tạo mẫu mới; PR #260) và Studio xuất `.DAT` đủ lớp màu và lớp mũi (AG-098, UI-010), thêm màn Áo 3D. Phiên nào xong việc thì sửa file này (dưới 60 dòng, chỉ hiện trạng; lịch sử ở spec B4/P4 và git log).

Luật file khách (17/12): `customer/` (pm.zip, G0.x) được commit (repo private; đổi sang public phải gỡ trước); chỉ `customer/_out/` gitignore; Antigravity chỉ đọc; David tự `git add` file khách, Claude không tự thêm, không gửi lên dịch vụ AI online.

## Việc đã xong gần đây (chi tiết ở spec B4)

| Mã | Việc | Hiện trạng |
|---|---|---|
| AO-3D | Màn Áo 3D: mặc thử áo cổ tròn trên ma nơ canh, dùng chung dữ liệu với Studio (David 22/12) | `lib/garment/`, `GarmentView.tsx`; ma nơ canh nam, nữ S–XL; đọc hoa văn từ ảnh. Lưu và mở ở Thư viện (nhãn Vẽ 3D / Vẽ kỹ thuật), dùng kho họa tiết, tự chèn mũi bắt sợi, kiểm cả áo, xuất cả áo kèm bo cổ (`POST /api/export/garment`). Chi tiết: `docs/ky-thuat/17-ao-3d.md`. Còn: rải kín hoa văn, cò sợi thống nhất cả áo, ảnh áo thật, mật độ và độ co giãn đo từ vải, mở `.DAT` trong KnitPaint |
| XUAT-DAT | Studio xuất `.DAT` đủ lớp màu và lớp mũi (22/12) | `engine/dat_layers.py`: mỗi màu một hàng vẽ, R3 = cò; phiếu đếm từ file đọc lại (`docs/ky-thuat/03-dinh-dang-file.md` mục 2.7). Còn: mở và Auto Process trong KnitPaint; mặt sau và Option Line khác R3 do thợ đặt; `autoTuck` luôn dùng mã 11 kể cả kim nền mã 2 (AG-023) |
| NHAP | Tự lưu nháp Tạo mẫu mới và Studio (22/12) | IndexedDB trên trình duyệt: `lib/knit/drafts.ts`, `components/useDrafts.ts`. Không thay nút Lưu; không giữ lịch sử hoàn tác; hai tab cùng mở thì tab ghi sau thắng |
| P1–P6 | Tuần 2: ghi và đọc `.DAT`, font 12G, ghi chữ bo cổ, kiểm trước khi lên máy, bộ file buổi xưởng | Đã merge (PR #169, #172, #173, #195, #199, `engine/workshop_pack.py`). Còn: chạy trên `.DAT` bo cổ cũ đã dệt đạt, mở trong KnitPaint, dệt |
| SOI-DAT | Soi lỗi lõi `.DAT`, ghi chữ, kiểm, bộ file buổi xưởng | 22/12: lõi đọc/ghi không ra lỗi; sửa các chỗ kiểm bỏ sót và bộ file buổi xưởng (`docs/ky-thuat/03-dinh-dang-file.md` mục 2.5). Còn chờ KnitPaint: nghĩa R2 = 102, mã 80/90 giữa quãng sợi |
| SOAT-G1 | Soát app so với backend cho G1 | Xong 18/12 (`docs/ui-ux/soat-app-vs-backend.md`); UI-009 xong 22/12 (API kiểm `.DAT` và khóa tải, lưu khi có lỗi đỏ; chưa thử trên trình duyệt); UI-010 xong 22/12; UI-011..013 còn Nháp |
| TU-DO | Bước Mô tả hoa văn hiểu câu gõ tự do; kho họa tiết `motif_blocks` | Đã merge PR #229 (20/12). `app/ai/freeform.py`, `app/library/motifs.py`, API `/api/motifs`, CLI `python -m engine.motif_blocks`, `python -m app.library.motifs`. Kho cần `.DAT` có hoa văn hình từ xưởng (pm.zip chỉ ra 5 khối màu); hoa văn nổi mã 1/2 chưa cắt; chưa đo với Ollama/Gemini thật |
| RAG-KT | Kho tri thức kỹ thuật, tìm BM25 + vector + RRF + rerank | Đã merge PR #227 (20/12): `app/knowledge/`, `GET /api/knowledge/search`; Hit@5 0,97 (bản dự phòng). Còn: tải model ONNX trên máy xưởng (`scripts/rag/fetch_models.py`) rồi đo lại |
| DASH-BRAIN | Tab “Bộ não AI” trên Dash Knit: phòng thử Bộ não (David 20/12: mọi thứ Bộ não dựng thử ở đây trước khi code engine) | 22/12 làm gọn: một ô thử (tạo hoa văn, hỏi kỹ thuật), việc cần David, bảng khả năng; bỏ phần trùng app (duyệt, thêm kho, tải ảnh). Nguồn `scripts/dash/page/`, mô tả ở `scripts/dash/README.md`. Luật thử chờ đưa vào backend: “con rùa đỏ” thì đỏ là màu hình |
| UI-014 | Tạo mẫu mới 4 bước, chọn áo trước | Đã merge PR #230 (20/12); TEST-003 thử tay xong, PR #236 sửa AG-091..094 (21/12); AG-095 sửa ở PR #237 |
| AG-095..097, AG-017 | Rà issue 21–22/12: bố cục English `1366×768` (PR #237); nhóm mã `control` 99, 231, 232, 243 (PR #240); rail vừa `1366×768`, thanh trên/dưới màn `390 px` (PR #259, 22/12) | AG-095..097 đã sửa; TEST-006 (22/12) đo lại AG-096/097/098 trên trình duyệt: đạt. Còn mở AG-104 (chữ màn Xuất xưởng); AG-015, 017–021, 023: đều chờ G0/xưởng |
| UI-KHOP | Khớp local với prototype (21/12) | Đã merge PR #238: rail chia 4 nhóm, dòng máy thêm khổ 48 inch, nút “Dáng & nhảy size” (22/12 David bỏ màn này: gỡ khỏi rail, route, link; `ShapingView.tsx`, `shapePlan`, `shapeDensity` còn, chờ David duyệt xóa; còn thiếu bảng lịch tăng giảm AG-105 và nhảy size mẫu vẽ AG-106; mật độ từ miếng thử đã giặt chuyển sang Cài đặt › Thư mục và máy, chưa tự ghi vào preset), 3 thẻ nguồn ảnh; Studio đã khớp. Prototype thêm Bộ não tự vẽ + kho họa tiết. Rail: thẻ máy ghi đủ Weihuan WSG122SV · Jinhao GD-H122S + nạp qua KnitPaint, nút ngôn ngữ liền khối, thanh dưới màn hẹp 5 cột (PR 21/12 sau #238). App local còn rail phẳng là bản build cũ: chạy `scripts\start.ps1 -Rebuild` trên PC. 22/12 (Đánh giá tổng thể, David chốt): Thư viện nút chính "Sửa từ mẫu đã dệt đạt", nguồn mặc định Đã dệt đạt (`?kind=ok`, cột chỉ mục `verified`); máy mặc định KnitPaint → `.000` (Weihuan, Jinhao); chữ "sợi dài mặt sau", "Xóa chấm lẻ"; Tạo mẫu mới bước 1 "Hôm nay làm gì?", bảng số đo thu gọn; bút nối nét, một nét một bước hoàn tác; tô loang báo khi chạm giới hạn (`lib/knit/paint.ts`). |
| LIB-DAT | `.DAT` có sẵn vào Thư viện mẫu (David 21/12) | PR #243 (22/12): mẫu `kind = "dat"` (`app/library/dat_items.py`, `POST /api/projects/import-dat`, `GET /api/projects/{id}/dat`, `POST /api/projects/{id}/dat/versions`, `?kind=app|dat|all`); `source.DAT` không ghi đè, bản sửa vào `versions/`. Thư viện: tab Mẫu / Kho họa tiết, chọn nguồn, Nạp .DAT có sẵn, ghi chữ bỏ khỏi Xuất xưởng. 22/12: đổi khổ theo nguyên chu kỳ và nhảy size (`engine/dat_resize.py`, `/dat/repeat`, `/dat/resize`, `/dat/grade`; mảnh có dáng bị từ chối); trang Sửa .DAT có sẵn gộp vào Studio 5 bước (`#studio/dat/<id>`: bước 1 chữ, cắt họa tiết; bước 2 khổ, nhảy size). Bước 3 Cách dệt: đọc từng vùng, sửa từng mũi, đổi cả vùng (`engine/dat_stitch.py`, `GET/POST /dat/stitches`, `DatStitchPanel.tsx`): mặc định chỉ mã 1/2; 3, 51, 52 phải bật; hàng khởi đầu, kết thúc, chỗ nối hai tấm bị khóa; có lỗi đỏ thì không lưu; ô ngoài chỗ sửa giữ nguyên (`docs/ky-thuat/03` mục 2.5). Còn: đổi màu theo cò (chưa chốt màu sợi lưu ở đâu); mở bản sửa mũi trong KnitPaint, Auto Process, dệt thử |
| CAI-DAT | Cài đặt 3 mục, hướng dẫn lần đầu, Sáng/Tối, ⓘ, nút sửa trong Kiểm tra, bảng size xưởng (22/12) | `SizeTableView`, `PlacesView`, `Coach`, `InfoTip`, `lib/theme.ts`; API `/api/settings/sizes` (`app/library/sizes.py`), chọn ở Studio .DAT › Nhảy size. Còn: xưởng nhập số thật; Tính dáng & nhảy size (số đo) chưa dùng bảng; chữ "float" ở khung Tự vẽ và cảnh báo kiểm `.DAT` chưa đổi |
| STUDIO-5B | Studio theo 5 bước (bản vẽ 21/12) | 22/12: thanh 5 bước Họa tiết → Bố trí → Cách dệt → Kiểm tra → Xuất xưởng, nút Tiếp mở bước sau, mỗi bước chỉ hiện bảng và công cụ của nó (`StudioView.tsx`, `SSTEPS`). Tab Cách dệt từng vùng đã có ở Studio `.DAT` (LIB-DAT). PR #263 (nhận diện và bố trí từng họa tiết, `lib/knit/layout.ts`), #266 (5 bước), #264 và #265 (`.DAT`) thử ở TEST-007 (PR #268), AG-099..102 đã sửa, còn AG-103. File `.DAT` đổi khổ chưa mở trong KnitPaint, chưa dệt |
| TU-VE | Bộ não tự vẽ họa tiết kho chưa có (David giao 20/12) | Đã merge PR #233; PR #235 khóa xuất `.DAT` với kết quả chưa duyệt (tab Bộ não, Dash Knit). `engine/motif_draw.py` (tự sửa: mũi đỡ sợi, màu mỗi hàng, khổ), `engine/pictograms.py` (33 hình dựng sẵn), `app/ai/draw.py`, API `/api/motifs/draw`, `/api/motifs/draw/save`, khung `MotifDraw.tsx`; thử trên Dash Knit: `scripts/dash/page/brain-draw.js`. Đặc tả SPEC-BONAO-01 mục 2.9. 22/12: David duyệt cách vẽ mới, đã vào engine: `engine/motif_shapes.py` (hình bằng khối, đúng tỉ lệ vải, rải đều mũi đỡ), 33 hình; `brain-draw.js` ra cùng lưới. David duyệt nạp kho biểu tượng mở: 289 hình (113 hình rõ cả ở 7G), 0 token, đang thử trên tab Bộ não AI (`brain_icons.json`, `gen_brain_icons.py`), backend chưa có. Còn: David chấm hình rồi đưa vào engine; đo hình model vẽ thật; dệt thử một khối tự vẽ |
| MANH-DAT | Nhận diện thân, tay, cổ, nẹp trong `.DAT`, ảnh tổng đánh số | `engine/piece_kinds.py` (22/12), chạy trên 12 `.DAT` của pm.zip; chi tiết `docs/ky-thuat/03-dinh-dang-file.md` mục 2.3a. Còn: David chấm nhãn, rồi mới nối vào màn Ghi chữ và `/api/dat/inspect` |
| TACH-MANH | Mỗi mảnh một file `.DAT` | `engine/dat_split.py`, API `/api/dat/split`, nút ở Thư viện › Sửa .DAT có sẵn (22/12); ghi chữ và `workshop_pack` cũng chỉ ra một mảnh; gói BMP từ chối lưới có nhiều mảnh rời. 12 `.DAT` cũ ra 108 file, không mất ô. Còn: mở và Auto Process trong KnitPaint. Chi tiết `docs/ky-thuat/03-dinh-dang-file.md` mục 2.5 |
| MANH-HV | Mảnh tự tính, hoa văn dễ chỉnh (David 22/12) | Số đo → hình thân, tay, cổ, bo thẳng vào Studio (`POST /api/shaping/pieces`, `pieceShape.ts`); 12G gập từng nấc theo 12 `.DAT` đã dệt đạt (`docs/ky-thuat/03` mục 2.3b); sửa lỗi tay hẹp một nửa. Hoa văn là vật thể (`motif.ts`): kéo dời, phóng thu, lặp, đổi màu, đổi size giữ chỗ. Còn: dệt thật cuối tuần xác minh; chưa có số thật 7G; mật độ và bảng size vẫn tạm. 22/12 khớp prototype nốt: Kho họa tiết lọc theo nguồn; Nhảy size có "Tùy chỉnh size" (nhập kim từng size, đúng nguyên chu kỳ, ra qua `/dat/resize`; mặc định vẫn là gợi ý); Kết nối AI chia 2 tab Đang dùng / Danh sách module (lọc Chữ, Hình). Prototype còn khác app: bảng module dạng bảng, "Mảnh AI nhận ra" khi nạp .DAT (chờ David chấm nhãn `piece_kinds`) |

Test gần nhất: `pytest -q` 1095 pass, 2 skip, 1 xfail (22/12); G1-EVAL 20/20 hai vòng; bộ câu gõ tự do 20/20 + 4/4 (`docs/test-log/tu-do-eval.md`); frontend lint, 164 test, build pass (22/12).

## Việc tiếp theo

1. Buổi xưởng 26–27/12: 12 `.DAT` cũ đều đã dệt đạt (David 22/12). Bộ file bo cổ dựng từ `MAU 3` mảnh 15, chữ `KIM 12G`; mở trong KnitPaint, Auto Process, đủ 7 điều kiện "Sẵn sàng dệt" rồi dệt và họp duyệt G0.
   Dệt thêm miếng đo mật độ 12G (134 kim × 269 hàng, dựng từ tay `MAU 10`; `docs/g0/mieng-do-mat-do-12g.md`), rồi thay mật độ tạm 47 × 67 của preset `12G` bằng số đo sau giặt. David 22/12: thường 8 kim/cm (12G), 4 kim/cm (7G), lệch xa preset (`docs/ky-thuat/01` mục 3).
   Mở thử một `.DAT` do Studio xuất trong KnitPaint, chạy Auto Process.
   Mở một bản sửa mũi (bước 3 Cách dệt) trong KnitPaint: xem link giữa mã 1 và 2, Auto Process, rồi dệt một mảnh có vài mũi 1/2 đã đổi. File của hai việc này có sẵn (23/12, chưa mở KnitPaint) trong Drive "mẫu thử nhịp 3": `3-SUA-MUI-12G.DAT`, `4-XUAT-STUDIO-12G.DAT` (không có hàng gầy, không dệt).
2. David: gom `.DAT` cũ có hoa văn hình (tuần lộc, cây thông, chữ Noel...), nạp ở Thư viện › Kho họa tiết › Cắt họa tiết từ .DAT cũ (hoặc `python -m app.library.motifs import-dat THƯ_MỤC --gauge 12G`), đặt tên từng khối.
3. Máy xưởng: tải model ONNX (`scripts/rag/fetch_models.py`) để bật tìm theo nghĩa cho cả kho tri thức và kho họa tiết.
4. Hồ sơ bài dệt và bộ luật kiểm (David duyệt 23/12), làm đúng thứ tự, mỗi bước một luồng: bước 0 ghim mật độ và ngưỡng vào mẫu đã lưu (merge trước 26/12); bước 1 một bộ luật ba mức; bước 2 hồ sơ `program.json` và bảng sợi, gồm một dự án đủ 5 mảnh áo; bước 3 Studio và Áo 3D lưu, xuất theo hồ sơ (bước 1–3 trước 10/01). Chưa merge bước 0 thì KHÔNG đổi mật độ trong `presets/machines.json`: áo đã lưu ở màn Áo 3D sẽ đổi lưới. Không thêm tính năng Áo 3D tới khi xong bước 3. Thiết kế, chỗ sửa trong code: https://claude.ai/artifact/BSqgqEcjGAh4oPCW8GAsXq (mục 6, 8).
   Kế hoạch tới G1 còn lại (David duyệt 22/12): tuần 28/12 UI-013, chỉnh ngưỡng; tuần 04/01 màn cho nhân viên mẫu, UI-011. UI-012: phần kiểm lỗi vào bước 1, phần dựng lưới sau G1. Danh sách và tiêu chí: https://claude.ai/artifact/6a8GCwgxmTFHnxuYDnMrwS
5. Chờ David duyệt: bản nháp bộ luật chung tầng tài khoản `docs/bo-luat-chung/` (16/12).
6. Mọi tính năng Bộ não làm thử trước trên tab Bộ não AI của Dash Knit (David 20/12).

## Quyết định gần nhất (đủ ở spec A5)

- 23/12 12:20 (David): duyệt 7 mục hồ sơ bài dệt và bộ luật kiểm: bản gốc là bản dệt; một bảng sợi cả áo (cò 5, 4, 3, 2; để dành 7, 8, 9); sợi dài là mức Vàng, ký nhận được; mẫu cũ chỉ ghi khuôn mới khi bấm Lưu.
- 22/12 (David): chỉnh chỉ dẫn theo Opus 5.6: test phần vừa sửa một lần, cả bộ một lần lúc cuối; lõi engine, ghi `.DAT`, bộ kiểm lỗi vẫn kiểm kỹ (`CLAUDE.md`).
- 22/12 17:02 (David): Dash Knit là trang mở hằng ngày duy nhất. Tiến độ trên đó lấy từ spec B1–B4, P3: xong việc thì sửa các mục này cùng PR; `phases`, `tasks` trong `pm.json` và link trong `doclinks.json` sửa tay trên trang.
- 22/12 (David): G1 = 2 mẫu cũ + 1 áo cổ tròn 12G may thành phẩm; người dùng chính là nhân viên làm mẫu; xưởng chỉ cuối tuần, phần mềm không chờ; prototype cập nhật gộp mỗi cuối tuần tới G1.
- 20/12: Bộ não làm sớm kho họa tiết + RAG + câu gõ tự do; model ngôn ngữ chỉ chọn mã khối trong kho; fine-tune vẫn sau G2 (SPEC-BONAO-01 mục 2.8).
- 17/12 (David): miếng dệt thử dùng chữ KHÔNG dấu, in hoa, vị trí ngẫu nhiên.
- 16/12: chữ trên `.DAT` có sẵn mặc định chỉ dùng cặp mã 1/2; mã 3, 51, 52 phải bật cho phép. Mã 100–199 trong vùng kim luôn là lỗi đỏ (P5). Mã 2xx là màu đăng ký package.
- 15/12: phần mềm chuẩn trước, dệt thật sau. Ra máy qua KnitPaint Auto Process (`.DAT` → `.000`); không tự ghi `.000`.
- 17/12: mọi phiếu Antigravity có bước cuối cập nhật Dash Knit; sau mỗi merge vào `main` nhờ luồng Dash Knit cập nhật.

## Việc dở trên laptop (16/12)

- Tác vụ `KnitAI-Antigravity` (`run-hidden.vbs`): dry-run `run-agy-task.ps1 -DryRun` trả exit 1, chưa rõ lỗi.
- Tác vụ `KnitAI Git Sync` còn nhấp nháy cửa sổ; đổi sang `wscript.exe //B //Nologo "C:\Users\ADMIN\.knit-sync\run-hidden.vbs" "C:\Users\ADMIN\.knit-sync\sync.ps1"` cần quyền admin.

## Đọc gì khi cần

| Cần | File |
|---|---|
| Quy tắc, quy ước repo, chọn model | `CLAUDE.md`; thủ tục theo việc ở `docs/agent/` |
| Thiết kế, quyết định, tiến độ | `docs/spec-knit-ai-design.html` (A5, B1–B4, P4); đọc một mục: `python scripts/spec_section.py a5` |
| Bộ não AI | `docs/bo-nao/dac-ta-engine-boi-canh-va-fine-tune.html`, `docs/bo-nao/kho-tri-thuc-ky-thuat.md` |
| Tìm code, đọc code cùng tài liệu | `graphify def/callers/outline` (`.claude/CLAUDE.md`); đọc trong Obsidian: `docs/obsidian.md` (mục lục code ↔ tài liệu, `scripts/graphify/obsidian_refresh.sh`) |
| Issue, phiếu Antigravity | `docs/test-log/ISSUES.md` (còn mở), `docs/test-log/ISSUES-da-dong.md` (đã đóng, tách 22/12), `docs/tasks/agent/README.md` |
| Tri thức kỹ thuật (bản đọc) | Trang Claude https://claude.ai/artifact/LtFeQDGpUvvMacxuMxH53u, dựng từ `docs/ky-thuat/*.md` (nguồn, Bộ não đọc); HTML không còn commit (David 22/12); dựng bằng `scripts/docs/build_ky_thuat_html.py`. Script chấm điểm ở `scripts/eval/` |
| Kỹ thuật `.DAT`, máy xưởng | `docs/ky-thuat/`, `docs/g0/`, `docs/thong-so-may/`, `presets/machines.json` |
| Đồng bộ Dash Knit | `scripts/dash/README.md` |
