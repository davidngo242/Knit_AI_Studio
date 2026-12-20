# STATE: điểm vào cho phiên mới

Cập nhật: 20/12/2026 (giờ VN), sau kho họa tiết + câu gõ tự do (PR #229), kho tri thức kỹ thuật (PR #227) và Tạo mẫu mới 4 bước (UI-014, PR #230). Luật mới 17/12: `customer/` (pm.zip, G0.x) được commit lên git (David cho phép; đã đẩy lên 17/12 khi repo còn public, David sẽ chuyển private sau); chỉ `customer/_out/` gitignore; Antigravity chỉ đọc; David tự `git add` file khách, Claude không tự thêm. Phiên nào xong việc thì sửa file này (ngắn, chỉ hiện trạng; lịch sử để ở spec P4/B4 và git log).

## Đang làm: tuần 2 (15–18/12), phần mềm trước, 19–20/12 xuống xưởng

Kế hoạch đầy đủ, tiêu chí xong, thứ tự cắt: `docs/g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md`. Khóa bản T6 18/12 17:00.

| Mã | Việc | Hiện trạng |
|---|---|---|
| P1 | Bộ ghi `.DAT` (ghi mới, ghi vào file có sẵn, `dat_diff`) | Đã merge PR #169 (`backend/engine/dat_io.py`). Còn thử trên `.DAT` bo cổ cũ (lấy ở xưởng 19–20/12) |
| P2 | Đọc `.DAT`, `python -m engine.dat2png` | Đã merge PR #172; đọc 22/22 `.DAT` G0. Còn chạy trên kho cũ |
| P3 | Font pixel 12G có dấu (`backend/engine/pixel_font.py`) | Đã merge PR #173; 93 chữ hoa có dấu |
| P4 | API ghi chữ vào `.DAT` bo cổ cũ + báo cáo so ô | Xong, PR #195 (`backend/engine/dat_text.py`, `POST /api/dat/inspect`, `POST /api/dat/text`, CLI `python -m engine.dat_text`). Thử trên 12 `.DAT` 12G của `pm.zip` (107 mảnh): 56 mảnh ghi được bằng cặp mã 1/2 (đa số trên nền gân), 15 mảnh nền mã 3 phải bật cho phép, 36 mảnh bị từ chối (không đủ chỗ trơn hoặc nền ống 51/52); 127 lần ghi, bộ giải mã độc lập xác nhận 0 ô đổi ngoài vùng chữ. 17/12: sửa AG-069..074 (NFC trước khi kiểm độ dài, `detail` tiếng Việt, mã chữ chỉ xét bàn kim, cắt khoảng trắng đầu/cuối, lỗi lề `panel`). Còn: mở file kết quả trong KnitPaint, thử trên `.DAT` bo cổ cũ (19–20/12), dệt |
| P5 | Kiểm trước khi lên máy trên `.DAT` | Xong, PR #199 (`backend/engine/dat_check.py`, CLI `python -m engine.dat_check FILE --source GỐC`). Đo 16/12 trên 12 `.DAT` 12G của `pm.zip` (107 mảnh): 0 lỗi đỏ, 13 cảnh báo vàng (11 quãng sợi bỏ qua 7–13 kim ở giữa mảnh, 2 K11 ở MAU 11, dài nhất 47 kim). 15 `.DAT` G0 tìm lại được: 13 file 0 lỗi đỏ; 2 file gửi kiểu Jacquard (mã 101–104, chưa qua Dev.) báo đỏ đúng luật. Thiếu 2 gói G0.2.zip, G0.3.zip nên chưa chạy đủ 22 file. Còn: chạy trên `.DAT` bo cổ cũ (19–20/12), ngưỡng kim giường và Lmax chờ xưởng |
| P6 | Bộ file và tờ in buổi xưởng | Phần lệnh xong (`backend/engine/workshop_pack.py`, CLI `python -m engine.workshop_pack FILE_HOẶC_THƯ_MỤC "CHỮ" -o THƯ_MỤC`): mỗi file ra GỐC, KNITAI.DAT, ảnh trước/sau, báo cáo so ô (md+json), báo cáo kiểm P5 (txt+json), cộng `TONG-KET.md`; file không ghi được thì bỏ qua và ghi lý do. Chưa chạy trên `.DAT` bo cổ cũ (mẫu G0 40 hàng không đủ chỗ cho chữ). Còn: tờ in (Chat Duet), chạy bài thật 19–20/12 |
| BUG-005, FIX-AG | AG-050, AG-048 (PR #170); AG-064, AG-047, AG-057 | Xong, PR #170 và PR #181. Đã xóa `MachinePicker.tsx` (David duyệt 16/12) |
| UI-AUDIT | AG-085..090 (giao diện, English) | Xong, PR #222 (17/12): tab Ghi chữ báo mất kết nối, khóa và hỏi trước khi Đặt lại, đếm N/40, nhãn dễ hiểu; hỏi trước khi bỏ mẫu chưa lưu; khóa Hoàn tác/Làm lại khi rỗng; Studio không tràn khi mất kết nối; English: 22 chỗ lỗi qua `errorText`, lỗi và cảnh báo `/api/dat/*` dịch theo mẫu (`frontend/src/lib/i18n/dat.ts`). lint, 76 test, build pass |
| DASH-AUDIT | AG-075..084 (Dash Knit) | Xong, PR #223 (17/12): sync_dash đúng trạng thái biên, giờ UTC, overlay lấy pm.json làm nền, `/dash-sync` có db_list + `--overlay` + db_write; trang đã đăng bản sửa (đếm, lọc, bàn phím). Bỏ `decisions`/`blockers` khỏi pm.json 18/12 (David duyệt) |
| UI-008 | Màn “Ghi chữ vào bo cổ” (Antigravity) | Xong, PR #212 (17/12): tab “Ghi chữ vào bo cổ” ở Xuất xưởng, gọi `/api/dat/inspect` và `/api/dat/text`. lint, 74 test, build pass. Chưa có API P5 nên chưa khóa nút tải theo lỗi đỏ (chỉ cảnh báo khi `diff.outside` ≠ 0); chưa thử trên `.DAT` bo cổ cũ |
| TU-DO | Bước Mô tả hoa văn hiểu câu gõ tự do; kho họa tiết `motif_blocks` + RAG (David giao 20/12) | PR #229 chờ David duyệt merge. `backend/app/rag/` (lõi tìm dùng chung), `backend/app/ai/freeform.py`, `backend/app/library/motifs.py`, API `/api/motifs`, CLI `python -m engine.motif_blocks`, `python -m app.library.motifs`. G1-EVAL 20/20; bộ câu tự do 20/20 + 4/4 (`docs/test-log/tu-do-eval.md`). Đặc tả: SPEC-BONAO-01 mục 2.8. Còn: kho cần `.DAT` có hoa văn hình từ xưởng (pm.zip chỉ ra 5 khối màu); hoa văn nổi mã 1/2 chưa cắt; chưa đo với Ollama/Gemini thật |
| TU-VE | Bộ não tự vẽ họa tiết kho chưa có (David giao 20/12) | PR chờ David duyệt. `backend/engine/motif_draw.py` (tự sửa: mũi đỡ sợi, màu mỗi hàng, khổ), `backend/engine/pictograms.py` (24 hình dựng sẵn), `backend/app/ai/draw.py`, API `/api/motifs/draw`, `/api/motifs/draw/save`, khung `MotifDraw.tsx`; thử trên Dash Knit: `scripts/dash/page/brain-draw.js`. Đặc tả SPEC-BONAO-01 mục 2.9. Còn: đo hình model vẽ thật, dệt thử một khối tự vẽ |
| SOAT-G1 | Soát app so với backend và engine cho bản G1 | Xong 18/12: `docs/ui-ux/soat-app-vs-backend.md`; phiếu Nháp UI-009..013 (chưa giao). Cần cho G1: UI-009 (P5 có API, khóa nút tải), UI-010 (`.DAT` thân áo trong gói xuất, c17), UI-011 (mẫu con và chữ từ backend). Nên: UI-012 (nối engine Python, tuần 3), UI-013 (nhập `.DAT` cũ, chờ David) |
| RAG-KT | Kho tri thức kỹ thuật: tìm BM25 + vector + RRF + rerank, offline | Merge PR #227 (20/12): `backend/app/search/` (lõi tìm của kho kỹ thuật; kho họa tiết dùng `backend/app/rag/` riêng, nên gộp sau), `backend/app/knowledge/`, `GET /api/knowledge/search`. 749 đoạn, bảng không bị cắt, nhãn tin cậy 5 bậc + dẫn nguồn. Đo bản dự phòng: Hit@5 0,97, MRR 0,853 (40 câu). Còn: tải model ONNX trên máy xưởng (`scripts/rag/fetch_models.py`) rồi đo lại; nối vào câu trả lời của model. `docs/bo-nao/kho-tri-thuc-ky-thuat.md` |
| DASH-BRAIN | Tab “Bộ não AI” trên Dash Knit: phòng thử Bộ não (David 20/12: mọi thứ Bộ não dựng thử ở đây trước khi code engine) | Đã đăng 20/12, PR #228. Logic port từ `freeform.py`/`motifs.py`/`rag/` (26/26 câu khớp Python) và kho tri thức `app/knowledge/` (40/40 câu top 5 khớp). Nguồn `scripts/dash/page/`, dữ liệu xuất bằng `export_brain_data.py`. Chưa gọi API thật; tự vẽ gắn qua `brain-draw.js` (luồng khác) |
| UI-014 | Tạo mẫu mới 4 bước, chọn áo trước (David chốt 20/12) | Xong, PR #230 (merge 20/12, `b6bd93f`): áo & cỡ kim → bộ mảnh & số đo S/M/L/XL (bộ luật, số tạm) → nguồn → nạp hoa văn (`frontend/src/lib/knit/kit.ts`, `WizardView.tsx`); bỏ AC2.4; BMP 24-bit hiện lại nhưng khóa. lint, 83 test, build pass. Thử tay trên trình duyệt: giao Antigravity phiếu TEST-003 |

Test gần nhất: `pytest -q` sau gộp main (20/12, tự vẽ họa tiết), xem PR #233.

## Việc tiếp theo

1. TEST-002 xong (PR #198, 16/12): 6 lỗi AG-069..074, đã sửa ở PR #203; không lỗi nào chặn buổi xưởng.
2. P6 phần lệnh đã xong (17/12). Chạy `python -m engine.workshop_pack` trên `.DAT` bo cổ cũ khi có; Chat Duet soạn tờ in (T6 18/12).
3. David: lấy 2–3 `.DAT` bo cổ polo 12G cũ đã dệt đạt ở buổi xưởng 19–20/12 (không có hạn trước đó; David chỉ ở xưởng được cuối tuần, lúc này làm P1–P6 bằng dữ liệu hiện có), chốt lịch thợ 19–20/12, chữ miếng thử đã chốt 17/12 (không dấu, in hoa, vị trí để ngẫu nhiên).
4. Buổi xưởng 19–20/12 đủ 7 điều kiện “Sẵn sàng dệt” (kế hoạch tuần 2, mục 5), rồi họp duyệt G0.
5. David: gom `.DAT` cũ có hoa văn hình (tuần lộc, cây thông, chữ Noel...) rồi chạy `python -m app.library.motifs import-dat THƯ_MỤC --gauge 12G` hoặc nút Cắt họa tiết ở Thư viện, đặt tên từng khối. Bật model nhúng `paraphrase-multilingual` qua Ollama ở Cài đặt nếu muốn tìm theo nghĩa.
6. Tuần 3: David chọn phiếu Nháp UI-009..013 để giao (phần API Claude làm trước, màn Antigravity sau).

## Quyết định gần nhất (đủ ở spec A5)

- 16/12 (P5): mã 100–199 trong vùng kim luôn là lỗi đỏ, kể cả bản G0 gửi kiểu Jacquard (101–104 chờ Dev.); R3 là chỉ mục nên chỉ đếm số tổ hợp khác nhau, giá trị 9 chỉ báo tin.
- 16/12: chữ trên `.DAT` có sẵn mặc định chỉ dùng cặp mã 1/2 (chữ nổi cùng màu sợi); mã 3, 51, 52 phải bật cho phép; chữ khác màu sợi cần thêm cò, chưa làm.
- 17/12 (David): miếng dệt thử tuần này dùng chữ KHÔNG dấu, in hoa; dấu tiếng Việt của P3 không dùng cho miếng thử. Vị trí chữ để ngẫu nhiên (David 17/12).
- 15/12: gỡ đóng băng c18; phần mềm chuẩn trước, dệt thật sau. Ra máy qua KnitPaint Auto Process (`.DAT` → `.000`); không tự ghi `.000`; HQ-PDS, Raynen tạm bỏ.
- 12/12: c17 “Mvp xuất dat”; tuần 3 ghi chữ bo cổ thẳng vào `.DAT` có sẵn đã dệt đạt.
- 17/12: mọi phiếu Antigravity có bước cuối cập nhật Dash Knit (`docs/tasks/START.md` mục 4, mẫu phiếu trong `docs/tasks/agent/README.md`).
- 16/12: mỗi việc một phiên Claude Code mới; đồng bộ Dash Knit bằng `scripts/dash/sync_dash.py` + Haiku (`/dash-sync`, `scripts/dash/README.md`).
- 16/12: Graphify tự cài khi mở phiên; bản đồ có code, đề mục tài liệu kỹ thuật và cạnh giao diện → API → engine. Spec đọc theo mục bằng `scripts/spec_section.py` (`.claude/CLAUDE.md`, `docs/graphify.md`).
- 16/12 (tối): gọn quy tắc. `CLAUDE.md` còn lõi 3,5 KB (cũ 7,3 KB); thủ tục sửa spec, PR/Antigravity, đổi quy tắc chuyển sang `docs/agent/` (Graphify lập đề mục). Bỏ hook nhắc Graphify (khuyên `query`, ngược `.claude/CLAUDE.md`). Skill `graphify`, `ui-ux-pro-max`, `diagram-design`, `sdlc` chỉ chạy khi gõ lệnh. Đổi quy tắc: theo `docs/agent/doi-quy-tac.md`.
- 16/12: bản nháp bộ luật chung tầng tài khoản ở `docs/bo-luat-chung/` (chờ David duyệt, chưa ghi vào `~/.claude`).
- 16/12: thêm skill `/grill-me` (`.claude/skills/grill-me/SKILL.md`): Claude hỏi từng câu cho rõ yêu cầu, chờ David duyệt mới sửa. Chỉ chạy khi gõ lệnh.
- 16/12: soát 104 tệp `.000` (khối nén dùng đúng LZSS của `.DAT`; sửa offset và nhóm trong `docs/ky-thuat/03` mục 4) và mã 2xx = màu đăng ký package, mỗi file tự định nghĩa (mục 2.6). `dat2png` báo riêng `package_codes` (≥ 200). David 16/12: bỏ câu hỏi nghĩa 222, theo help là màu đăng ký package, app báo riêng, không hỏi xưởng.

## Việc dở trên máy laptop (16/12, chưa xong)

- Tác vụ `KnitAI-Antigravity` đã đổi sang `run-hidden.vbs`, nhưng dry-run `run-agy-task.ps1 -DryRun` trả exit 1. Chưa rõ lỗi; cần chạy trực tiếp để tìm nguyên nhân, hoặc hoàn tác về cách gọi cũ.
- Tác vụ `KnitAI Git Sync` vẫn chạy `powershell -WindowStyle Hidden` (cửa sổ nhấp nháy). Đổi cần quyền admin: `wscript.exe //B //Nologo "C:\Users\ADMIN\.knit-sync\run-hidden.vbs" "C:\Users\ADMIN\.knit-sync\sync.ps1"`. Chưa xác nhận nhấp nháy đã hết.
- Graphify đã cài trên laptop và `graphify-out/` đã dựng. Chưa đo lại thời gian hook trên Windows.
- Phiên thật đầu tiên sau khi gọn quy tắc: nếu Claude bỏ sót thủ tục đã chuyển sang `docs/agent/`, ghi lại đây.

## Đọc gì khi cần

| Cần | File |
|---|---|
| Quy tắc làm việc, quy ước repo, chọn model | `CLAUDE.md`; thủ tục theo việc ở `docs/agent/` (chọn model: `chon-model.md`) |
| Thiết kế, quyết định, tiến độ, lịch sử bản | `docs/spec-knit-ai-design.html` (A5, B1–B4, P4); đọc một mục: `python scripts/spec_section.py a5` |
| Tìm code, ai gọi ai | `graphify def/callers/outline` (`.claude/CLAUDE.md`) |
| Issue và lỗi | `docs/test-log/ISSUES.md` |
| Phiếu Antigravity | `docs/tasks/agent/README.md`, `docs/tasks/ui/README.md` |
| Kỹ thuật `.DAT`, bảng mã, Option Line | `docs/ky-thuat/`, `docs/g0/` |
| Máy xưởng | `docs/thong-so-may/`, `presets/machines.json` |
| Đồng bộ Dash Knit | `scripts/dash/README.md` |
