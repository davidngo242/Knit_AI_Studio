# Log kiểm thử KnitAI Studio: mục đã đóng

Tách từ `ISSUES.md` ngày 22/12/2026, giữ nguyên nội dung. Chỉ tra cứu; mục mới ghi ở `ISSUES.md`.

| Mã | Loại | Mức độ | Trạng thái | Tiêu đề |
|---|---|---|---|---|
| AG-001 | Bug | Cao | Đã sửa PR #54 | Thanh đầu Studio cắt nút Lưu và đẩy nút Xuất xưởng ra khỏi màn hình ở 1280px |
| AG-002 | Bug | Cao | Đã sửa PR #53 | Engine Python không bỏ qua ô ngoài mảnh (-1) khi quét float và đếm màu/hàng |
| AG-003 | Bug | Cao | Đã sửa PR #70 | Frontend không chặn (chỉ báo warn) khi float vượt giới hạn cứng của cỡ kim |
| AG-004 | Bug | Trung bình | Đã sửa PR #59 | Frontend dùng ngưỡng cứng 4 thay vì ngưỡng mặc định 3 cho số màu/hàng |
| AG-005 | Bug | Trung bình | Đã sửa PR #59 | Frontend computeGrid không sắp xếp g.list theo (row, start) nên báo sai kim đầu tiên |
| AG-006 | Bug | Trung bình | Đã sửa PR #78 | Đánh số hàng không nhất quán giữa locate.py, tech_sheet.py và frontend/export.py |
| AG-007 | Tài liệu lệch code | Trung bình | Đã sửa PR #68 | Mẫu samples/bmp/jacquard_7g_*.bmp ghi float <= 5 nhưng thực tế có 385 đoạn > 5 |
| AG-008 | Bug | Thấp | Đã sửa PR #79 | checks.ts báo ok toàn bộ cho lưới rỗng 0x0 và ưu tiên g.list trước chế độ bag |
| AG-009 | Bug | Thấp | Đã sửa PR #59 | Frontend toGauge bỏ qua float_limits riêng theo kiểu mặt sau từ machines.json |
| AG-010 | Bug | Thấp | Đã sửa PR #67 | VariantsView báo nhầm lỗi mất kết nối khi saveDoc thất bại lúc server đang online |
| AG-011 | Bug | Trung bình | Đã sửa PR #163 (SMALL_CLUSTER và denoise 4 lượt khớp ở TS; khổ kim thêm vào Python, tùy chọn; kiểm lớp mũi tuck/rib chỉ ở TS, đã ghi ở `docs/ky-thuat/04`) | Tập luật kiểm và thuật toán denoise giữa Python và TypeScript chưa đồng bộ |
| AG-012 | Đề xuất sửa | Thấp | Đã sửa (PR #112, #130; `rules.py:252` sửa 11/12) | Lệch nhãn nút tự chèn mũi bắt sợi giữa Studio và màn Xuất xưởng |
| AG-013 | Thiếu test | Thấp | Đã sửa (PR #61 bật CI `npm test`; `start.ps1 -Rebuild` và gói .zip kiểm tay trên laptop 11/12) | CI chưa chạy frontend unit test và chưa test được scripts/start.ps1 trên VM Linux |
| AG-014 | Tài liệu lệch code | Trung bình | Đã sửa (PR #66/#67; Studio vẽ riêng mã dịch 6/7/8 và chuyển 80/90 ở PR #158, BUG-004; mã 20/30 theo AG-015) | Mã 6/7 gán nhóm và nhãn transfer thay vì move (và dùng cho hàng chéo vặn thừng) |
| AG-016 | Tài liệu lệch code | Trung bình | Đã sửa PR #66 | Mã 101/102 ghi nhãn split F→B/B→F và ghi chú "không liệt kê" lệch với Help "Front/back split knit" |
| AG-022 | Tài liệu lệch code | Thấp | Đã sửa 16/12 (mặt trước/sau) | Nhãn tiếng Việt/Anh không thống nhất (mặt phải/trước) và có khóa trùng/thừa bị ghi đè trong en.ts |
| AG-023 | Tài liệu lệch code | Nghi vấn | Đã sửa (23/12): kim mã 1 bắt sợi bằng 11, kim mã 2 bằng 12 (`docs/ky-thuat/02` mục 2.1) | autoTuck và AI giải thích dùng mã 11 (Front tuck) cho float mặt sau trong khi tài liệu tham khảo nêu mã 12 (Back tuck) |
| AG-024 | Bug | Cao | Đã sửa PR #77 (kiểm chéo PR #112) | API POST /api/projects từ chối 7 loại chi tiết mới của Wizard (Sản phẩm → Chi tiết) bằng HTTP 422 |
| AG-025 | Tài liệu lệch code | Cao | Đã sửa PR #78 | Quy ước hàng 0 của lưới màu mâu thuẫn giữa đặc tả/engine (đáy→đỉnh) với BMP export/API/frontend (trên→dưới) |
| AG-026 | Tài liệu lệch code | Cao | Đã sửa PR #84 | Thứ tự thực thi K5 (ép số màu/hàng) và K6–K7 (khử nhiễu) trong api/grid.py đảo so với đặc tả 04, spec A2 và engine/__init__.py |
| AG-027 | Tài liệu lệch code | Cao | Đã sửa PR #80, PR #81 | K9 (Auto-Tuck) ghi "Chưa code / Thử nghiệm, tắt mặc định" nhưng đã code và chạy mặc định ở Phương án B |
| AG-028 | Tài liệu lệch code | Cao | Đã sửa PR #80 (lệch mới hậu G0 xem Mục 2) | Popup hướng dẫn trong app (docs/huong-dan/ky-thuat.md) lệch quyết định c17 về .dat, gán sai nhãn [[xuong]], và sai hành vi kiểm khổ/AI kiểm |
| AG-029 | Tài liệu tự mâu thuẫn | Cao | Đã sửa PR #80 | bo-tai-lieu-g0-07-12.md ghi sai nghĩa mã 51/52 ("chuyển mũi trước ↔ sau") trái với Help KnitPaint ("Front/Back knit without links") |
| AG-030 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa PR #80, PR #81 | 02-bang-ma-va-option-line.md tự mâu thuẫn sau PR #66, file 04 còn ghi 41 mã (thực tế 44), và tai-lieu-ky-thuat.html chưa dựng lại |
| AG-031 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa PR #81 | spec-knit-ai-design.html tự mâu thuẫn về số yêu cầu (23 vs 24), Dashboard JS đếm nhầm MVP, mốc UAT (Tuần 4 vs Tuần 6), PR #19 và Stitch Value |
| AG-032 | Tài liệu lệch code | Trung bình | Đã sửa (PR #80/#81, #129) | 04-dac-ta-phan-mem.md lệch code ở test runner frontend, index_offset của profile BMP, Mức A, và ghi chú K3 "trọng số biên"/OKLab |
| AG-033 | Tài liệu lệch code | Trung bình | Đã sửa PR #81, PR #88 | Spec A2/A3/A4/B1/B4 và help.ts lệch code về endpoint api/ai-generate, số màn hình (6/7 vs 8), trạng thái IN1–IN3, mốc B4 và lưu trữ/phiếu xuất |
| AG-034 | Tài liệu lệch code | Trung bình | Đã sửa PR #80, PR #81, PR #84 | Bảng ngưỡng "Giá trị đang dùng" trong 01-dac-ta-ky-thuat-det.md (K8 mặc định 5, MaxCarrier=8, vùng kim 85–394, Amin 12G) không khớp preset và code |
| AG-035 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa PR #80, PR #81 | Bảng P1 (24 câu khảo sát & 10 mâu thuẫn spec) và docs/sdlc/, docs/ui-ux/ còn giữ nhiều mục đã chốt/đã đóng (14G, điện thoại/tablet, N9, P1 câu 1/8/9/14/15) |
| AG-036 | Thiếu tài liệu | Trung bình | Đã sửa PR #80 (`README.md:72` lệch lại sau PR #103) | README.md gốc thiếu hướng dẫn start.ps1/KnitAI-Studio.exe, npm test và 10/13 biến môi trường đang dùng; frontend/README.md còn nguyên mẫu mặc định |
| AG-037 | Dữ kiện chưa có nguồn | Nghi vấn | Đã sửa (bố cục palette .PAK/.DAT ghi đúng ở PR #110: 3 mặt phẳng × 256 byte, màu mã c ở ô c XOR 1; câu Import .000 ở B5 gắn nhãn "nguồn ngoài, chưa kiểm chứng" ở PR #132, spec 2.46; kiểm 14/12) | Bố cục palette .PAK (0x200–0x4FF vs "word 16-bit") ở file 03 không khớp kích thước byte, và tuyên bố Import .000 → .PAT+.CNT ở B5 v2.3 chưa có nguồn đối chứng |
| AG-038 | Đề xuất sửa | Thấp | Đã sửa (PR #80/#81, #132; `CLAUDE.md:40-41` và Sơ đồ spec sửa ở spec 2.54, 14/12) | Gộp chi tiết nhỏ/trùng lặp: Sơ đồ P4 ghi 2.21, thứ tự giờ P4, dòng A5 cũ chưa chú thích thay thế, trùng x39, thiếu B5/P5 ở CLAUDE.md, link file:// chết |
| AG-039 | Tài liệu lệch code | Cao | Đã sửa PR #84 (nối Web UI sang Python hoãn sau G0) | Web UI không gọi engine Python K2–K7 (/api/grid/*, /api/subpatterns, /api/library, /api/export/pack|techsheet); app dựng lưới bằng bộ xử lý RGB riêng trên trình duyệt |
| AG-040 | Bug | Cao | Đã sửa PR #77 | PUT /api/projects/{pid} (ProjectPatch) âm thầm bỏ qua needles, rows, wcm, hcm khi lưu lại mẫu đã đổi kích thước; thumb lỗi ném ValueError (500) và thiếu kiểm tra 12 MB |
| AG-041 | Tài liệu tự mâu thuẫn | Cao | Đã sửa PR #80 | bang-ma-knitpaint-va-option-line.md (tự xưng "Tài liệu tham chiếu chuẩn", không có banner thay thế) mâu thuẫn với Help SDS-ONE KnitPaint và pm.zip ở 6 điểm (6/7, 9, R3, R6, R11, L13/L14) |
| AG-042 | Tài liệu lệch code | Trung bình | Đã sửa PR #80, PR #81 | Spec A3 và A4 EX1 ghi Studio có Tẩy, Đường thẳng và Gõ chữ pixel nhưng StudioView chỉ có 6 công cụ khác; thiếu UI lệnh line, thiếu text_bold_7, thanh trượt sColors/sClean lệch K3/K6 |
| AG-043 | Tài liệu lệch code | Trung bình | Đã sửa PR #88 | UI Studio/Thư viện/Wizard/Sidebar ghi lệch thông số kỹ thuật và hành vi thực tế ("Độ chặt vải", "tối đa 4 cò sợi", xóa "không khôi phục được", Tính dáng thuộc v1.5, "Weihuan HQ-PDS") |
| AG-044 | Tài liệu lệch code | Trung bình | Đã sửa PR #78, PR #88 | tech_sheet.py ghi "Hàng dệt đầu tiên nằm ở dưới cùng ảnh" nhưng preview.py vẽ grid[0] ở mép trên; build_export_pack không dùng tên <7G\|12G>-<mã>-<Tên> và PDF thiếu dòng ô ngoài hình mảnh |
| AG-045 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa (PR #80, #129; script `build_ky_thuat_figures.py` đồng bộ 11/12, sinh lại đúng `dat-mot-hang.svg`) | Bố cục 2 pixel của cột Option Line trái mâu thuẫn giữa dat-mot-hang.svg ([nhãn, giá trị]), doi-chieu-knitout-to-dat.md:29 ([giá trị, nhãn]), .PAK (03:67) và mô tả pm.zip (03:47) |
| AG-046 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa PR #80, PR #81, PR #120 | G1-EVAL.md yêu cầu đo cả câu lệnh/tư vấn qua /api/ai/parse; agent/README.md sót PR #67; 05-cau-hoi-chot.md còn mở P1 câu 15; spec #t2 đếm sai số mục MVP/hoãn (8/1 vs 7/2) |
| AG-047 | Đề xuất sửa | Thấp | Đã sửa (PR #80/#88/#90, PR #181, #184; đã xóa `MachinePicker.tsx` (không ai import) theo David 16/12) | Gộp chi tiết nhỏ đợt 2: intent.py/service.py còn 6 Piece cũ, commands_schema.py ghi "4 lệnh" (thực tế 6 op), sdlc/01 & 06 còn thông tin cũ, test-log-prompt chưa ghi luật main 08/12, MachinePicker.tsx thừa |
| AG-048 | Tài liệu lệch code | Cao | Đã sửa (spec EX4/EX6/IN5 ở PR #81/#103; frontend nhả khóa mẫu ở PR #170) | Spec A4/A5 (EX6, .lock, IN5, EX4) lệch năng lực thật của code (không lưu ảnh gốc, thiếu nhả khóa trên UI, font 5×7 chỉ ASCII 1 mũi nhưng lại ghi chưa có khung mảnh, khóa cứng BMP 24-bit) và thiếu nhiều tính năng code đang chạy |
| AG-049 | Tài liệu lệch code | Cao | Đã sửa PR #84 (2 hạng mục tính năng mới hoãn sau G0 theo `A5:451`) | Code làm ngược hoặc chưa thi hành quyết định A5: presets/machines.json vẫn đưa "mũ giày" vào 12G và gộp 16 cò GD-H122S sang WSG122SV (không có cảnh báo vàng MaxCarrier); phiếu thông số thiếu khoảng kim bắt đầu–kết thúc |
| AG-050 | Tài liệu lệch code | Trung bình | Đã sửa (K8, K3/OKLab, FALLBACK_GAUGES ở PR #81/#84; "Bo cổ rời" ra 12G ở PR #170) | Số liệu 7G–12G và thuật toán trong spec lệch presets/machines.json và code: K8 mặc định 5 (preset 4 và 6), A3 "polo 12G còn lại 7G" lệch PIECES/PRODUCTS, FALLBACK_GAUGES lệch machines.json, K3 ghi OKLab nhưng code chỉ dùng CIELAB |
| AG-051 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa (PR #81/#89 xong 2.38; `B4` và Sơ đồ `:102/:104` sửa lại ở spec 2.54, 14/12) | Spec 2.38 mâu thuẫn nội bộ về ngày giờ/phiên bản ở B2, B4, P4 (v0.4-app 11:00 trên v0.3-bmp 16:19; v0.3-spec trích 2.6 thay 2.7; B2 để 08/12 cuối bảng; P4 lệch giờ commit); lỗi JS groupMap.pl, thanh Dashboard Auto-Fix và P5 cũ |
| AG-052 | Tài liệu lệch code | Trung bình | Đã sửa (PR #81; `spec:258` Tuần 4 sửa ở spec 2.54, 14/12) | Đối chiếu đóng băng tính năng tới G0 (c18): không có feature mới phá c18, nhưng PR #66 đã sửa stitch-codes.json/option-lines.json trước G0 (trái mục "Việc hoãn tới sau G0" spec:250) và PR #47/#49/#61 đã làm xong test dùng chung trước mốc Tuần 4 |
| AG-053 | Tài liệu tự mâu thuẫn | Cao | Đã sửa PR #80 | `01-ba-user-stories.md` và `01-ba-yeu-cau.md` tự mâu thuẫn nhau và lệch Spec 2.38/code ở 6 điểm (10 MB vs 15 MB, US-04 Image AI, US-06 tẩy/chữ, US-08/K9 Auto-Tuck, US-10 HTML/24-bit, nút "Nạp 6 mẫu ví dụ") và có nhiều AC định tính chưa kiểm được |
| AG-054 | Tài liệu lệch code | Cao | Đã sửa (PR #80/#88, #130) | Test plan (`03-test-plan-e2e.md`), QA checklist và kịch bản end-user thiếu độ phủ 7 nhóm tính năng đã merge và có 7 ca/bước không chạy được trên app hiện tại (T-LIB-1, T-NEW-1/2, T-STU-1, T-CHK-1/4, T-EXP-3, T-SET-5, 07-end-user, thư mục results/) |
| AG-055 | Tài liệu lệch code | Trung bình | Đã sửa PR #80 | Hướng dẫn trong app (`docs/huong-dan/ky-thuat.md`) còn 4 điểm lệch giao diện/số liệu hiện tại (bổ sung AG-028): bảng ngưỡng sai dải thanh trượt & mật độ, tự mâu thuẫn nhãn `[[xuong]]` ở vùng 85–394 và GD-H122S, thiếu UI sửa hồ sơ máy, tên nút ở `docs/README.md` sai |
| AG-056 | Dữ kiện chưa có nguồn | Trung bình | Đã sửa PR #80, PR #88 | Đối chiếu `docs/tham-khao/*` với 7 ảnh máy `weihuan-wsg122sv`: đọc nhầm `05-y-carr-pos.jpg` thành "8 ray mỗi bên" (thực tế 8 ray trái/phải), khổ 48 inch & 336/576 chưa có trong 7 ảnh, và nhiều mục `[Đã kiểm chứng]`/`[Lấy]` thiếu bằng chứng gốc trong repo |
| AG-057 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa (PR #80, #129, #132, PR #181) | Liên kết/đường dẫn tới file không tồn tại (`docs/sdlc/results/`, `backend/data/knitai.db`, `docs/ky-thuat/02`, `g1-eval.md`, 39 link `file://`), `docs/README.md` bỏ sót `docs/tasks/` và `docs/test-log/`, và 3 cặp bản sao trùng nội dung đã lệch nhau |
| AG-058 | Tài liệu tự mâu thuẫn | Trung bình | Đã sửa 16/12 (cò sợi; mặt trước/sau) | Thuật ngữ, đơn vị và con số viết không thống nhất giữa các tài liệu: bo cổ `40×8 cm` (12G) ghi `189×44` vs `188×54`, `10 MB` vs `15 MB`, `cò sợi`/`bộ dẫn sợi`/`đầu dẫn sợi`, `mặt phải`/`mặt trước`, tên nút hướng dẫn, và `14G`/`504-864` còn sót |
| AG-059 | Tài liệu lệch code | Trung bình | Đã sửa PR #80, PR #92, PR #106 | `docs/ui-ux/mockup.html` và `phan-tich-yeu-cau.md` lệch mạnh giao diện thật (thiếu `#cai-dat`, `#tinh-dang`, tab Lệnh, SegFormer, mã 0–255, i18n, wizard 2 tầng, vẫn ghi tablet/sáng-tối); kiểm tra phiếu UI-001..005 xác nhận không có phiếu xong chưa đóng và chỉ rõ nguyên nhân UI-004 (`VariantsView.tsx:56` + `LibraryView.tsx:134`) |
| AG-060 | Tài liệu lệch code | Thấp | Đã sửa 16/12 | Đối chiếu quy ước `CLAUDE.md` với tài liệu và lịch sử commit: quy tắc commit/comment tiếng Anh, quy tắc gom 1 PR tài liệu/ngày (4 PR spec trong 43 phút chiều 08/12), mục lục/quyền đẩy `ISSUES.md` ở `CLAUDE.md` và `docs/tasks/START.md` chưa đồng bộ |
| AG-061 | Bug | Cao | Đã sửa PR #159 | `PALETTE_WORDS` (`"navy"`) chiếm trước `"xanh navy"` rồi hút `"trắng"` (`#f6f5ef`) về kem `#efe6d2` và đẩy lên nền `colors[0]`, làm trượt `Q01`, `Q03`, `Q11` ở G1-EVAL offline (`16/20 < 17/20`) |
| AG-062 | Bug | Trung bình | Đã sửa PR #159 | `_Text.accented` bật nhị phân theo cả câu khi có 1 dấu nên bỏ sót cụm gõ thiếu dấu trong câu gõ lẫn (`"bo co 12g sọc ngang..."` → `piece=None`), làm trượt `Q03` ở G1-EVAL |
| AG-063 | Bug | Cao | Đã sửa PR #159 | `commands_plan.plan_rules` không tách mệnh đề theo `"và"` và chỉ `re.search` 1 lần nên nuốt mất vế chỉnh kích thước thứ hai (`"hẹp bớt 4 kim"`) mà không báo vào `unknown`, làm trượt `Q16` ở G1-EVAL |
| AG-064 | Bug | Thấp | Đã sửa (PR #181) | Bộ luật `rules.py` vẫn không nhận `"nen"` và `"mau"` gõ không dấu trong câu gõ lẫn có dấu (dò "nền" và đếm "N màu" còn phụ thuộc cờ `_Text.accented` theo cả câu), còn sót sau PR #159 |
| AG-065 | Bug | Trung bình | Đã sửa PR #166 (11 khóa HELP, 37 tổ hợp sản phẩm/chi tiết, chuỗi cứng ở WizardView/ShapingView qua `t()`; lỗi máy chủ ở vài view khác còn hiện tiếng Việt ở EN) | Chế độ English (`EN`) còn sót nhiều chuỗi tiếng Việt ở `#tao-moi/2–3`, `#tinh-dang`, `#xuat` và `#studio` (kèm 11 khóa `HELP` và 37 tổ hợp sản phẩm/chi tiết chưa dịch) |
| AG-066 | Bug | Trung bình | Đã sửa PR #166 (tab cột phải và dải mã mũi hết tràn ở 1366×768; dải đáy cao hơn khoảng 82 px) | Ở `#studio` Chuyên sâu tại `1366×768`, tab `"Lệnh"` / `"Commands"` tràn mép phải (`+4 px`) khi có badge lỗi và dải `"Mã mũi"` tràn ngang bị cắt |
| AG-067 | Đề xuất sửa | Thấp | Đã sửa PR #166 | Form `#tinh-dang` lệch hàng ô nhập (`+20,25 px`) khi nhãn 2 dòng và nút `?` hướng dẫn trong `#studio` nhỏ (`20×20 px`) |
| AG-068 | Đề xuất sửa | Thấp | Đã sửa PR #166 | `backend/app/main.py:28` mặc định `KNITAI_CORS_ORIGINS` chỉ cho phép `http://localhost:3000`, thiếu `http://127.0.0.1:3000` |
| AG-069 | Bug | Trung bình | Đã sửa PR #203 | P4: `POST /api/dat/text` kiểm `max_length=40` trước khi chuẩn hóa NFC nên từ chối chuỗi tiếng Việt NFD ≤ 40 ký tự (lệch CLI) |
| AG-070 | Bug | Trung bình | Đã sửa PR #203 | P4: `POST /api/dat/text` trả `detail` dạng mảng tiếng Anh của Pydantic khi tham số vượt biên, lệch hợp đồng `UI-008` |
| AG-071 | Bug | Trung bình | Đã sửa PR #203 | P4: `_choose_ink` dùng `src.codes()` gồm cả nhãn cột Option Line (`L2..L20`/`R2..R20`) nên vẫn lấy mã 2/3 dù không mảnh nào dùng |
| AG-072 | Tài liệu lệch code | Thấp | Đã sửa PR #203 | P4: Docstring CLI `dat_text.py`, `03-dinh-dang-file.md`, `dat.py`/`UI-008` và spec B4 chưa khớp đủ cờ và quy tắc chọn mảnh/mã chữ |
| AG-073 | Đề xuất sửa | Thấp | Đã sửa PR #203 | P4: Chưa cắt khoảng trắng đầu/cuối trong `text` nên làm phình vùng chữ và làm mất thêm gân khi bật `panel` |
| AG-074 | Đề xuất sửa | Thấp | Đã sửa PR #203 | P4: Thông báo lỗi `panel=True` khi chữ cách mép mảnh dưới 2 ô báo sai nguyên nhân sang kiểm tra mã 1 và 2 |
| AG-075 | Bug | Cao | Đã sửa PR #223 | Dash Knit: Regex `pytest -q (\d+) pass` bỏ qua dấu `:` nên `milestones[0].pytest_pass` là `null` và KPI `pytest pass` hiện `—` |
| AG-076 | Bug | Cao | Đã sửa PR #223 | Dash Knit: `card_done`, `parse_issues`, `derive_pm` (`P1..P6`) và `fetch_prs` (100 PR đóng) phân loại sai nhiều trạng thái biên |
| AG-077 | Bug | Cao | Đã sửa PR #223 | Dash Knit: Skill `/dash-sync` chưa dùng `--overlay` và `derive_overlay()` bỏ qua bản ghi `merge` thiếu `ref`/`title` |
| AG-078 | Bug | Trung bình | Đã sửa PR #223 | Dash Knit: Dữ liệu `pm.json` lệch `main`/`STATE.md` (`T-d8` chờ `AG-060` đã sửa, `T-b8` quá hạn sai, thiếu 3 phiếu `Giao`, thừa `decisions`/`blockers`) |
| AG-079 | Bug | Trung bình | Đã sửa PR #223 | Dash Knit: Lệch đếm & lọc trên trang (`u-plan` thiếu ở `urgentAll`, `AGENT_AS` thiếu `Claude Code`, `k-doing` không lọc, thiếu `Đã hủy` và `Nghiêm trọng`) |
| AG-080 | Bug | Trung bình | Đã sửa PR #223 | Dash Knit: Bảng `Chặn tiến độ` giấu lỗi tải dữ liệu dưới thông báo rỗng và `rt.js` văng `ReferenceError: claude is not defined` |
| AG-081 | Bug | Trung bình | Đã sửa PR #223 | Dash Knit: Nút `Gửi lại Claude` mở cả cho việc của David/người thường và `#week-strip` hiển thị sai trạng thái PR `Nháp`/đã merge |
| AG-082 | Bug | Trung bình | Đã sửa PR #223 | Dash Knit: Bất đồng bộ múi giờ `+00:00` vs `Z` làm 21 dòng `agtasks.json` đổi giả, `when()` bỏ qua chuỗi khoảng ngày/thiếu năm và cộng `+24h` vào `due` |
| AG-083 | Đề xuất sửa | Thấp | Đã sửa PR #223 | Dash Knit: Hardcode mốc G0/Tuần 2 lỗi thời (`KD_WEEKS=9` vs `trên 8`), trộn nhãn Anh–Việt và cắt chuỗi dài không dấu `…` |
| AG-084 | Đề xuất sửa | Thấp | Đã sửa PR #223 | Dash Knit: Lỗi truy cập bàn phím (6 KPI `<div>`, 9 `<h3>` lồng nút/input, `<th>` rỗng, nút dòng thiếu ngữ cảnh, `l-ty` thiếu `Hiệu năng`) |
| AG-085 | Bug | Cao | Đã sửa PR #222 | UI-008: tab "Ghi chữ vào bo cổ" chưa báo trạng thái mất kết nối, nút "Đặt lại" sai logic khóa (`busy && !file`), lệch hàng 3 ô nét ở EN (VI thẳng khi nạp đủ Fira Sans) và cắt placeholder ô "Mảnh" |
| AG-086 | Bug | Trung bình | Đã sửa PR #222 | Chọn phương án hoặc bấm "Hủy" ở Tạo mẫu mới làm mất dữ liệu đang mở mà không hỏi xác nhận; Studio chưa khóa nút Hoàn tác/Làm lại khi lịch sử rỗng |
| AG-087 | Bug | Trung bình | Đã sửa PR #222 | `#studio`: khi `app.online=false` (chụp gốc gặp do sandbox chặn `127.0.0.1:8000`), thanh `.offline` đẩy khung CAD tràn xuống đáy (bản online không bị); `.codeinfo` cắt chữ ở cả 2 chế độ |
| AG-088 | Bug | Trung bình | Đã sửa PR #222 (trừ tên file xuất, xem ghi chú) | Chế độ English còn sót 20 chỗ lỗi API hiện nguyên `e.message` (+ 2 chỗ `t(e.message)`), lỗi/cảnh báo `/api/dat/*`, gợi ý `#tao-moi/2`, slug file xuất, dấu phẩy thập phân và cắt phụ đề sidebar |
| AG-089 | Đề xuất sửa | Trung bình | Đã sửa PR #222 | `ExportView` gán pill vàng cho `"Cần xác minh"`, dòng `.dat` mờ dễ gây hiểu nhầm cạnh tab Ghi chữ bo cổ; `ShapingView` dùng `--danger` (2.50:1 dark) và thiếu trạng thái offline; `SettingsView` thiếu `aria-busy` |
| AG-090 | Đề xuất sửa | Thấp | Đã sửa PR #222 | UI-008: tab "Ghi chữ vào bo cổ" lộ tên biến kỹ thuật (`ink`, `stroke_x/y`, `spacing`, `text_box`, `region`, `LZSS`) và thiếu đếm ký tự `N/40` |
| AG-091 | Bug | Cao | Đã sửa PR #236 | UI-014: Chặn nhảy cóc địa chỉ `#tao-moi/3,4` chỉ ghìm render mà không đổi URL hash nên gõ sửa tên hoặc chọn nguồn bị tự nhảy bước |
| AG-092 | Bug | Trung bình | Đã sửa PR #236 | UI-014: Dòng phụ Tạo mẫu mới trên thanh trái giữ `"4 bước, AI gợi ý"` ở bước 1–3 trước khi chọn nguồn và hiển thị sai số bước khi nhảy URL hoặc bấm Back/Forward trình duyệt |
| AG-093 | Bug | Thấp | Đã sửa PR #236 | UI-014: Chế độ English còn sót placeholder tiếng Việt ở bước 4 (dù `en.ts` đã có khóa) và dấu thập phân phẩy `vn()` ở bước 1, 2, 4 |
| AG-094 | Bug | Thấp | Đã sửa PR #236 | UI-014: Bấm chip gợi ý ở bước 4 Mô tả AI không xóa `blockPick` đã chọn trước đó |
| AG-095 | Đề xuất sửa | Thấp | Đã sửa (PR #237) | UI-014: Ở English `1366×768`, hàng checkbox `"Use"` lệch `+18 px` trên 3 thẻ `12G` ở bước 2 và thanh nút chân bước 1 tràn `24 px` dưới nếp gấp `768 px` |
| AG-096 | Bug | Thấp | Đã sửa PR #259 (huy hiệu ngắn, thẻ máy gập, rail gọn ở màn ≤ 900 px cao); đo lại đạt ở TEST-006 (22/12) | TEST-005 (PR #238/#241): Rail trái hồi quy tương phản dòng phụ mục đang chọn (`#d7e3ff` trên `#2a63d6`, `4.23:1`), huy hiệu `10.5px` và nhóm 2 gập 2 dòng, thẻ `.machine` đẩy 2 nút cuối quá `768 px` ở `1366×768` |
| AG-097 | Bug | Thấp | Đã sửa PR #259 (thanh trên gọn ở ≤ 480 px, thanh dưới nhãn ngắn); đo lại đạt ở TEST-006 (22/12) | TEST-005 (PR #241): Màn hẹp `390×844` tràn cắt nút `"Giải thích"`/`"Explain"` trên `.appbar` và cắt đáy nhãn 2–3 dòng trong `.bnav` 5 cột (`800×768` đạt) |
| AG-098 | Bug | Cao | Đã sửa (22/12, UI-010) | Gói xuất bỏ cả lớp mũi, phiếu ghi sai số sợi dài (xác nhận 22/12); TEST-005 (PR #240): `#xuat` và `checks.ts` chưa cảnh báo khi có mã điều khiển `99/231/232/243` (`"Không đi ra máy"` / `"Chưa kiểm trên máy xưởng"`) trên lớp mũi; gói `.zip` chỉ xuất lưới màu `g.m` |
| AG-099 | Bug | Trung bình | Đã sửa PR #263 (22/12): nhận đủ hình cả phần trong bo, cảnh báo khi chạm bo, nút “Làm trơn bo” | PR #263 (TEST-007): `detectMotifs` và `eachCell` cắt cụt họa tiết nằm đè vùng bo gấu (`rib="hem"`) khi tạo mẫu từ ảnh hoặc kéo vào hàng `1..ribN` |
| AG-100 | Bug | Trung bình | Đã sửa PR #266 (22/12): đặt mẫu con ở bước 1 thì sang Bố trí; dải Mẫu con chỉ hiện ở bước 1–2 | PR #266 (TEST-007): Kéo/bấm `"Mẫu con"` ở bước 1 (`Họa tiết`) không chuyển sang bước `2 Bố trí` (bước 2–5 vẫn khóa), dải `"Mẫu con"` vẫn hiện ở bước 3–4 Cơ bản |
| AG-101 | Bug | Thấp | Đã sửa PR #263 (22/12): thêm khóa dịch; thông báo cũ tự ẩn khi đổi ngôn ngữ | PR #263/#266 (TEST-007): Chế độ English trong Studio sót nhãn công cụ `(V)` (`"Chọn, kéo, phóng hoa văn (V)"`), `"Chọn hoa văn"` và chuỗi `status` cũ đã lưu trong state |
| AG-102 | Bug | Thấp | Đã sửa PR #264, #265 (22/12): mẫu dịch trong `dat.ts`, nhãn bản qua `datText` | PR #264/#265 (TEST-007): Chế độ English của `.DAT` thiếu regex `DatResizeError` trong `dat.ts`, lệch chuỗi `Vượt khổ máy (576 kim)` và chưa dịch `v.label` trong `#datVer`/bước 5 |
| AG-103 | Đề xuất sửa | Thấp | Đã sửa (23/12): size trùng khổ size đứng trước được báo và không ra bản thứ hai | PR #264: nhảy size `.DAT` có thể ra hai size cùng khổ (chu kỳ rộng), không báo |
| AG-104 | Đề xuất sửa | Thấp | Đã sửa (23/12): banner theo mức mục còn lại; English ghi “1 cell” | TEST-006: Xuất xưởng báo “còn mục vàng” khi chỉ có mục “Cần xác minh” (xám); bản English ghi “1 cells” |
| AG-105 | Đề xuất sửa | Trung bình | Đã sửa (23/12): Studio bước 2 Bố trí › tab Mảnh có mục “Lịch tăng giảm mũi” (theo đoạn, từng hàng, chép bảng); không khôi phục màn Dáng & nhảy size | Bỏ màn Dáng & nhảy size: thiếu bảng lịch tăng giảm từng hàng của mảnh |
| AG-106 | Đề xuất sửa | Trung bình | Đã sửa (23/12): Studio tab Mảnh có mục “Nhảy size”, một mẫu giữ nhiều size; Xuất xưởng xuất từng size | Bỏ màn Dáng & nhảy size: thiếu nhảy size cho mẫu vẽ trong app theo số đo |
| AG-110 | Bug | Trung bình | Đã sửa (23/12): hỏi Làm tiếp / Làm lại từ đầu trước khi bỏ bài dở | Bấm Tạo mẫu mới khi đang làm dở bài Tạo mẫu mới: mất số đo, tên, mô tả mà không hỏi |
| AG-107 | Đề xuất sửa | Nghi vấn | Đã sửa 23/12 (báo Vàng; chưa vẽ lượt chuyển 20/30) | Hoa văn nhiều màu phủ hàng bo: sợi dài có thể nằm trước mặt vải ở kim mã 2 |
| AG-108 | Bug | Trung bình | Đã sửa 23/12 | Tự chèn mũi bắt sợi đè lên mũi sửa tay, file `.DAT` dệt mũi nền ở kim đó mà không báo |
| AG-109 | Đề xuất sửa | Thấp | Đã sửa 23/12 | Mẫu Studio chèn mũi bắt sợi trước 23/12 giữ mã 11 ở hàng bo, nút Tự chèn không đổi lại |
| AG-111 | Nghi vấn | Trung bình | Đã sửa 23/12 | Mã mũi 200 (và mã chưa có trong bảng): prototype chặn ở bước 4, app không báo ở bước Kiểm tra lẫn Xuất xưởng |
| AG-112 | Bug | Cao | Đã sửa 24/12 | Đổi size, nhảy size làm hỏng bo: bo sửa tay leo lên thân, bo cổ rời mất bo 1×1 |
| AG-113 | Bug | Trung bình | Đã sửa 24/12 | Đổi màu sau khi có nhiều size: màu mới không có cò (chặn xuất), sợi nền rời cò 5 |
| AG-114 | Bug | Trung bình | Đã sửa 24/12 | Mũi bắt sợi đặt tay sai giường: máy chủ không thấy nên mục Vàng biến mất |
| AG-115 | Bug | Thấp | Đã sửa 24/12 | Tách từng mảnh .DAT của mẫu 7G bị kiểm theo khổ máy 12G |

---

### AG-001 Thanh đầu Studio cắt nút Lưu và đẩy nút Xuất xưởng ra khỏi màn hình ở 1280px
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:41 (UTC+7), VM Linux (Antigravity devbox, kiểm tra trên viewport 1280×712)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `frontend/src/app/globals.css:205-207`, `frontend/src/components/KnitApp.tsx:83`, màn hình `#studio`
- Cách tái hiện:
  1. Mở app tại `http://localhost:3000` ở kích thước cửa sổ desktop `1280×712`.
  2. Tạo mẫu 7G (`Ảnh mảnh len bông tuyết`, `140×248`) hoặc 12G (`Ảnh logo trên bo cổ`, `188×54`) qua Wizard → Phương án → `Chọn và mở Studio`.
  3. Quan sát thanh đầu Studio (`.cad-top`) khi sidebar trái (`236px`) đang mở.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `@media (min-width:1200px)` ép `.cad-top{flex-wrap:nowrap}` và `.cad-top>*{flex-shrink:0}`, còn `<main>` của Studio đặt `overflow:hidden`. Ở `1280×712`, nút `Lưu` nằm ở `x=1256.30..1333.47px` (bị cắt `53.47px`) và nút `Xuất xưởng` nằm ở `x=1343.47..1467.45px` (lọt hẳn ra ngoài viewport `1280px`). Thanh mẫu con bên dưới cũng tràn ngang.
  - Mong đợi (spec A3 — Không gian chỉnh sửa & Xuất xưởng): Người dùng không chuyên thao tác trực tiếp nút `Lưu` và `Xuất xưởng` ngay trên thanh công cụ Studio mà không bị cắt mất nút ở độ phân giải laptop phổ biến `1280px`.
- Bằng chứng:
  - Đo DOM E2E 7G: `viewport 1280x712`, `Lưu: x=1256.30, width=77.17 (right=1333.47 > 1280)`, `Xuất xưởng: x=1343.47, width=123.98 (right=1467.45 > 1280)`.
  - Ảnh: `docs/test-log/img/ag-001-studio-7g-1280.png`, `docs/test-log/img/ag-001-studio-12g-1280.png`.
- Gợi ý giải pháp: Cho phép `.cad-top` xuống dòng gọn hoặc đặt `min-width:0` / thu gọn padding & nhóm nút chế độ ở ngưỡng `1200px–1440px` để `Lưu` và `Xuất xưởng` luôn nằm trọn trong khung nhìn.
- Trạng thái: Đã sửa PR #54

### AG-002 Engine Python không bỏ qua ô ngoài mảnh (-1) khi quét float và đếm màu/hàng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:43 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `backend/engine/float_check.py:30-34`, `backend/engine/locate.py:98,108`, `backend/app/api/grid.py:135`
- Cách tái hiện:
  - Chạy `cd backend && .venv/bin/pytest -rx -q tests/test_knit_checks_log.py tests/test_shared_checks.py`
  - Hoặc truyền lưới có phần khoét cổ `-1`: `grid = np.array([[-1, 0, 1, 1, -1, -1, 1, 1, 0, -1]])` vào `find_floats(grid, 4)` và `check_grid(grid, lim)`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `find_floats` coi `-1` như một mã màu sợi nên báo sai đoạn float dài 6 mũi cho màu `0` bắc ngang qua phần khoét cổ `-1` (và float cho chính `-1`), `locate.check_grid` đếm thành 3 màu/hàng và tạo `SMALL_CLUSTER` cho ô `-1`; đồng thời `POST /api/grid/check` chặn mã `< 0` với HTTP 422 dù `POST /api/export/package` (`backend/app/api/export.py:51,73`) dùng `-1` là quy ước ô ngoài mảnh.
  - Mong đợi (spec A4 K5/K8 & `04-dac-ta-phan-mem.md` mục 2): Ô ngoài mảnh (`-1`) không dệt, không được tính là màu sợi, và phải ngắt đoạn float khi sợi gặp rìa khoét cổ/nách (giống cách `frontend/src/lib/knit/engine.ts:224,233` đang làm).
- Bằng chứng:
  - Pytest strict xfail: `XFAIL tests/test_knit_checks_log.py::test_xfail_ag002_find_floats_ignores_outside_mask_minus_one`, `XFAIL tests/test_knit_checks_log.py::test_xfail_ag002_locate_check_grid_ignores_outside_mask_minus_one`, `XFAIL tests/test_shared_checks.py::test_shared_knit_check_case_python[shaped_mask_minus_one_gap_7g]`.
  - Parity script: `shaped_mask_minus_one_gap_7g | Py maxc=3 | TS maxc=2 | Py floats=1 ['FLOAT:error', 'SMALL_CLUSTER:verify'] | TS floats=0`.
- Gợi ý giải pháp: Chuẩn hóa quy ước `-1` = ngoài mảnh trong `find_floats`, `find_small_clusters`, `locate.check_grid` (bỏ qua `< 0`, ngắt đoạn float qua `-1`) và cho phép `/api/grid/check` nhận `-1` giống `/api/export/package`.
- Trạng thái: Đã sửa PR #53

### AG-003 Frontend không chặn (chỉ báo warn) khi float vượt giới hạn cứng của cỡ kim
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `frontend/src/lib/knit/checks.ts:28-30` (đối chiếu `backend/engine/locate.py:71-76,88`)
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (xem các ca todo `7g_float_over_hard_6`, `12g_float_over_hard_8`, `two_colors_overlapping_floats_7g` trong `frontend/tests/checks.test.ts` và `shared_checks.test.ts`).
  - Hoặc tạo lưới 7G `[[0, 1, 1, 1, 1, 1, 1, 0]]` (float 6 mũi > `flRange[1]=5`).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `checks.ts` luôn trả `l: "warn"` cho mọi độ dài float, không kiểm `G.flRange[1]` nên nút `Tạo gói .zip` ở màn `Xuất xưởng` vẫn bật cho xuất. Trong khi đó `backend/engine/locate.py` trả `severity="error"` (chặn).
  - Mong đợi (spec A1 Mức cảnh báo & `04-dac-ta-phan-mem.md` mục 4.1): Phân tách rõ giữa ngưỡng mặc định (`warn`/`info`) và giới hạn cứng (`err` hoặc chốt rõ chính sách chặn giữa Python và TS).
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-003: checks.ts always emits warn for floats without checking G.flRange[1]`, `'warn' !== 'err'`.
- Gợi ý giải pháp: Sau khi xưởng chốt giới hạn cứng `L_max` ở G0, thống nhất giữa `locate.py` và `checks.ts` xem vượt `flRange[1]` là lỗi chặn (`err`) hay chỉ cảnh báo.
- Trạng thái: Đã sửa PR #70

### AG-004 Frontend dùng ngưỡng cứng 4 thay vì ngưỡng mặc định 3 cho số màu/hàng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/api.ts:69`, `frontend/src/lib/knit/checks.ts:22-24` (đối chiếu `backend/engine/locate.py:45,98-104`)
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `row_colors_4_soft_vs_hard_12g`) hoặc `backend/.venv/bin/python scripts/compare_py_ts_checks.py`.
  - Kiểm tra lưới 4 màu trên 1 hàng (`[[0, 1, 2, 3, 0, 1, 2, 3]]`, 12G).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `toGauge()` gán `maxColors: m.max_colors_per_row.range[1]` (`4`) thay vì `value` (`3`), nên 4 màu/hàng được TS báo `ok` trong khi `locate.py` báo `ROW_COLORS` mức `verify` (hoặc `warning`).
  - Mong đợi (spec A4 K5 & `04-dac-ta-phan-mem.md` mục 9): Hai đầu Python và TS dùng cùng ngưỡng mềm `value` (`3`) để cảnh báo và ngưỡng cứng `range[1]` (`4`) để chặn.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-004: 4 colors in row passes ok instead of warning on TS`.
  - Parity script: `row_colors_4_soft_vs_hard_12g | Py ['ROW_COLORS:verify', ...] | TS col=ok`.
- Gợi ý giải pháp: Để `GaugeInfo` giữ cả `colorsDefault` (`value`) và `maxColors` (`range[1]`), cho `checks.ts` báo `warn`/`info` khi `g.maxc > G.colorsDefault` và `err` khi `g.maxc > G.maxColors`.
- Trạng thái: Đã sửa PR #59

### AG-005 Frontend computeGrid không sắp xếp g.list theo (row, start) nên báo sai kim đầu tiên
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/knit/engine.ts:227-236`, `frontend/src/lib/knit/checks.ts:29-30`
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `unsorted_color_float_order_7g` trong `checks.test.ts` và `shared_checks.test.ts`).
  - Lưới `[[1, 2, 2, 2, 2, 2, 1, 0, 2, 2, 2, 2, 2, 0]]` (7G): đoạn float ở kim 2 (màu 1) đứng trước đoạn float ở kim 9 (màu 0).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `computeGrid` duyệt khóa màu `pos` theo thứ tự số `0` trước `1`, đẩy `[0, 8, 12]` trước `[0, 1, 5]`. Vì không sort lại `g.list`, `checks.ts` lấy `g.list[0]` và báo *"đầu tiên ở hàng 1, kim 9"* (lệch so với `find_floats` ở Python trả `start=1`, tức kim 2).
  - Mong đợi (`backend/engine/float_check.py:24,35` & `04-dac-ta-phan-mem.md` mục 4 K8): Danh sách float sắp xếp theo `(row, start)` để hiển thị đúng vị trí lỗi đầu tiên.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-005: g.list is ordered by colour key rather than (row, start)`, `actual: [8, 1]`, `expected: [1, 8]`.
- Gợi ý giải pháp: Sắp xếp `list.sort((a, b) => a[0] - b[0] || a[1] - b[1])` cuối `computeGrid` (hoặc theo thứ tự `rowNo` nếu hiển thị từ dưới lên).
- Trạng thái: Đã sửa PR #59

### AG-006 Đánh số hàng không nhất quán giữa locate.py, tech_sheet.py và frontend/export.py
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/engine/locate.py:58,103`, `backend/engine/tech_sheet.py:110`, `backend/app/api/export.py:88`, `frontend/src/lib/knit/checks.ts:13`
- Cách tái hiện:
  - Chạy `cd backend && .venv/bin/pytest -rx -q tests/test_knit_checks_log.py -k ag006`.
  - Kiểm tra cùng lưới 3 hàng có lỗi ở hàng trên cùng (`r=0`): `locate.py` ghi `Hàng 0` (0-based trên→dưới), `tech_sheet.py` in `{i["row"] + 1}` = `1` (1-based trên→dưới), còn `checks.ts` (`rowNo = P.H - r`) và `api/export.py:88` (`len(per_row) - idx`) tính = `3` (1-based dưới→lên).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Ba nơi báo 3 số hàng khác nhau cho cùng 1 mũi lỗi.
  - Mong đợi (`tech_sheet.py:120` & `api/export.py:124` — *"Hàng dệt đầu tiên nằm ở dưới cùng ảnh"*): Thống nhất một quy ước đánh số hàng hiển thị cho thợ máy giữa phiếu thông số và giao diện Studio.
- Bằng chứng:
  - Pytest strict xfail: `XFAIL tests/test_knit_checks_log.py::test_xfail_ag006_locate_row_numbering_is_bottom_up_1based` (`assert 0 == 3` fail).
- Gợi ý giải pháp: Giữ tọa độ nội bộ 0-based trên→dưới nhưng chuẩn hóa hàm đổi ra số hàng dệt (1-based dưới→lên) ở cả `tech_sheet.py` và thông báo `locate.py` (hoặc ghi rõ tọa độ trên phiếu).
- Trạng thái: Đã sửa PR #78

### AG-007 Mẫu samples/bmp/jacquard_7g_*.bmp ghi float <= 5 nhưng thực tế có 385 đoạn > 5
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí: `samples/bmp/README.md:9`, `backend/scripts/make_bmp_samples.py:75-92`
- Cách tái hiện:
  - Chạy `cd backend && .venv/bin/pytest -rx -q tests/test_knit_checks_log.py -k ag007`
  - Hoặc chạy `.venv/bin/python -c "from scripts.make_bmp_samples import jacquard_7g; from engine.float_check import find_floats; g,_=jacquard_7g(); print(len(find_floats(g,5)), find_floats(g,5)[:3])"`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `find_floats(jacquard_7g()[0], 5)` trả về **385 đoạn float > 5 mũi** (và 551 đoạn > 4 mũi ở ngưỡng mặc định 7G), ngay từ hàng 3 (`length=9` giữa các đỉnh hình thoi lặp 10 mũi và dải hộp chữ `"7G"` dài 16 mũi).
  - Mong đợi (spec A4 K1 & `samples/bmp/README.md:9`): Mẫu hiệu chuẩn `jacquard_7g` giữ `float ≤ 5 kim` đúng như mô tả gửi thợ máy nạp thử ở G0, hoặc tài liệu phải ghi đúng thực tế lưới.
- Bằng chứng:
  - Pytest strict xfail: `XFAIL tests/test_knit_checks_log.py::test_xfail_ag007_jacquard_7g_sample_keeps_floats_le_5`.
  - Output mẫu: `[FloatRun(row=3, start=6, length=9, color=1), FloatRun(row=3, start=16, length=9, color=1), ...]`.
- Gợi ý giải pháp: Cập nhật lại mô tả `samples/bmp/README.md` (hoặc sửa mẫu hiệu chuẩn `jacquard_7g` sau khi qua G0 nếu cần mẫu thật không vượt float).
- Trạng thái: Đã sửa PR #68

### AG-008 checks.ts báo ok toàn bộ cho lưới rỗng 0x0 và ưu tiên g.list trước chế độ bag
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/knit/checks.ts:18-32`
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `empty grids` và `empty_0x0_7g`).
  - Truyền `P` có `W=0, H=0` vào `computeGrid` + `checkGrid`, hoặc truyền `g.list = [[0, 1, 5]]` kèm `set.back = "bag"` trực tiếp vào `checkGrid`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Với `0×0`, `checkGrid` trả `ok` cho cả 4 mục (`Khổ lưới với máy`, `Số màu mỗi hàng`, `Bo 1×1`, `Float dài`); với `g.list` có sẵn + `set.back="bag"`, nhánh `if (g.list.length)` chạy trước `else if (set.back === "bag")` nên vẫn báo cảnh báo float.
  - Mong đợi: Lưới rỗng (`W <= 0 || H <= 0`) phải báo lỗi chặn như API backend (`422`), và khi `set.back === "bag"` thì `checkGrid` luôn coi là không kiểm float kể cả khi gọi độc lập.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-008: checks.ts accepts empty 0x0 grid as ok and checks g.list.length before set.back==='bag'`.
- Gợi ý giải pháp: Kiểm tra `P.W < 1 || P.H < 1` đầu `checkGrid` để trả `err`, và đổi thứ tự nhánh thành `if (set.back === "bag") ... else if (g.list.length) ...`.
- Trạng thái: Đã sửa PR #79

### AG-009 Frontend toGauge bỏ qua float_limits riêng theo kiểu mặt sau từ machines.json
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/api.ts:57-74`, `frontend/src/lib/knit/types.ts:7-22` (đối chiếu `backend/engine/locate.py:41-44` & `presets/machines.json`)
- Cách tái hiện:
  - Chạy `cd frontend && npm test` (ca `toGauge should preserve per-back-style float_limits from MachinePreset`).
  - Nạp `MachinePreset` có `float_limits.birdseye.value = 9` qua `toGauge()`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `toGauge` chỉ lấy `m.float_max_stitches.value`, hoàn toàn bỏ qua `float_limits` (`birdseye`, `ladder`), nên UI sẽ dùng sai ngưỡng float nếu xưởng chốt ngưỡng riêng cho từng kiểu mặt sau ở G0.
  - Mong đợi (`docs/ky-thuat/04-dac-ta-phan-mem.md` mục 4 K8 & mục 9): Ngưỡng float theo `back_style` đồng bộ giữa preset backend và UI frontend.
- Bằng chứng:
  - Node test todo xfail: `not ok ... # TODO xfail AG-009: frontend/src/lib/api.ts toGauge drops float_limits for birdseye/ladder`.
- Gợi ý giải pháp: Thêm trường `floatLimits` vào `MachinePreset`/`GaugeInfo` ở `api.ts` và `types.ts`, đồng bộ với `CheckLimits.from_preset`.
- Trạng thái: Đã sửa PR #59

### AG-010 VariantsView báo nhầm lỗi mất kết nối khi saveDoc thất bại lúc server đang online
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:41 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/VariantsView.tsx:40-49`, màn hình `#phuong-an` → `#studio`
- Cách tái hiện:
  1. Chạy app có kết nối backend (`app.online === true`, thư viện nạp 6 mẫu bình thường).
  2. Tại `#phuong-an`, bấm `Chọn và mở Studio` khi `POST /api/projects` trong `saveDoc` bị lỗi HTTP (trong phiên E2E bị sandbox trả 403 trước khi tới VM).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `VariantsView.tsx:41` nuốt mọi exception từ `saveDoc`, giữ `saved = false`, mở Studio ở trạng thái `Chưa lưu`, và hiện toast `"Đã tạo “...”. Chưa lưu được vì chưa kết nối máy chủ."` dù server đang online và API khác (`GET /api/machines`, `GET /api/projects`) vẫn chạy `200 OK`.
  - Mong đợi: Hiển thị đúng thông báo lỗi từ `ApiError.message` khi server online nhưng lưu thất bại, chỉ báo mất kết nối khi `app.online === false` hoặc `err.status === 0`.
- Bằng chứng:
  - Log proxy E2E (`task-331.log`) xác nhận backend trả `200`/`201` cho màn Thư viện, nhưng Studio vẫn ghi `Chưa lưu` (`docs/test-log/img/ag-001-studio-7g-1280.png`).
- Gợi ý giải pháp: Bắt `e` trong `catch (e)` của `VariantsView.tsx:41` để phân biệt lỗi mạng (`status === 0`) với lỗi HTTP (`4xx`/`5xx`) trong toast.
- Trạng thái: Đã sửa PR #67

### AG-011 Tập luật kiểm và thuật toán denoise giữa Python và TypeScript chưa đồng bộ
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:44 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/engine/locate.py:79-117`, `backend/engine/denoise.py:31-51`, `frontend/src/lib/knit/checks.ts:16-40`, `frontend/src/lib/knit/engine.ts:186-243`
- Cách tái hiện:
  - Chạy `backend/.venv/bin/python scripts/compare_py_ts_checks.py` (10/22 ca lệch).
  - Truyền lưới `1×1` (`[[0]]`) vào cả hai bên: Python báo `SMALL_CLUSTER`, TS không báo; truyền lưới `337` kim 7G: TS báo `bed_width` lỗi chặn, `locate.check_grid` ở Python không kiểm khổ kim (chỉ `api/export.py:80-83` mới kiểm).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: (1) `locate.py` kiểm `SMALL_CLUSTER` nhưng chưa kiểm khổ kim và chưa đọc lớp mũi `S` (tuck `11`/`12`, `adjacent_tuck`, `ribBad`); (2) `checks.ts` kiểm khổ kim & lớp mũi nhưng bỏ qua `SMALL_CLUSTER`; (3) `denoise.py` chạy tối đa 4 lượt ưu tiên cụm nhỏ nhất trước, còn `engine.ts` chạy 1 lượt quét tuyến tính.
  - Mong đợi (`04-dac-ta-phan-mem.md` mục 3–4): Kết quả kiểm lỗi giữa bản xem trước nhanh trên trình duyệt và bản kiểm lại ở backend thống nhất về điều kiện chặn.
- Bằng chứng:
  - Parity script: `single_stitch_1x1_7g | Py ['SMALL_CLUSTER:verify'] | TS col=ok`, `Summary: 12 match, 10 diverge out of 22 cases`.
- Gợi ý giải pháp: Ghi rõ trong spec những kiểm tra nào chỉ chạy ở Python vs TS, hoặc bổ sung kiểm khổ kim vào `locate.check_grid` và đồng bộ rule sau G0.
- Trạng thái: Đã sửa PR #163 (SMALL_CLUSTER và denoise 4 lượt khớp ở TS; khổ kim thêm vào Python, tùy chọn; kiểm lớp mũi tuck/rib chỉ ở TS, đã ghi ở `docs/ky-thuat/04`)

### AG-012 Lệch nhãn nút tự chèn mũi bắt sợi giữa Studio và màn Xuất xưởng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:42 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/StudioView.tsx:646` và `frontend/src/components/views/ExportView.tsx:103`
- Cách tái hiện:
  1. Ở Studio (`#studio`), hạ ngưỡng float xuống 3 để hiện cảnh báo `Float dài` trong tab `AI kiểm`: nút hành động ghi `"Để engine chèn mũi bắt sợi"`.
  2. Sang màn `Xuất xưởng` (`#xuat`) khi vẫn còn float: nút gọi cùng hàm `autoTuck` lại ghi `"Tự bắt sợi"`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Cùng một thao tác gọi `autoTuck` nhưng hai màn hình dùng 2 nhãn nút khác nhau (và bản `AI kiểm` dài, gây khó nhận biết nhanh cho thợ).
  - Mong đợi (spec A3): Thống nhất một nhãn ngắn gọn, dễ hiểu giữa Studio và `Xuất xưởng`.
- Bằng chứng:
  - `StudioView.tsx:646`: `{t("Để engine chèn mũi bắt sợi")}` (`docs/test-log/img/e2e-12g-float-check.png`); `ExportView.tsx:103`: `{t("Tự bắt sợi")}`.
- Gợi ý giải pháp: Đồng bộ cả hai chỗ dùng chung một nhãn (ví dụ `"Tự chèn mũi bắt sợi"`).
- Trạng thái: Đã sửa (PR #112, #130; `rules.py:252` sửa 11/12)

### AG-013 CI chưa chạy frontend unit test và chưa test được scripts/start.ps1 trên VM Linux
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 09:45 (UTC+7), VM Linux (Antigravity devbox)
- Loại: Thiếu test
- Mức độ: Thấp
- Vị trí: `.github/workflows/ci.yml`, `scripts/start.ps1`, `frontend/package.json`
- Cách tái hiện:
  - Trên nền `main` gốc (`873f4cd`), `frontend/package.json` chưa có script `test` và `.github/workflows/ci.yml` chỉ chạy `npm run lint` + `npm run build`.
  - Chạy E2E trên VM Linux: không thể thực thi `scripts/start.ps1` (dùng PowerShell Windows `Get-NetTCPConnection`, `.venv\Scripts\python.exe`, `cmd.exe`), và trong sandbox trình duyệt nút `Tạo gói .zip` (7G và 12G) bị proxy sandbox ngoài VM chặn HTTP 403 (`0` request tới uvicorn/proxy; đã kiểm bù xuất 7G/12G 8-bit & 24-bit qua FastAPI `TestClient`).
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Đã thêm `npm test` chạy 36 ca cho frontend không cần cài dependency ngoài, nhưng CI chưa kích hoạt `npm test`, và luồng bấm tải `.zip` qua `scripts/start.ps1` cần kiểm lại trên máy Windows thật.
  - Mong đợi: CI chạy tự động cả `pytest -q` lẫn `npm test`; luồng `scripts/start.ps1` → tạo mẫu → kiểm lỗi → tải `.zip` 7G/12G được xác nhận trên Windows.
- Bằng chứng:
  - Ảnh lỗi 403 trên sandbox trình duyệt ở màn `Xuất xưởng` 7G: `docs/test-log/img/e2e-7g-export.png` (0 request ở `task-331.log`).
  - Kết quả kiểm bù API `TestClient`: `7G-QATESTLOG7GBODY.zip` (`140×248` 8-bit `BI_RGB`, `35.798 B`) và `12G-QABASELINEBOCO12G.zip` (`188×54` 8-bit `BI_RGB`, `11.230 B`) đều xuất hợp lệ.
- Gợi ý giải pháp: Thêm `run: npm test` vào job `frontend` trong `.github/workflows/ci.yml` và nhờ David chạy thử lại nút `Tạo gói .zip` trên Windows bằng `scripts\start.ps1`.
- Trạng thái: Đã sửa (PR #61 bật CI `npm test`; `start.ps1 -Rebuild` và gói .zip kiểm tay trên laptop 11/12)

### AG-014 Mã 6/7 gán nhóm và nhãn transfer thay vì move (và dùng cho hàng chéo vặn thừng)
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:93-108`, `frontend/src/lib/i18n/en.ts:184-185`, `frontend/src/components/views/StudioView.tsx:218`, `backend/engine/subpatterns.py:12-13,177-180`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (Ý chính dòng 9, mục 2 dòng 30, mục 6 dòng 103); nguồn cũ `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md` mục 1
- Cách tái hiện: Đối chiếu định nghĩa `code: 6`, `code: 7` trong `stitch-codes.json` và mã khe `cable_simple` trong `subpatterns.py` với bảng mã mục 2 của `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `stitch-codes.json:93-108` đặt mã `6` và `7` ở `"group": "transfer"`, nhãn `"Dệt phải + chuyển sang trái 1"` / `"Front knit + transfer 1 left"` và `"Dệt phải + chuyển sang phải 1"` / `"Front knit + transfer 1 right"`; `StudioView.tsx:218` vẽ chung ký hiệu chéo cho `20, 30, 6, 7`; `subpatterns.py:12-13,180` gán mã `6` cho khe `"Hàng chéo"` của `cable_simple` (`stitch_codes=(1, 2, 6)`); `en.ts:184-185` còn khóa cũ `"Dệt phải + chuyển sang phải/trái": "Knit + transfer to the right/left"`.
  - Trong tài liệu `02` mục 2 dòng 30 (`[Đã kiểm chứng]` theo Help KnitPaint, và mã `6` xuất hiện ở cả 12 file `pm.zip`): ghi `6, 7` là **`Front knit + move 1P trái/phải`** (nhóm dịch chuyển/racking); mục 6 dòng 103 liệt kê việc cần sửa `"transfer"` thành `"move"` sau G0.
- Bằng chứng:
  - `stitch-codes.json:94-97`: `"code": 6, "group": "transfer", "vi": "Dệt phải + chuyển sang trái 1", "en": "Front knit + transfer 1 left"`.
  - `02-bang-ma-va-option-line.md:30`: `| 6, 7 | Front knit + **move** 1P trái/phải | 6 có | ghi "transfer" | **Lệch**: help gọi là move; cần sửa nhãn |`.
- Gợi ý giải pháp: Sau G0 khi đối chiếu bản KnitPaint thật ở xưởng, đổi nhóm/nhãn mã `6`/`7` sang `move` và rà lại mã dùng trong `cable_simple` cùng khóa `en.ts`.
- Trạng thái: Đã sửa (PR #66/#67; Studio vẽ riêng mã dịch 6/7/8 và chuyển 80/90 ở PR #158, BUG-004; mã 20/30 theo AG-015)

### AG-016 Mã 101/102 ghi nhãn split F→B/B→F và ghi chú "không liệt kê" lệch với Help "Front/back split knit"
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:317-336`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` (Ý chính dòng 9, mục 2 dòng 44, mục 6 dòng 103); `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md` mục 4 dòng 67
- Cách tái hiện: So sánh `code: 101`, `code: 102` trong `stitch-codes.json` với dòng 44 mục 2 của `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `stitch-codes.json:317-336` đặt `101`/`102` vào `group: "transfer"`, nhãn `"Chia mũi trước → sau (split)"` / `"Split front to back"` và `"Chia mũi sau → trước (split)"` / `"Split back to front"`, kèm ghi chú *"Theo knitout_to_dat_python; tài liệu KnitPaint không liệt kê"*.
  - Trong tài liệu `02` mục 2 dòng 44: Help KnitPaint có liệt kê `101, 102` là **`Front/back split knit`** (thuộc nhóm `101, 102, 106–109, 126–129`), và mục 6 dòng 103 ghi cần sửa nhãn `"split F→B"` thành `"split knit"` sau G0.
- Bằng chứng:
  - `stitch-codes.json:318-325`: `"code": 101, "en": "Split front to back", "note": "Theo knitout_to_dat_python; tài liệu KnitPaint không liệt kê."`.
  - `02-bang-ma-va-option-line.md:44`: `| 101, 102 | Front/back **split knit** (nhóm 101, 102, 106–109, 126–129) | | ghi "split F→B" | Sửa nhãn |`.
- Gợi ý giải pháp: Sau G0, sửa nhãn `101/102` theo bảng KnitPaint xưởng và cập nhật lại ghi chú nguồn cho khớp Help.
- Trạng thái: Đã sửa PR #66

### AG-022 Nhãn tiếng Việt/Anh không thống nhất (mặt phải/trước) và có khóa trùng/thừa bị ghi đè trong en.ts
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Thấp
- Vị trí:
  - Code: `frontend/src/lib/knit/stitch-codes.json:44-61,96-129,166-255,270-311`, `frontend/src/lib/i18n/en.ts:97-98,101,113-114,182-185,497,923-925`, `frontend/src/lib/knit/stitchCodes.ts:22-28`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 2 (dòng 25–48)
- Cách tái hiện: Tìm các chuỗi nhãn của `stitch-codes.json` bên trong `frontend/src/lib/i18n/en.ts` và đối chiếu cách dịch `Front`/`Back` giữa các mã trong `stitch-codes.json`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong `en.ts`, có 8 khóa viết tay trùng hệt khóa `vi` của `stitch-codes.json` nhưng khác bản tiếng Anh (`97` `"Tuck back"` vs `"Back tuck"`, `98` `"Tuck front"` vs `"Front tuck"`, `101` `"Miss (yarn runs past)"` vs `"Miss (yarn passes)"`, `113-114` mũi tên `→` vs `to`, `182` `"Knit (right side)"` vs `"Front knit (jersey)"`, `183` `"Purl (wrong side)"` vs `"Back knit (reverse jersey)"`, `497` `"Empty (not knitted)"` vs `"Empty (no stitch)"`) và bị `...CODE_EN` ở dòng `923` ghi đè toàn bộ; ngoài ra dòng `184-185` (`"Dệt phải + chuyển sang phải/trái"`) là khóa thừa không còn khớp chuỗi có số `1` trong `stitch-codes.json:96,104`.
  - Trong `stitch-codes.json`, cùng khái niệm `Front` / `Back` (giường kim trước / sau trong Help KnitPaint) được dịch hai kiểu khác nhau: nhóm `1, 2, 6, 7, 9, 61, 71, 91–95` dùng *"mặt phải / mặt trái"*, còn nhóm `11, 12, 14, 15, 17, 18, 41, 42, 51, 52, 116–119, 216–217` dùng *"mặt trước / mặt sau"*.
- Bằng chứng:
  - `en.ts:97-98,101,113-114,182-185,497,923` và `stitch-codes.json:52,60,120,128,174,182`.
- Gợi ý giải pháp: Dọn các khóa dịch tay bị ghi đè/thừa trong `en.ts` và thống nhất quy ước dịch `Front`/`Back` (mặt trước/sau hay phải/trái) khi rà lại bảng mã sau G0.
- Trạng thái: Đã sửa (PR #67 dọn `en.ts`; 16/12 chốt "mặt trước/mặt sau", đổi nhãn mã 1, 2 trong `stitch-codes.json`)

### AG-023 autoTuck và AI giải thích dùng mã 11 (Front tuck) cho float mặt sau trong khi tài liệu tham khảo nêu mã 12 (Back tuck)
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 12:35 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Nghi vấn
- Vị trí:
  - Code: `frontend/src/lib/knit/engine.ts:259-260`, `backend/app/ai/rules.py:244`
  - Tài liệu: `docs/ky-thuat/02-bang-ma-va-option-line.md` mục 2 dòng 33; `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md` mục 3 Ví dụ 2
- Cách tái hiện: Kiểm tra hàm `autoTuck` trong `frontend/src/lib/knit/engine.ts` và hàm `explain` (`kind == "float"`) trong `backend/app/ai/rules.py`, đối chiếu với Ví dụ 2 trong tài liệu tham khảo bảng mã KnitPaint.
- Thực tế / Mong đợi (dẫn mục spec):
  - Trong code: `engine.ts:259-260` khi xử lý float mặt sau luôn ghi cứng mã **`11`** (`Front tuck`); `rules.py:244` cũng giải thích dùng mã **`11`** (*"engine chia đều mũi bắt sợi (mã 11) vào giữa đoạn dài"* — đồng thời câu này vẫn ghi tên nút cũ `"Để AI chèn mũi bắt sợi"`, khác nhãn nút hiện tại).
  - Trong tài liệu: `bang-ma-knitpaint-va-option-line.md` mục 3 Ví dụ 2 mô tả bắt sợi đoạn float mặt sau chèn **`12` (`Back tuck`)** ở giường sau; còn `02-bang-ma-va-option-line.md:33` ghi mã `12` chưa có trong 12 file `pm.zip` và ghi chú `K9 vẫn thử nghiệm` (`[Nội bộ/giả định]`).
- Bằng chứng:
  - `engine.ts:259`: `if (p >= 0) { S[r][p] = 11; add.push([r, p, 11]); cur.push([r, p, 11]); }`.
  - `rules.py:244`: `"Bấm “Để AI chèn mũi bắt sợi”: engine chia đều mũi bắt sợi (mã 11)..."`.
  - `02-bang-ma-va-option-line.md:33`: `| 11, 12 | Front tuck, back tuck | | khớp | 12 không có trong pm.zip; K9 vẫn thử nghiệm |`.
- Gợi ý giải pháp: Giữ nguyên mã `11` chờ xưởng xác nhận K9 khi dệt thử ở G0 xem máy dùng `11` hay `12` cho mũi bắt sợi mặt sau Jacquard.
- Kết luận (23/12/2026, đối chiếu Help A-56 và mã thật `LIntarsia.dll`): mũi bắt sợi nằm cùng giường với vòng của kim. Nền mã 1 thì `11` đúng, tài liệu tham khảo ghi `12` là sai; nền mã 2 (hàng bo) phải là `12`, `autoTuck` trước đó ghi `11`. Chưa mở KnitPaint, chưa dệt; dải thử sợi dài 12G (26–27/12) là lần kiểm đầu.
- Trạng thái: Đã sửa (23/12): kim mã 1 bắt sợi bằng 11, kim mã 2 bằng 12 (`docs/ky-thuat/02` mục 2.1)

### AG-024 API POST /api/projects từ chối 7 loại chi tiết mới của Wizard (Sản phẩm → Chi tiết) bằng HTTP 422
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Bug
- Mức độ: Cao
- Mức tin cậy nguồn đối chứng: Code đang chạy (bậc 3) tự mâu thuẫn giữa frontend và backend; Spec A3 (bậc 4) đứng về phía danh sách chi tiết mới của frontend.
- Vị trí: `backend/app/api/projects.py:22`, `frontend/src/lib/knit/types.ts:2`, `frontend/src/lib/knit/constants.ts:18-26,38-46`, `frontend/src/lib/knit/docio.ts:12`, `frontend/src/components/views/ExportView.tsx:64`, `docs/spec-knit-ai-design.html:311` (A3 mục 1)
- Cách tái hiện:
  - Chạy lệnh đọc/kiểm:
    ```bash
    python3 -c 'import sys; sys.path.insert(0, "backend"); from app.api.projects import ProjectIn
    for pc in ["front","back","sleeve","placket","hemband","scarf","free"]:
        try: ProjectIn(name="T",gauge="12G",piece=pc,wcm=48,hcm=62,needles=100,rows=100,data={}); print(pc,"OK")
        except Exception as e: print(pc,"422:",e.errors()[0]["msg"])'
    ```
  - Hoặc trong Wizard bước 3 chọn `Áo polo` → `Thân trước` (`piece="front"`), `Thân sau` (`back`), `Tay` (`sleeve`), `Nẹp` (`placket`), `Bo gấu` (`hemband`), `Khăn quàng` (`scarf`) hoặc `Tự đặt khổ` (`free`) rồi bấm `Chọn và mở Studio` / `Lưu` / `Tạo gói .zip`.
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Frontend gửi `P.piece` nằm trong 13 `PieceId`, nhưng `ProjectIn` ở `backend/app/api/projects.py:22` chỉ chấp nhận 6 giá trị cũ, nên cả 7 chi tiết mới đều bị từ chối với HTTP 422; vì `ExportView.tsx:64` gọi `saveDoc()` trước khi gọi `/api/export/package`, các chi tiết này vừa không lưu được vào Thư viện vừa không xuất được `.zip`.
  - Mong đợi (Spec A3 mục 1, `docs/spec-knit-ai-design.html:311`): Người dùng chọn Sản phẩm → Chi tiết (thân trước/sau, tay, bo, nẹp, khăn...) rồi lưu vào thư viện và xuất xưởng bình thường.
- Bằng chứng:
  - Phía 1 (`frontend/src/lib/knit/types.ts:2` + `docio.ts:12` + `spec` A3 `:311`):
    - `types.ts:2`: `export type PieceId = "polo" | "cuff" | "body" | "vest" | "uneck" | "vneck" | "front" | "back" | "sleeve" | "placket" | "hemband" | "scarf" | "free";`
    - `docio.ts:12`: `name: P.name.slice(0, 120), customer: P.customer.slice(0, 120), gauge: P.gauge, piece: P.piece,`
    - `docs/spec-knit-ai-design.html:311`: `Bước 3 chọn Sản phẩm (áo cổ tròn, polo, cổ V, cổ U, sát nách, cardigan, khăn) rồi Chi tiết (thân trước/sau, tay, bo, nẹp…).`
  - Phía 2 (`backend/app/api/projects.py:22`):
    - `piece: Literal["polo", "cuff", "body", "vest", "uneck", "vneck"]`
  - Output tái hiện: cả 7 giá trị `front, back, sleeve, placket, hemband, scarf, free` đều trả `422: Input should be 'polo', 'cuff', 'body', 'vest', 'uneck' or 'vneck'`.
- Gợi ý giải pháp: Mở rộng `Literal[...]` của trường `piece` trong `backend/app/api/projects.py:22` (và kiểm tra `test_projects_export.py`) khớp đủ 13 giá trị `PieceId` của frontend.
- Trạng thái: Đã sửa PR #77 (kiểm chéo PR #112)

### AG-025 Quy ước hàng 0 của lưới màu mâu thuẫn giữa đặc tả/engine (đáy→đỉnh) với BMP export/API/frontend (trên→dưới)
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn đối chứng: Code đang chạy (bậc 3) tự mâu thuẫn giữa hai nhóm module; tài liệu nội bộ `04` (bậc 4) chỉ ghi quy ước đáy→đỉnh. (Liên quan nhưng khác `AG-006`: `AG-006` chỉ ghi nhận lệch đánh số hiển thị; mục này là mâu thuẫn **hệ tọa độ mô hình dữ liệu hàng 0** giữa các module và đặc tả.)
- Vị trí: `docs/ky-thuat/04-dac-ta-phan-mem.md:26`, `backend/engine/__init__.py:10-11`, `backend/engine/subpatterns.py:111-112`, `backend/engine/shaping.py:8`, `backend/engine/bmp_export.py:111-112,142`, `backend/app/api/export.py:54`, `backend/app/api/grid.py:73,86`, `frontend/src/lib/knit/types.ts:5`
- Cách tái hiện:
  ```bash
  rg -n "hàng 0|row 0|lật dọc|bottom-up" docs/ky-thuat/04-dac-ta-phan-mem.md backend/engine/__init__.py backend/engine/subpatterns.py backend/engine/shaping.py backend/engine/bmp_export.py backend/app/api/export.py frontend/src/lib/knit/types.ts
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Tài liệu `04` mục 2 (`:26`), `engine/__init__.py`, `subpatterns.py` (lật ngược chữ `[::-1]` ở dòng 129) và `shaping.py` quy ước **hàng 0 = hàng dệt đầu tiên (đáy mảnh)**; ngược lại `bmp_export.py` (lật `body[::-1]` ở dòng 142 để ghi BMP đáy→đỉnh), `api/export.py`, `api/grid.py` (đọc trực tiếp ảnh PIL không lật) và `frontend` quy ước **hàng 0 = hàng trên cùng trên màn hình**. Nếu đưa kết quả của `subpatterns.build_text` hoặc `shaping.Plan.mask()` thẳng vào `bmp_export.encode_bmp` hoặc `preview.render_png`, chữ/dáng áo sẽ bị lật ngược đầu.
  - Mong đợi (`04-dac-ta-phan-mem.md` mục 2): Có một quy ước trục dọc thống nhất cho lưới dữ liệu, hoặc tài liệu phải ghi rõ module nào dùng tọa độ màn hình (trên→đưới) và module nào dùng tọa độ dệt (đáy→đỉnh) cùng điểm chuyển đổi.
- Bằng chứng:
  - Phía 1 (Đáy → đỉnh):
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:26`: `- **Lưới màu**: mảng 2D \`int\` (số hàng × số kim); phần tử là chỉ số trong bảng màu sợi; **hàng 0 là hàng dệt đầu tiên** (\`engine/__init__.py\`).`
    - `backend/engine/__init__.py:11`: `mỗi phần tử là chỉ số màu trong bảng màu sợi; hàng 0 là hàng dệt đầu tiên.`
    - `backend/engine/subpatterns.py:111-112`: `Hàng 0 ở trên cùng của chữ nhưng lưới dệt đánh số từ hàng dệt đầu tiên, nên chữ được lật dọc để đọc đúng chiều sau khi dệt.`
    - `backend/engine/shaping.py:8`: `- Hàng 0 là hàng dệt đầu tiên (đáy gấu/bo tay);`
  - Phía 2 (Trên → dưới):
    - `backend/engine/bmp_export.py:111-112`: `` ``grid[row][needle]`` holds a palette index; row 0 is the top row as seen on screen (it is written last, BMP being bottom-up). ``
    - `backend/app/api/export.py:54`: `grid: list[list[int]] = Field(min_length=1, description="grid[hàng][kim], hàng 0 ở trên; -1 = ngoài mảnh")`
    - `frontend/src/lib/knit/types.ts:5`: `/** [hàng, kim, giá trị]: hàng 0 là hàng trên cùng trên màn hình. */`
- Gợi ý giải pháp: Ghi rõ quy ước tọa độ theo từng tầng trong `04-dac-ta-phan-mem.md` (và `engine/__init__.py`), đồng thời thống nhất hàm chuyển đổi trước khi nối `subpatterns`/`shaping` với `bmp_export` và Studio sau G0.
- Trạng thái: Đã sửa PR #78

### AG-026 Thứ tự thực thi K5 (ép số màu/hàng) và K6–K7 (khử nhiễu) trong api/grid.py đảo so với đặc tả 04, spec A2 và engine/__init__.py
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn đối chứng: Code đang chạy `backend/app/api/grid.py` (bậc 3) > Spec A2 và `docs/ky-thuat/04-dac-ta-phan-mem.md` (bậc 4).
- Vị trí: `backend/app/api/grid.py:86-98`, `backend/engine/resample.py:8,46-52`, `backend/engine/__init__.py:3-8`, `docs/ky-thuat/04-dac-ta-phan-mem.md:7,34,40-42,55`, `docs/spec-knit-ai-design.html:291` (A2 bước 4)
- Cách tái hiện:
  ```bash
  sed -n '86,98p' backend/app/api/grid.py && sed -n '3,9p' backend/engine/__init__.py && sed -n '34,45p' docs/ky-thuat/04-dac-ta-phan-mem.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Trong `api/grid.py:86-97`, pipeline chạy thực tế theo thứ tự **`K2 (resample_to_grid) → K3 (quantize_lab) → merge_similar_colors → K6 (remove_small_clusters) → K7 (mode_filter_preserve_lines) → K5 (enforce_row_color_limit) → K8 (check_grid)`**, cố ý đặt **K5 sau K6–K7** để bước khử nhiễu không làm hàng vượt lại giới hạn cò sợi. Ngoài ra `resample.py:46-51` có bước thu sơ bộ `INTER_AREA` về `≤ 4×` lưới đích (`PRESHRINK = 4`) trước khi chạy `bilateralFilter` — không được ghi ở `04` mục 4 K2 (`:55`). Trong khi đó `04-dac-ta-phan-mem.md`, `engine/__init__.py` và Spec A2 đều ghi cứng thứ tự `K3–K5` trước rồi mới `K6, K7`.
  - Mong đợi (`04-dac-ta-phan-mem.md:3`): Tài liệu đặc tả phần mềm phải phản ánh đúng thứ tự thực thi thật của pipeline trong code (hoặc nêu rõ vì sao K5 chạy sau K6–K7 ở `api/grid.py`).
- Bằng chứng:
  - Phía 1 (Code đang chạy — bậc 3):
    - `backend/app/api/grid.py:91-97`:
      `# Khử nhiễu (K6, K7) trước, ép số màu/hàng (K5) sau cùng để không bị lọc làm vượt cò sợi.`
      `if denoise: grid = remove_small_clusters(grid, limits.min_cluster)`
      `if smooth: grid = mode_filter_preserve_lines(grid)`
      `if enforce_row_limit: grid = enforce_row_color_limit(grid, palette, limits.max_colors)`
    - `backend/engine/resample.py:46-51`: `th, tw = rows * PRESHRINK, needles * PRESHRINK` → `cv2.resize(..., INTER_AREA)` → `cv2.bilateralFilter(img, d=5, sigmaColor=40, sigmaSpace=5)`.
  - Phía 2 (Tài liệu nội bộ — bậc 4):
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:7`: `Engine chạy theo thứ tự cố định: về lưới (K2) → giảm màu (K3–K5) → khử nhiễu (K6, K7) → kiểm float (K8) → xuất.` (và `:34,41-42`).
    - `docs/spec-knit-ai-design.html:291`: `4. Giảm màu & Lọc: Gom màu CIELAB (K-Means++ / bảng sợi), ép K_row, lọc CCA + Mode Filter`
    - `backend/engine/__init__.py:5-6`: `2. quantize – giảm màu CIELAB, ép màu/hàng (K3, K4, K5)` / `3. denoise – khử nhiễu CCA + Mode filter (K6, K7)`.
- Gợi ý giải pháp: Cập nhật `docs/ky-thuat/04-dac-ta-phan-mem.md`, `backend/engine/__init__.py` và Spec A2 mô tả đúng thứ tự thực thi `K2 (preshrink 4× → bilateral → INTER_AREA) → K3 (+ merge_similar_colors) → K6–K7 → K5 → K8`.
- Trạng thái: Đã sửa PR #84

### AG-027 K9 (Auto-Tuck) ghi "Chưa code / Thử nghiệm, tắt mặc định" nhưng đã code và chạy mặc định ở Phương án B
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn đối chứng: Code đang chạy ở frontend (bậc 3) > Spec A4, `docs/ky-thuat/04-dac-ta-phan-mem.md` và `docs/sdlc/01-ba-user-stories.md` (bậc 4). (Bổ sung khía cạnh khác với `AG-023`: `AG-023` chỉ so mã `11` vs `12`; mục này là sai lệch trạng thái "chưa code / tắt mặc định".)
- Vị trí: `frontend/src/lib/knit/engine.ts:247-267`, `frontend/src/lib/knit/variants.ts:15,21`, `frontend/src/lib/knit/docio.ts:43`, `frontend/src/components/views/StudioView.tsx:150,646`, `frontend/src/components/views/ExportView.tsx:50,103`, `docs/spec-knit-ai-design.html:348-349` (A4 K9), `docs/ky-thuat/04-dac-ta-phan-mem.md:62`, `docs/sdlc/01-ba-user-stories.md:73`
- Cách tái hiện:
  ```bash
  rg -n "autoTuck" frontend/src/ && rg -n "K9" docs/spec-knit-ai-design.html docs/ky-thuat/04-dac-ta-phan-mem.md docs/sdlc/01-ba-user-stories.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Spec A4 (`:348-349`) xếp K9 vào nhóm `"Thử nghiệm, tắt mặc định ở MVP"`, trạng thái `"Chưa code"` và ghi `"Chỉ bật sau khi thợ máy xác nhận tương thích với KnitPaint"`; `04-dac-ta-phan-mem.md:62` cũng ghi `"Chưa code, thử nghiệm"`. Tuy nhiên trong code đang chạy, hàm `autoTuck` đã được cài đặt ở `frontend/src/lib/knit/engine.ts:247-267` (chia đều mũi mã `11` — không so le hàng chẵn/lẻ, chưa có ở backend Python) và **chạy mặc định** ở Phương án B (`variants.ts:15,21`, thường được gắn nhãn `"AI khuyên dùng"`), trong `seedLibrary` (`docio.ts:43`), đồng thời có nút kích hoạt trực tiếp ở cả Studio (`StudioView.tsx:646`) lẫn Xuất xưởng (`ExportView.tsx:103`).
  - Mong đợi: Tài liệu (Spec A4 K9 và `04-dac-ta-phan-mem.md`) phản ánh trung thực trạng thái bản `autoTuck` hiện có trên frontend (tạm, chưa so le, chưa có ở backend Python) hoặc chốt xem có giữ bật mặc định ở Phương án B trước G0 hay không.
- Bằng chứng:
  - Phía 1 (Code đang chạy — bậc 3):
    - `frontend/src/lib/knit/engine.ts:247`: `export function autoTuck(P: Project, set: Settings, edits: Edit[], sedits: Edit[]): Edit[] {`
    - `frontend/src/lib/knit/variants.ts:15,21`: `{ id: "B", n: "Cân bằng, dễ dệt", d: "Gộp tối đa 3 màu, làm sạch nhiễu, engine tự chèn mũi bắt sợi cho float dài.", ..., tuck: true, ... }` và `if (v.tuck && g.list.length) { v.sedits = autoTuck(P, v.set, [], []); ... }`
  - Phía 2 (Spec & tài liệu nội bộ — bậc 4):
    - `docs/spec-knit-ai-design.html:348-349`: `<tr class="grp"><td colspan="5">Thử nghiệm, tắt mặc định ở MVP (2)</td></tr>` / `<tr><td>K9</td><td>Tự động chèn mũi bắt sợi (Auto-Tuck)</td><td>... Chỉ bật sau khi thợ máy xác nhận tương thích với KnitPaint.</td>...<td>Chưa code</td></tr>`
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:62`: `| K9 | Auto-tuck so le | | Chưa code, thử nghiệm |`
    - `docs/sdlc/01-ba-user-stories.md:73`: `Ngoài phạm vi 04/12 ... Auto-Tuck (K9, tắt mặc định).`
- Gợi ý giải pháp: Ghi rõ ở A4 K9 và `04` mục 4 rằng bản `autoTuck` chia đều (mã `11`, chỉ trên trình duyệt, chưa so le và chưa xuất ra file máy) đã chạy ở Phương án B / Studio / Xuất xưởng như bản thử nghiệm, còn bản so le chính thức cho tầng chương trình chờ G0 xác nhận (xem thêm `AG-023`).
- Trạng thái: Đã sửa PR #80, PR #81

### AG-028 Popup hướng dẫn trong app (docs/huong-dan/ky-thuat.md) lệch quyết định c17 về .dat, gán sai nhãn [[xuong]], và sai hành vi kiểm khổ/AI kiểm
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn đối chứng: Code đang chạy (`presets/machines.json`, `checks.ts`, `locate.py` — bậc 3) và Spec A5/01/03 mới hơn (bậc 4) > `docs/huong-dan/ky-thuat.md` (bậc 4 cũ, đang được dựng thẳng vào `frontend/src/lib/guide/guide.generated.json` hiển thị cho người xưởng trong app).
- Vị trí: `docs/huong-dan/ky-thuat.md:3,30,76,78,84,86,92` (đối chiếu `docs/spec-knit-ai-design.html:270,407`, `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:97`, `docs/ky-thuat/03-dinh-dang-file.md:54`, `presets/machines.json:3,11-15,73-77`, `backend/app/schemas.py:95-99`, `frontend/src/lib/knit/checks.ts:16-41`, `backend/engine/locate.py:79-117`, `docs/README.md:19,35`)
- Cách tái hiện:
  ```bash
  sed -n '3p;30p;76p;78p;84p;86p;92p' docs/huong-dan/ky-thuat.md && rg -n "usable_needles" presets/machines.json
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Tài liệu hiển thị trực tiếp trong popup "Tài liệu kỹ thuật" của app có 4 điểm sai/lỗi thời:
    1. Dòng `76` và `84` ghi `"Hướng chốt: KnitAI xuất .dat..."` và `"Luồng ở xưởng: thiết kế (KnitAI) → .dat → KnitPaint..."` kèm nhãn **`[[xuong]]`** ("Đã kiểm trên máy xưởng"), trái với quyết định `c17` 07/12 (hoãn `.dat` tới sau G0, chưa có bộ ghi `.dat` trên `main`, MVP xuất `.bmp`) và chưa từng nạp thử `.dat` của KnitAI vào KnitPaint xưởng.
    2. Dòng `30` khẳng định `"KnitAI kiểm khổ mẫu theo vùng này [85–394, tức 310 kim], không theo cả giường"`, nhưng `presets/machines.json` hiện không khai báo `usable_needles`, nên code thực tế đang kiểm theo `bed_needles` (`336`/`576` kim).
    3. Dòng `86, 92` liệt kê tab `"AI kiểm"` báo `"Kéo sợi quá xa hoặc nét chữ mảnh bị đứt do lọc nhiễu"`, trong khi `checks.ts` và `locate.py` không có hai kiểm tra này (K11 đã hoãn code ở `04:64`).
    4. Dòng `3` trỏ `"bản đầy đủ cho nhà phát triển ở docs/tham-khao/tai-lieu-ky-thuat-knitai.md"` (đã thành nguồn lịch sử, thay bằng `docs/ky-thuat/` theo `docs/README.md:19,35`), và dòng `78` nói bảng mã chưa kiểm chứng tới khi có `.dat` thật (chưa cập nhật việc đã tự kiểm 12 file `.DAT` của `pm.zip` và đọc Help KnitPaint ngày 07/12).
  - Mong đợi: Hướng dẫn trong app phải khớp hành vi app hiện tại và quyết định mới nhất ở Spec A5 và `docs/ky-thuat/`, không gắn nhãn `[[xuong]]` cho luồng `.dat` chưa có/chưa thử.
- Bằng chứng:
  - Phía 1 (Code đang chạy — bậc 3 & Spec/01/03 mới — bậc 4):
    - `docs/spec-knit-ai-design.html:407` (A5 c17): `Hoãn chốt tới sau G0 (David 07/12 12:42). Không đưa bộ ghi .dat vào main trước G0.`
    - `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:97`: `Thiết kế (KnitAI → BMP hoặc .DAT) → KnitPaint (Auto Process, mô phỏng, Knitting Assist)`
    - `presets/machines.json:3`: `usable_needles (vùng kim dùng được, vd Weihuan 85–394) là trường tuỳ chọn, chưa khai báo vì chưa có số xưởng`
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:64`: `| K11 | Quãng kéo carrier intarsia <30 / 30–80 / >80 | | Hoãn code (chờ N7) |`
  - Phía 2 (`docs/huong-dan/ky-thuat.md` — nguồn của `guide.generated.json`):
    - `:3`: `bản đầy đủ cho nhà phát triển ở docs/tham-khao/tai-lieu-ky-thuat-knitai.md.`
    - `:30`: `Vùng kim dùng được: máy chỉ dệt trong một đoạn kim (ví dụ bảng PAT DEVELOPMENT của Weihuan ghi kim 85 đến 394, tức 310 kim). KnitAI kiểm khổ mẫu theo vùng này, không theo cả giường.`
    - `:76`: `Hướng chốt: KnitAI xuất .dat, mở trong KnitPaint rồi KnitPaint ra .000. KnitAI **không tự biên dịch .000**. [[xuong]]`
    - `:84`: `Luồng ở xưởng: thiết kế (KnitAI) → .dat → KnitPaint (Auto, Execute, mô phỏng, Knitting Assist) → .000 từng chi tiết → .SEQ ghép chi tiết → nạp máy Weihuan. ... [[xuong]]`
    - `:86,92`: `Lỗi hay gặp, KnitAI báo ở tab "AI kiểm":` ... `- Kéo sợi quá xa hoặc nét chữ mảnh bị đứt do lọc nhiễu.`
- Gợi ý giải pháp: Cập nhật `docs/huong-dan/ky-thuat.md` khớp `docs/ky-thuat/01..04` và Spec 2.38 (gỡ nhãn `[[xuong]]` khỏi luồng `.dat`, sửa mô tả kiểm khổ thành "kiểm theo `usable_needles` nếu đã khai báo, hiện dùng `bed_needles`", bỏ 2 mục chưa có ở tab AI kiểm, trỏ sang `docs/ky-thuat/`), sau đó chạy lại `npm run guide`.
- Trạng thái: Đã sửa PR #80 (lệch mới hậu G0 xem Mục 2)

### AG-029 bo-tai-lieu-g0-07-12.md ghi sai nghĩa mã 51/52 ("chuyển mũi trước ↔ sau") trái với Help KnitPaint ("Front/Back knit without links")
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Cao
- Mức tin cậy nguồn đối chứng: Help KnitPaint trong `docs/tham-khao/knitpaint/` (bậc 2) và code `stitch-codes.json` (bậc 3) > `docs/tham-khao/bo-tai-lieu-g0-07-12.md` (bậc 4/5).
- Vị trí: `docs/tham-khao/bo-tai-lieu-g0-07-12.md:42` (đối chiếu `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md:22`, `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md:62`, `docs/ky-thuat/02-bang-ma-va-option-line.md:40`, `frontend/src/lib/knit/stitch-codes.json:238-255`)
- Cách tái hiện:
  ```bash
  sed -n '42p' docs/tham-khao/bo-tai-lieu-g0-07-12.md && sed -n '22p' docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md && sed -n '40p' docs/ky-thuat/02-bang-ma-va-option-line.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `bo-tai-lieu-g0-07-12.md:42` chú thích hai mã cốt lõi `51`/`52` trong 12 file `.DAT` xưởng là **`(chuyển mũi trước ↔ sau)`** — tức nhầm sang thao tác transfer (`20/30` hoặc `80/90`). Theo Help KnitPaint (`bang-ma-knitpaint-va-option-line.md:22`, `02-bang-ma-va-option-line.md:40`) và `stitch-codes.json:238-255`, `51`/`52` là **Front/Back knit without links** (đan giường trước/sau *tắt tự động chuyển kim*, không phải lệnh chuyển mũi).
  - Mong đợi: Ghi đúng nghĩa `51`/`52` theo Help KnitPaint để tránh nhầm lẫn nghiêm trọng khi thiết kế bộ ghi `.DAT` sau G0.
- Bằng chứng:
  - Phía 1 (Help KnitPaint — bậc 2 & Code — bậc 3):
    - `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md:22`: `| **KNIT** | \`51\` / \`52\` | Front / Back knit (without links) | Đan trước / sau **tắt tự động chuyển kim** |`
    - `docs/ky-thuat/02-bang-ma-va-option-line.md:40`: `| 51, 52 | Front/back knit **without links** | có (cả 12 file) | khớp | knitout_to_dat dùng như dệt thường; help đứng về phía app |`
    - `frontend/src/lib/knit/stitch-codes.json:240-241,250-251`: `"vi": "Dệt mặt trước (không links)"`, `"vi": "Dệt mặt sau (không links)"`.
  - Phía 2 (`bo-tai-lieu-g0-07-12.md` — bậc 4/5):
    - `docs/tham-khao/bo-tai-lieu-g0-07-12.md:42`: `Bảy mã cốt lõi có ở cả 12 tệp: \`3\` (hai giường/bo/cast-off), \`1\` (giường trước), \`2\` (giường sau), \`51\`/\`52\` (chuyển mũi trước ↔ sau), \`6\`, \`4\`.`
- Gợi ý giải pháp: Sửa chú thích `51`/`52` tại `docs/tham-khao/bo-tai-lieu-g0-07-12.md:42` thành `(dệt trước/sau không links)`.
- Trạng thái: Đã sửa PR #80

### AG-030 02-bang-ma-va-option-line.md tự mâu thuẫn sau PR #66, file 04 còn ghi 41 mã (thực tế 44), và tai-lieu-ky-thuat.html chưa dựng lại
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Code đang chạy sau PR #66 `17dbf90` (bậc 3) và `02-bang-ma-va-option-line.md:103` > các bảng cũ trong `02`, `04`, spec và bản HTML chưa dựng lại (bậc 4).
- Vị trí: `docs/ky-thuat/02-bang-ma-va-option-line.md:9,30-31,34,37,43-44,48,85-87,90,103-108`, `docs/ky-thuat/04-dac-ta-phan-mem.md:29`, `docs/spec-knit-ai-design.html:250,309`, `docs/ky-thuat/tai-lieu-ky-thuat.html` (đối chiếu `frontend/src/lib/knit/stitch-codes.json`, `option-lines.json`, `scripts/build_ky_thuat_html.py`)
- Cách tái hiện:
  ```bash
  python3 -c 'import json; print("codes:", len(json.load(open("frontend/src/lib/knit/stitch-codes.json"))["codes"]))'
  python3 -c 'import sys, difflib; sys.path.insert(0,"scripts"); import build_ky_thuat_html as b; print("html_match:", b.build()==b.OUT.read_text("utf-8"))'
  sed -n '9p;30,31p;34p;37p;43,44p;48p;85,87p;90p;103,108p' docs/ky-thuat/02-bang-ma-va-option-line.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: PR #66 (`17dbf90`) đã sửa `6/7`, `20/30`, `101/102`, `216/217`, thêm `8, 80, 90` (nâng tổng lên **44 mã**) và sửa `R6, R7, R11`, đồng thời thêm dòng cập nhật ở mục 6 (`02:103`). Tuy nhiên:
    1. `02-bang-ma-va-option-line.md` tự mâu thuẫn giữa mục 6 (`:103` ghi `"mục 1 đã làm ... mục 2 đã sửa R6, R7, R11"`) với `Ý chính` (`:9` vẫn ghi `"đang lệch ở 6/7 ... 20/30 và 80/90, 101/102, R6, R7, R11. Sửa sau G0"`), bảng mục 2 (`:30,31,37,44,48` vẫn ghi trạng thái cũ `"transfer"`, `"thiếu"`, `"không có trong tài liệu"`), và bảng mục 4 (`:85,86,87,90` vẫn ghi `R6 "1–44"`, `R7 "11 = drop sinker"`, `R11 "1 bật/0 tắt"`, và `R8 "thiếu"` dù `option-lines.json:185-193` đã có `R8`).
    2. `02:103` ghi `"trừ mã 99 và 122–124, chưa rõ nghĩa"`, mâu thuẫn ngay trong cùng file ở `:43` (`99 | Links process code`) và `:34` (`121–124 = màu 1–4 + điểm cò`).
    3. `04-dac-ta-phan-mem.md:29` vẫn ghi `41 mã có tên` (thực tế `stitch-codes.json` đang có **44 mã**).
    4. `spec-knit-ai-design.html:250` (`#lotrinh` Việc hoãn sau G0) vẫn ghi hoãn sửa `6/7, R7, R11`, và `:309` (A3) vẫn ghi `"Bảng mã mũi trong app chưa đối chiếu với KnitPaint thật"`.
    5. `docs/ky-thuat/tai-lieu-ky-thuat.html` chưa được chạy lại bằng `python scripts/build_ky_thuat_html.py` (diff 17 dòng), nên thiếu cả đoạn trỏ bảng Thuật ngữ của `docs/ky-thuat/README.md:5` lẫn dòng cập nhật `08/12/2026` của `02:103`.
  - Mong đợi (`docs/ky-thuat/README.md:17`, `docs/README.md:19`): Bảng mục 2, 4 và Ý chính của file `02`, số lượng mã ở file `04`, mục hoãn ở spec phải đồng bộ với code sau PR #66, và `tai-lieu-ky-thuat.html` phải khớp output của `build_ky_thuat_html.py`.
- Bằng chứng:
  - Phía 1 (Code — bậc 3 & `02:103`):
    - `stitch-codes.json` có 44 mục; `option-lines.json:169,179,185-193,219` đã có `R6 (1–70/1–120)`, `R7 (set-up needle/cast-off)`, `R8`, `R11 (4 = OFF)`.
    - `02-bang-ma-va-option-line.md:103`: `**08/12/2026 (bản sửa bug AG-014..019):** mục 1 đã làm (trừ mã 99 và 122–124, chưa rõ nghĩa); mục 2 đã sửa R6, R7, R11.`
  - Phía 2 (Các chỗ cũ còn sót — bậc 4):
    - `02-bang-ma-va-option-line.md:9`: `Bảng mã của app đang lệch ở 6/7 (move, không phải transfer), 20/30 và 80/90, 101/102, R6, R7, R11. Sửa sau G0 (mục 6).`
    - `02-bang-ma-va-option-line.md:30,37,85,86,87,90`: `6, 7 | ... | ghi "transfer" | **Lệch**`; `20, 30 | ... | ghi "transfer F→B/B→F"`; `R6 | ... | "1–44" | Lệch dải`; `R7 | ... | "11 = drop sinker"`; `R8 | ... | thiếu | Thiếu`; `R11 | ... | "1 bật/0 tắt" hoặc "101 bật"`.
    - `04-dac-ta-phan-mem.md:29`: `- **Mã mũi 0–255**: 41 mã có tên, 7 nhóm...`
    - `spec-knit-ai-design.html:250`: `Sửa bảng mã và Option Line (6/7, R7, R11 và các mã lệch trong stitch-codes.json, option-lines.json)`
    - `build_ky_thuat_html.build() == OUT.read_text("utf-8")` → `False`.
- Gợi ý giải pháp: Đồng bộ cột "App"/"Đánh giá" và "Ý chính" trong `02-bang-ma-va-option-line.md`, sửa `41` → `44` ở `04:29`, cập nhật `spec:250,309`, rồi chạy lại `python scripts/build_ky_thuat_html.py`.
- Trạng thái: Đã sửa PR #80, PR #81

### AG-031 spec-knit-ai-design.html tự mâu thuẫn về số yêu cầu (23 vs 24), Dashboard JS đếm nhầm MVP, mốc UAT (Tuần 4 vs Tuần 6), PR #19 và Stitch Value
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Dữ liệu tự kiểm `pm.zip` (bậc 1) + trạng thái GitHub PR #19 + bảng yêu cầu gốc `#t1/#t2/#t3` và quyết định mới hơn trong cùng file `docs/spec-knit-ai-design.html` (bậc 4).
- Vị trí: `docs/spec-knit-ai-design.html:101,108,113,120,129-136,196,214,223,241,255,282,357,365,409,448,539,541,566-567,610,1058-1079`
- Cách tái hiện:
  ```bash
  python3 -c 'import re; t=open("docs/spec-knit-ai-design.html").read()
  for k in ("t1","t2","t3"):
      m=re.search(rf"<div id=\"{k}\">(.*?)</details></div>",t,re.S)
      r=re.findall(r"<tr><td>([^<]+)</td>",m.group(1)); print(k,len(r),r)'
  gh pr view 19 --json number,state,closedAt
  sed -n '129,136p;409p;448p;539p;541p;1058,1080p' docs/spec-knit-ai-design.html
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Trong cùng bản spec 2.38 có 4 mâu thuẫn nội bộ:
    1. **Số yêu cầu & Dashboard JS đếm sai MVP**: Sơ đồ (`:101`), Dashboard tĩnh (`:108,120`), A1 (`:282`), A4 (`:357`), P5 (`:610`) ghi **23 yêu cầu** (Module 3 có **6**), nhưng bảng `#t3` thực tế có **7 dòng** (`EX1..EX6` + `SH1`, tổng **24**). Script Dashboard (`:1058-1079`) tính `total = 24`, `off = 2` (`K9, K10`) rồi hiển thị `(total - off)` = **`22 MVP`**, gộp nhầm cả 2 mục `Hoãn` (`K4`, `K11`) và 1 mục `Trước v1.5` (`SH1`) thành MVP.
    2. **Lộ trình 4 tuần cũ sót lại ở Dashboard và tiêu đề P3**: Khối "Mốc lộ trình dự kiến" trong Dashboard (`:129-136`) vẫn ghi `Tuần 4 | v1.0 MVP Dệt thử 3 mẫu thật trên Shima Seiki`, và tiêu đề P3 (`:541`) vẫn ghi `P3. Bộ Test Case chấp nhận (UAT) cho Tuần 4` — trái với tile `:113` (`8 tuần lộ trình tới G2 (G1 ở tuần 6)`) và toàn bộ mục `#lotrinh` (`:196,214,223,241`: G1 / UAT ở **Tuần 6**).
    3. **PR #19 vừa ghi "đã đóng" vừa để mở ở B2**: B2 (`:448`) vẫn liệt kê `PR #19 ... cần đóng | David | Chờ David`, trái với `#lotrinh` (`:255`: `đóng PR #19`), A5 (`:409`: `PR #19 đã đóng`), P4 (`:567`), `bo-tai-lieu-g0-07-12.md:83` và GitHub (`gh pr view 19`: `CLOSED` từ `2026-12-07T05:43:16Z`).
    4. **Dải Stitch Value ở A5 (`44–136`) lệch dữ liệu `pm.zip` đã tự kiểm (`10–136`)**: A5 (`:409`) ghi `Stitch Value (44–136)`, trái với dữ liệu thực đo `10–136` ngay trong P2 (`:539`), P4 (`:566`), `01-dac-ta-ky-thuat-det.md:84`, `03-dinh-dang-file.md:78` và `bo-tai-lieu-g0-07-12.md:48` (`dải thực đo 10–136; số đã sửa: tài liệu gốc ghi 44–136`).
  - Mong đợi (`CLAUDE.md:40`): Spec nhất quán số đếm, bỏ việc đã xong khỏi B2, cập nhật tiêu đề P3/timeline theo lộ trình 8 tuần (G1 ở tuần 6) và dùng đúng số đo `pm.zip` (`10–136`).
- Bằng chứng:
  - `#t1` = 6 (`IN1..IN6`), `#t2` = 11 (`K1..K11`), `#t3` = 7 (`EX1..EX6, SH1`) → tổng 24; đối chiếu `:357` (`Module 3 ... (6 yêu cầu)`) và `:1079` (`(total - off) + ' MVP, ' + off + ' thử nghiệm tắt'`).
  - `:130`: `<li><time>Tuần 4</time><span><b>v1.0 MVP</b> Dệt thử 3 mẫu thật trên Shima Seiki, hiệu chỉnh hệ số</span></li>` và `:541`: `<h2 id="p3">P3. Bộ Test Case chấp nhận (UAT) cho Tuần 4</h2>` vs `:223`: `<b>G1</b> (UAT) | Tuần 6`.
  - `:448`: `<tr><td class="stamp">03/12 22:58</td><td>Quy trình</td><td>PR #19 do giao diện tự tạo (main vào nhánh thread cũ), cần đóng</td><td>David</td><td><span class="s warn">Chờ David</span></td></tr>` vs `:409`: `PR #19 đã đóng` và `gh pr view 19` (`"state":"CLOSED"`).
  - `:409`: `Stitch Value (44–136) là độ chặt cam` vs `:539`: `Stitch Value 10–136`.
- Gợi ý giải pháp: Sửa công thức đếm ở script Dashboard (`:1058-1079`) để tách riêng `Hoãn` và `Trước v1.5`, cập nhật số lượng Module 3 (`7` hoặc tách `SH1` khỏi đếm MVP), đổi tiêu đề P3 và timeline Dashboard sang lộ trình 8 tuần (G1 tuần 6), bỏ dòng PR #19 khỏi B2 và sửa `44–136` → `10–136` ở A5 `:409`.
- Trạng thái: Đã sửa PR #81

### AG-032 04-dac-ta-phan-mem.md lệch code ở test runner frontend, index_offset của profile BMP, Mức A, và ghi chú K3 "trọng số biên"/OKLab
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Code đang chạy và cấu hình CI (bậc 3) > `docs/ky-thuat/04-dac-ta-phan-mem.md` và Spec A4 (bậc 4).
- Vị trí: `docs/ky-thuat/04-dac-ta-phan-mem.md:56,97,128,138`, `docs/spec-knit-ai-design.html:340` (đối chiếu `frontend/package.json:10`, `.github/workflows/ci.yml:47`, `tests/shared/knit_check_cases.json`, `backend/engine/bmp_export.py:49,53-58`, `backend/engine/quantize.py:12-18`, `backend/app/ai/`)
- Cách tái hiện:
  ```bash
  sed -n '56p;97p;128p;138p' docs/ky-thuat/04-dac-ta-phan-mem.md
  sed -n '49,58p' backend/engine/bmp_export.py
  grep -n '"test"' frontend/package.json && grep -n 'npm test' .github/workflows/ci.yml
  rg -n "Mức A|muc_a|level_a" backend/ frontend/ || echo "0 matches"
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: `04-dac-ta-phan-mem.md` (ghi ở `:3`: *"file này ghi cách hệ thống làm. Khi code đổi, sửa file này cùng PR"*) có 4 điểm lệch code hiện tại:
    1. Dòng `138` ghi `"Frontend chưa có test runner; sau G0 thêm test dùng chung luật kiểm với Python"`, trong khi `frontend/package.json:10` đã có script `"test"` (`node:test`), `.github/workflows/ci.yml:47` đã chạy `npm test`, và bộ test dùng chung `tests/shared/knit_check_cases.json` + `frontend/tests/shared_checks.test.ts` + `backend/tests/test_shared_checks.py` đã nằm trên `main`.
    2. Dòng `97` ghi `"mỗi profile có index_offset riêng"`, nhưng `backend/engine/bmp_export.py:49,53-58` gán mặc định `index_offset = 0` giống hệt nhau cho cả 3 profile 8-bit (`apex3`, `hq_pds`, `raynen`; `rgb24` là 24-bit).
    3. Dòng `128` đặt câu `"Mức A (tự sửa) tắt ở nhánh Vector/Font 12G, chỉ bật ở nhánh Ảnh chụp 7G (David 07/12)"` ngay trong mục 11 "Lớp AI (`backend/app/ai/`)" như hành vi hiện tại, dù chưa có bất kỳ cài đặt `Mức A` hay nhánh Vector/Font 12G nào trong `backend/` hay `frontend/`.
    4. Dòng `56` ghi `"Spec ghi 'trọng số biên': code hiện không có trọng số này"`, nhưng Spec A4 K3 (`docs/spec-knit-ai-design.html:340`) thực tế không còn cụm `"trọng số biên"` (chỉ còn ở file lịch sử `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:80`), trong khi Spec A4 K3 lại ghi `"CIELAB/OKLab"` còn `quantize.py:12-18` chỉ dùng `CIELAB` (`cv2.COLOR_RGB2LAB`).
  - Mong đợi: `04-dac-ta-phan-mem.md` phản ánh đúng mã nguồn hiện trên `main` (tách rõ phần đã code với quyết định sau G0) và Spec A4 K3 khớp không gian màu `CIELAB`.
- Bằng chứng:
  - Phía 1 (Code đang chạy — bậc 3):
    - `frontend/package.json:10`: `"test": "node --import ./tests/register.mjs --test tests/*.test.ts",` và `.github/workflows/ci.yml:47`: `- run: npm test`.
    - `backend/engine/bmp_export.py:49,54-57`: `index_offset: int = 0` và `"apex3": ExportProfile(..., 8)`, `"hq_pds": ExportProfile(..., 8)`, `"raynen": ExportProfile(..., 8)`, `"rgb24": ExportProfile(..., 24)`.
    - `rg "Mức A|muc_a|level_a" backend/ frontend/` → 0 kết quả.
    - `backend/engine/quantize.py:15`: `lab = cv2.cvtColor(arr, cv2.COLOR_RGB2LAB)...`
  - Phía 2 (Tài liệu nội bộ — bậc 4):
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:138`: `- Frontend chưa có test runner; sau G0 thêm test dùng chung luật kiểm với Python.`
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:97`: `(file 03 mục 5, mỗi profile có index_offset riêng)`
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:128`: `- Mức A (tự sửa) tắt ở nhánh Vector/Font 12G, chỉ bật ở nhánh Ảnh chụp 7G (David 07/12).`
    - `docs/ky-thuat/04-dac-ta-phan-mem.md:56`: `Spec ghi "trọng số biên": code hiện không có trọng số này` vs `docs/spec-knit-ai-design.html:340`: `Chuyển ảnh sang không gian màu CIELAB/OKLab và gom về K màu (2–8 màu)`
- Gợi ý giải pháp: Cập nhật 4 mục trên trong `04-dac-ta-phan-mem.md` (cập nhật cả hash commit chuẩn ở dòng `:3`), sửa `CIELAB/OKLab` → `CIELAB` ở Spec A4 K3, và dựng lại `tai-lieu-ky-thuat.html`.
- Trạng thái: Đã sửa (PR #80/#81, #129)

### AG-033 Spec A2/A3/A4/B1/B4 và help.ts lệch code về endpoint api/ai-generate, số màn hình (6/7 vs 8), trạng thái IN1–IN3, mốc B4 và lưu trữ/phiếu xuất
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Code đang chạy (bậc 3) > Spec và văn bản trợ giúp `frontend/src/components/help.ts` (bậc 4).
- Vị trí: `docs/spec-knit-ai-design.html:101,289,309-318,325-327,421,465-482`, `frontend/src/components/help.ts:6,43,49` (đối chiếu `backend/app/api/ai.py:30,186`, `backend/app/api/grid.py:39`, `backend/app/api/export.py:162`, `backend/app/db.py:3-15`, `frontend/src/components/KnitApp.tsx:19-22,91-98`, `frontend/src/components/views/WizardView.tsx:104-112,193-196,262-323`, `frontend/src/components/views/StudioView.tsx:646`, `frontend/src/components/views/ExportView.tsx:126`)
- Cách tái hiện:
  ```bash
  rg -n "ai-generate" backend/ docs/spec-knit-ai-design.html
  rg -n "route ===" frontend/src/components/KnitApp.tsx
  sed -n '6p;43p;49p' frontend/src/components/help.ts
  sed -n '325,327p;466,470p' docs/spec-knit-ai-design.html
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế:
    1. Spec A2 bước 2 (`:289`) nêu endpoint `api/ai-generate`, nhưng route này không tồn tại trong backend (code dùng `POST /api/ai/parse`, `POST /api/ai/image/generate`, `POST /api/grid/from-image`).
    2. Số màn hình mâu thuẫn giữa 3 nơi: Sơ đồ (`:101`) & A3 (`:309`) ghi `6 màn hình chính`; bảng A3 (`:310-318`) có `7` dòng (gộp `AI đang tạo & 3 phương án`, bỏ sót `Tính dáng & nhảy size`); B1 (`:421`) ghi `7 màn`; trong khi `KnitApp.tsx:19-22,91-98` đang chạy **8 route/màn hình** (`thu-vien`, `tao-moi`, `dang-tao`, `phuong-an`, `studio`, `tinh-dang`, `xuat`, `cai-dat`).
    3. Spec A4 (`:325-327`) vẫn ghi trạng thái `Chưa code` cho cả `IN1`, `IN2`, `IN3`, dù app đã có nạp ảnh PNG/JPG/WEBP/BMP (`WizardView.tsx:104-112`) và luồng Biến tấu mẫu cũ (`WizardView.tsx:193-196,293-323`, chính B4 `:476` ghi đã chạy thử `biến tấu`) — đúng ra là `Một phần` (chỉ thiếu kéo 4 góc, SVG/PDF/phác thảo nét bút, và biến tấu ngoài đổi màu).
    4. B4 (`:465-482`) dừng ở `v0.9-code-table (03/12/2026 23:05, PR #20)` dù nhiều mốc lớn đã merge sau đó (K1 vùng kim + K8 mặt sau PR #28, SH1 Tính dáng PR #36, bộ test dùng chung Python/TS + CI `npm test` PR #47/#61, sửa bảng mã AG-014..019 PR #66).
    5. Popup `"Giải thích màn hình"` (`frontend/src/components/help.ts`) vẫn giữ mô tả cũ v0.4: `:6` ghi `"Dữ liệu lưu trên máy chủ của xưởng (SQLite)"` (đã chuyển local-first mỗi mẫu một thư mục ở `db.py:3-15`), `:43` ghi tên nút cũ `"Để AI chèn mũi bắt sợi"` (nút thật ở `StudioView.tsx:646` là `"Để engine chèn mũi bắt sợi"`), `:49` ghi `"phiếu thông số HTML"` (gói xuất thật ở `api/export.py:162` và `ExportView.tsx:126` là `-phieu-thong-so.pdf`, chỉ lùi về HTML nếu thiếu reportlab).
  - Mong đợi (`CLAUDE.md:38-40`): Spec A2/A3/A4/B1/B4 và trợ giúp trong app `help.ts` khớp đúng route, số màn hình, trạng thái tính năng và cơ chế lưu/xuất hiện hành.
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:289`: `<code>api/ai-generate</code>` vs `backend/app/api/ai.py:30,186` (`/api/ai/parse`, `/api/ai/image/generate`).
  - `docs/spec-knit-ai-design.html:309`: `6 màn hình chính:` vs `:421`: `7 màn` vs `KnitApp.tsx:91-98` (8 route).
  - `docs/spec-knit-ai-design.html:325-327`: `IN1 ... Chưa code`, `IN2 ... Chưa code`, `IN3 ... Chưa code` vs `WizardView.tsx:106,193-196`.
  - `frontend/src/components/help.ts:6`: `"Dữ liệu lưu trên máy chủ của xưởng (SQLite)."` · `:43`: `“Để AI chèn mũi bắt sợi”` · `:49`: `"Gói .zip: BMP 8-bit, phiếu thông số HTML, ảnh mô phỏng PNG, lưới JSON."` vs `db.py:3-15`, `StudioView.tsx:646`, `api/export.py:162`.
- Gợi ý giải pháp: Sửa tên API ở A2, thống nhất số màn hình ở A3/B1 (thêm màn Tính dáng), cập nhật trạng thái `Một phần` cho IN1–IN3, bổ sung các mốc lớn sau PR #20 vào B4 (hoặc ghi chú rõ tiêu chí ghi mốc B4), và cập nhật 3 câu cũ trong `frontend/src/components/help.ts` (kèm `en.ts`).
- Trạng thái: Đã sửa PR #81, PR #88

### AG-034 Bảng ngưỡng "Giá trị đang dùng" trong 01-dac-ta-ky-thuat-det.md (K8 mặc định 5, MaxCarrier=8, vùng kim 85–394, Amin 12G) không khớp preset và code
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Code đang chạy và `presets/machines.json` (bậc 3) > bảng tổng hợp trong `docs/ky-thuat/01-dac-ta-ky-thuat-det.md` và Spec A4 K8 (bậc 4).
- Vị trí: `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:111-120`, `docs/spec-knit-ai-design.html:346` (A4 K8), `presets/machines.json:3,21,41,61,83,103,123`, `backend/engine/float_check.py:18`, `backend/app/ai/rules.py:239`, `backend/app/schemas.py:95-99`
- Cách tái hiện:
  ```bash
  sed -n '111,124p' docs/ky-thuat/01-dac-ta-ky-thuat-det.md
  rg -n "max_float|float_max_stitches|min_cluster_stitches|usable_needles|max_yarn_carriers" presets/machines.json backend/engine/float_check.py backend/app/ai/rules.py
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế: Dưới cột **`Giá trị đang dùng`** của mục 5 (`01-dac-ta-ky-thuat-det.md:111-120`), có 4 điểm không khớp preset/code đang chạy:
    1. Dòng `113` (và Spec A4 K8 `:346`) ghi `"mặc định K8 = 5"`, nhưng trong code `find_floats(grid, max_float)` không có mặc định `5`, `presets/machines.json:41,103` dùng `4` (7G) và `6` (12G), `rules.py:239` dùng `(4 if g == "7G" else 6)` — không đâu trong app dùng mặc định `5`.
    2. Dòng `115` đặt `"MaxCarrier = 8 của máy ảo SES122Si chỉ là cảnh báo vàng, không chặn cứng"` dưới cột "Giá trị đang dùng", nhưng code không có cơ chế cảnh báo vàng ở mốc 8 cò (`max_colors_per_row` đang là 3/4, còn `machine.max_yarn_carriers: 16` chưa được dùng để kiểm tra; hơn nữa `presets/machines.json:18-21,80-83` đang đặt chung `max_yarn_carriers: 16` cho cả 2 model trong khi `01:34` lưu ý không gộp sang WSG122SV).
    3. Dòng `120` đặt `"Vùng kim dùng được Weihuan | 85–394 (310 kim)"` trong bảng "Giá trị đang dùng", trong khi `presets/machines.json:3` xác nhận chưa khai báo `usable_needles` nên app đang dùng `336`/`576` kim.
    4. Dòng `116` ghi `"Cụm nhiễu Amin | thanh trượt 1–6 mũi (preset 7G = 3)"`, bỏ sót preset `12G = 2` (`presets/machines.json:123`).
  - Mong đợi: Cột "Giá trị đang dùng" chỉ ghi đúng giá trị đang chạy trong `presets/machines.json` và engine; dữ kiện tham khảo/quyết định chưa cài đặt vào code cần tách cột hoặc ghi rõ "chưa bật trong preset".
- Bằng chứng:
  - Phía 1 (Code/Preset đang chạy — bậc 3):
    - `presets/machines.json:41,103`: 7G `"float_max_stitches": {"value": 4, "range": [3, 5]}`, 12G `"value": 6, "range": [5, 7]`.
    - `presets/machines.json:61,123`: 7G `"min_cluster_stitches": {"value": 3}`, 12G `"value": 2`.
    - `presets/machines.json:3`: `usable_needles ... là trường tuỳ chọn, chưa khai báo vì chưa có số xưởng`.
    - `backend/engine/float_check.py:18`: `def find_floats(grid: np.ndarray, max_float: int) -> list[FloatRun]:` (không có mặc định `5`).
  - Phía 2 (`01-dac-ta-ky-thuat-det.md` & Spec A4 — bậc 4):
    - `01-dac-ta-ky-thuat-det.md:113`: `| Float tối đa Lmax | 7G: 3–5 (preset 4); 12G: 5–7 (preset 6); mặc định K8 = 5; theo kiểu mặt sau |`
    - `01-dac-ta-ky-thuat-det.md:115`: `| Số cò tối đa | MaxCarrier = 8 của máy ảo SES122Si chỉ là **cảnh báo vàng**, không chặn cứng; R3 thực tế dùng tới 9 |`
    - `01-dac-ta-ky-thuat-det.md:116`: `| Cụm nhiễu Amin | thanh trượt 1–6 mũi (preset 7G = 3) |`
    - `01-dac-ta-ky-thuat-det.md:120`: `| Vùng kim dùng được Weihuan | 85–394 (310 kim) |`
    - `docs/spec-knit-ai-design.html:346`: `tìm đoạn sợi trôi mặt sau L > L_max (mặc định 5)`
- Gợi ý giải pháp: Bỏ `"mặc định K8 = 5"`, bổ sung `12G = 2` cho `Amin`, và ghi rõ `MaxCarrier = 8` (quyết định) và `85–394` (`usable_needles` chưa bật trong preset) không phải ngưỡng đang thực thi trong `presets/machines.json`.
- Trạng thái: Đã sửa PR #80, PR #81, PR #84

### AG-035 Bảng P1 (24 câu khảo sát & 10 mâu thuẫn spec) và docs/sdlc/, docs/ui-ux/ còn giữ nhiều mục đã chốt/đã đóng (14G, điện thoại/tablet, N9, P1 câu 1/8/9/14/15)
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Ảnh máy thật + `pm.zip` (bậc 1), Help KnitPaint (bậc 2), và quyết định A5 mới hơn trong spec (bậc 4) > các câu hỏi mở cũ ở P1, `05-cau-hoi-chot.md`, `docs/sdlc/`, `docs/ui-ux/` (bậc 4 cũ).
- Vị trí: `docs/spec-knit-ai-design.html:229,433,654,672,679-680,685-686,698-710`, `docs/ky-thuat/05-cau-hoi-chot.md:21,26`, `docs/sdlc/README.md:13-24`, `docs/sdlc/03-test-plan-e2e.md:11`, `docs/sdlc/04-qa-review-checklist.md:19`, `docs/ui-ux/phan-tich-yeu-cau.md:14,63,93`
- Cách tái hiện:
  ```bash
  sed -n '672p;679,680p;685,686p;700p;706,707p' docs/spec-knit-ai-design.html
  rg -n "điện thoại|tablet|390×844" docs/spec-knit-ai-design.html docs/sdlc/ docs/ui-ux/
  sed -n '21p;26p' docs/ky-thuat/05-cau-hoi-chot.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế:
    1. Bảng `"Mâu thuẫn và rủi ro trong spec đang chờ David chốt"` ở P1 (`docs/spec-knit-ai-design.html:698-710`, chép từ `docs/sdlc/README.md:13-24`) vẫn để trạng thái mở cho các mục đã chốt xong từ lâu: mục `#1` (`:700`: `"Spec trên main vẫn ghi 14G... Chờ merge #3 rồi #4"`), mục `#7` (`:706`: `"04/12... Chờ David chốt"`), mục `#8` (`:707`: `"đề xuất SQLite... chờ chốt"` — đã thay bằng local-first ở A5 `:397`).
    2. Quyết định A5 ngày 08/12 (`:411`: `"Chỉ hỗ trợ máy tính ... Không thiết kế, kiểm thử hay sửa lỗi giao diện điện thoại"`) mâu thuẫn với `docs/sdlc/03-test-plan-e2e.md:11` (`390×844 (điện thoại)`), `docs/sdlc/04-qa-review-checklist.md:19` (`điện thoại dùng được màn Thư viện/Tạo mới`), và `docs/ui-ux/phan-tich-yeu-cau.md:14,63,93` (`dùng được trên tablet ở xưởng`).
    3. Nhiều câu hỏi đã đóng hoặc đã có dữ liệu kiểm chứng vẫn giữ nguyên dạng chưa trả lời:
       - `N9` đã đóng ngày 07/12 (`05-cau-hoi-chot.md:26`: `SDS-ONE KnitPaint, help A-56, bộ cài A-51`), nhưng `spec:229,433` vẫn ghi `Hỏi phiên bản KnitPaint ... nhóm câu N1–N9` và P1 câu 1 (`:672`) vẫn hỏi nguyên câu về phần mềm/phiên bản Shima.
       - Bo mạch WSG122SV đã xác nhận là bo Weihuan qua ảnh khởi động 03/12 (`docs/thong-so-may/README.md:6`, `bo-tai-lieu-g0-07-12.md:59`: `N7 chỉ còn mở cho GD-H122S`), nhưng P1 câu 9 (`:680`), P5 (`:654`) và `05-cau-hoi-chot.md:21` (N7) vẫn hỏi bo mạch của **WSG122SV / Weihuan**.
       - P1 câu 8 (`:679`) vẫn hỏi về máy `Taining` dù A1/A5 (`:265,374`) đã chốt loại Taining; P1 câu 14 (`:685`) vẫn hỏi `"B12 nghĩa là gì? Ai tạo .SEQ?"` dù A5 (`:401`, đáp án x23) đã ghi `"B12 là 12G + mã mẫu; người vẽ tạo .SEQ"`; P1 câu 15 (`:686`) vẫn hỏi `"R6 dải 1–44 hay khác"` và `"R11 (1 hay 101)"` dù tự kiểm `pm.zip` + Help (`02-bang-ma-va-option-line.md:85,90`) đã xác nhận `R6 = 1–70/1–120` và `R11 = 1 hoặc 4, không có 101`.
  - Mong đợi: Các mục đã chốt/đã đóng ở P1, `05-cau-hoi-chot.md`, `docs/sdlc/` và `docs/ui-ux/` được đánh dấu đã xử lý hoặc cập nhật theo quyết định mới nhất để không làm David/thợ máy hỏi lại việc đã xong.
- Bằng chứng:
  - Phía 1 (Bằng chứng máy thật/Help/quyết định mới):
    - `docs/thong-so-may/README.md:6`: `01 khởi động: bộ điều khiển Weihuan (浙江伟焕机械制造有限公司), Ver 20111217.`
    - `docs/tham-khao/bo-tai-lieu-g0-07-12.md:59`: `câu hỏi bo mạch còn mở chỉ với GD-H122S.`
    - `docs/ky-thuat/05-cau-hoi-chot.md:26`: `Đã đóng 07/12: N9 (SDS-ONE KnitPaint, help A-56, bộ cài A-51).`
    - `docs/spec-knit-ai-design.html:411`: `KnitAI chỉ dùng trên máy tính (David chốt). Không thiết kế, kiểm thử hay sửa lỗi giao diện điện thoại.`
    - `docs/spec-knit-ai-design.html:401`: `“B12” là 12G + mã mẫu; người vẽ tạo .SEQ`
  - Phía 2 (Các câu hỏi/checklist cũ còn sót):
    - `docs/spec-knit-ai-design.html:229`: `Hỏi phiên bản KnitPaint, bo mạch GD-H122S, nhóm câu N1–N9`
    - `docs/spec-knit-ai-design.html:680`: `Các máy Weihuan (và máy kim phẳng khác) tại xưởng đang lắp bo mạch Hengqiang (HQ-PDS) hay Raynen (KnitCAD)?`
    - `docs/spec-knit-ai-design.html:700`: `Spec trên main vẫn ghi 14G (khoảng 20 chỗ); bản 12G nằm ở PR #3, #4 chưa merge | Chờ merge #3 rồi #4`
    - `docs/ky-thuat/05-cau-hoi-chot.md:21`: `| N7 (x2) | Bo mạch thật của WSG122SV và GD-H122S (để biết bảng mã nào áp dụng) |`
    - `docs/sdlc/03-test-plan-e2e.md:11`: `Chromium 1366×768 và 390×844 (điện thoại)` · `04-qa-review-checklist.md:19`: `điện thoại dùng được màn Thư viện/Tạo mới.`
- Gợi ý giải pháp: Đánh dấu trạng thái đã trả lời/đã đóng cho các câu P1 và 10 mâu thuẫn cũ (giữ nguyên STT để không hỏng tham chiếu `P1 câu ...`), sửa N7 ở `05-cau-hoi-chot.md:21` chỉ còn `GD-H122S`, và bỏ yêu cầu điện thoại/tablet khỏi `docs/sdlc/` (hoặc gắn nhãn hồ sơ lịch sử v0.4).
- Trạng thái: Đã sửa PR #80, PR #81

### AG-036 README.md gốc thiếu hướng dẫn start.ps1/KnitAI-Studio.exe, npm test và 10/13 biến môi trường đang dùng; frontend/README.md còn nguyên mẫu mặc định
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Thiếu tài liệu
- Mức độ: Trung bình
- Mức tin cậy nguồn đối chứng: Code đang chạy và cấu hình CI (bậc 3) > `README.md` và `frontend/README.md` (bậc 4).
- Vị trí: `README.md:1-51`, `frontend/README.md:1-37` (đối chiếu `scripts/start.ps1`, `KnitAI-Studio.exe`, `frontend/package.json:10`, `.github/workflows/ci.yml:47`, `frontend/src/lib/api.ts:4`, `backend/app/db.py:17-20`, `backend/app/ai/providers.py:56,66,91,102,216`, `backend/app/ai/image.py:59,71,92,228`, `backend/app/ai/segment.py:63`, `backend/engine/tech_sheet.py:153`)
- Cách tái hiện:
  ```bash
  rg -n "KNITAI_|NEXT_PUBLIC_|API_KEY" backend/app/ backend/engine/ frontend/src/ README.md
  head -n 25 frontend/README.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế:
    1. `README.md` gốc chỉ ghi cách chạy tay (`uvicorn` + `npm run dev`), thiếu cách chạy chính thức trên Windows (`KnitAI-Studio.exe`, `scripts/start.ps1 [-Rebuild]`, `scripts/stop.ps1`), thiếu lệnh `npm test` ở phần frontend, và sơ đồ cấu trúc (`:7-16`) bỏ qua `docs/`, `samples/`, `scripts/`, `tests/`.
    2. Bảng `Biến môi trường` (`README.md:39-45`) chỉ liệt kê 3 biến (`KNITAI_PRESETS_PATH`, `KNITAI_CORS_ORIGINS`, `NEXT_PUBLIC_API_URL`), thiếu 10 biến `KNITAI_*` đang đọc trong code (`KNITAI_APP_DIR`, `KNITAI_DB_PATH`, `KNITAI_LIBRARY_DIR`, `KNITAI_AI_CONFIG_PATH`, `KNITAI_AI_PROVIDER`, `KNITAI_AI_TIMEOUT`, `KNITAI_IMAGE_AI_CONFIG_PATH`, `KNITAI_IMAGE_AI_TIMEOUT`, `KNITAI_SEG_MODEL_PATH`, `KNITAI_PDF_FONT`) và các khóa tùy chọn (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `RECRAFT_API_KEY`). Ngoài ra `README.md:45` ghi mặc định `NEXT_PUBLIC_API_URL` là `http://localhost:8000` còn `frontend/src/lib/api.ts:4` đặt mặc định `http://127.0.0.1:8000`.
    3. `frontend/README.md` còn nguyên văn template `create-next-app` (nhắc font `Geist` và deploy `Vercel`), không liên quan đến dự án.
  - Mong đợi: `README.md` liệt kê đủ cách chạy chuẩn, lệnh test frontend/backend và các biến môi trường chính; `frontend/README.md` mô tả đúng giao diện KnitAI (hoặc trỏ về `README.md` gốc và `frontend/AGENTS.md`).
- Bằng chứng:
  - Phía 1 (Code đang chạy — bậc 3): `frontend/src/lib/api.ts:4` (`process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000"`), `frontend/package.json:10` (`"test": ...`), `backend/app/db.py:18-20` (`KNITAI_APP_DIR`, `KNITAI_DB_PATH`, `KNITAI_LIBRARY_DIR`), `providers.py:91,102,216`, `image.py:92,228`, `segment.py:63`, `tech_sheet.py:153`.
  - Phía 2 (`README.md` & `frontend/README.md` — bậc 4): `README.md:43-45` chỉ có 3 biến môi trường; `frontend/README.md:21,34` ghi `This project uses next/font to automatically optimize and load Geist` và `Deploy on Vercel`.
- Gợi ý giải pháp: Bổ sung mục chạy Windows (`KnitAI-Studio.exe` / `scripts/start.ps1`), lệnh `npm test`, và bảng biến môi trường đầy đủ vào `README.md`; thay nội dung boilerplate ở `frontend/README.md`.
- Trạng thái: Đã sửa PR #80 (`README.md:72` lệch lại sau PR #103)

### AG-037 Bố cục palette .PAK (0x200–0x4FF vs "word 16-bit") ở file 03 không khớp kích thước byte, và tuyên bố Import .000 → .PAT+.CNT ở B5 v2.3 chưa có nguồn đối chứng
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Dữ kiện chưa có nguồn
- Mức độ: Nghi vấn
- Mức tin cậy nguồn đối chứng: Phép tính kích thước địa chỉ trong chính `03-dinh-dang-file.md` (bậc 4 tự mâu thuẫn, không có file `.PAK` trong git để kiểm chứng trực tiếp); ảnh máy thật Weihuan trong `docs/thong-so-may/README.md` (bậc 1) so với tuyên bố chưa có nguồn ở Spec B5 v2.3 (bậc 4).
- Vị trí: `docs/ky-thuat/03-dinh-dang-file.md:65-66`, `docs/spec-knit-ai-design.html:510` (B5 v2.3) (đối chiếu `docs/thong-so-may/README.md:8`, `docs/ky-thuat/03-dinh-dang-file.md:100-101`)
- Cách tái hiện:
  ```bash
  sed -n '61,68p;97,103p' docs/ky-thuat/03-dinh-dang-file.md
  sed -n '510p' docs/spec-knit-ai-design.html && sed -n '6,8p' docs/thong-so-may/README.md
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế:
    1. **Kích thước palette `.PAK` không khớp phép tính byte (`03-dinh-dang-file.md:65-66`)**: Vùng địa chỉ `0x200–0x4FF` dài `0x300 = 768 byte` (3 mặt phẳng × 256 byte, mỗi mục 1 byte), khớp với raster bắt đầu tại `0x600` (`:66`). Tuy nhiên dòng `:65` mô tả `"Palette R[256], G[256], B[256], mỗi mặt lưu dạng word 16-bit đảo byte"` — nếu hiểu mỗi mục màu là word 16-bit (2 byte) thì 3 × 256 × 2 = **1.536 byte** (`0x600`), tràn ra `0x200–0x7FF` và đè lên vùng raster từ `0x600`! (Khả năng cao ý tác giả là 256 byte/mặt lưu thành 128 word 16-bit bị đảo cặp byte chẵn/lẻ, nhưng câu văn hiện tại dễ hiểu sai thành 2 byte/mục và không có `.PAK` trong repo để tự kiểm).
    2. **Tuyên bố về `Import .000 → .PAT + .CNT` ở Spec B5 v2.3 (`:510`) chưa có nguồn đối chứng và dễ nhầm với máy Weihuan của xưởng**: Dòng `:510` khẳng định `"Nhiều dòng máy Trung Quốc (như Weihuan chạy HQ-PDS / Raynen KnitCAD) đều hỗ trợ Import .000 (decompile) rồi xuất ra .PAT + .CNT"`. Trong khi đó: (a) ảnh máy thật `docs/thong-so-may/README.md:8` cho thấy WEI HUAN WSG122SV tại xưởng chạy trực tiếp `.000` (SHIMA SEIKI KNICAD) ghép bằng `.SEQ`, không phải `.PAT + .CNT`; (b) `03-dinh-dang-file.md:100-101` chỉ xác nhận Raynen mở `BMP` và `DAT` (chưa xác nhận decompile `.000`), còn sổ tay Hengqiang EN 2025 đang ghi `[Chưa biết]` vì chưa đọc bản gốc.
  - Mong đợi: Làm rõ chính xác cấu trúc byte của palette `.PAK` (`1 byte/mục, đảo từng cặp 2 byte` hay địa chỉ khác) đối chiếu lại báo cáo `.PAK` ngoài git, và gắn nhãn `[Nguồn ngoài / Chưa kiểm chứng]` (hoặc bỏ ví dụ Weihuan) cho tuyên bố `Import .000 → .PAT + .CNT` ở B5 v2.3.
- Bằng chứng:
  - Phía 1 (Tính toán byte & bằng chứng máy xưởng — bậc 1):
    - `0x4FF - 0x200 + 1 = 0x300 = 768 byte`; còn `3 × 256 × 2 = 1.536 byte` (`0x200..0x7FF` đè `0x600`).
    - `docs/thong-so-may/README.md:8`: `03 Sequential Knit: 357试机.SEQ = B12-TH.000 (thân) + B12-TAY.000 (tay).`
    - `docs/ky-thuat/03-dinh-dang-file.md:100-101`: `Raynen QiLi KnitCAD | .KNI; máy .001 + CNT/PAT/PRM/SET/YAR | Mở BMP và DAT` và `Hengqiang 制版 980 | Xuất CNT, PAT | [Chưa biết] sổ tay EN 2025 chưa đọc`.
  - Phía 2 (Câu văn nghi vấn):
    - `docs/ky-thuat/03-dinh-dang-file.md:65-66`: `| 0x200–0x4FF | Palette R[256], G[256], B[256], mỗi mặt lưu dạng word 16-bit đảo byte; sau khi đảo, 244–250/256 mục trùng Table 1 |` và `| từ 0x600 | Raster không nén, mỗi hàng 2W byte (W = x2 − x1 + 1) |`.
    - `docs/spec-knit-ai-design.html:510`: `Nhiều dòng máy Trung Quốc (như Weihuan chạy HQ-PDS / Raynen KnitCAD) đều hỗ trợ <b>Import \`.000\`</b> (decompile) rồi xuất ra <code>.PAT</code> + <code>.CNT</code>.`
- Gợi ý giải pháp: Claude kiểm lại script đọc `.PAK` ở thư mục chia sẻ để ghi rõ số byte/mục tại `03:65` (ví dụ `768 byte = 3×256 byte, mỗi cặp 2 byte liền kề bị đảo endian`), và sửa lại câu ở B5 v2.3 (`:510`) kèm nguồn/nhãn tin cậy rõ ràng (đồng thời đổi `` `.000` `` Markdown sang `<code>.000</code>`).
- Trạng thái: Đã sửa (bố cục palette .PAK/.DAT ghi đúng ở PR #110: 3 mặt phẳng × 256 byte, màu mã c ở ô c XOR 1; câu Import .000 ở B5 gắn nhãn "nguồn ngoài, chưa kiểm chứng" ở PR #132, spec 2.46; kiểm 14/12)

### AG-038 Gộp chi tiết nhỏ/trùng lặp: Sơ đồ P4 ghi 2.21, thứ tự giờ P4, dòng A5 cũ chưa chú thích thay thế, trùng x39, thiếu B5/P5 ở CLAUDE.md, link file:// chết
- Ngày giờ (giờ VN), máy (laptop/PC): 08/12/2026 17:30 (UTC+7), VM Linux (hostname: `devbox`)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Mức tin cậy nguồn đối chứng: Đối chiếu chéo giữa các file nội bộ (bậc 4) và đường dẫn thật trong repo (bậc 3). (Mục duy nhất mức Thấp cho cả đợt theo luật gộp.)
- Vị trí: `docs/spec-knit-ai-design.html:103,394-395,555-556,569-570,580-583,617`, `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:92`, `docs/ky-thuat/05-cau-hoi-chot.md:23,32`, `CLAUDE.md:40-41`, `docs/tasks/ag-reports/2026-12-07-test-baseline.md:13-21,78,95`
- Cách tái hiện:
  ```bash
  sed -n '103p;394,395p;554,557p;569,571p;580,584p;617p' docs/spec-knit-ai-design.html
  sed -n '23p;32p' docs/ky-thuat/05-cau-hoi-chot.md
  sed -n '40,41p' CLAUDE.md
  rg -n "file:///home/antigravity" docs/
  ```
- Thực tế / Mong đợi (dẫn mục spec):
  - Thực tế (6 chi tiết nhỏ):
    1. `docs/spec-knit-ai-design.html:103` (Sơ đồ tài liệu) vẫn ghi `P4. Lịch sử spec — Bản 1–2.21 (02–05/12/2026)` dù bản hiện hành là `2.38 (08/12/2026)`.
    2. Bảng P4 (`:555-556, 569-570, 580-583`) có 3 chỗ giờ đảo ngược giữa các phiên bản liền kề: `2.37` (`08/12 16:30`) đứng trên `2.36` (`08/12 17:00`); `2.23` (`05/12 17:40`) đứng trên `2.22` (`05/12 18:00`); `2.12` (`03/12 14:49`) & `2.11` (`03/12 14:10`) đứng trên `2.10` (`03/12 16:46`) & `2.9` (`03/12 16:36`).
    3. Trong A5 (xếp theo chủ đề, không theo ngày), dòng `:394` vẫn ghi khóa API lưu ở `backend/data/ai_config.json` (code hiện lưu `%AppData%\KnitAI\ai_config.json`, `providers.py:90`) và dòng `:395` vẫn ghi `bed_needles 7G 504, 12G 864` (đã đổi sang `336 / 576` ở dòng `:404`) nhưng chưa có chú thích "đã thay bởi dòng dưới" như dòng `:397`.
    4. Ngày ra mắt `KnitPaint-Online` lệch tháng giữa `spec` P5 (`:617`: `06/2025`) và `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:92` (`09/2025`).
    5. `docs/ky-thuat/05-cau-hoi-chot.md:23` và `:32` liệt kê trùng câu `x39` ở cả mục 1 và mục 2; `CLAUDE.md:40-41` ghi `Phần B (B1–B4)` và `Phụ lục (P1–P4)`, bỏ sót `B5` và `P5` (trong khi `docs/README.md:12` ghi đủ `B1–B5`, `P1–P5`).
    6. `docs/tasks/ag-reports/2026-12-07-test-baseline.md:13-21,78,95` chứa 13 liên kết tuyệt đối `file:///home/antigravity/davidngo242/Knit_AI_Studio/...` trỏ đường dẫn VM Linux (hỏng khi mở trên GitHub hoặc máy Windows).
  - Mong đợi: Các nhãn tổng quan, thứ tự giờ, chú thích thay thế và đường dẫn tương đối nhất quán giữa các tài liệu.
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:103`: `<b>P4. Lịch sử spec</b><span>Bản 1–2.21 (02–05/12/2026)</span>` vs `:82`: `Bản <b>2.38</b> · cập nhật <b>08/12/2026 17:10</b>`.
  - `docs/spec-knit-ai-design.html:555-556`: `2.37 ... 08/12/2026 16:30` nằm trên `2.36 ... 08/12/2026 17:00`.
  - `docs/spec-knit-ai-design.html:394`: `backend/data/ai_config.json` · `:395`: `bed_needles vào preset (7G 504, 12G 864, chờ xưởng)`.
  - `docs/spec-knit-ai-design.html:617`: `Shima KnitPaint-Online (06/2025)` vs `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:92`: `KnitPaint-Online ra 09/2025`.
  - `docs/ky-thuat/05-cau-hoi-chot.md:23,32`: cả hai dòng đều bắt đầu bằng `| x39 |`.
  - `CLAUDE.md:40-41`: `Phần B (B1–B4)` / `Phụ lục (P1–P4)` vs `docs/README.md:12`: `tiến độ (B1–B5), khảo sát xưởng và UAT (P1–P5)`.
  - `docs/tasks/ag-reports/2026-12-07-test-baseline.md:13`: `[tests/shared/knit_check_cases.json](file:///home/antigravity/davidngo242/Knit_AI_Studio/tests/shared/knit_check_cases.json)`.
- Gợi ý giải pháp: Khi Claude sửa tài liệu ở lượt dọn tiếp theo, cập nhật gọn các chi tiết trên (sửa Sơ đồ P4, kiểm lại giờ commit ở P4, chú thích thay thế ở A5 `:394-395`, gộp `x39` một chỗ, bổ sung `B5`/`P5` ở `CLAUDE.md`, và đổi `file://` thành đường dẫn tương đối nếu cần giữ báo cáo baseline).
- Trạng thái: Đã sửa (PR #80/#81, #132; `CLAUDE.md:40-41` và Sơ đồ spec sửa ở spec 2.54, 14/12)

### AG-039 Web UI không gọi engine Python K2–K7 (/api/grid/*, /api/subpatterns, /api/library, /api/export/pack|techsheet); app dựng lưới bằng bộ xử lý RGB riêng trên trình duyệt
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn: (3) code đang chạy (`frontend/src/lib/api.ts`, `frontend/src/lib/knit/engine.ts`, `WizardView.tsx`, `ProcessingView.tsx`, `StudioView.tsx`) > (4) tài liệu nội bộ (`docs/ky-thuat/04-dac-ta-phan-mem.md`, `docs/spec-knit-ai-design.html`) — tài liệu đang mô tả pipeline Python K2–K7 như luồng chạy thực tế của ứng dụng nhưng Web UI không nối vào.
- Vị trí: `docs/ky-thuat/04-dac-ta-phan-mem.md:7,18,34-44,55-60,82-84,108-116`, `docs/spec-knit-ai-design.html:290-291,298,338-345` vs `frontend/src/lib/api.ts:62-228`, `frontend/src/lib/knit/engine.ts:10,66-175,186-211`, `frontend/src/components/views/WizardView.tsx:172-176,269`, `frontend/src/components/views/ProcessingView.tsx:36`, `frontend/src/components/views/StudioView.tsx:41-47`, `backend/app/api/ai.py:203-209`
- Cách tái hiện:
  ```bash
  rg -n "/api/" frontend/src/
  sed -n '171,177p;269p' frontend/src/components/views/WizardView.tsx
  sed -n '34,39p' frontend/src/components/views/ProcessingView.tsx
  sed -n '10p;82,98p;119,150p' frontend/src/lib/knit/engine.ts
  ```
- Thực tế / Mong đợi:
  - Thực tế: Kết quả `rg -n "/api/" frontend/src/` cho thấy giao diện Web hoàn toàn **không gọi** các endpoint `POST /api/grid/from-image`, `POST /api/grid/check`, `GET/POST /api/subpatterns`, `/api/library`, `POST /api/export/pack`, `POST /api/export/techsheet`. Ngay cả khi `WizardView.tsx:172-176` gọi `/api/ai/image/generate` (backend chạy Python `image_to_grid` ở `backend/app/api/ai.py:203` và trả về trường `r.engine`), frontend **bỏ qua `r.engine`**, chỉ lấy ảnh `r.image` rồi đẩy sang `ProcessingView.tsx:36` gọi `buildProject()` ở `frontend/src/lib/knit/engine.ts`. Bộ xử lý trình duyệt này khác biệt căn bản với pipeline K2–K7 mô tả trong `04-dac-ta-phan-mem.md` và spec:
    1. Không chạy K2 Bilateral Filter + `cv2.resize(..., INTER_AREA)`: dùng HTML Canvas thu nhỏ từng nửa + lấy màu đa số trong khối 3×3 (`engine.ts:83-91,151-175`).
    2. Không chạy K3 CIELAB K-Means++: dùng khoảng cách Euclidean trong không gian RGB (`d2` ở `engine.ts:10`) + histogram 4-bit mỗi kênh (`engine.ts:119-150`).
    3. Không gọi K5 `enforce_row_color_limit` theo hàng và không chạy K7 `mode_filter_preserve_lines` (chỉ có 1 lượt CCA `denoise` ở `engine.ts:186-211`).
    4. `StudioView.tsx:41-47` dùng 5 `STAMPS` cứng thay vì gọi `/api/subpatterns` (9 mẫu con gồm `text_bold_7`, `jq_zigzag`, `jq_dots`, `jq_stripes_v`).
  - Mong đợi: `04-dac-ta-phan-mem.md` và spec A2/A4 ghi rõ hiện trạng kiến trúc 2 engine (engine Python K2–K7 mới có API/pytest, chưa nối Web UI; luồng tạo lưới hiện tại của Web UI chạy `engine.ts` trong trình duyệt — khớp câu gợi ý ở `WizardView.tsx:269`), hoặc nếu chủ đích là dùng Python K2–K7 cho Web UI thì nối `/api/grid/from-image` sau G0.
- Bằng chứng:
  - `docs/ky-thuat/04-dac-ta-phan-mem.md:7`: `Engine chạy theo thứ tự cố định: về lưới (K2) → giảm màu (K3–K5) → khử nhiễu (K6, K7) → kiểm float (K8) → xuất.`
  - `docs/ky-thuat/04-dac-ta-phan-mem.md:55-56`: `K2 | cv2.bilateralFilter(d=5, sigmaColor=40, sigmaSpace=5) rồi cv2.resize(..., INTER_AREA) ... | K3 | Đổi sang CIELAB, KMeans(init="k-means++", n_init=4)`
  - `docs/spec-knit-ai-design.html:290-291`: `3. Bù tỷ lệ cỡ kim: ... Bilateral Filter + thu nhỏ INTER_AREA ... engine/resample.py` · `4. Giảm màu & Lọc: Gom màu CIELAB (K-Means++ / bảng sợi), ép Krow, lọc CCA + Mode Filter ... engine/quantize.py, denoise.py`
  - `frontend/src/components/views/WizardView.tsx:269`: `ảnh xử lý ngay trong trình duyệt; chỉ khi bấm Tách vùng trang phục, ảnh mới gửi tới máy chủ KnitAI của xưởng`
  - `frontend/src/components/views/WizardView.tsx:172-175`: `const r = await imageGenerate(...); const im = new Image(); im.onload = () => setWz((w) => ({ ...w, aiImg: im, ... })); im.src = r.image;` (không dùng `r.engine` từ `backend/app/api/ai.py:203,209`)
  - `frontend/src/components/views/ProcessingView.tsx:36`: `const P = buildProject(job.o);`
  - `frontend/src/lib/knit/engine.ts:10,82`: `const d2 = (a: number[], b: number[]) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;` · `// resample: hạ dần ½ về lưới 3× rồi bỏ phiếu đa số mỗi ô`
- Gợi ý giải pháp: Ghi rõ trong `docs/ky-thuat/04-dac-ta-phan-mem.md` mục 1, 3, 10 và spec A2/A4 trạng thái nối thật giữa Web UI và backend API (đánh dấu các endpoint `/api/grid/*`, `/api/subpatterns`, `/api/library`, `/api/export/pack|techsheet` là "đã có backend + test, Web UI chưa nối"), đồng thời quyết định sau G0 có nối `ProcessingView` sang `/api/grid/from-image` để ảnh chụp thật hưởng K2–K7 (CIELAB + Bilateral + Mode Filter) hay không.
- Trạng thái: Đã sửa PR #84 (nối Web UI sang Python hoãn sau G0)

### AG-040 PUT /api/projects/{pid} (ProjectPatch) âm thầm bỏ qua needles, rows, wcm, hcm khi lưu lại mẫu đã đổi kích thước; thumb lỗi ném ValueError (500) và thiếu kiểm tra 12 MB
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Bug
- Mức độ: Cao
- Mức tin cậy nguồn: (3) code đang chạy (`backend/app/api/projects.py`, `backend/app/db.py`, `frontend/src/lib/knit/commands.ts`, `frontend/src/lib/knit/docio.ts`) tự mâu thuẫn giữa schema API, tầng lưu trữ `db.py` và luồng lưu từ Studio.
- Vị trí: `backend/app/api/projects.py:48-54,76-84`, `backend/app/db.py:77-78`, `frontend/src/lib/knit/commands.ts:60-67`, `frontend/src/lib/knit/docio.ts:11-15,20-23`, `frontend/src/components/views/LibraryView.tsx:133`, `docs/sdlc/06-review.md:6`
- Cách tái hiện:
  ```bash
  python3 -c 'import sys; sys.path.insert(0, "backend"); from app.api.projects import ProjectPatch, ProjectIn; p = ProjectPatch(name="test", needles=200, rows=300, wcm=50.0, hcm=60.0); print("fields:", list(ProjectPatch.model_fields)); print("dump:", p.model_dump(exclude_none=True)); ProjectIn._thumb_is_png("bad")'
  sed -n '48,55p;76,84p' backend/app/api/projects.py
  sed -n '75,79p' backend/app/db.py
  sed -n '60,67p' frontend/src/lib/knit/commands.ts
  ```
- Thực tế / Mong đợi:
  - Thực tế:
    1. Khi người dùng chạy lệnh Chèn/Xóa hàng hoặc kim trong Studio (`CommandsPanel`), hàm `bake()` (`frontend/src/lib/knit/commands.ts:60-67`) cập nhật `P.W`, `P.H`, `P.wcm`, `P.hcm`. Khi bấm Lưu (`StudioView.tsx:189` → `docio.ts:12-13,20-22`), frontend gửi đủ `{ ..., wcm: P.wcm, hcm: P.hcm, needles: P.W, rows: P.H, ... }` lên `PUT /api/projects/{pid}`. Tuy nhiên `ProjectPatch` (`backend/app/api/projects.py:48-54`) chỉ khai báo 6 trường `name, customer, status, tags, thumb, data` — **thiếu `wcm`, `hcm`, `needles`, `rows`** (dù `backend/app/db.py:77` đã liệt kê đủ chúng trong `UPDATABLE`). Pydantic tự động loại bỏ các trường ngoài schema mà không báo lỗi (`p.model_dump(exclude_none=True)` chỉ còn `{'name': 'test'}`), khiến siêu dữ liệu cấp cao trong `pattern.json` và chỉ mục SQLite (hiển thị ở `LibraryView.tsx:133`: `{it.needles}×{it.rows}`) bị kẹt vĩnh viễn ở kích thước cũ, lệch với lưới thật nằm trong `data`.
    2. Ngoài ra, `projects.py:79-80` gọi trực tiếp `ProjectIn._thumb_is_png(fields["thumb"])` bên trong route handler thay vì dùng `@field_validator` trên `ProjectPatch`, nên `thumb` không hợp lệ ném `ValueError` không được bắt (HTTP 500 thay vì 422); đồng thời `ProjectPatch` không gắn kiểm tra `_data_size` (12 MB) như `ProjectIn:40-44` (`docs/sdlc/06-review.md:6`).
  - Mong đợi: `ProjectPatch` cho phép cập nhật `wcm`, `hcm`, `needles`, `rows` (khớp `db.UPDATABLE` và `docToInput`), gắn `@field_validator` cho `thumb` và `data` để trả HTTP 422 hợp lệ thay vì 500 hoặc bỏ qua giới hạn 12 MB.
- Bằng chứng:
  - `backend/app/api/projects.py:48-54`: `class ProjectPatch(BaseModel): name ... customer ... status ... tags ... thumb ... data ...` (không có `wcm`, `hcm`, `needles`, `rows`).
  - `backend/app/api/projects.py:79-80`: `if "thumb" in fields: ProjectIn._thumb_is_png(fields["thumb"])` (ném `ValueError: thumb phải là ảnh PNG dạng data URL`).
  - `backend/app/db.py:77-78`: `UPDATABLE = {"name", "customer", "gauge", "piece", "wcm", "hcm", "needles", "rows", "status", "tags", "origin", "thumb", "data"}`
  - `frontend/src/lib/knit/docio.ts:12-13,20-22`: `wcm: P.wcm, hcm: P.hcm, needles: P.W, rows: P.H` gửi qua `updateProject(doc.serverId, body)`.
  - `frontend/src/lib/knit/commands.ts:63-65`: `const P2: Project = { ...P, H, W, ..., hcm: ..., wcm: ... }`
- Gợi ý giải pháp: Bổ sung các trường tùy chọn `wcm`, `hcm`, `needles`, `rows` (kèm cùng ràng buộc `Field(gt=0, ...)` như `ProjectIn`) và hai validator `_thumb_is_png`, `_data_size` vào `ProjectPatch`, thêm test API `PUT /api/projects/{pid}` kiểm tra cập nhật kích thước sau chèn/xóa dòng và trả 422 khi `thumb` sai định dạng.
- Trạng thái: Đã sửa PR #77

### AG-041 bang-ma-knitpaint-va-option-line.md (tự xưng "Tài liệu tham chiếu chuẩn", không có banner thay thế) mâu thuẫn với Help SDS-ONE KnitPaint và pm.zip ở 6 điểm (6/7, 9, R3, R6, R11, L13/L14)
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Cao
- Mức tin cậy nguồn: (1) file `.DAT` thật `pm.zip` + (2) Help SDS-ONE KnitPaint (`KnitPaintE.chm`, `AutoSoftE.chm`, tổng hợp trong `docs/ky-thuat/02-bang-ma-va-option-line.md`) > (4)/(5) tài liệu tham khảo tổng hợp cũ từ nguồn công khai (`docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md`, `doi-chieu-knitout-to-dat.md`).
- Vị trí: `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md:3,29-30,32,50-51,54,63-64,99-100`, `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md:3,11` vs `docs/ky-thuat/02-bang-ma-va-option-line.md:14,16,30,32,78,82,85,90`, `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:3`
- Cách tái hiện:
  ```bash
  sed -n '3p;29,32p;50,54p;63,64p;99,100p' docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md
  sed -n '14p;16p;30p;32p;78p;82p;85p;90p' docs/ky-thuat/02-bang-ma-va-option-line.md
  sed -n '3p;11p' docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md
  ```
- Thực tế / Mong đợi:
  - Thực tế: Khác với `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:3` (đã có banner đỏ `"ĐÃ THAY THẾ (07/12/2026)"` chỉ sang `docs/ky-thuat/`), file `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md:3` **không có banner thay thế**, vẫn mở đầu là `"Tài liệu tham chiếu chuẩn để đưa vào docs/ của dự án Knit_AI_Studio, phục vụ đối chiếu bảng mã 0–255..., hoàn thiện bộ ghi .dat (claude/dat-writer-draft)"` (nhánh đã bị David chốt bỏ ngày 07/12 ở `bo-tai-lieu-g0-07-12.md:80`), và mâu thuẫn trực tiếp với Help SDS-ONE KnitPaint + 12 file `.DAT` thật `pm.zip` (trong `docs/ky-thuat/02-bang-ma-va-option-line.md`) ở 6 điểm kỹ thuật cốt lõi:
    1. Mã `6`/`7`: file cũ (`:29-30,100`) ghi `Front knit + Transfer 1P left/right`; Help (`02:30`) ghi là **move** (không phải transfer).
    2. Mã `9`: file cũ (`:32`) ghi `(không links)`; Help (`02:32`) **không ghi `no links`** cho mã 9.
    3. Cột `R3`: file cũ (`:50`) ghi `số màu tương ứng số cò sợi, máy GD-H122S hỗ trợ tối đa 16 cò`; Help (`02:16,82`, `SSG_SIG/R03/SG_R3_col1.htm`) chứng minh R3 trong bản vẽ gốc là **chỉ mục tổ hợp cò `1–127`** (số cò vật lý lưu trong `.QFD`).
    4. Cột `R6`: file cũ (`:51`) ghi `1–44; 0 = giữ nguyên mức trước đó`; Help (`02:85`) ghi `0 = số 5; 1–70 (không set-up), 1–120 (có set-up)`.
    5. Cột `R11` (Stitch Presser): file cũ (`:54`) ghi `Bật (1) hoặc tắt (0)`; Help + `pm.zip` (`02:90`) chứng minh **`4` mới là OFF** (`1` hoặc `4`, không dùng `0`).
    6. Cột `L13`/`L14` (**phạm vi dòng máy**): file cũ (`:63-64`) gán cứng `L13 = Special Knit Mode`, `L14 = Elastic Yarn Advancing Amount` như quy tắc chung; Help (`02:14,78`) chứng minh hai cột này **không tồn tại ở dòng SSG/SIG** và đổi nghĩa theo dòng máy (`L13 = Used Bed` ở FIRST/SWG-X, `Auto transfer` ở máy WG).
    Ngoài ra `doi-chieu-knitout-to-dat.md:3,11` cũng chưa có banner thay thế và vẫn ghi `"chưa có file .dat thật của xưởng"`, `"khi nào merge nhánh claude/dat-writer-draft"`.
  - Mong đợi: Gắn banner `"ĐÃ THAY THẾ / TÀI LIỆU LỊCH SỬ"` ở đầu `bang-ma-knitpaint-va-option-line.md` và `doi-chieu-knitout-to-dat.md` (giống `tai-lieu-ky-thuat-knitai.md:3`), trỏ rõ sang `docs/ky-thuat/02-bang-ma-va-option-line.md` và `03-dinh-dang-file.md`, đồng thời ghi chú rõ các điểm sai và phạm vi dòng máy để người đọc/agent sau không đối chiếu nhầm.
- Bằng chứng:
  - `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md:3`: `Tài liệu tham chiếu chuẩn để đưa vào docs/ của dự án Knit_AI_Studio, phục vụ đối chiếu bảng mã 0–255 trong chế độ Studio Chuyên sâu, hoàn thiện bộ ghi .dat (claude/dat-writer-draft)`
  - `docs/tham-khao/knitpaint/bang-ma-knitpaint-va-option-line.md:29,50-51,54,63-64`: ``| **TRANSFER** | `6` | Front knit + Transfer 1P left |`` · ``R3 ... số màu tương ứng số cò sợi`` · ``R6 ... 1–44 ... 0 = giữ nguyên mức trước đó`` · ``R11 ... Bật (1) hoặc tắt (0)`` · ``L13 | Special Knit Mode`` · ``L14 | Elastic Yarn Advancing Amount``
  - `docs/ky-thuat/02-bang-ma-va-option-line.md:14,16,30,32,78,82,85,90`: `L13 = "Used Bed" ở FIRST/SWG-X, "Auto transfer" ở máy WG, không có ở SSG/SIG` · `R3 là tổ hợp cò 1–127` · `6, 7 | Front knit + move 1P trái/phải` · `không ghi "no links" cho 9` · `R6 | 0 = số 5; 1–70 (không set-up), 1–120 (có set-up)` · `R11 | 1 SP ON, ..., 4 OFF ... 4 mới là OFF`
  - `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md:3,11`: `chưa có file .dat thật của xưởng` · `khi nào merge nhánh claude/dat-writer-draft`
- Gợi ý giải pháp: Thêm khung cảnh báo `"ĐÃ THAY THẾ bởi docs/ky-thuat/02-bang-ma-va-option-line.md và 03-dinh-dang-file.md"` ở đầu cả hai file trong `docs/tham-khao/knitpaint/`, liệt kê ngắn 6 mục đã bị Help + `pm.zip` bác bỏ và ghi rõ quyết định bỏ `claude/dat-writer-draft` ngày 07/12.
- Trạng thái: Đã sửa PR #80

### AG-042 Spec A3 và A4 EX1 ghi Studio có Tẩy, Đường thẳng và Gõ chữ pixel nhưng StudioView chỉ có 6 công cụ khác; thiếu UI lệnh line, thiếu text_bold_7, thanh trượt sColors/sClean lệch K3/K6
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) code đang chạy (`frontend/src/components/views/StudioView.tsx`, `CommandsPanel.tsx`, `backend/engine/commands.py`, `backend/app/commands_schema.py`, `backend/engine/subpatterns.py`) > (4) tài liệu nội bộ (`docs/spec-knit-ai-design.html`).
- Vị trí: `docs/spec-knit-ai-design.html:313,340,344,359` vs `frontend/src/components/views/StudioView.tsx:28-30,41-47,475-482,575-578`, `frontend/src/components/CommandsPanel.tsx`, `backend/app/commands_schema.py:95-101`, `backend/engine/subpatterns.py:110-129`
- Cách tái hiện:
  ```bash
  sed -n '28,30p;41,47p;475,482p;575,578p' frontend/src/components/views/StudioView.tsx
  sed -n '95,101p' backend/app/commands_schema.py
  rg -n "draw_line|\"line\"|text_bold" frontend/src/
  python3 -c 'import re; L=open("docs/spec-knit-ai-design.html").readlines(); [print(i, re.sub("<[^>]+>","",L[i-1]).strip()[:180]) for i in (313,340,344,359)]'
  ```
- Thực tế / Mong đợi:
  - Thực tế:
    1. Spec A3 (`:313`) và A4 EX1 (`:359`, trạng thái `"Có trong app dùng thử (B4)"`) ghi Studio hỗ trợ **tẩy**, **đường thẳng**, và **gõ chữ pixel**. Tuy nhiên `StudioView.tsx:28-30,476` chỉ định nghĩa `Tool = "pen" | "bucket" | "pick" | "hand" | "stamp" | "sel"` (Bút chấm, Tô vùng, Hút màu/mũi, Kéo khung nhìn, Mẫu con, Chọn vùng) — **không có công cụ Tẩy**, **không có công cụ Đường thẳng** trên canvas (và `CommandsPanel.tsx` cũng chưa có UI gọi lệnh `op: "line"` dù `backend/app/commands_schema.py:95-101` và `backend/engine/commands.py:330` đã code), và **không có công cụ gõ chữ pixel** trong Studio (`STAMPS` ở `:41-47` chỉ có 5 mẫu `rib1, rib2, cable, diamond, stripe`; `text_bold_7` của `backend/engine/subpatterns.py` không nối lên UI).
    2. Thanh trượt `sColors` ở `StudioView.tsx:575` giới hạn `max={Math.max(2, Math.min(P.pal.length, G.maxColors))}` (tối đa `4` theo `max_colors_per_row`, thay vì `K = 2–8` cho toàn mẫu như spec A4 K3 `:340`), còn thanh trượt `sClean` ở `:577` cho dải `min={0} max={8}` thay vì `1–6 mũi` như spec A4 K6 `:344` và `04-dac-ta-phan-mem.md:59`.
  - Mong đợi: Spec A3/A4 EX1/K3/K6 khớp chính xác danh sách công cụ và dải thanh trượt thực tế của Studio (ghi rõ Tẩy/Đường thẳng/Gõ chữ pixel ở Studio là "chưa có trên UI", chỉ rõ `sColors` là giới hạn theo màu/hàng hay toàn mẫu và dải `sClean` 0–8 gồm `0 = tắt khử nhiễu`).
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:313`: `6 công cụ như Paint: bút chấm, tô vùng, hút màu, đường thẳng/chữ, hoàn tác, phóng to/thu nhỏ.`
  - `docs/spec-knit-ai-design.html:359`: `EX1 ... hỗ trợ bút chấm, tô vùng, tẩy, gõ chữ pixel, Undo/Redo ít nhất 30 bước ... Có trong app dùng thử (B4)`
  - `docs/spec-knit-ai-design.html:340,344`: `K3 ... gom về K màu (2–8 màu)` · `K6 ... ngưỡng Amin (thanh trượt 1–6 mũi)`
  - `frontend/src/components/views/StudioView.tsx:28-30`: `type Tool = "pen" | "bucket" | "pick" | "hand" | "stamp" | "sel";`
  - `frontend/src/components/views/StudioView.tsx:575,577`: `id="sColors" ... min={2} max={Math.max(2, Math.min(P.pal.length, G.maxColors))}` · `id="sClean" ... min={0} max={8}`
- Gợi ý giải pháp: Cập nhật trạng thái EX1 ở spec A4 (ghi rõ chưa có Tẩy, Đường thẳng, Gõ chữ pixel trực tiếp trong Studio — gõ chữ hiện chỉ ở Wizard "Từ mô tả"), đồng bộ ghi chú dải `sClean` (`0–8`, `0 = tắt`) và rà lại xem `sColors` nên chặn theo `G.maxColors` (4) hay tách riêng với số màu toàn mẫu (tới 8).
- Trạng thái: Đã sửa PR #80, PR #81

### AG-043 UI Studio/Thư viện/Wizard/Sidebar ghi lệch thông số kỹ thuật và hành vi thực tế ("Độ chặt vải", "tối đa 4 cò sợi", xóa "không khôi phục được", Tính dáng thuộc v1.5, "Weihuan HQ-PDS")
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (1) thông số máy thật & ảnh màn hình máy (`docs/thong-so-may/README.md`, `docs/ky-thuat/01-dac-ta-ky-thuat-det.md`) + (3) code backend (`backend/app/db.py`, `presets/machines.json`) + (4) quyết định David 05–07/12 (`docs/tham-khao/bo-tai-lieu-g0-07-12.md`, `docs/spec-knit-ai-design.html` B5) > chuỗi hiển thị cũ trong UI frontend (`StudioView.tsx`, `checks.ts`, `LibraryView.tsx`, `WizardView.tsx`, `KnitApp.tsx`).
- Vị trí: `frontend/src/components/views/StudioView.tsx:576,608`, `frontend/src/lib/knit/checks.ts:23-26`, `frontend/src/components/views/LibraryView.tsx:156`, `frontend/src/components/views/WizardView.tsx:388`, `frontend/src/components/KnitApp.tsx:65` vs `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:32,34,83-84`, `docs/thong-so-may/README.md:6`, `docs/tham-khao/bo-tai-lieu-g0-07-12.md:48,59,80`, `backend/app/db.py:11,393-404`, `docs/spec-knit-ai-design.html:381,487`
- Cách tái hiện:
  ```bash
  sed -n '576p;608p' frontend/src/components/views/StudioView.tsx
  sed -n '22,26p' frontend/src/lib/knit/checks.ts
  sed -n '155,157p' frontend/src/components/views/LibraryView.tsx
  sed -n '388p' frontend/src/components/views/WizardView.tsx
  sed -n '65p' frontend/src/components/KnitApp.tsx
  sed -n '393,404p' backend/app/db.py
  ```
- Thực tế / Mong đợi:
  - Thực tế: Năm nhãn/thông báo trong giao diện Web đang truyền đạt sai bản chất kỹ thuật hoặc lệch hành vi backend và quyết định đã chốt:
    1. **Nhầm mật độ hàng/cm thành "Độ chặt vải"**: `StudioView.tsx:608` hiển thị `Độ chặt vải | Vừa (G.rpc hàng/cm)`. Theo `01-dac-ta-ky-thuat-det.md:83-84` và quyết định David 07/12 (`bo-tai-lieu-g0-07-12.md:48,80`), **Độ chặt vải** (Stitch Value / R6) là độ dài vòng mũi/cam, tách biệt hoàn toàn với **mật độ dệt** (hàng/cm).
    2. **Nhầm `max_colors_per_row` (4) thành tổng số cò sợi của máy**: `StudioView.tsx:576` ghi `"Máy có tối đa {n} cò sợi."` và `checks.ts:23-26` ghi `"vượt {max} cò sợi"` với `max = G.maxColors = 4`. Thực tế máy xưởng có **8 ray dẫn sợi** (WSG122SV, `01:32`) hoặc **16 bộ dẫn sợi** (GD-H122S, `01:34`); số `4` là giới hạn **màu mỗi hàng** (`max_colors_per_row`), không phải tổng số cò sợi của máy (lưu ý phạm vi hai dòng máy xưởng).
    3. **Báo xóa mẫu "không khôi phục được"**: `LibraryView.tsx:156` cảnh báo `"Mẫu bị xóa khỏi thư viện của xưởng và không khôi phục được."` trong khi `backend/app/db.py:11,393-404` thực hiện xóa mềm bằng `shutil.move` sang `<thư viện>/.trash/<folder>-<timestamp>` (còn khôi phục được từ thư mục `.trash/`; tài liệu `04-dac-ta-phan-mem.md:30,132` cũng chưa nhắc `.trash/`).
    4. **Wizard ghi Tính dáng thuộc `v1.5`**: `WizardView.tsx:388` ghi `"chưa dựng dáng (giảm nách, khoét cổ chính xác), phần đó thuộc v1.5"`, trái với quyết định 05/12 ở spec A5 (`:381`) và B5 (`:487`: `"không còn thuộc v1.5; đã tách thành chặng riêng làm trước v1.5"`) và trong app hiện đã có sẵn màn `#tinh-dang` (`ShapingView.tsx`).
    5. **Sidebar ghi cứng `"Weihuan HQ-PDS · 7G/12G"`**: `KnitApp.tsx:65` gắn nhãn `Weihuan HQ-PDS · 7G/12G` cho máy mặc định, trong khi bằng chứng ảnh máy thật (`docs/thong-so-may/README.md:6`, `bo-tai-lieu-g0-07-12.md:59`) xác nhận WSG122SV dùng bộ điều khiển **Weihuan Ver 20111217** (không phải HQ-PDS; câu hỏi bo mạch Hengqiang N7 chỉ còn mở cho GD-H122S).
  - Mong đợi: Các chuỗi giao diện phản ánh đúng thuật ngữ kỹ thuật đã chốt (`Mật độ hàng`, `tối đa 4 màu/hàng`, `chuyển vào thư mục .trash`, nhắc người dùng dùng màn `Tính dáng`, và tên máy đúng `GD-H122S / WSG122SV · 7G/12G`).
- Bằng chứng:
  - `frontend/src/components/views/StudioView.tsx:608`: `<li><span className="k">{t("Độ chặt vải")}</span><span className="v">{t("Vừa")} ({vn(G.rpc.toFixed(1))} {t("hàng/cm")})` vs `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:84`: `Stitch Value ... là độ chặt cam, không phải mật độ mũi/hàng trên 10 cm.`
  - `frontend/src/components/views/StudioView.tsx:576`: `help={t("Gộp màu về màu gần nhất. Máy có tối đa {n} cò sợi.", { n: G.maxColors })}` và `checks.ts:23`: `vượt {max} cò sợi` vs `01-dac-ta-ky-thuat-det.md:32,34`: `WSG122SV ... 8 ray dẫn sợi` / `GD-H122S | 16 bộ dẫn sợi`.
  - `frontend/src/components/views/LibraryView.tsx:156`: `Mẫu bị xóa khỏi thư viện của xưởng và không khôi phục được.` vs `backend/app/db.py:394,401`: `"""Chuyển thư mục mẫu vào <thư viện>/.trash (không xóa hẳn)."""` / `shutil.move(str(folder), str(trash / ...))`.
  - `frontend/src/components/views/WizardView.tsx:388`: `chưa dựng dáng (giảm nách, khoét cổ chính xác), phần đó thuộc v1.5.` vs `docs/spec-knit-ai-design.html:487`: `không còn thuộc v1.5; đã tách thành chặng riêng làm trước v1.5`.
  - `frontend/src/components/KnitApp.tsx:65`: `<b>Weihuan HQ-PDS · 7G/12G</b>` vs `docs/thong-so-may/README.md:6`: `01 khởi động: bộ điều khiển Weihuan (浙江伟焕机械制造有限公司), Ver 20111217.`
- Gợi ý giải pháp: Sửa 5 chuỗi hiển thị tương ứng trên frontend (và cập nhật bản dịch tiếng Anh trong `en.ts`), đồng thời bổ sung ghi chú thư mục `.trash/` vào `docs/ky-thuat/04-dac-ta-phan-mem.md` mục 12.
- Trạng thái: Đã sửa PR #88

### AG-044 tech_sheet.py ghi "Hàng dệt đầu tiên nằm ở dưới cùng ảnh" nhưng preview.py vẽ grid[0] ở mép trên; build_export_pack không dùng tên <7G|12G>-<mã>-<Tên> và PDF thiếu dòng ô ngoài hình mảnh
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) code đang chạy (`backend/engine/preview.py`, `backend/engine/tech_sheet.py`, `backend/engine/export_pack.py`, `backend/app/api/export.py`) tự mâu thuẫn nội bộ và lệch (4) đặc tả `docs/ky-thuat/04-dac-ta-phan-mem.md`.
- Vị trí: `backend/engine/tech_sheet.py:80,110,139-140,232`, `backend/engine/preview.py:21`, `backend/engine/export_pack.py:153-168,185-190,207-219`, `backend/app/api/export.py:125`, `docs/ky-thuat/04-dac-ta-phan-mem.md:26,95-99`
- Cách tái hiện:
  ```bash
  sed -n '17,25p' backend/engine/preview.py
  sed -n '79,81p;110p;138,141p;231,233p' backend/engine/tech_sheet.py
  sed -n '153,168p;206,221p' backend/engine/export_pack.py
  sed -n '124,126p' backend/app/api/export.py
  sed -n '95,99p' docs/ky-thuat/04-dac-ta-phan-mem.md
  ```
- Thực tế / Mong đợi:
  - Thực tế (bổ sung chi tiết kỹ thuật độc lập với `AG-025`):
    1. `backend/engine/preview.py:21` gọi `Image.fromarray(pal[grid], "RGB")` mà **không lật dọc (`grid[::-1]`)**, nên `grid[0]` luôn nằm ở **mép trên cùng** của ảnh PNG. Tuy nhiên `backend/engine/tech_sheet.py:80` truyền thẳng `grid` sang `render_png` rồi ở dòng `140` lại ghi `"Hàng dệt đầu tiên nằm ở dưới cùng ảnh. Mỗi ô là một mũi."` — tự mâu thuẫn ngay trong cùng một phiếu HTML kể cả khi đầu vào tuân theo quy ước `grid[0]` là hàng dệt đầu tiên (`04-dac-ta-phan-mem.md:26`).
    2. `docs/ky-thuat/04-dac-ta-phan-mem.md:95-97` đặt quy ước `<tên>` = `<7G|12G>-<mã bài>-<Tên bài>` rồi ngay dòng `:97` ghi `build_export_pack` xuất `<tên>_<profile>.bmp` và `<tên>_phieu-thong-so.html`. Thực tế `export_pack.py:207,213,216` gọi `base = safe_name(title)` (chỉ chuẩn hóa `title`, không ghép `gauge` hay mã bài như `export_basename` ở dòng `25-39` dùng cho `/api/export/package`).
    3. Trong gói `/api/export/package`, phiếu HTML dự phòng (`backend/app/api/export.py:125`) in thêm dòng mã màu trắng `#ffffff` cho ô ngoài hình mảnh (`len(sheet['colours'])`), khớp `04-dac-ta-phan-mem.md:99`, nhưng bản PDF chính (`render_package_pdf` ở `backend/engine/export_pack.py:153-168`) **bỏ sót dòng này**, nên khi `reportlab` có sẵn, thợ xem phiếu PDF sẽ không thấy mã màu nền ngoài mảnh trong bảng màu.
  - Mong đợi: Chú thích chiều ảnh của `tech_sheet.py` khớp đúng chiều render thực tế của `preview.py` (lật ảnh trong `preview.py`/`tech_sheet.py` nếu dùng quy ước hàng 0 ở đáy); `04-dac-ta-phan-mem.md:95-97` phân biệt rõ quy ước tên của `/api/export/package` vs `build_export_pack` (hoặc thống nhất dùng `export_basename`); và `render_package_pdf` hiển thị đầy đủ dòng mã ngoài hình mảnh như phiếu HTML.
- Bằng chứng:
  - `backend/engine/preview.py:21`: `img = Image.fromarray(pal[grid], "RGB")`
  - `backend/engine/tech_sheet.py:80,140`: `"preview_png": render_png(grid, palette, PREVIEW_MAX_SIDE)` · `<p class="muted">Hàng dệt đầu tiên nằm ở dưới cùng ảnh. Mỗi ô là một mũi.</p>`
  - `docs/ky-thuat/04-dac-ta-phan-mem.md:95,97`: `Tên gói <7G|12G>-<mã bài>-<Tên bài> ... Gói nhiều profile (engine/export_pack.py, build_export_pack): <tên>_<profile>.bmp` vs `backend/engine/export_pack.py:207,213`: `base = safe_name(title)` · `z.writestr(f"{base}_{key}.bmp", ...)`
  - `backend/app/api/export.py:125`: `<tr><td>{len(sheet['colours'])}</td><td><span class=sw style='background:#ffffff'></span> #ffffff</td><td colspan=4>Ngoài hình mảnh, không dệt (mã chờ xưởng chốt)</td></tr>` vs `backend/engine/export_pack.py:154-167`: vòng `for col in sheet["colours"]:` kết thúc không in dòng `outside_index`.
- Gợi ý giải pháp: Quyết định thống nhất chiều `grid` cùng với `AG-025` để sửa đồng bộ `preview.py`/`tech_sheet.py`, thêm dòng `outside_index` vào `render_package_pdf` (khi mẫu có ô ngoài mảnh), và làm rõ quy ước tên file của `build_export_pack` trong `04-dac-ta-phan-mem.md:97`.
- Trạng thái: Đã sửa PR #78, PR #88

### AG-045 Bố cục 2 pixel của cột Option Line trái mâu thuẫn giữa dat-mot-hang.svg ([nhãn, giá trị]), doi-chieu-knitout-to-dat.md:29 ([giá trị, nhãn]), .PAK (03:67) và mô tả pm.zip (03:47)
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn: (1) file `.DAT` thật `pm.zip` (cần kiểm chứng lại thứ tự cặp 2 pixel trên cột L bằng script cục bộ) > (2) file `.PAK` từ bộ cài KnitPaint > (4) tài liệu kỹ thuật nội bộ (`docs/ky-thuat/03-dinh-dang-file.md`, `docs/ky-thuat/hinh/dat-mot-hang.svg`) > (5) thư viện ngoài (`knitout_to_dat_python`).
- Vị trí: `docs/ky-thuat/hinh/dat-mot-hang.svg:16,18`, `scripts/build_ky_thuat_figures.py:168,170`, `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md:29`, `docs/ky-thuat/03-dinh-dang-file.md:47-48,67`, `docs/tham-khao/bo-tai-lieu-g0-07-12.md:22`
- Cách tái hiện:
  ```bash
  sed -n '16,18p' docs/ky-thuat/hinh/dat-mot-hang.svg
  sed -n '29p' docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md
  sed -n '47,48p;67p' docs/ky-thuat/03-dinh-dang-file.md
  sed -n '22p' docs/tham-khao/bo-tai-lieu-g0-07-12.md
  ```
- Thực tế / Mong đợi:
  - Thực tế: Bốn chỗ trong tài liệu đang ghi hai thứ tự trái ngược nhau cho cặp 2 pixel của cột Option Line bên trái (`L20..L1`):
    1. `docs/ky-thuat/hinh/dat-mot-hang.svg:16,18` (sinh bởi `scripts/build_ky_thuat_figures.py:168,170`) ghi tiêu đề `"theo knitout_to_dat_python"` và chú thích `"mỗi cột Option Line là 2 pixel [nhãn, giá trị]"`.
    2. Nhưng chính bản đọc mã nguồn `knitout_to_dat_python` (`docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md:29`) lại ghi `"ô nhãn (mang số thứ tự cột 1–20) và ô giá trị ngay bên cạnh (phía ngoài). Trái được đảo thứ tự nên L1 sát lưới nhất"` — nghĩa là ở bên trái, "phía ngoài" nằm về bên trái, nên từ trái sang phải phải là **`[giá trị, nhãn]`** (đối xứng với bên phải `[nhãn, giá trị]`). Điều này trùng với cấu trúc 737 file `.PAK` ghi ở `03-dinh-dang-file.md:67`: `trái [nền, giá trị, nền, số thanh], phải [nền, số thanh, nền, giá trị]`.
    3. Ngược lại, `03-dinh-dang-file.md:47` và `bo-tai-lieu-g0-07-12.md:22` ghi cho `pm.zip` rằng `"mỗi cặp [nhãn, giá trị] ghi trái sang phải ở cả hai bên"`, và đặt Hình 3.1 (`dat-mot-hang.svg` vốn gán nhãn `"theo knitout_to_dat_python"`) ngay dưới dòng `:47` mà không giải thích sự khác biệt giữa `pm.zip`, `knitout_to_dat_python` và `.PAK`.
  - Mong đợi: Xác minh rõ thứ tự 2 pixel trái/phải của `knitout_to_dat_python` và của `pm.zip` thật (cục bộ), sửa chú thích trong `scripts/build_ky_thuat_figures.py` + `dat-mot-hang.svg` cho đúng nguồn mà nó trích dẫn, và nếu `pm.zip` thực sự dùng `[nhãn, giá trị]` ở cả hai bên (khác `.PAK` và `knitout_to_dat_python`) thì ghi nổi bật thành lưu ý riêng trong mục 2.3 của `03-dinh-dang-file.md` để bộ đọc/ghi `.DAT` sau G0 không đọc ngược cột L.
- Bằng chứng:
  - `docs/ky-thuat/hinh/dat-mot-hang.svg:16,18`: `Một hàng của bản vẽ .DAT theo knitout_to_dat_python` · `L1 và R1 nằm sát vùng kim; mỗi cột Option Line là 2 pixel [nhãn, giá trị]`
  - `docs/tham-khao/knitpaint/doi-chieu-knitout-to-dat.md:29`: `Mỗi cột Option Line rộng 2 pixel: ô nhãn (mang số thứ tự cột 1–20) và ô giá trị ngay bên cạnh (phía ngoài). Trái được đảo thứ tự nên L1 sát lưới nhất`
  - `docs/ky-thuat/03-dinh-dang-file.md:47`: `File xưởng: L20..L1 ở xL+0..39, R1..R20 ở xR2-2..xR2+37; mỗi cặp [nhãn, giá trị] ghi trái sang phải ở cả hai bên.`
  - `docs/ky-thuat/03-dinh-dang-file.md:67`: `Option Line | Mỗi cột 4 byte: trái [nền, giá trị, nền, số thanh], phải [nền, số thanh, nền, giá trị]`
- Gợi ý giải pháp: Claude kiểm lại nhanh 1 hàng Option Line của `pm.zip` cục bộ và đối chiếu `knitout_to_dat_python` (commit `ed58aef`), sau đó cập nhật đồng nhất cả `03-dinh-dang-file.md:47`, `bo-tai-lieu-g0-07-12.md:22`, `scripts/build_ky_thuat_figures.py:170` và dựng lại `dat-mot-hang.svg`.
- Trạng thái: Đã sửa (PR #80, #129; script `build_ky_thuat_figures.py` đồng bộ 11/12, sinh lại đúng `dat-mot-hang.svg`)

### AG-046 G1-EVAL.md yêu cầu đo cả câu lệnh/tư vấn qua /api/ai/parse; agent/README.md sót PR #67; 05-cau-hoi-chot.md còn mở P1 câu 15; spec #t2 đếm sai số mục MVP/hoãn (8/1 vs 7/2)
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn: (1) file thật `pm.zip` đã tự kiểm + (3) API backend đang chạy (`backend/app/api/ai.py`, `backend/app/api/commands.py`) > (4) tài liệu giao việc và đặc tả nội bộ (`docs/tasks/agent/G1-EVAL.md`, `docs/tasks/agent/README.md`, `docs/ky-thuat/05-cau-hoi-chot.md`, `docs/spec-knit-ai-design.html`).
- Vị trí: `docs/tasks/agent/G1-EVAL.md:5,7`, `docs/tasks/agent/README.md:7`, `docs/ky-thuat/05-cau-hoi-chot.md:35` (vs `docs/ky-thuat/02-bang-ma-va-option-line.md:77,82,85`), `docs/spec-knit-ai-design.html:108,334,341,349`
- Cách tái hiện:
  ```bash
  sed -n '5p;7p' docs/tasks/agent/G1-EVAL.md
  sed -n '7p' docs/tasks/agent/README.md
  sed -n '35p' docs/ky-thuat/05-cau-hoi-chot.md
  python3 -c 'import re; L=open("docs/spec-knit-ai-design.html").readlines(); [print(i, re.sub("<[^>]+>","",L[i-1]).strip()[:160]) for i in (108,334,341,349)]'
  ```
- Thực tế / Mong đợi:
  - Thực tế: Bốn mâu thuẫn nội bộ trong nhóm tài liệu điều phối, câu hỏi chốt và spec:
    1. `docs/tasks/agent/G1-EVAL.md:5` yêu cầu bộ 20 câu phủ đủ 4 loại (`tạo mẫu / sửa mẫu / hỏi tư vấn / lệnh`) với đáp án theo `DesignIntent` **hoặc lệnh trong `commands_plan.py`**, nhưng Bước 2 (`:7`) chỉ cho chạy duy nhất `POST /api/ai/parse` — endpoint này chỉ trả `DesignIntent` (`backend/app/api/ai.py:42`), không xử lý lệnh (`POST /api/commands/plan`) hay giải thích tư vấn (`POST /api/ai/explain`). Nếu chạy đúng hướng dẫn Bước 2 thì nhóm câu `lệnh` và `hỏi tư vấn` không thể kiểm chứng qua `/api/ai/parse`.
    2. `docs/tasks/agent/README.md:7` vẫn ghi trạng thái `BUG-001` là `"Đợt 1 xong (PR 59)"` dù PR `#67` (`fix: BUG-001 AG-010, AG-022`) đã được merge vào `main` ngày 08/12.
    3. `docs/ky-thuat/05-cau-hoi-chot.md:35` vẫn mở câu hỏi `P1 câu 15 | .DAT thật để kiểm R3, R6, L10` gửi David, dù 12 file `.DAT` 12G thật trong `pm.zip` đã được kiểm chứng từ 07/12 (`02-bang-ma-va-option-line.md:77,82,85` đã điền đủ `L10 = 0`, `R3 = 2–9`, `R6 = 5/15/24/21/13/14`; cái còn thiếu thực tế là `.DAT` **7G** và loại máy ở Select Machine `x39`).
    4. `docs/spec-knit-ai-design.html:334` ghi tiêu đề Module 2 là `"(11 yêu cầu: 8 bật MVP, 2 thử nghiệm, 1 hoãn)"`, mâu thuẫn với Dashboard `:108` (`2 thử nghiệm tắt, 2 hoãn`) và chính bảng `#t2` bên dưới có **2 mục `Hoãn`** (`K4` dòng `:341` và `K11` dòng `:349`), **2 thử nghiệm** (`K9`, `K10`) và **7** mục MVP/Chờ thông số xưởng (`K1–K3, K5–K8`).
  - Mong đợi: `G1-EVAL.md` chỉ rõ endpoint tương ứng cho từng loại câu (tạo/sửa mẫu → `/api/ai/parse`, lệnh → `/api/commands/plan`, hỏi tư vấn → `/api/ai/explain` hoặc giới hạn phạm vi 20 câu); `agent/README.md` cập nhật PR #67; `05-cau-hoi-chot.md:35` thu hẹp lại thành `.DAT` 7G thật; và tiêu đề `#t2` sửa thành `7 bật MVP, 2 thử nghiệm, 2 hoãn`.
- Bằng chứng:
  - `docs/tasks/agent/G1-EVAL.md:5`: `loại (tạo mẫu / sửa mẫu / hỏi tư vấn / lệnh), đáp án mong đợi viết cụ thể theo trường của DesignIntent (backend/app/ai/intent.py) hoặc lệnh trong commands_plan.py` vs `:7`: `chạy từng câu qua API POST /api/ai/parse`
  - `docs/tasks/agent/README.md:7`: `| [BUG-001](BUG-001.md) | ... | Đợt 1 xong (PR 59) |` (lịch sử `main` đã có merge PR #67).
  - `docs/ky-thuat/05-cau-hoi-chot.md:35`: `| P1 câu 15 | .DAT thật để kiểm R3, R6, L10 trước khi dùng giá trị Option Line trong code | David |` vs `docs/ky-thuat/02-bang-ma-va-option-line.md:77,82,85` đã có giá trị thật từ `pm.zip`.
  - `docs/spec-knit-ai-design.html:334`: `Module 2. Lõi chuyển đổi & Quy tắc dệt (11 yêu cầu: 8 bật MVP, 2 thử nghiệm, 1 hoãn)` vs `:108`: `23 yêu cầu ở 3 module (2 thử nghiệm tắt, 2 hoãn)` và bảng `#t2` có 2 dòng `Hoãn` (`K4`, `K11`).
- Gợi ý giải pháp: Claude cập nhật 4 chỗ trên trong lượt dọn tài liệu (đặc biệt sửa `G1-EVAL.md` trước khi giao chạy Bước 2 đo điểm G1).
- Trạng thái: Đã sửa PR #80, PR #81, PR #120

### AG-047 Gộp chi tiết nhỏ đợt 2: intent.py/service.py còn 6 Piece cũ, commands_schema.py ghi "4 lệnh" (thực tế 6 op), sdlc/01 & 06 còn thông tin cũ, test-log-prompt chưa ghi luật main 08/12, MachinePicker.tsx thừa
- Ngày giờ (giờ VN), máy: 08/12/2026 18:06, devbox (review tài liệu đợt 2)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Mức tin cậy nguồn: (3) code đang chạy (`backend/app/ai/intent.py`, `commands_schema.py`, `api/commands.py`, `frontend/src/components/MachinePicker.tsx`) > (4) tài liệu nội bộ (`docs/sdlc/01-ba-yeu-cau.md`, `docs/sdlc/06-review.md`, `docs/tasks/antigravity-test-log-prompt.md`).
- Vị trí: `backend/app/ai/intent.py:10,17-20`, `backend/app/commands_schema.py:1,95-106`, `backend/app/api/commands.py:1,101`, `docs/sdlc/01-ba-yeu-cau.md:16,36,42,62,69`, `docs/sdlc/06-review.md:6`, `docs/tasks/antigravity-test-log-prompt.md:12`, `frontend/src/components/MachinePicker.tsx:6`
- Cách tái hiện:
  ```bash
  sed -n '10p;17,20p' backend/app/ai/intent.py
  sed -n '1p;95,106p' backend/app/commands_schema.py
  sed -n '1p;101p' backend/app/api/commands.py
  rg -n "SQLite|ai_config\.json|phiếu.*HTML|0–39" docs/sdlc/01-ba-yeu-cau.md docs/sdlc/06-review.md
  sed -n '12p' docs/tasks/antigravity-test-log-prompt.md
  rg -n "MachinePicker" frontend/src/
  ```
- Thực tế / Mong đợi:
  - Thực tế (gộp 5 chi tiết nhỏ còn lại của đợt 2 vào đúng 1 mục Thấp):
    1. Tương tự `AG-024` ở `projects.py`, `backend/app/ai/intent.py:10,17-20` (và `service.py` dùng `Piece`/`PIECE_LABEL`) cũng chỉ khai báo 6 chi tiết cũ (`polo, cuff, body, vest, uneck, vneck`), chưa có 7 loại chi tiết mới của Wizard (`back, sleeve, collar, hem, band, panel, blanket`).
    2. `backend/app/commands_schema.py:1` và `backend/app/api/commands.py:1,101` (cũng như `04-dac-ta-phan-mem.md:46,74`) vẫn ghi `"4 lệnh KnitPaint"`, trong khi union `Step` (`commands_schema.py:104-106`) hiện có **6 `op`**: `repeat`, `insert`, `delete`, `mask`, `change`, `line` (thêm lệnh vẽ đoạn thẳng `line`).
    3. `docs/sdlc/01-ba-yeu-cau.md:16,36,42,62,69` và `docs/sdlc/06-review.md:6` còn lưu mô tả kiến trúc cũ trước đợt chuyển local-first/PDF/256 mã: ghi mẫu lưu trong SQLite (hiện thư mục file là gốc, SQLite chỉ là chỉ mục), khóa AI lưu ở `backend/data/ai_config.json` (hiện `%AppData%\KnitAI`), Studio Chuyên sâu mã `0–39` (hiện `0–255`), phiếu thông số HTML (hiện ưu tiên PDF, lùi HTML).
    4. `docs/tasks/antigravity-test-log-prompt.md:12` vẫn yêu cầu ghi `ISSUES.md` qua nhánh `ag/test-log-YYYYMMDD` + PR, chưa cập nhật quyết định ngày 08/12 của David cho phép ghi log `ISSUES.md` thẳng vào `main` (có `git pull --rebase`).
    5. `frontend/src/components/MachinePicker.tsx` không còn được import ở bất kỳ file nào trong `frontend/src/` (`rg -n "MachinePicker" frontend/src/` chỉ trả đúng dòng định nghĩa `:6`).
  - Mong đợi: Các docstring, tài liệu SDLC/prompt và mã thừa được đồng bộ hoặc đánh dấu "ảnh chụp lịch sử" ở lần dọn tiếp theo.
- Bằng chứng:
  - `backend/app/ai/intent.py:10`: `Piece = Literal["polo", "cuff", "body", "vest", "uneck", "vneck"]`
  - `backend/app/commands_schema.py:1,105`: `Schema pydantic cho 4 lệnh KnitPaint` vs `Union[RepeatStep, InsertStep, DeleteStep, MaskStep, ChangeStep, LineStep]`
  - `docs/sdlc/01-ba-yeu-cau.md:36,62,69`: `backend/data/ai_config.json` · `mã mũi 0–39 ở Chuyên sâu` · `phiếu thông số HTML`
  - `docs/sdlc/06-review.md:6`: `dữ liệu mẫu lưu JSON trong SQLite, giới hạn 12 MB/mẫu.`
  - `docs/tasks/antigravity-test-log-prompt.md:12`: `Nhánh ag/test-log-YYYYMMDD từ main. Không push main`
  - `rg -n "MachinePicker" frontend/src/` chỉ khớp `frontend/src/components/MachinePicker.tsx:6:export default function MachinePicker() {`.
- Gợi ý giải pháp: Đồng bộ `Piece` ở `intent.py` cùng lúc sửa `AG-024`; cập nhật docstring số lệnh ở `commands_schema.py`/`api/commands.py`; thêm banner lịch sử (hoặc cập nhật) cho `docs/sdlc/01` & `06`; cập nhật luật push `ISSUES.md` ở `antigravity-test-log-prompt.md`; xóa hoặc giữ rõ lý do cho `MachinePicker.tsx`.
- Trạng thái: Đã sửa (PR #80/#88/#90, PR #181: prompt test-log ghi luật main 08/12, lời nhắc LLM ở `commands_plan.py` ghi 6 op; `commands_schema.py` đã khớp 6 op; đã xóa `MachinePicker.tsx` (không ai import) theo David 16/12)

### AG-048 Spec A4/A5 (EX6, .lock, IN5, EX4) lệch năng lực thật của code (không lưu ảnh gốc, thiếu nhả khóa trên UI, font 5×7 chỉ ASCII 1 mũi nhưng lại ghi chưa có khung mảnh, khóa cứng BMP 24-bit) và thiếu nhiều tính năng code đang chạy
- Ngày giờ (giờ VN), máy: 08/12/2026 18:19, devbox (review tài liệu đợt 2 - spec)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn: (3) code đang chạy (`frontend/src/lib/knit/engine.ts`, `docio.ts`, `constants.ts`, `design.ts`, `localParse.ts`, `frontend/src/lib/api.ts`, `ExportView.tsx`, `SettingsView.tsx`, `backend/app/api/projects.py`, `export.py`, `library.py`, `settings.py`, `backend/engine/subpatterns.py`) > (4) đặc tả nội bộ (`docs/spec-knit-ai-design.html`).
- Vị trí: `docs/spec-knit-ai-design.html:329,362,364,397,474` vs `frontend/src/lib/knit/engine.ts:283-287`, `frontend/src/lib/knit/docio.ts:8-16,35-47`, `frontend/src/lib/api.ts:173-174`, `backend/app/api/projects.py:98-111`, `backend/app/db.py:48`, `backend/engine/subpatterns.py:23,111,120`, `frontend/src/lib/knit/constants.ts:6-46,83-97`, `frontend/src/components/views/ExportView.tsx:117`, `backend/app/api/export.py:43-62`, `frontend/src/lib/knit/design.ts:4-40`, `frontend/src/lib/knit/localParse.ts:7`, `frontend/src/components/views/SettingsView.tsx:189`, `backend/app/api/library.py:106-160`
- Cách tái hiện:
  ```bash
  sed -n '283,287p' frontend/src/lib/knit/engine.ts
  rg -n "lockProject|/lock" frontend/src/ backend/app/api/projects.py
  sed -n '23p;111p;120p' backend/engine/subpatterns.py
  sed -n '116,118p' frontend/src/components/views/ExportView.tsx
  rg -n "drawDesign|localParse|seedLibrary|reindexStorage" frontend/src/
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu hai chiều mục a giữa spec A4/A5/B4 và code chạy thật):
    1. **`EX6` (`:364`, trạng thái `Có (PR #7)`)**: Spec ghi `"Lưu dự án kèm ảnh gốc, lưới, ghi chú khách và thẻ"`, nhưng `serialize()` (`frontend/src/lib/knit/engine.ts:283-287`) và `docToInput()` (`docio.ts:8-16`) chỉ lưu lưới lượng tử hóa (`P.base`, `mask`, `edits`, `sedits`) và ảnh thu nhỏ `thumb.png`, **không lưu file ảnh gốc** đã tải lên.
    2. **Khóa mẫu `.lock` (`A5:397`, `B4:474`)**: Backend có cả `POST /{pid}/lock` và `DELETE /{pid}/lock` (`backend/app/api/projects.py:98-111`), nhưng frontend (`frontend/src/lib/api.ts:173-174`, `LibraryView.tsx:63,67`) chỉ gọi `POST /lock` khi mở mẫu và **không hề có lời gọi `DELETE /{pid}/lock`** khi đóng mẫu, đổi mẫu hay rời Studio — mẫu sẽ kẹt trạng thái khóa tới 12 giờ (`LOCK_STALE_SECONDS = 12 * 3600`, `db.py:48`) cho tới khi máy khác bấm mở cưỡng bức.
    3. **`IN5` (`:329`)**: AC yêu cầu `"nét tối thiểu 3 mũi/hàng, chữ đậm nét 2 mũi, có tiếng Việt có dấu (x11, x17)"`, nhưng `backend/engine/subpatterns.py:23,111,120` (`_FONT_5X7`, `build_text`) chỉ có **nét 1 mũi** và từ chối mọi ký tự ngoài ASCII (`"chỉ A–Z, 0–9, khoảng trắng"`). Ở chiều ngược lại, cột Trạng thái vẫn ghi `"chưa có khung theo mảnh"` trong khi `frontend/src/lib/knit/constants.ts:6-46` đã có sẵn 13 mảnh `PIECES` / 7 sản phẩm `PRODUCTS` kèm hình khoét cổ/nách.
    4. **`EX4` (`:362`)**: Spec ghi `"Xuất .bmp không nén (8-bit có bảng màu hoặc 24-bit)"`, nhưng trên màn Xuất xưởng (`ExportView.tsx:117`) tùy chọn `24-bit` bị khóa cứng (`<option value="24" disabled>{t("24-bit (chờ P1)")}</option>`) và `PackageRequest` (`backend/app/api/export.py:43-62`) không nhận `bit_depth` (24-bit mới có ở `engine/bmp_export.py` và `/api/export/pack`).
    5. **Tính năng đang chạy trong code nhưng spec chưa ghi**: bộ sinh hoa văn thủ tục offline `drawDesign()` (`frontend/src/lib/knit/design.ts`, 7 motif `text, snow, diamond, stripe, check, heart, flower`); bộ phân tích câu tiếng Việt dự phòng trên trình duyệt `localParse()` (`localParse.ts`) khi backend offline; tự nạp 6 mẫu ví dụ `seedLibrary()`/`LIB_SEEDS` (`docio.ts:35-47`, `constants.ts:90-97`) và 3 ảnh mẫu `SAMPLES` (`constants.ts:83-87`); nút `"Quét lại thư viện"` (`POST /api/settings/storage/reindex`, `SettingsView.tsx:189`); và nhóm 7 endpoint `/api/library` (nhân bản `duplicate`, lọc thẻ `/tags`, `backend/app/api/library.py`, spec chỉ nhắc 1 câu ở A5 `:397`).
  - Mong đợi: Spec A4/A5/B4 phản ánh đúng những phần code đã làm xong vs còn thiếu (không lưu ảnh gốc ở EX6, chưa nhả `.lock`, font 5×7 chưa hỗ trợ tiếng Việt/nét 2–3 mũi, 24-bit đang khóa trên UI Xuất xưởng) và ghi nhận các tính năng đang chạy thực tế (`drawDesign`, `localParse`, `seedLibrary`, `reindex`).
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:364`: `EX6 ... Lưu dự án kèm ảnh gốc, lưới, ghi chú khách và thẻ ... Có (PR #7)` vs `frontend/src/lib/knit/engine.ts:286`: `return { v: 1, P: rest, mask: ..., set: doc.set, edits: doc.edits, sedits: doc.sedits, yarn: doc.yarn };` (không có ảnh gốc).
  - `backend/app/api/projects.py:107`: `@router.delete("/{pid}/lock", status_code=204)` vs `rg -n "lockProject|/lock" frontend/src/` không có bất kỳ lời gọi `DELETE` nào.
  - `docs/spec-knit-ai-design.html:329`: `nét tối thiểu 3 mũi/hàng, chữ đậm nét 2 mũi, có tiếng Việt có dấu (x11, x17) ... chưa có khung theo mảnh` vs `backend/engine/subpatterns.py:111,120`: `Chữ 7 hàng (font 5×7), nét 1 mũi ... chỉ A–Z, 0–9, khoảng trắng` và `frontend/src/lib/knit/constants.ts:6-46` có 13 `PIECES` / 7 `PRODUCTS`.
  - `docs/spec-knit-ai-design.html:362`: `Xuất .bmp không nén (8-bit có bảng màu hoặc 24-bit)` vs `frontend/src/components/views/ExportView.tsx:117`: `<option value="24" disabled>{t("24-bit (chờ P1)")}</option>`.
- Gợi ý giải pháp: Cập nhật trạng thái chi tiết cho `EX6`, `IN5`, `EX4` trong spec A4 và bổ sung mô tả `drawDesign`/`localParse`/`seedLibrary`/`reindex`; ghi nhận việc thiếu gọi `DELETE /api/projects/{pid}/lock` để xử lý sau khi gỡ khóa hoặc làm bug fix UI/store.
- Trạng thái: Đã sửa (spec EX4/EX6/IN5 ở PR #81/#103; frontend nhả khóa mẫu ở PR #170)

### AG-049 Code làm ngược hoặc chưa thi hành quyết định A5: presets/machines.json vẫn đưa "mũ giày" vào 12G và gộp 16 cò GD-H122S sang WSG122SV (không có cảnh báo vàng MaxCarrier); phiếu thông số thiếu khoảng kim bắt đầu–kết thúc
- Ngày giờ (giờ VN), máy: 08/12/2026 18:19, devbox (review tài liệu đợt 2 - spec)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn: (1) thông số máy thật xưởng (`docs/thong-so-may/README.md:10`, `docs/spec-knit-ai-design.html:275`) + (4) quyết định đã chốt của David trong A5 (`docs/spec-knit-ai-design.html:388,402,409`) > (3) file cấu hình và code xuất hiện tại (`presets/machines.json`, `backend/engine/export_pack.py`, `backend/app/api/export.py`, `backend/engine/locate.py`, `frontend/src/lib/knit/checks.ts`).
- Vị trí: `docs/spec-knit-ai-design.html:268,275,388,402,409` vs `presets/machines.json:18-24,69,80-88`, `backend/engine/export_pack.py:67-85,153-168`, `backend/app/api/export.py:98-115`, `backend/engine/locate.py:41-48,96-105`, `frontend/src/lib/knit/constants.ts:101`
- Cách tái hiện:
  ```bash
  sed -n '18,24p;69p;80,88p' presets/machines.json
  sed -n '101p' frontend/src/lib/knit/constants.ts
  sed -n '67,85p' backend/engine/export_pack.py
  rg -n "max_yarn_carriers|khoảng kim" backend/ frontend/src/
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục d — các quyết định đã chốt ở A5 với code thực tế):
    1. **Làm ngược quyết định `A5:388` (02/12 — "Mũ giày (shoe upper) trong MVP: Đưa ra ngoài MVP, xét lại từ v1.5")**: `presets/machines.json:69` vẫn đặt tên preset 12G là `"Máy kim 12 (12G) – hàng mỏng, bo cổ polo, mũ giày"` và dòng `:88` vẫn liệt kê `"Mũ giày thể thao (shoe upper)"` trong `products` (tạo luôn mâu thuẫn với `FALLBACK_GAUGES["12G"]` ở `constants.ts:101` đã gỡ mũ giày).
    2. **Gộp thông số 16 cò của GD-H122S sang WSG122SV và chưa có cảnh báo vàng theo `A5:409`**: `presets/machines.json:18-24,80-86` gộp chung `"models": ["JINHAO (Jomda) GD-H122S", "WEI HUAN WSG122SV"]` dưới cùng `"max_yarn_carriers": 16` và `"max_racking_inch": 2`, trái với bằng chứng ảnh máy thật ở `A1:275` (`WSG122SV: 8 ray dẫn sợi`, `GD-H122S: 16 bộ dẫn sợi`) và `bo-tai-lieu-g0-07-12.md:60` (`"không gộp thông số sang WSG122SV"`). Đồng thời trường `max_yarn_carriers` chỉ được khai báo ở `backend/app/schemas.py:35` mà **không hề được dùng** trong `locate.py`, `export.py` hay `checks.ts` (chưa có cảnh báo vàng số cò theo hồ sơ máy như `A5:409`).
    3. **Chưa thi hành quyết định `A5:402` (03/12 — "Phiếu thông số liệt kê ray/cò sợi dùng và khoảng kim bắt đầu–kết thúc của từng chi tiết")**: `build_package_sheet` (`backend/engine/export_pack.py:67-85`), `render_package_pdf` (`:101-175`), `_sheet_html` (`backend/app/api/export.py:98-115`), và `tech_sheet.py` chỉ ghi tổng số kim `needles × rows`, hoàn toàn không có thông tin `"khoảng kim bắt đầu–kết thúc"`.
  - Mong đợi: `presets/machines.json` bỏ `"mũ giày"` khỏi `12G` cho đúng `A5:388`, tách riêng thông số hai máy xưởng (`WSG122SV` 8 ray vs `GD-H122S` 16 bộ dẫn sợi — ghi rõ phạm vi dòng máy), và cập nhật rõ trong spec hoặc code đối với phần `"khoảng kim bắt đầu–kết thúc"` (`A5:402`) và cảnh báo vàng `max_yarn_carriers` (`A5:409`).
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:388`: `Mũ giày (shoe upper) trong MVP | Đưa ra ngoài MVP, xét lại từ v1.5` vs `presets/machines.json:69,88`: `"label": "Máy kim 12 (12G) – hàng mỏng, bo cổ polo, mũ giày"` · `"products": [..., "Mũ giày thể thao (shoe upper)"]`.
  - `docs/spec-knit-ai-design.html:275`: `WSG122SV: ... 8 ray dẫn sợi ... GD-H122S: 16 bộ dẫn sợi, racking tối đa 2 inch` vs `presets/machines.json:18,21-22`: `"models": ["JINHAO (Jomda) GD-H122S", "WEI HUAN WSG122SV"]`, `"max_yarn_carriers": 16`, `"max_racking_inch": 2`.
  - `docs/spec-knit-ai-design.html:402`: `Phiếu thông số liệt kê ray/cò sợi dùng và khoảng kim bắt đầu–kết thúc của từng chi tiết` vs `backend/engine/export_pack.py:67-85`: chỉ trả `"needles": needles, "rows": rows`, không có trường khoảng kim.
- Gợi ý giải pháp: Sửa `presets/machines.json` (gỡ `"mũ giày"`, tách/ghi rõ thông số riêng từng model máy); đối chiếu lại `A5:402` và `A5:409` để hoặc ghi chú "làm sau G0" trong spec, hoặc bổ sung sau khi chốt số kim thật tại G0.
- Trạng thái: Đã sửa PR #84 (2 hạng mục tính năng mới hoãn sau G0 theo `A5:451`)

### AG-050 Số liệu 7G–12G và thuật toán trong spec lệch presets/machines.json và code: K8 mặc định 5 (preset 4 và 6), A3 "polo 12G còn lại 7G" lệch PIECES/PRODUCTS, FALLBACK_GAUGES lệch machines.json, K3 ghi OKLab nhưng code chỉ dùng CIELAB
- Ngày giờ (giờ VN), máy: 08/12/2026 18:19, devbox (review tài liệu đợt 2 - spec)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) code và cấu hình đang chạy (`presets/machines.json`, `frontend/src/lib/knit/constants.ts`, `WizardView.tsx`, `backend/engine/quantize.py`) > (4) tài liệu đặc tả nội bộ (`docs/spec-knit-ai-design.html`).
- Vị trí: `docs/spec-knit-ai-design.html:311,337,340,346,704` vs `presets/machines.json:26,41,69,88,103`, `frontend/src/lib/knit/constants.ts:1-2,10-46,99-102`, `frontend/src/components/views/WizardView.tsx:96-100,144-145`, `backend/engine/quantize.py:32-42`
- Cách tái hiện:
  ```bash
  sed -n '40,44p;102,106p' presets/machines.json
  sed -n '1,2p;10,25p;38,46p;99,102p' frontend/src/lib/knit/constants.ts
  sed -n '96,101p;144,146p' frontend/src/components/views/WizardView.tsx
  python3 -c 'import re; L=open("docs/spec-knit-ai-design.html").readlines(); [print(i, re.sub("<[^>]+>","",L[i-1]).strip()[:180]) for i in (311,340,346,704)]'
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục b — số liệu thuật toán và thông số 7G–12G giữa spec, `presets/machines.json` và engine):
    1. **Ngưỡng mặc định `K8`**: Spec `A4 K8` (`:346`) và `P1 #5` (`:704`) ghi `L > L_max (mặc định 5)`, nhưng `presets/machines.json:41,103` và `constants.ts:100-101` đặt `7G = 4` (`[3, 5]`), `12G = 6` (`[5, 7]`) — không có preset nào mặc định `5` (cùng nguyên nhân với `AG-034` ở file `01`, nhưng tồn tại trực tiếp trong spec).
    2. **Cỡ kim mặc định theo chi tiết/sản phẩm**: Spec `A3` (`:311`) ghi `"Cỡ kim và kích thước mặc định (polo 12G, còn lại 7G)"`. Trong `frontend/src/lib/knit/constants.ts`, `PRODUCTS` (`:38-46`) đặt `prod.g = "12G"` chỉ cho `Áo polo`, còn `Khăn, khác` (`prod.g = "7G"`) chứa `Bo cổ rời` (`piece: "polo"`, không có `part.g`), nên khi bấm chọn tay ở `WizardView.tsx:99` (`gauge: part.g ?? prod.g`) thì `Bo cổ rời` lại mang cỡ **`7G`** thay vì `12G`; ngược lại mảng `PIECES` (`:10-25`) gán `g: "12G"` cho 4 chi tiết (`polo`, `cuff`, `placket`, `hemband`), khiến luồng AI tự điền ở `WizardView.tsx:144-145` (`pc.g`) lại chọn **`12G`** cho cùng các chi tiết đó.
    3. **`FALLBACK_GAUGES` không trùng `presets/machines.json`**: `constants.ts:1-2` khẳng định `"bản dự phòng bên dưới ... trùng với presets/machines.json"`, nhưng `FALLBACK_GAUGES` (`:100-101`) lệch cả `label` lẫn `products` (`7G` chỉ có 2 sản phẩm thay vì 4; `12G` đã bỏ `"mũ giày"` trong khi `machines.json:69,88` vẫn còn).
    4. **Không gian màu `K3`**: Spec `A4 K3` (`:340`) ghi `"không gian màu CIELAB/OKLab"`, thực tế `backend/engine/quantize.py:32-42` chỉ đổi sang **CIELAB** (`cv2.COLOR_RGB2LAB`, không có OKLab).
  - Mong đợi: Các số liệu cốt lõi còn lại của 7G/12G (`pitch` 3,63/2,12 mm, `bed_needles` 336/576, khổ 48 inch/122 cm, mật độ 28×40 và 47×67, `max_colors_per_row` 3 `[2,4]`, `float_limits` 4/6, `min_cluster` 3/2 `[1,6]`) đều đã khớp; cần sửa 4 chỗ lệch trên để spec, `presets/machines.json` và `constants.ts` đồng nhất 100%.
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:346`: `tìm đoạn sợi trôi mặt sau L > Lmax (mặc định 5)` vs `presets/machines.json:41,103`: `"value": 4` (7G) và `"value": 6` (12G).
  - `docs/spec-knit-ai-design.html:311`: `Cỡ kim và kích thước mặc định (polo 12G, còn lại 7G)` vs `frontend/src/lib/knit/constants.ts:10-11,22-23,45`: `polo/cuff/placket/hemband` đều `g: "12G"`, nhưng `other` (`g: "7G"`) chứa `neckband` (`piece: "polo"`) không có `g`.
  - `frontend/src/lib/knit/constants.ts:1-2,100-101`: `trùng với presets/machines.json` vs `products: ["Áo len dày", "Mảnh thân Jacquard"]` (7G) khác `presets/machines.json:26` (`4` mục).
  - `docs/spec-knit-ai-design.html:340`: `Chuyển ảnh sang không gian màu CIELAB/OKLab` vs `backend/engine/quantize.py:32`: `cv2.COLOR_RGB2LAB`.
- Gợi ý giải pháp: Sửa `K8` trong spec thành `7G: 4 (3–5), 12G: 6 (5–7)`; bỏ `/OKLab` ở `K3`; gắn `g: "12G"` cho `neckband` (hoặc đồng bộ quy tắc `PRODUCTS` với `PIECES`); và đồng bộ `FALLBACK_GAUGES` với `presets/machines.json`.
- Gặp lại ngày 15/12/2026 (devbox, TEST-001): kiểm trực tiếp trên UI `#tao-moi/3` khi chọn thủ công `Bo cổ rời` vẫn ra cỡ `7G` (`112 kim × 32 hàng`) do `frontend/src/lib/knit/constants.ts:45` (`{ id: "neckband", n: "Bo cổ rời", piece: "polo", w: 40, h: 8 }`) thiếu `g: "12G"` khi đi qua `WizardView.tsx:99` (`part.g ?? prod.g`), lệch với `PIECES[0].g = "12G"` (`constants.ts:10`).
- Trạng thái: Đã sửa (K8, K3/OKLab, FALLBACK_GAUGES ở PR #81/#84; "Bo cổ rời" ra 12G ở PR #170)

### AG-051 Spec 2.38 mâu thuẫn nội bộ về ngày giờ/phiên bản ở B2, B4, P4 (v0.4-app 11:00 trên v0.3-bmp 16:19; v0.3-spec trích 2.6 thay 2.7; B2 để 08/12 cuối bảng; P4 lệch giờ commit); lỗi JS groupMap.pl, thanh Dashboard Auto-Fix và P5 cũ
- Ngày giờ (giờ VN), máy: 08/12/2026 18:19, devbox (review tài liệu đợt 2 - spec)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) lịch sử `git log` của chính repo và mã JS nhúng trong `docs/spec-knit-ai-design.html` > (4) các bảng nội dung ghi tay trong `docs/spec-knit-ai-design.html`.
- Vị trí: `docs/spec-knit-ai-design.html:82,94,101,109,111-112,121,127,348,445-451,472,476-478,554-556,569-570,573,585-586,607,610,984,1060-1100`
- Cách tái hiện:
  ```bash
  sed -n '94p;101p;109p;111,112p;121p;127p;348p' docs/spec-knit-ai-design.html
  sed -n '445,451p;472p;476,478p;607p;610p;984p;1094,1100p' docs/spec-knit-ai-design.html
  TZ=Asia/Ho_Chi_Minh git log --format="%h %ad %s" --date=format-local:'%d/%m/%Y %H:%M' --grep="Spec 2\." -n 15
  ```
- Thực tế / Mong đợi:
  - Thực tế (bổ sung các mâu thuẫn nội bộ mục c chưa có trong `AG-031`, `AG-033`, `AG-038`):
    1. **Bảng `B4` (`:468-482`) đảo ngày giờ, trỏ sai số bản spec và thiếu badge**: Dòng `:476` `v0.4-app` ghi `03/12/2026 11:00` lại nằm **trên** dòng `:477` `v0.3-bmp` ghi `03/12/2026 16:19` (ngược hơn 5 giờ). Dòng `:478` `v0.3-spec` ghi căn cứ `Bản spec 2.6`, nhưng nội dung (`luồng .dat → KnitPaint → .000, UI Studio 2 chế độ, trạng thái backend, mâu thuẫn spec từ docs/sdlc`) khớp **`Bản spec 2.7`** ở `P4:585`, không phải `2.6` (`:586`). Dòng `:472` `v0.6.1-bed48` thiếu `<span class="s rev">` ở cột Trạng thái.
    2. **Bảng `B2` (`:445-452`) sai thứ tự `"mới nhất trước"` và giữ mục đã đóng**: Dòng `:445` ghi `"Chỉ việc còn mở, mới nhất trước"`, nhưng dòng mới nhất **`08/12`** (`Cổng G0`, `:451`) lại đặt ở **cuối bảng** sau 4 dòng `03/12`. Dòng `:447` vẫn ghi `"Kiểm file .dat thật: R3, R6, L10, palette | Chờ file"` dù `B1:426` và `Lộ trình:233` đã ghi tự kiểm `pm.zip` xong (12 file `.DAT` 12G); dòng `:449` vẫn để nhánh `claude/dat-writer-draft` ở `B2` dù `Lộ trình:249` và `A5:407` đã bỏ nhánh này.
    3. **Giờ bảng `P4` lệch giờ commit thật trái quy tắc `:94`**: Dòng `:94` ghi `"Giờ ở bảng lịch sử và Version lấy từ giờ commit trong repo"`, nhưng đối chiếu `git log` (UTC+7) thấy nhiều dòng lệch đáng kể: `2.38` commit `16:48` (spec `:82,554` ghi `17:10`), `2.37` commit `16:21` (`:555` ghi `16:30`), `2.36` commit `16:17` (`:556` ghi `17:00`), `2.22` commit `17:31` (`:570` ghi `18:00`), `2.19` commit `12:42` (`:573` ghi `13:00`).
    4. **Lỗi điều hướng JS, nhãn Sơ đồ/Dashboard tĩnh và biểu đồ `Module 2`**:
       - `groupMap` (`:984`) ánh xạ `pl: 'p1'` nên bấm nhánh `Phụ lục` trên mục lục nhảy xuống tận cuối tài liệu (`#p1`) thay vì mục đầu nhánh (`#p2`, do bản `2.28` đã dời P1 xuống cuối).
       - Sơ đồ `:101` vẫn ghi `A5. Quyết định — Đã chốt 02/12` dù A5 cập nhật tới `08/12`; các ô Dashboard tĩnh `:109,111-112` giữ số cũ (`v0.1`, `1 việc B2`, `4 việc B3` thay vì `v0.9-code-table`, `5`, `6`).
       - Thanh thứ 4 của bảng `Module 2 theo nhóm kỹ thuật` (`:127`) ghi nhãn `Thử nghiệm (Auto-Fix)`, nhưng khóa nhóm tương ứng rút từ `#t2` (`:348`, cắt phần `(...)`) là `Thử nghiệm, tắt mặc định ở MVP` → điều kiện `k in groups` ở JS `:1099` luôn `false` (thanh này không bao giờ được JS cập nhật); đồng thời chú giải `:121` có màu cam `chờ thông số xưởng` nhưng JS `:1094-1096` không vẽ đoạn màu cam nào.
       - `P5` (`:607,610`) vẫn ghi tiêu đề cột `"Tình trạng tới 04/12 12:15"` và mục cắt lát bo cổ 12G là `"Chưa chốt"` (trái `Lộ trình:213,238` và `A5:409`).
  - Mong đợi: Thứ tự thời gian ở B2/B4/P4 nhất quán và khớp giờ commit (hoặc sửa quy tắc `:94`), `v0.3-spec` trỏ đúng `2.7`, `groupMap.pl` trỏ `'p2'`, khóa nhóm biểu đồ Module 2 khớp `#t2`, và `P5` cập nhật mốc hiện hành.
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:476-478`: `v0.4-app | ... | 03/12/2026 11:00` nằm trên `v0.3-bmp | ... | 03/12/2026 16:19`; `v0.3-spec | ... | Bản spec 2.6` (nội dung trùng `P4:585` bản `2.7`).
  - `docs/spec-knit-ai-design.html:445,447,451`: `Chỉ việc còn mở, mới nhất trước.` nhưng `:447` là `03/12 23:05` còn `:451` là `08/12`.
  - `docs/spec-knit-ai-design.html:94,554-556`: `lấy từ giờ commit trong repo` vs `git log`: `ce28cfd 08/12/2026 16:48 Spec 2.38`, `4dd897b 08/12/2026 16:21 Spec 2.37`, `1b825a4 08/12/2026 16:17 Spec 2.36`.
  - `docs/spec-knit-ai-design.html:127,348,984,1099`: `const groupMap = { A: 'a1', B: 'b1', pl: 'p1', home: 'dash' };` · `<span>Thử nghiệm (Auto-Fix)</span>` vs `<tr class="grp"><td colspan="5">Thử nghiệm, tắt mặc định ở MVP (2)</td></tr>`.
- Gợi ý giải pháp: Sắp xếp lại B2 (đưa `08/12` lên đầu, dọn mục đã đóng), sửa thứ tự/căn cứ/badge ở B4, đồng bộ giờ P4 theo `git log` (hoặc chỉnh chú thích `:94`), đổi `pl: 'p2'`, đồng bộ tên nhóm `Thử nghiệm` giữa `:127` và `:348`, và cập nhật bảng `P5`.
- Trạng thái: Đã sửa (PR #81/#89 xong 2.38; `B4` và Sơ đồ `:102/:104` sửa lại ở spec 2.54, 14/12)

### AG-052 Đối chiếu đóng băng tính năng tới G0 (c18): không có feature mới phá c18, nhưng PR #66 đã sửa stitch-codes.json/option-lines.json trước G0 (trái mục "Việc hoãn tới sau G0" spec:250) và PR #47/#49/#61 đã làm xong test dùng chung trước mốc Tuần 4
- Ngày giờ (giờ VN), máy: 08/12/2026 18:19, devbox (review tài liệu đợt 2 - spec)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) lịch sử commit thật trên `main` (`git log cb740fb..HEAD`) > (4) bảng `"Việc hoãn tới sau G0"` và lộ trình trong `docs/spec-knit-ai-design.html`, `docs/ky-thuat/02-bang-ma-va-option-line.md`.
- Vị trí: `docs/spec-knit-ai-design.html:239,250,408-409`, `docs/ky-thuat/02-bang-ma-va-option-line.md:103,108` vs commits `17dbf90` (PR #66), `e710d29` (PR #47), `bea8265` (PR #49), `57c7ddd` (PR #61)
- Cách tái hiện:
  ```bash
  TZ=Asia/Ho_Chi_Minh git log cb740fb..HEAD --date=format-local:'%d/%m/%Y %H:%M' --format='%h %ad %s' -- backend/ frontend/ presets/ scripts/ .github/
  git show --stat 17dbf90
  sed -n '239p;250p;408,409p' docs/spec-knit-ai-design.html
  sed -n '103p;108p' docs/ky-thuat/02-bang-ma-va-option-line.md
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục e — tuân thủ đóng băng tính năng `c18` từ mốc `cb740fb` `07/12/2026 12:45`):
    1. **Đánh giá chung về `c18`**: Toàn bộ commit chạm code sau `cb740fb` đều là sửa lỗi (`d12fab7` AG-002, `4fae110` UI-001, `9887b18` AG-004/005/009, `b64d079` AG-010/022, `17dbf90` AG-014..019), test (`e710d29`, `bea8265`), và CI/docs (`ae5e0db`, `57c7ddd`, `9fa3c61..ce28cfd`). **Không có commit nào thêm tính năng sản phẩm mới** vi phạm tinh thần đóng băng `c18` (`A5:408`: `"Vẫn cho sửa lỗi, đồng bộ tài liệu và việc giảm rủi ro G0"`).
    2. **Tuy nhiên, 2 hạng mục trong bảng `"Việc hoãn tới sau G0"` và lộ trình Tuần 4 của spec đã bị thực hiện trước G0 mà spec chưa cập nhật**:
       - Commit `17dbf90` (`08/12/2026 14:25`, PR #66: `fix: align stitch-code labels and Option Line R6/R7/R11 with KnitPaint help (AG-014..AG-019)`) đã sửa trực tiếp `frontend/src/lib/knit/stitch-codes.json` và `option-lines.json` (đổi nhãn `6/7`, `20/30`, `101/102`, `216/217`; thêm mã `8, 80, 90`; sửa `R6, R7, R11`), trong khi `spec:250` (`Việc hoãn tới sau G0`) vẫn liệt kê chính việc này là hoãn tới sau G0 (`Sửa bảng mã và Option Line (6/7, R7, R11 và các mã lệch trong stitch-codes.json, option-lines.json) | Đợi có .dat thật kiểm lại (P1 câu 15)`), và `02-bang-ma-va-option-line.md:108` vẫn ghi `"Chỉ làm sau khi biết loại máy KnitPaint ở xưởng và có .DAT mở thử thành công (cổng G0)"`.
       - Các commit `e710d29` (PR #47, `08/12 09:48`), `bea8265` (PR #49), `57c7ddd` (PR #61) đã hoàn thành bộ test dùng chung giữa Python và `checks.ts` (`tests/shared/knit_check_cases.json`, `test_shared_checks.py`, `shared_checks.test.ts`, chạy trong CI), trong khi `spec:239` (Tuần 4) và `A5:409` vẫn ghi `"sau G0 thêm test dùng chung với Python"`.
  - Mong đợi: Cập nhật `spec:250` (thu hẹp phần còn hoãn tới sau G0: tách theo loại máy, `R3/R4/R8/R16`, `L13/L14`, hướng chuyển `20/30` và `80/90` — khớp `02-bang-ma-va-option-line.md:103`) và đánh dấu xong phần test dùng chung Python/`checks.ts` ở `spec:239`, `A5:409`.
- Bằng chứng:
  - `docs/spec-knit-ai-design.html:250`: `Sửa bảng mã và Option Line (6/7, R7, R11 và các mã lệch trong stitch-codes.json, option-lines.json) | Đợi có .dat thật kiểm lại (P1 câu 15)` vs commit `17dbf90` (`08/12 14:25`, PR #66) sửa `frontend/src/lib/knit/stitch-codes.json` (+82/-45 cùng `option-lines.json`).
  - `docs/spec-knit-ai-design.html:239,409`: `Tuần 4 ... test dùng chung giữa luật Python và checks.ts` · `Giữ checks.ts, sau G0 thêm test dùng chung với Python.` vs commits `e710d29` (PR #47), `bea8265` (PR #49), `57c7ddd` (PR #61).
- Gợi ý giải pháp: Claude cập nhật 3 dòng trên trong `docs/spec-knit-ai-design.html` (`:239,250,409`) và rà lại xem các bản sửa `stitch-codes.json`/`option-lines.json` có cần chờ kết quả G0 trước khi sửa tiếp các mã còn lại hay không.
- Trạng thái: Đã sửa (PR #81; `spec:258` Tuần 4 sửa ở spec 2.54, 14/12)

### AG-053 `01-ba-user-stories.md` và `01-ba-yeu-cau.md` tự mâu thuẫn nhau và lệch Spec 2.38/code ở 6 điểm, kèm nhiều AC định tính chưa kiểm được
- Ngày giờ (giờ VN), máy: 08/12/2026 18:40, devbox (review tài liệu đợt 3)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Cao
- Mức tin cậy nguồn: (3) code đang chạy (`WizardView.tsx`, `LibraryView.tsx`, `StudioView.tsx`, `ExportView.tsx`, `checks.ts`) > (4) Spec 2.38 (`docs/spec-knit-ai-design.html`) và tài liệu BA (`docs/sdlc/01-ba-user-stories.md`, `01-ba-yeu-cau.md`).
- Vị trí: `docs/sdlc/01-ba-user-stories.md:15,26-27,38,42,51-52,61,66,69,73`, `docs/sdlc/01-ba-yeu-cau.md:33,44,50,57` vs `docs/spec-knit-ai-design.html:396`, `frontend/src/components/views/WizardView.tsx:19,107,167,271`, `LibraryView.tsx:34-42`, `StudioView.tsx:28-30`, `ExportView.tsx:117`
- Cách tái hiện:
  ```bash
  sed -n '15p;26,27p;38p;42p;51,52p;61p;66p;69p;73p' docs/sdlc/01-ba-user-stories.md
  sed -n '33p;44p;50p;57p' docs/sdlc/01-ba-yeu-cau.md
  sed -n '19p;107p;167p;271p' frontend/src/components/views/WizardView.tsx
  sed -n '33,42p' frontend/src/components/views/LibraryView.tsx
  sed -n '117p' frontend/src/components/views/ExportView.tsx
  ```
- Thực tế / Mong đợi:
  - Thực tế (6 điểm mâu thuẫn giữa 2 tài liệu BA với nhau và với Spec 2.38/code, cộng với nhóm AC khó kiểm định):
    1. **Giới hạn dung lượng và định dạng ảnh tải lên**: `01-ba-user-stories.md:15` (`US-02 AC1`) ghi `.png/.jpg ≤ 10 MB`, mâu thuẫn trực tiếp `01-ba-yeu-cau.md:50` (`AC2.2`: `PNG/JPG/WEBP/BMP ≤ 15 MB`) và code `WizardView.tsx:19,107,271` (`MAX_MB = 15`, nhận `png/jpeg/webp/bmp`).
    2. **Luồng mô tả và Image AI (`US-04`)**: `01-ba-user-stories.md:26-27` (`US-04 AC1/AC2`) yêu cầu khi chưa kết nối AI sinh ảnh thì ô mô tả hiện `"cần kết nối AI trong Cài đặt"`, và khi có kết nối dùng `(Gemini/Ollama/Claude)` để sinh ảnh. Trái với Spec A5 (`docs/spec-knit-ai-design.html:396`) và code (`WizardView.tsx`): Image AI là khe cắm riêng gồm `ComfyUI / Recraft / Gemini tạo ảnh` (không dùng Ollama/Claude), và khi chưa kết nối Image AI người dùng vẫn dùng ô mô tả để bộ luật sinh hoa văn offline.
    3. **Công cụ Studio và gói xuất (`US-06`, `US-10`)**: `01-ba-user-stories.md:38` yêu cầu Studio có `tẩy, gõ chữ pixel` (code `StudioView.tsx:28-30` không có, bổ sung cho `AG-042`); `US-10 AC2/AC5` (`:66,69`) yêu cầu phiếu thông số `(HTML in được)` và xuất cả `8-bit` lẫn `24-bit` nếu P1 chưa chốt, trái Spec A5 `c9` (phiếu PDF) và `ExportView.tsx:117` (khóa `disabled` lựa chọn `24-bit (chờ P1)`).
    4. **Phạm vi Auto-Tuck (`K9`)**: `01-ba-user-stories.md:73` đặt `Auto-Tuck (K9, tắt mặc định)` ở mục `Ngoài phạm vi 04/12`, nhưng `01-ba-yeu-cau.md:33` lại đưa `"tự chèn mũi bắt sợi"` vào bảng yêu cầu `Engine theo luật` (và code đang chạy mặc định ở Phương án B, xem `AG-027`).
    5. **Trạng thái thư viện rỗng (`AC1.3`)**: `01-ba-yeu-cau.md:44` yêu cầu `"Thư viện rỗng lần đầu có nút 'Nạp 6 mẫu ví dụ'"`, nhưng `LibraryView.tsx:34-42` tự động gọi `seedLibrary(gauges)` nạp ngầm 6 mẫu ngay khi thư viện trống mà không có nút bấm.
    6. **Nhiều AC mang tính định tính, chưa có tiêu chí kiểm tự động và thiếu story cho các tính năng đã code**: `US-06 AC5` (`:42`: `"tiếng dễ hiểu, không ký hiệu toán"`), `US-08 AC2` (`:51`: `"nói bằng tiếng người"`), `US-09 AC5` (`:61`: `"hộp xác nhận lần đầu"` — không đồng bộ quyết định A5 `:396` chỉ gửi mô tả + bảng màu, không gửi ảnh khách). Đồng thời `01-ba-user-stories.md` thiếu hoàn toàn user story cho SegFormer tách vùng, 4 lệnh KnitPaint (`PR #18`), bảng mã `0–255` + Option Line (`PR #20`), song ngữ Việt/Anh (`c8`), và Tính dáng `SH1` (`PR #36`).
  - Mong đợi: Thống nhất một chuẩn duy nhất giữa `01-ba-user-stories.md`, `01-ba-yeu-cau.md` và Spec 2.38; chuyển các AC định tính sang tiêu chí đo kiểm được và đánh dấu rõ phiên bản/phạm vi cho các story sau mốc 04/12.
- Bằng chứng:
  - `docs/sdlc/01-ba-user-stories.md:15`: `- AC1: Tải .png/.jpg ≤ 10 MB thành công; định dạng khác hoặc file hỏng hiện lỗi tiếng Việt, không treo.` vs `docs/sdlc/01-ba-yeu-cau.md:50`: `- **AC2.2** Ảnh: kéo thả hoặc chọn PNG/JPG/WEBP/BMP ≤ 15 MB...` và `frontend/src/components/views/WizardView.tsx:19`: `const MAX_MB = 15;`.
  - `docs/sdlc/01-ba-user-stories.md:26-27`: `- AC1: Không có kết nối AI sinh ảnh: ô mô tả hiện rõ "cần kết nối AI trong Cài đặt", không tự bịa kết quả.` / `- AC2: Có kết nối (Gemini/Ollama/Claude): sinh được ảnh nền, đi tiếp như US-02.` vs `docs/spec-knit-ai-design.html:396`: `Module: ComfyUI trên máy (miễn phí, cần GPU), Recraft và Gemini tạo ảnh (nhãn <b>TRẢ PHÍ</b>)... chỉ gửi mô tả và bảng màu, không gửi ảnh/mẫu của xưởng.`
  - `docs/sdlc/01-ba-user-stories.md:38,66,69,73`: `bút, tô vùng, tẩy, gõ chữ pixel` · `phiếu thông số (HTML in được)` · `nếu chưa chốt thì xuất cả hai (8-bit idx và 24-bit)` · `Ngoài phạm vi 04/12 ... Auto-Tuck (K9, tắt mặc định)` vs `docs/sdlc/01-ba-yeu-cau.md:33,44`: `tự chèn mũi bắt sợi | Engine theo luật` · `AC1.3 Thư viện rỗng lần đầu có nút "Nạp 6 mẫu ví dụ".` và `frontend/src/components/views/LibraryView.tsx:37-39`: `if (!all.length) { await seedLibrary(gauges); ... }`.
- Gợi ý giải pháp: Claude đồng bộ `01-ba-user-stories.md` và `01-ba-yeu-cau.md` theo Spec 2.38 (hoặc gắn banner ghi rõ mốc 04/12 đã đóng để khỏi hiểu nhầm là tiêu chí kiểm thử hiện hành).
- Trạng thái: Đã sửa PR #80

### AG-054 Test plan (`03-test-plan-e2e.md`), QA checklist và kịch bản end-user thiếu độ phủ 7 nhóm tính năng đã merge và có 7 ca/bước không chạy được trên app hiện tại
- Ngày giờ (giờ VN), máy: 08/12/2026 18:40, devbox (review tài liệu đợt 3)
- Loại: Tài liệu lệch code
- Mức độ: Cao
- Mức tin cậy nguồn: (3) code đang chạy trên `main` (`LibraryView.tsx`, `WizardView.tsx`, `StudioView.tsx`, `ExportView.tsx`, `checks.ts`, `store.tsx`) > (4) tài liệu kiểm thử `docs/sdlc/03-test-plan-e2e.md`, `04-qa-review-checklist.md`, `05-enduser-scenarios.md`, `07-end-user.md`.
- Vị trí: `docs/sdlc/03-test-plan-e2e.md:13,20,29-30,48,59,62,74,82,100`, `docs/sdlc/05-enduser-scenarios.md:36`, `docs/sdlc/07-end-user.md:5-6` vs `frontend/src/components/views/LibraryView.tsx:34-42`, `WizardView.tsx:19,167`, `StudioView.tsx:28-30`, `ExportView.tsx:117`, `frontend/src/lib/knit/checks.ts:22-25`
- Cách tái hiện:
  ```bash
  sed -n '13p;20p;29,30p;48p;59p;62p;74p;82p;100p' docs/sdlc/03-test-plan-e2e.md
  sed -n '5,8p' docs/sdlc/07-end-user.md
  ls -la docs/sdlc/results 2>&1
  sed -n '22,26p' frontend/src/lib/knit/checks.ts
  sed -n '28,30p' frontend/src/components/views/StudioView.tsx
  sed -n '117p' frontend/src/components/views/ExportView.tsx
  ```
- Thực tế / Mong đợi:
  - Thực tế:
    - **A. Thiếu độ phủ hoàn toàn** trong `03-test-plan-e2e.md`, `04-qa-review-checklist.md` và `05-enduser-scenarios.md` cho **7 nhóm tính năng đã merge lên `main`**: (1) Tách vùng trang phục SegFormer (`SegmentPanel`), (2) 4 lệnh KnitPaint + tab Lệnh + AI lập kế hoạch lệnh (`CommandsPanel`), (3) Bảng mã mũi `0–255` + Option Line, (4) Giao diện song ngữ Việt/Anh (`c8`), (5) Lưu trữ local-first (chọn thư mục, `.lock`, `.trash`, `reindex`), (6) Module Tính dáng & nhảy size (`#tinh-dang`, `ShapingView`), (7) Wizard 2 tầng `Sản phẩm → Chi tiết` và chọn kiểu mặt sau `back_style`. *(Lưu ý: `E2E-D` cảnh báo reload chưa lưu ĐÃ có trong code tại `store.tsx:143-147` via `beforeunload`.)*
    - **B. 7 ca/bước KHÔNG CHẠY ĐƯỢC hoặc cho kết quả khác kỳ vọng trên app hiện tại**:
      1. `T-LIB-1` (`03-test-plan-e2e.md:20`): `"Mở app lần đầu → Trạng thái rỗng + nút Tạo mới"` — không tái hiện được khi backend chạy vì `LibraryView.tsx:34-42` tự động gọi `seedLibrary()` nạp sẵn 6 mẫu.
      2. `T-NEW-1` (`:29`): `"Tải png hợp lệ, chọn 12G 120×40"` — Wizard bước 3 chỉ cho nhập kích thước theo **cm** (`wcm × hcm`), không có ô nhập trực tiếp `120×40` (kim × hàng).
      3. `T-NEW-2` (`:30`): kiểm ảnh `> 10 MB` báo lỗi — code `WizardView.tsx:19,107` đặt `MAX_MB = 15`, nên ảnh 11–14 MB vẫn được chấp nhận, không báo lỗi.
      4. `T-STU-1` (`:48`): `"Vẽ chấm, tô vùng, tẩy, gõ chữ"` — Studio (`StudioView.tsx:28-30`) không có công cụ `tẩy` và `gõ chữ`.
      5. `T-CHK-1` (`:13,59`) và `T-CHK-4` (`:62`): `T-CHK-1` giả định `Lmax = 5` (preset hiện là `4` ở 7G và `6` ở 12G); `T-CHK-4` kỳ vọng `"4 màu trong 1 hàng, giới hạn 3 → Mức Chặn"`, nhưng `checks.ts:22-25` chỉ báo **Cảnh báo (`warn`)** khi `4 > colorsDefault (3)` và chỉ báo **Chặn (`err`)** khi `> maxColors (4)`.
      6. `T-EXP-3` (`:82`) và `T-SET-5` (`:74`): `T-EXP-3` yêu cầu kiểm cả BMP `24-bit`, nhưng `ExportView.tsx:117` khóa cứng `disabled` tùy chọn `24-bit (chờ P1)`; `T-SET-5` kiểm `"Gửi ảnh qua module ngoài lần đầu → Có hộp xác nhận"`, nhưng `WizardView.tsx:167` chỉ gửi mô tả + bảng màu (không gửi ảnh).
      7. `07-end-user.md:5-6` và thư mục kết quả `docs/sdlc/results/`: `07-end-user.md` ghi `"Chụp/Tải ảnh"` (UI hiện là `"Chụp / Tải ảnh có sẵn"`) và `"Chọn Bo cổ polo, 12G"` (UI hiện yêu cầu chọn 2 tầng `Sản phẩm → Chi tiết`); cả `03-test-plan-e2e.md:100` và `05-enduser-scenarios.md:36` yêu cầu ghi kết quả vào `docs/sdlc/results/` nhưng thư mục này không tồn tại trong repo.
  - Mong đợi: Cập nhật bộ test plan, QA checklist và kịch bản end-user khớp giao diện/ngưỡng hiện tại, bổ sung ca kiểm cho 7 nhóm tính năng mới và thống nhất nơi lưu báo cáo test (`docs/tasks/ag-reports/` hay `docs/sdlc/results/`).
- Bằng chứng:
  - `docs/sdlc/03-test-plan-e2e.md:20,29-30,48,62,74,82,100`: `T-LIB-1 | Mở app lần đầu | Trạng thái rỗng + nút Tạo mới` · `T-NEW-1 | chọn 12G 120×40` · `T-NEW-2 | > 10 MB` · `T-STU-1 | Vẽ chấm, tô vùng, tẩy, gõ chữ` · `T-CHK-4 | Lưới 4 màu trong 1 hàng, giới hạn 3 | Mức Chặn` · `T-SET-5 | Gửi ảnh qua module ngoài lần đầu` · `T-EXP-3 | (8-bit idx và 24-bit)` · `ghi rõ trong docs/sdlc/results/`.
  - `frontend/src/lib/knit/checks.ts:22-25`: `g.maxc > G.maxColors ? { l: "err", ... } : g.maxc > G.colorsDefault ? { l: "warn", ... }` (4 màu với `colorsDefault=3, maxColors=4` trả `warn`, không phải `err`).
  - `docs/sdlc/07-end-user.md:5-6`: `2. Tạo mẫu mới › Chụp/Tải ảnh › kéo ảnh vào › Tiếp tục.` / `3. Chọn Bo cổ polo, 12G...`
- Gợi ý giải pháp: Claude cập nhật lại `03-test-plan-e2e.md`, `04-qa-review-checklist.md`, `05-enduser-scenarios.md` và `07-end-user.md` sau khi hoàn thành rà soát G0, đồng thời bỏ hoặc tạo rõ đường dẫn lưu kết quả test.
- Trạng thái: Đã sửa (PR #80/#88, #130)

### AG-055 Hướng dẫn trong app (`docs/huong-dan/ky-thuat.md`) còn 4 điểm lệch giao diện/số liệu hiện tại (bổ sung AG-028)
- Ngày giờ (giờ VN), máy: 08/12/2026 18:40, devbox (review tài liệu đợt 3)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (1) ảnh máy xưởng `docs/thong-so-may/weihuan-wsg122sv/` > (3) code đang chạy (`StudioView.tsx`, `KnitApp.tsx`, `export_pack.py`, `tech_sheet.py`, `build-guide.mjs`) > (4) tài liệu `docs/huong-dan/ky-thuat.md`, `docs/README.md`.
- Vị trí: `docs/huong-dan/ky-thuat.md:9,27,30,105-114`, `docs/README.md:14` vs `frontend/src/components/views/StudioView.tsx:575-578,608`, `frontend/src/components/KnitApp.tsx:70,79`, `backend/engine/tech_sheet.py:128`
- Cách tái hiện:
  ```bash
  sed -n '9p;27p;30p;103,114p' docs/huong-dan/ky-thuat.md
  sed -n '14p' docs/README.md
  sed -n '575,578p;608p' frontend/src/components/views/StudioView.tsx
  sed -n '70p;79p' frontend/src/components/KnitApp.tsx
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục c — phần tên nút `"Tài liệu kỹ thuật"`, `"Kiểu mặt sau"`, 4 kiểu `Sợi nổi / Mắt chim / Thang / Bag đặc`, tab `"AI kiểm"`, 3 nút `?` trỏ đúng `#mat-sau`/`#float`/`#may` và file build `guide.generated.json` đều khớp; tuy nhiên phát hiện thêm **4 điểm lệch mới** chưa ghi ở `AG-028`):
    1. **Bảng ngưỡng đang dùng (`ky-thuat.md:107-108,112`) sai so với thanh trượt và số liệu app đang chạy**: tài liệu ghi `Số màu sau khi giảm | 2–8`, nhưng trên Studio (`StudioView.tsx:575`) thanh `Số màu sợi` bị chặn trên ở `Math.min(P.pal.length, G.maxColors)` = **tối đa 4 màu**; tài liệu ghi `Cụm nhiễu nhỏ nhất | 1–6 mũi`, nhưng thanh `Độ sạch nhiễu` (`StudioView.tsx:577`) chạy **`0–8 mũi`** (`0 = tắt`); tài liệu ghi `Mật độ mũi và hàng trên cm | chưa có số`, nhưng trên giao diện Studio (`StudioView.tsx:608`) và phiếu xuất (`tech_sheet.py:128`) app đang dùng số tạm **`2,8×4,0` (7G)** và **`4,7×6,7` (12G)** chứ không bỏ trống.
    2. **Tự mâu thuẫn nhãn tin cậy cho vùng kim Weihuan `85–394`**: `ky-thuat.md:110` gắn `[[xuong]]` (`"Đã kiểm trên máy xưởng"`) cho `Vùng kim Weihuan | 85–394 (310 kim)`, nhưng chính dòng `:30` của file này lại ghi `"Vùng 85–394 hiện hiểu là vùng mẫu đang khai báo, chưa hỏi thợ. [[tam]]"`.
    3. **Gắn sai nhãn `[[xuong]]` cho thông số hãng GD-H122S**: `ky-thuat.md:27` gắn `[[xuong]]` cho `"JINHAO (Jomda) GD-H122S | Khổ 48 inch, 16 bộ dẫn sợi, racking tối đa 2 inch (thông số hãng, chưa có bằng chứng cho WSG122SV)"`, trái trực tiếp định nghĩa `[[xuong]]` ở `:9` (`"Thấy tận mắt trên máy hoặc ảnh máy xưởng"`) và `docs/thong-so-may/` không có ảnh GD-H122S (nhãn đúng là `[[hang]]`).
    4. **Hướng dẫn thao tác không tồn tại trên UI và sai tên nút ở `docs/README.md`**: `ky-thuat.md:114` ghi `"thợ máy hoặc quản trị sửa trong hồ sơ máy"`, nhưng trong app không có màn hình chỉnh sửa `presets/machines.json`; đồng thời `docs/README.md:14` ghi tên nút là `popup "Hướng dẫn"` trong khi nút thật trên app là `"Tài liệu kỹ thuật"` (`KnitApp.tsx:70`, mobile là `"Kỹ thuật"` ở `:79`).
  - Mong đợi: Cập nhật bảng ngưỡng (`:107-112`) đúng dải thanh trượt và mật độ tạm đang hiển thị, đổi nhãn `:27` sang `[[hang]]` và thống nhất `:30`/`:110`, nói rõ sửa `presets/machines.json` trên máy chủ, và sửa `docs/README.md:14` khớp tên nút thật (sau khi sửa `ky-thuat.md` cần chạy lại `build-guide.mjs`).
- Bằng chứng:
  - `docs/huong-dan/ky-thuat.md:107-108,112`: `| Cụm nhiễu nhỏ nhất | 1–6 mũi | [[tam]] |` · `| Số màu sau khi giảm | 2–8 | [[tam]] |` · `| Mật độ mũi và hàng trên cm | chưa có số | [[tam]] |` vs `StudioView.tsx:575,577,608`: `min={2} max={Math.max(2, Math.min(P.pal.length, G.maxColors))}` (`G.maxColors = 4`), `min={0} max={8}`, `({vn(G.rpc.toFixed(1))} hàng/cm) số tạm, chờ xưởng`.
  - `docs/huong-dan/ky-thuat.md:27,30,110`: `JINHAO (Jomda) GD-H122S | ... (thông số hãng...) | [[xuong]]` · `Vùng 85–394 hiện hiểu là vùng mẫu đang khai báo, chưa hỏi thợ. [[tam]]` vs `| Vùng kim Weihuan | 85–394 (310 kim) | [[xuong]] |`.
  - `docs/huong-dan/ky-thuat.md:114`: `thợ máy hoặc quản trị sửa trong hồ sơ máy.` và `docs/README.md:14`: `huong-dan/ky-thuat.md (popup "Hướng dẫn" trong app)` vs `KnitApp.tsx:70`: `{t("Tài liệu kỹ thuật")}`.
- Gợi ý giải pháp: Claude gộp sửa cùng đợt xử lý `AG-028` rồi chạy lại `node frontend/scripts/build-guide.mjs`.
- Trạng thái: Đã sửa PR #80

### AG-056 Đối chiếu `docs/tham-khao/*` với 7 ảnh máy `weihuan-wsg122sv`: đọc nhầm `05-y-carr-pos.jpg` thành "8 ray mỗi bên", khổ 48 inch & 336/576 chưa có trong ảnh, nhiều mục `[Đã kiểm chứng]`/`[Lấy]` thiếu bằng chứng gốc
- Ngày giờ (giờ VN), máy: 08/12/2026 18:40, devbox (review tài liệu đợt 3)
- Loại: Dữ kiện chưa có nguồn
- Mức độ: Trung bình
- Mức tin cậy nguồn: (1) 7 ảnh màn hình máy thật `docs/thong-so-may/weihuan-wsg122sv/anh-man-hinh-2026-12-03/01..07.jpg` và `docs/thong-so-may/README.md` > (2) Help KnitPaint `docs/tham-khao/knitpaint/` > (4) tài liệu tham khảo `docs/tham-khao/bo-tai-lieu-g0-07-12.md`, `trich-xuat-bo-6-tai-lieu-g0.md`, `tai-lieu-ky-thuat-knitai.md`.
- Vị trí: `docs/tham-khao/bo-tai-lieu-g0-07-12.md:59`, `docs/tham-khao/trich-xuat-bo-6-tai-lieu-g0.md:19,27-28,74,76,100-102`, `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:34,90,92-93,112-113` vs `docs/thong-so-may/weihuan-wsg122sv/anh-man-hinh-2026-12-03/01-khoi-dong.jpg`..`07-speed.jpg`, `docs/thong-so-may/README.md:10,13`, `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:32`
- Cách tái hiện:
  ```bash
  ls -la docs/thong-so-may/weihuan-wsg122sv/anh-man-hinh-2026-12-03/
  sed -n '7,13p' docs/thong-so-may/README.md
  sed -n '59p;80,85p' docs/tham-khao/bo-tai-lieu-g0-07-12.md
  sed -n '19p;27,28p;74p;76p;100,102p' docs/tham-khao/trich-xuat-bo-6-tai-lieu-g0.md
  sed -n '34p;90,93p;112,113p' docs/tham-khao/tai-lieu-ky-thuat-knitai.md
  # Mở trực tiếp ảnh 05-y-carr-pos.jpg để đối chiếu bảng RAIL 1..8
  ```
- Thực tế / Mong đợi:
  - Thực tế (đã kiểm trực tiếp cả 7 ảnh `01-khoi-dong.jpg`..`07-speed.jpg` trong `docs/thong-so-may/weihuan-wsg122sv/anh-man-hinh-2026-12-03/`):
    - **Phần khớp 100% ảnh máy thật**: `01` (`浙江伟焕机械制造有限公司`, `Ver 20111217`), `02` (`VER 20140608`, 6 mục menu), `03` (`357试机.SEQ`: `01 B12-TH.000`, `02 B12-TAY.000`, `SET 005 / CNT UP 009`), `04` (`06376`, `B.LW R 00.50P`, hàng `F`/`B`), `06` (`NO. 1`, `CODE 2`, `SET 85`, `RESET 394`, `START 1`), `07` (`H 0.65`, `M 0.45`, `L 0.35`, `START 0.15`, `ERROR 0.22`, `U. LOW OFF 0.022 m/s`). **Khổ 48 inch (122 cm)** và **tổng số kim giường 336/576** không xuất hiện trên cả 7 ảnh (đúng với `docs/thong-so-may/README.md:13`: còn thiếu `MACH. TUNE + FILE OPERATION`).
    - **3 sai lệch / thiếu bằng chứng trong `docs/tham-khao/*`**:
      1. **Đọc nhầm ảnh `05-y-carr-pos.jpg` thành `"8 ray mỗi bên"` (= 16 ray)**: Trên ảnh thật `05-y-carr-pos.jpg`, bảng `Y. CARR. POS` chỉ có đúng **8 hàng `RAIL 1`..`RAIL 8`** với hai hệ `--1 P--` và `--2 P--`, mỗi hệ có cột vị trí trái (`L`) và phải (`R`) (`--1 P-- L` có `03..08`, riêng `08:18`, 3 cột kia `--:--`) — khớp `docs/thong-so-may/README.md:10` (`8 ray x trái/phải`) và `docs/ky-thuat/01:32` (`8 ray dẫn sợi, mỗi ray có vị trí trái/phải`). Tuy nhiên `bo-tai-lieu-g0-07-12.md:59` và `trich-xuat-bo-6-tai-lieu-g0.md:27` lại ghi `"8 ray dẫn sợi mỗi bên"` / `"8 ray mỗi bên"` và khẳng định `"Khớp 7 ảnh máy đã lưu"`.
      2. **Nhiều mục gắn `[Đã kiểm chứng]` trong `tai-lieu-ky-thuat-knitai.md` không có bằng chứng lưu trong `docs/thong-so-may/` hoặc `docs/tham-khao/knitpaint/`**:
         - `:34` gắn `[Đã kiểm chứng] ảnh màn hình 03/12 + David` cho cả thông tin máy `JINHAO (Jomda) GD-H122S, nhà sản xuất Shaoxing Jinhao` (7 ảnh 03/12 chỉ là máy Weihuan, không có ảnh GD-H122S).
         - `:90,92-93` gắn `[Đã kiểm chứng]` cho các dữ kiện về `Wesleyan COMP116`, `Shima Jacquard package mặc định 2 màu pique`, `KnitPaint-Online ra 09/2025`, `NEURALKNIT.AI (09/2026)`, `Stoll M1plus`, `Raynen QiLi KnitCAD (.KNI, .001, CNT/PAT/PRM/SET/YAR)`, `Hengqiang 制版 980 xuất CNT, PAT` nhưng không dẫn nguồn/URL hay bản lưu kiểm chứng trong repo (và ngày `KnitPaint-Online 09/2025` còn lệch với `spec P5` ghi `06/2025`; mốc `NEURALKNIT.AI (09/2026)` là tương lai so với thời điểm tra cứu web 02/12 nếu tính năm 2025/2026 cần đối chiếu gốc).
         - `:112-113` gắn `[Đã kiểm chứng ở mức quan sát]` cho chuỗi `Thiết kế (KnitAI → .dat) → KnitPaint ...` dù bước `KnitAI → .dat → KnitPaint` chưa từng chạy thử ở xưởng.
      3. **Gắn `[Lấy]` thiếu bằng chứng và giữ trạng thái lỗi thời trong `trich-xuat-bo-6-tai-lieu-g0.md`**: `:28` gắn `[Lấy]` (`"đã đối chiếu repo hoặc ảnh máy"`) cho `GD-H122S: ... 31 mức kéo vải` dù `docs/thong-so-may/` không có tài liệu gốc GD-H122S (31 mức là từ bảng Option Line L10 của KnitPaint); `:19,74,76,100-102` vẫn để `c17, c18` là `"Chờ duyệt"`, `"Đóng PR #19 (đang mở...): cần David đồng ý"` và `"302 test khớp spec 2.23"`, mâu thuẫn với `bo-tai-lieu-g0-07-12.md:81-83` (cùng ngày 07/12 14:10) đã chốt `c18`, hoãn `c17` và đóng PR #19.
  - Mong đợi: Sửa `"8 ray mỗi bên"` thành `"8 ray, mỗi ray có vị trí trái/phải"` theo ảnh `05-y-carr-pos.jpg`; gắn đúng nhãn `[Nguồn ngoài]` hoặc dẫn nguồn gốc cụ thể cho các mục chưa có bằng chứng trong `docs/thong-so-may/` hay Help KnitPaint; cập nhật trạng thái `c17`/`c18`/PR `#19` hoặc đánh dấu `trich-xuat-bo-6-tai-lieu-g0.md` là bản lưu thời điểm 07/12 trước khi David chốt.
- Bằng chứng:
  - Ảnh thật `docs/thong-so-may/weihuan-wsg122sv/anh-man-hinh-2026-12-03/05-y-carr-pos.jpg` (chỉ có 8 hàng `RAIL 1..8`, 2 hệ `--1 P--` / `--2 P--`, cột `L`/`R`) và `docs/thong-so-may/README.md:10`: `05 Y.CARR.POS: 2 hệ thống (--1 P-- và --2 P--), 8 ray x trái/phải; dẫn sợi 3–8 đang dùng.` vs `docs/tham-khao/bo-tai-lieu-g0-07-12.md:59`: `8 ray dẫn sợi mỗi bên` và `docs/tham-khao/trich-xuat-bo-6-tai-lieu-g0.md:27`: `8 ray mỗi bên ... Khớp 7 ảnh máy đã lưu.`
  - `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:34,92-93`: `JINHAO (Jomda) GD-H122S, nhà sản xuất Shaoxing Jinhao | [Đã kiểm chứng] ảnh màn hình 03/12 + David` · `KnitPaint-Online ra 09/2025; Shima làm NEURALKNIT.AI (09/2026). [Đã kiểm chứng]` · `Stoll M1plus ... Raynen QiLi KnitCAD ... Hengqiang 制版 980 xuất CNT, PAT. [Đã kiểm chứng]`.
  - `docs/tham-khao/trich-xuat-bo-6-tai-lieu-g0.md:19,28,76`: `**Chờ duyệt:** ... (spec A5, phiếu c18); ... (spec A5, phiếu c17).` · `[Lấy] GD-H122S: 48 inch, 16 bộ dẫn sợi, racking 2 inch, 31 mức kéo vải` · `[Lấy] Đóng PR #19 (đang mở, 83 commit, cũ): cần David đồng ý.` vs `bo-tai-lieu-g0-07-12.md:81-83`: `c18 ... ĐÃ CHỐT, đồng ý.` · `c17 ... TẠM HOÃN CHỐT TỚI SAU G0.` · `PR #19: đã đóng, không merge (07/12).`
- Gợi ý giải pháp: Claude sửa lỗi `"8 ray mỗi bên"` ở `bo-tai-lieu-g0-07-12.md:59` và `trich-xuat-bo-6-tai-lieu-g0.md:27`, thêm ghi chú bản lưu thời điểm đầu 07/12 cho `trich-xuat-bo-6-tai-lieu-g0.md`, và rà lại nhãn `[Đã kiểm chứng]` khi đối chiếu ngược `docs/ky-thuat/01` & `03`.
- Trạng thái: Đã sửa PR #80, PR #88

### AG-057 Đường dẫn không tồn tại, `docs/README.md` bỏ sót `docs/tasks/` & `docs/test-log/`, và 3 cặp bản sao trùng nội dung đã lệch nhau
- Ngày giờ (giờ VN), máy: 08/12/2026 18:41, devbox (review tài liệu đợt 4)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) cây file thật trong repo (`git ls-files`) > (4) các tài liệu nội bộ trong `docs/`.
- Vị trí: `docs/README.md:7-28`, `docs/sdlc/03-test-plan-e2e.md:100`, `05-enduser-scenarios.md:36`, `03-dev.md:5`, `06-review.md:4`, `docs/tasks/agent/README.md:8-9`, `docs/spec-knit-ai-design.html:538,695,698-710`, `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:3` vs `.html`, `docs/ky-thuat/01..05.md` vs `tai-lieu-ky-thuat.html`, `docs/sdlc/README.md:13-24`, `docs/tasks/ag-reports/2026-12-07-test-baseline.md`
- Cách tái hiện:
  ```bash
  ls -1 docs/
  rg -n "docs/tasks|test-log" docs/README.md || echo "KHONG CO"
  ls -d docs/sdlc/results backend/data docs/ky-thuat/02 docs/test-log/g1-eval.md 2>&1
  head -n 6 docs/tham-khao/tai-lieu-ky-thuat-knitai.md
  rg -n "07/12/2026 19:00|nguồn lịch sử|docs/ky-thuat" docs/tham-khao/tai-lieu-ky-thuat-knitai.html || echo "KHONG CO BANNER"
  rg -c "file://" docs/tasks/ag-reports/2026-12-07-test-baseline.md
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục a — liên kết gãy, file không tồn tại và bản sao lệch nhau trên toàn bộ `docs/`):
    1. **Đường dẫn/file bị nhắc nhưng không tồn tại trong repo**:
       - `docs/sdlc/results/` (được nhắc ở `03-test-plan-e2e.md:100` và `05-enduser-scenarios.md:36`) — không tồn tại.
       - `backend/data/knitai.db` và `backend/data/` (`docs/sdlc/03-dev.md:5`, `06-review.md:4`) — app đã chuyển sang lưu local-first ở `%AppData%\KnitAI`.
       - `docs/ky-thuat/02` (đường dẫn cụt thiếu tên file `02-bang-ma-va-option-line.md` ở `docs/tasks/agent/README.md:9` và `docs/spec-knit-ai-design.html:695`).
       - `docs/test-log/g1-eval.md` (`docs/tasks/agent/README.md:8` — phiếu `G1-EVAL` đang ở trạng thái `Giao`, chưa tạo file).
       - Ngoài ra, bổ sung số đếm chính xác cho `AG-038`: `docs/tasks/ag-reports/2026-12-07-test-baseline.md` chứa **39 liên kết `file:///c:/Users/...`** chết trên máy khác (không phải 13).
    2. **`docs/README.md` (Bản đồ tài liệu) bỏ sót 2 thư mục lớn đang hoạt động**: `docs/` có 9 thư mục con nhưng `docs/README.md` hoàn toàn không liệt kê `docs/tasks/` (hệ thống giao việc `START.md`, phiếu `UI-xxx`, `agent/*`) và `docs/test-log/` (`ISSUES.md`).
    3. **3 cặp bản sao trùng nội dung nhưng đã phân kỳ**:
       - `docs/tham-khao/tai-lieu-ky-thuat-knitai.md` vs `.html`: bản `.md:3` đã có banner `"07/12/2026 19:00: nội dung đã gộp và cập nhật vào bộ docs/ky-thuat/... File này giữ làm nguồn lịch sử"`, nhưng bản `.html` (vẫn được `docs/spec-knit-ai-design.html:538` trỏ tới là `"bản 6 chương đầy đủ"`) **không có bất kỳ banner thay thế nào**.
       - `docs/ky-thuat/01..05.md` vs `docs/ky-thuat/tai-lieu-ky-thuat.html`: bản HTML chưa được dựng lại bằng `scripts/build_ky_thuat_html.py` sau PR `#66` (`AG-030`), nên vẫn giữ nội dung trước khi cập nhật bảng mã `AG-014..019` ở `02-bang-ma-va-option-line.md:103`.
       - `docs/sdlc/README.md:13-24` vs `docs/spec-knit-ai-design.html:698-710` (bảng 10 mâu thuẫn spec): hai bản sao cùng một danh sách nhưng `sdlc/README.md` vẫn giữ nguyên trạng thái 03/12 (`"Spec trên main vẫn ghi 14G; chưa merge"`, `"Chốt 03/12 chưa vào spec"`), lệch với cột tình trạng trong spec (bổ sung chi tiết phân kỳ 2 bản sao cho `AG-035`).
  - Mong đợi: Thêm `docs/tasks/` và `docs/test-log/` vào `docs/README.md`; gắn banner thay thế vào `tai-lieu-ky-thuat-knitai.html` (và đổi liên kết ở `spec:538` sang `docs/ky-thuat/tai-lieu-ky-thuat.html` sau khi dựng lại); dọn đường dẫn cụt/không tồn tại và thay bản sao bảng mâu thuẫn ở `sdlc/README.md` bằng liên kết một nguồn.
- Bằng chứng:
  - `docs/tham-khao/tai-lieu-ky-thuat-knitai.md:3`: `> **07/12/2026 19:00:** nội dung đã gộp và cập nhật vào bộ docs/ky-thuat/ ... File này giữ làm nguồn lịch sử` vs `docs/tham-khao/tai-lieu-ky-thuat-knitai.html` (0 dòng khớp banner) và `docs/spec-knit-ai-design.html:538`: `docs/tham-khao/tai-lieu-ky-thuat-knitai.html (bản 6 chương đầy đủ, mở bằng trình duyệt)`.
  - `docs/sdlc/03-dev.md:5`: `thư viện SQLite (backend/data/knitai.db, không commit)` · `docs/sdlc/03-test-plan-e2e.md:100`: `docs/sdlc/results/` · `docs/spec-knit-ai-design.html:695`: `docs/ky-thuat/02`.
  - `docs/sdlc/README.md:15-16`: `Spec trên main vẫn ghi 14G; bản 2.3 ... Chưa merge` · `Chốt 03/12 của David chưa vào spec` vs `docs/spec-knit-ai-design.html:700`.
- Gợi ý giải pháp: Claude cập nhật `docs/README.md`, chạy lại `python scripts/build_ky_thuat_html.py`, gắn banner lịch sử lên `tai-lieu-ky-thuat-knitai.html` và trỏ `spec:538` về `docs/ky-thuat/`.
- Gặp lại ngày 15/12/2026 (devbox, TEST-001): các link hỏng cũ (`spec:592`, `spec:767`, `DATA-001.md:3`, `docs/README.md:63-68`, `g1-eval.md`) đã khớp; nhưng bản dựng `docs/ky-thuat/tai-lieu-ky-thuat.html` lại lệch nguồn markdown `03-dinh-dang-file.md` (PR #140) và `04-dac-ta-phan-mem.md` (PR #163) — kiểm tra `scripts/build_ky_thuat_html.py` trả `b.build() == b.OUT.read_text("utf-8") -> False`.
- Trạng thái: Đã sửa (PR #80, #129, #132, PR #181; `DATA-001.md:3` sửa 11/12; mô tả bản lịch sử `tai-lieu-ky-thuat-knitai` sửa ở spec 2.54, 14/12; `g1-eval.md` đã có ở PR #157; PR #181 dựng lại `docs/ky-thuat/tai-lieu-ky-thuat.html` bằng `build_ky_thuat_html.py`)

### AG-058 Thuật ngữ, đơn vị và con số viết không thống nhất xuyên suốt `docs/` (`189×44` vs `188×54`, `10 MB` vs `15 MB`, `cò sợi`/`bộ dẫn sợi`/`đầu dẫn sợi`, `mặt phải`/`mặt trước`, `14G`/`504-864` còn sót)
- Ngày giờ (giờ VN), máy: 08/12/2026 18:41, devbox (review tài liệu đợt 4)
- Loại: Tài liệu tự mâu thuẫn
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) code và công thức mật độ đang chạy (`40 × 4,7 = 188`, `8 × 6,7 = 53,6 ≈ 54`; `WizardView.tsx:19`) > (4) các tài liệu nội bộ trong `docs/`.
- Vị trí: `docs/ui-ux/phan-tich-yeu-cau.md:39,92` vs `docs/sdlc/04-test.md:13`, `docs/tasks/ag-reports/2026-12-07-test-baseline.md:46`; `docs/sdlc/01-ba-user-stories.md:15` vs `01-ba-yeu-cau.md:50`; `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:17,34,62-64`, `docs/huong-dan/ky-thuat.md:39,41`, `frontend/src/components/views/StudioView.tsx:523,576`; `docs/spec-knit-ai-design.html:134,395,674,700`
- Cách tái hiện:
  ```bash
  rg -n "189\s*[×x]\s*44|188\s*[×x]\s*54" docs/
  rg -n "10 MB|15 MB" docs/
  rg -c "cò sợi|bộ dẫn sợi|đầu dẫn sợi" docs/ frontend/src/
  rg -n "mặt phải|mặt trước" docs/huong-dan/ky-thuat.md docs/ky-thuat/01-dac-ta-ky-thuat-det.md frontend/src/components/views/StudioView.tsx
  rg -n "14G|504|864" docs/spec-knit-ai-design.html docs/sdlc/README.md
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục b — cùng một đại lượng/thuật ngữ nhưng viết khác nhau giữa các tài liệu):
    1. **Kích thước lưới bo cổ polo `40 × 8 cm` ở `12G`**: `docs/ui-ux/phan-tich-yeu-cau.md:39,92` ghi **`189 × 44`**, trong khi `docs/sdlc/04-test.md:13`, `docs/tasks/ag-reports/2026-12-07-test-baseline.md:46` và phép tính theo preset hiện hành (`40 × 4,7 = 188`, `8 × 6,7 = 53,6 ≈ 54`) là **`188 × 54`** (chênh 10 hàng do bộ mật độ cũ trước khi đổi preset).
    2. **Giới hạn dung lượng ảnh tải lên**: `01-ba-user-stories.md:15` và `03-test-plan-e2e.md:30` ghi **`10 MB`**, trong khi `01-ba-yeu-cau.md:50` và code `WizardView.tsx:19` dùng **`15 MB`**.
    3. **Yarn carrier gọi bằng 3 thuật ngữ khác nhau không có bảng quy đổi**: `cò sợi` (trong giao diện `StudioView.tsx:576`, `checks.ts:23`, `bo-tai-lieu-g0-07-12.md`), `bộ dẫn sợi` (trong `spec`, `01-dac-ta:34`), và `đầu dẫn sợi` (trong `ky-thuat.md`, `tai-lieu-ky-thuat-knitai.md`, `01-dac-ta:17,63` — ngay trong cùng một file `01-dac-ta-ky-thuat-det.md` dùng cả `đầu dẫn sợi` lẫn `bộ dẫn sợi`).
    4. **Front bed / mặt vải chính lẫn 2 cách gọi**: giao diện Studio (`StudioView.tsx:523`: `"mặt phải hình chữ V, mặt trái gạch ngang"`) và bảng mã dùng **`mặt phải / mặt trái`**, trong khi `docs/huong-dan/ky-thuat.md:39,41`, `01-dac-ta-ky-thuat-det.md:62,64` và `spec:628` dùng **`mặt trước / mặt sau`**.
    5. **Con số cũ còn sót**: ngoài các mục đã nêu ở `AG-025` (hàng 0 đáy vs đỉnh), `AG-034`/`AG-050` (`L_max = 5` vs `4/6`), và `AG-035` (`14G`), vẫn còn sót cụ thể **`bed_needles 504/864`** ở `docs/spec-knit-ai-design.html:395` (thay vì `336/576` cho khổ 48 inch), và `14G` ở `spec:134,674,700`, `sdlc/README.md:15`; còn tên nút hướng dẫn trong app thì viết khác nhau giữa `docs/README.md:14` (`popup "Hướng dẫn"`), desktop `KnitApp.tsx:70` (`"Tài liệu kỹ thuật"`), và mobile `:79` (`"Kỹ thuật"`).
  - Mong đợi: Chốt một bảng thuật ngữ ngắn (1 tên chuẩn + chú thích đồng nghĩa nếu cần) tại `docs/ky-thuat/01-dac-ta-ky-thuat-det.md` hoặc mục `#thuat-ngu` của spec, và đồng bộ các con số ví dụ (`188×54`, `15 MB`, `336/576`).
- Bằng chứng:
  - `docs/ui-ux/phan-tich-yeu-cau.md:39,92`: `bo cổ 40×8 cm ở 12G ≈ 189 × 44` · `trên lưới 189 × 44` vs `docs/sdlc/04-test.md:13`: `lưới 188 kim × 54 hàng (AC2.4)` và `2026-12-07-test-baseline.md:46`: `POST /api/export/package (188×54, 12G)`.
  - `docs/ky-thuat/01-dac-ta-ky-thuat-det.md:17,34`: `Đầu dẫn sợi (carrier)` vs `16 bộ dẫn sợi` vs `StudioView.tsx:576`: `tối đa {n} cò sợi`.
  - `docs/huong-dan/ky-thuat.md:39,41`: `mặt trước ... mặt sau` vs `StudioView.tsx:523`: `mặt phải hình chữ V, mặt trái gạch ngang`.
  - `docs/spec-knit-ai-design.html:395`: `Thêm khổ kim bed_needles vào preset (7G 504, 12G 864, chờ xưởng)`.
- Gợi ý giải pháp: Claude bổ sung bảng chuẩn thuật ngữ ngắn (carrier, mặt vải, cỡ kim, mật độ ví dụ) và rà cập nhật các file cũ đang còn số `189×44`, `10 MB`, `504/864`.
- Trạng thái: Đã sửa (số liệu PR #80/#81; thuật ngữ chốt 16/12: "cò sợi" cho carrier, "mặt trước/mặt sau" cho Front/Back; bảng ở `docs/ky-thuat/01-dac-ta-ky-thuat-det.md` mục 7)

### AG-059 `docs/ui-ux/mockup.html` và `phan-tich-yeu-cau.md` lệch mạnh giao diện thật; kiểm tra phiếu `UI-001..005` xác nhận không có phiếu xong chưa đóng và chỉ rõ nguyên nhân `UI-004`
- Ngày giờ (giờ VN), máy: 08/12/2026 18:41, devbox (review tài liệu đợt 4)
- Loại: Tài liệu lệch code
- Mức độ: Trung bình
- Mức tin cậy nguồn: (3) code frontend đang chạy (`frontend/src/components/`, `frontend/src/app/globals.css`, `frontend/src/lib/i18n/en.ts`) > (4) tài liệu thiết kế `docs/ui-ux/mockup.html`, `docs/ui-ux/phan-tich-yeu-cau.md`, `docs/tasks/ui/README.md`, `UI-001..005.md`.
- Vị trí: `docs/ui-ux/phan-tich-yeu-cau.md:4,14,16-25,93,95`, `docs/ui-ux/mockup.html:16,319-522,857,1108` vs `frontend/src/components/store.tsx:11`, `frontend/src/components/views/VariantsView.tsx:56`, `LibraryView.tsx:132-134`, `StudioView.tsx:457,567`, `KnitApp.tsx:60`, `frontend/src/app/globals.css:11,187`, `docs/tasks/ui/UI-004.md:5`, `UI-005.md:5`
- Cách tái hiện:
  ```bash
  sed -n '4p;14p;16,25p;93p;95p' docs/ui-ux/phan-tich-yeu-cau.md
  rg -n 'id="v-|pane-|pieceCards|prefers-color-scheme' docs/ui-ux/mockup.html
  sed -n '11p' frontend/src/components/store.tsx
  sed -n '56p' frontend/src/components/views/VariantsView.tsx
  sed -n '132,135p' frontend/src/components/views/LibraryView.tsx
  sed -n '60p' frontend/src/components/KnitApp.tsx
  sed -n '457p' frontend/src/components/views/StudioView.tsx
  sed -n '185,188p' frontend/src/app/globals.css
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục c — mockup vs giao diện thật và trạng thái toàn bộ phiếu `UI-xxx` / `agent/*`):
    1. **Mockup `docs/ui-ux/` lệch mạnh so với app thật ở số màn hình và chức năng**:
       - `phan-tich-yeu-cau.md:4,16-25` mô tả **4 màn** (`S1..S4`), bản `mockup.html` thực tế có **6 view** (`v-thu-vien`, `v-tao-moi`, `v-dang-tao`, `v-phuong-an`, `v-studio`, `v-xuat`), còn app thật có **8 route** (`store.tsx:11`): `mockup.html` hoàn toàn **thiếu 2 màn** là `#cai-dat` (`SettingsView` — Kết nối AI & Lưu trữ) và `#tinh-dang` (`ShapingView` — Tính dáng & nhảy size).
       - `mockup.html` thiếu 7 khu vực đã có trên app thật: tab `Lệnh` (`pane-cmd`) và công cụ Chọn vùng (`sel`), bảng mã `0–255` + Option Line (mockup chỉ có 4 tab `quick/cfg/ai/prop`), Wizard 2 tầng `Sản phẩm → Chi tiết` (mockup chỉ có danh sách phẳng `pieceCards`), tách vùng SegFormer (`SegmentPanel`), nút đổi ngôn ngữ `Tiếng Việt / English`, nút `Tài liệu kỹ thuật`, và ô `Mã bài`/`Loại sợi` ở Xuất xưởng.
       - Ở chiều ngược lại, `phan-tich-yeu-cau.md:14,93` vẫn ghi yêu cầu thiết kế cho **tablet** (`ô bấm ≥ 44 px`), trái quyết định desktop-only 08/12 (`spec A5:411`); còn `:95` ghi `"Hai giao diện sáng/tối (mockup đã có)"`, thực tế cả `mockup.html:16` và `globals.css:11` chỉ dùng `@media (prefers-color-scheme:dark)` tự theo OS chứ không có nút chuyển sáng/tối trong app.
    2. **Kết quả đối chiếu trạng thái 5 phiếu UI (`docs/tasks/ui/README.md`) và 3 phiếu agent (`docs/tasks/agent/README.md`) — KHÔNG có phiếu nào đã làm xong mà chưa đóng**:
       - `UI-001` (`Xong (PR 54)`), `UI-002`/`UI-003` (`Không làm` theo PR `#57`), `CODE-AUDIT` (`Xong (PR 64)`), `BUG-001` (`Đợt 1 xong (PR 59)`), `G1-EVAL` (`Giao`, file `docs/test-log/g1-eval.md` chưa có): tất cả khớp thực tế.
       - **`UI-004` (`Giao`) xác nhận CHƯA LÀM và đã định vị nguyên nhân gốc**: `en.ts:81,360,396,472,609` đã có sẵn bản dịch cho `"Bo cổ polo"`, `"Mới"`, `"Khăn, khác"`, `"Thân cổ V"`, `"Áo sát nách"`, và `LibraryView.tsx:132-133` đã dịch `pieceOf(it.piece).n` và `Nháp`/`Đã xuất`. Tuy nhiên, `VariantsView.tsx:56` tự sinh mảng thẻ hệ thống `tags: [...(job.o.productName ? [job.o.productName] : []), pieceOf(P.piece).n, "Mới"]` lưu tiếng Việt, và `LibraryView.tsx:134` hiển thị thẳng `<span className="chip">{tg}</span>` **không qua `t(...)`** — đó là nguyên nhân các nhãn hệ thống nêu trong `UI-004.md:5` vẫn hiện tiếng Việt khi bật English.
       - **`UI-005` (`Giao`) xác nhận CHƯA LÀM**: `KnitApp.tsx:60` (`<small>{sub}</small>`) và `StudioView.tsx:457` (`<b>{P.name}</b>`) chưa có thuộc tính `title`; `globals.css:187` (`.files li span:first-child`) vẫn dùng `overflow-wrap:anywhere` làm gãy giữa từ ở danh sách file Xuất xưởng.
  - Mong đợi: Gắn ghi chú đầu `docs/ui-ux/phan-tich-yeu-cau.md` (và `mockup.html`) rằng đây là mockup duyệt đợt đầu 02/12 (app thật đã mở rộng lên 8 màn hình, desktop-only) để tránh hiểu nhầm với UI hiện tại; giữ nguyên trạng thái `Giao` của `UI-004` và `UI-005`.
- Bằng chứng:
  - `docs/ui-ux/phan-tich-yeu-cau.md:4,14,93,95`: `mockup.html (4 màn hình, dữ liệu giả)` · `ô bấm ≥ 44 px (dùng được trên tablet ở xưởng)` · `Hai giao diện sáng/tối (mockup đã có).` vs `frontend/src/components/store.tsx:11`: `ROUTES = ["thu-vien", "tao-moi", "dang-tao", "phuong-an", "studio", "tinh-dang", "xuat", "cai-dat"]` và `spec:411`: `KnitAI chỉ dùng trên máy tính (David chốt).`
  - `frontend/src/components/views/VariantsView.tsx:56`: `tags: [...(job.o.productName ? [job.o.productName] : []), pieceOf(P.piece).n, "Mới"]` và `frontend/src/components/views/LibraryView.tsx:134`: `<span className="tags">{it.tags.map((tg) => <span className="chip" key={tg}>{tg}</span>)}</span>` (xác nhận lỗi `UI-004.md:5` còn mở).
  - `frontend/src/components/KnitApp.tsx:60`, `StudioView.tsx:457`, `globals.css:187`: thiếu `title` và còn `overflow-wrap:anywhere` (xác nhận lỗi `UI-005.md:5` còn mở).
- Gợi ý giải pháp: Claude thêm banner đánh dấu lịch sử 02/12 cho `docs/ui-ux/phan-tich-yeu-cau.md`; ghi chú thêm `VariantsView.tsx:56` (nguồn sinh mảng `tags`) khi xử lý `UI-004`.
- Trạng thái: Đã sửa PR #80, PR #92, PR #106

### AG-060 Đối chiếu quy ước `CLAUDE.md` với tài liệu và lịch sử commit: quy tắc ngôn ngữ commit/comment, gom 1 PR tài liệu/ngày, và quy tắc đẩy `ISSUES.md` ở `CLAUDE.md` / `START.md` chưa đồng bộ
- Ngày giờ (giờ VN), máy: 08/12/2026 18:41, devbox (review tài liệu đợt 4)
- Loại: Tài liệu lệch code
- Mức độ: Thấp
- Mức tin cậy nguồn: (3) lịch sử `git log` và mã nguồn thật trong repo > (4) quy ước trong `CLAUDE.md` và `docs/tasks/START.md`.
- Vị trí: `CLAUDE.md:11,22,28,40-41`, `docs/tasks/START.md:18,21` vs commits `386d6f3` (PR #72), `1b825a4` (PR #73), `4dd897b` (PR #74), `ce28cfd` (PR #75) và comment tiếng Việt trong `backend/`, `frontend/src/`
- Cách tái hiện:
  ```bash
  sed -n '11p;22p;28p;40,42p' CLAUDE.md
  sed -n '18p;21p' docs/tasks/START.md
  TZ=Asia/Ho_Chi_Minh git log --since='2026-12-08 00:00' --date=format-local:'%d/%m/%Y %H:%M' --format='%h %ad %s' -- docs/spec-knit-ai-design.html
  rg -n 'id="(t1|t2|t3|b2|b3|b4|p3)"' docs/spec-knit-ai-design.html
  ```
- Thực tế / Mong đợi:
  - Thực tế (đối chiếu mục d — kiểm tra tuân thủ `CLAUDE.md`):
    - **Các quy ước `CLAUDE.md` ĐÃ TUÂN THỦ tốt**: toàn bộ 7 ID gốc (`#t1, #t2, #t3, #b2, #b3, #b4, #p3`) trong `docs/spec-knit-ai-design.html` còn nguyên vẹn (`CLAUDE.md:42`); không dùng LaTeX `$...$` trong spec; không có file khách (`customer/`, `.000`, `.dat` thật) bị commit vào git (`CLAUDE.md:45`); `frontend/AGENTS.md` được giữ nguyên (`CLAUDE.md:12,44`).
    - **4 điểm đang lệch quy ước `CLAUDE.md`**:
      1. `CLAUDE.md:11` ghi `"Commit, comment, tên biến theo quy ước repo (mặc định tiếng Anh)"`, nhưng thực tế hầu hết comment/docstring trong `backend/`, `frontend/src/` và nhiều commit message gần đây (`4799a35`..`ce28cfd`) viết bằng tiếng Việt — quy ước ghi trong `CLAUDE.md:11` chưa phản ánh quy ước thực tế của repo.
      2. `CLAUDE.md:28` quy định `"Tài liệu (spec, phiếu, ISSUES.md) gom khoảng 1 PR mỗi ngày, không mở PR riêng cho từng sửa nhỏ"`, nhưng trong ngày 08/12 đã mở **8 PR riêng cho spec**, trong đó riêng buổi chiều mở liên tiếp **4 PR spec trong vòng 43 phút**: `#72` (16:05), `#73` (16:17), `#74` (16:21), `#75` (16:48).
      3. `CLAUDE.md:40` yêu cầu `"khi xong mốc mới thêm dòng vào B4 kèm ngày giờ và kết quả test"`, nhưng nhiều mốc lớn đã xong sau 03/12 (`PR #28`, `PR #33`, `PR #36`) chưa được ghi vào B4 (xem thêm `AG-033`); đồng thời `CLAUDE.md:22,40-41` chưa cập nhật quyền đẩy thẳng `ISSUES.md` lên `main` (duyệt 08/12) và còn ghi `B1–B4`, `P1–P4` (xem thêm `AG-038`).
      4. `docs/tasks/START.md:18,21` vẫn bắt buộc làm `"test-log"` qua nhánh `ag/test-log-YYYYMMDD` + PR (`"Không push main"`), chưa đồng bộ quyết định 08/12 cho phép ghi `ISSUES.md` thẳng vào `main` (tương tự `antigravity-test-log-prompt.md` ở `AG-047`).
  - Mong đợi: Đồng bộ `CLAUDE.md` (chốt lại quy ước tiếng Việt cho comment/commit spec nếu đó là chuẩn thực tế; cập nhật ngoại lệ đẩy thẳng `ISSUES.md` lên `main`; gom các sửa spec nhỏ trong ngày thành 1 PR) và đồng bộ `docs/tasks/START.md:18,21`.
- Bằng chứng:
  - `CLAUDE.md:11,28`: `- Commit, comment, tên biến theo quy ước repo (mặc định tiếng Anh).` · `- Tài liệu (spec, phiếu, ISSUES.md) gom khoảng 1 PR mỗi ngày, không mở PR riêng cho từng sửa nhỏ.` vs `git log`: `386d6f3 08/12/2026 16:05 Spec 2.35 ... (#72)`, `1b825a4 08/12/2026 16:17 Spec 2.36 ... (#73)`, `4dd897b 08/12/2026 16:21 Spec 2.37 ... (#74)`, `ce28cfd 08/12/2026 16:48 Spec 2.38 ... (#75)`.
  - `docs/tasks/START.md:18,21`: `- "test-log": theo docs/tasks/antigravity-test-log-prompt.md (mục 1 đến 4; nhánh ag/test-log-YYYYMMDD).` · `Không push main, không force push, không tự merge.`
- Gợi ý giải pháp: Claude cập nhật `CLAUDE.md` và `docs/tasks/START.md` trong đợt gom PR tài liệu kế tiếp để đồng bộ quy trình làm việc hiện hành.
- Trạng thái: Đã sửa (16/12 David chốt: commit và tên biến tiếng Anh, comment tự do; `CLAUDE.md:11` và `docs/tasks/START.md` đã đồng bộ)

### AG-061 `PALETTE_WORDS` (`"navy"`) chiếm mất `"xanh navy"` và hút màu Trắng `#f6f5ef` thành Kem `#efe6d2` lên `colors[0]`, làm trượt `Q01`, `Q03`, `Q11` ở G1-EVAL
- Ngày giờ (giờ VN), máy: 14/12/2026 17:17, devbox (G1-EVAL Bước 2)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `backend/app/ai/rules.py:22,48,51,140-145,165-184`
- Cách tái hiện:
  ```bash
  backend/.venv/bin/python scripts/g1_eval_run.py --rounds 2
  ```
- Thực tế / Mong đợi:
  - Thực tế:
    1. `Q01` (`Bo cổ polo 12G chữ "KNIT" nền xanh navy chữ trắng 40x8 cm, 2 màu`): API trả `palette_id="navy"`, `color_names=["Trắng"]`, `colors=["#efe6d2", "#1f3a5f", "#d9a441", "#b3362f"]` → trượt `colors[0] == '#1f3a5f'` (màu nền bị đổi thành Kem `'#efe6d2'`) và `'#f6f5ef' in colors[:2]`.
    2. `Q03` (`bo co 12g sọc ngang xanh navy trắng 38x7.5 cm`): API trả `palette_id="navy"`, `colors=["#efe6d2", "#1f3a5f", "#d9a441", "#b3362f"]` → trượt `'#f6f5ef' in colors[:3]`.
    3. `Q11` (`đổi thành 2 màu trắng với xanh navy, nền trắng`): API trả `palette_id="navy"`, `colors=["#efe6d2", "#1f3a5f", "#d9a441", "#b3362f"]` → trượt `colors[0] == '#f6f5ef'` (nền Trắng bị đổi thành Kem `'#efe6d2'`).
  - Mong đợi (theo `docs/test-log/g1-eval-cau-hoi.md` mục 2): Khi người dùng gọi tên màu cụ thể (`"xanh navy"`, `"trắng"`, `"nền xanh navy"`, `"nền trắng"`), `colors[0]` phải giữ đúng màu nền (`#1f3a5f` ở `Q01`, `#f6f5ef` ở `Q11`) và giữ đúng hex `#f6f5ef` của màu Trắng thay vì bị bảng `"navy"` hút sang `#efe6d2`.
- Bằng chứng:
  - `backend/app/ai/rules.py:22`: `"navy": ("xanh navy", ["#1f3a5f", "#efe6d2", "#d9a441", "#b3362f"]),` (bảng màu mặc định `navy` chứa `#efe6d2`, không có `#f6f5ef`).
  - `backend/app/ai/rules.py:48,140-145`: `PALETTE_WORDS` có `("navy", "navy")` chạy trước `COLOR_WORDS` (`:51`: `("xanh navy", "Xanh navy", "#1f3a5f")`). Khi khớp `"navy"`, `t.take(m)` khóa vùng `"navy"` khiến vòng tìm màu lẻ `:165-171` bỏ sót `"xanh navy"` (và không đánh dấu `is_bg` cho `"nền xanh navy"`).
  - `backend/app/ai/rules.py:177-184`: vì `out.palette_id == "navy"` đã bật, màu lẻ còn lại (`"trắng"`, `#f6f5ef`) đi vào nhánh `min(base, key=lambda b: _dist(b, h))` và bị hút về `#efe6d2` đứng đầu `colors[0]`.
- Gợi ý giải pháp: Không ghép `"navy"` thành bảng màu cứng khi đi cùng `"xanh navy"` hoặc khi câu đã nêu rõ ≥ 2 màu lẻ cụ thể (`"trắng với xanh navy"`, `"nền xanh navy chữ trắng"`); ưu tiên `COLOR_WORDS` (`"xanh navy"`) trước `"navy"` trong `PALETTE_WORDS` (chỉ áp `palette_id="navy"` cho `"tông navy"` / `"xanh đậm"` hoặc khi không có màu lẻ đối nghịch).
- Trạng thái: Đã sửa PR #159 (14/12/2026; G1-EVAL offline đo lại 20/20)

### AG-062 Bộ luật `_Text.accented` bật chế độ bắt buộc có dấu toàn câu khi có 1 dấu, làm rơi `piece="polo"` ở câu gõ lẫn (`Q03`)
- Ngày giờ (giờ VN), máy: 14/12/2026 17:17, devbox (G1-EVAL Bước 2)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/app/ai/rules.py:92-104`
- Cách tái hiện:
  ```bash
  backend/.venv/bin/python scripts/g1_eval_run.py --rounds 2
  ```
- Thực tế / Mong đợi:
  - Thực tế: Với `Q03` (`"bo co 12g sọc ngang xanh navy trắng 38x7.5 cm"`), API `/api/ai/parse` trả `piece=None` (`understood` không có `piece`), trượt tiêu chí `piece == 'polo'`.
  - Mong đợi (`docs/test-log/g1-eval-cau-hoi.md` mục 2 & mục 3 ghi chú 2): Câu người thật gõ lẫn có dấu + không dấu vẫn phải nhận ra `piece="polo"` từ `"bo co"`.
- Bằng chứng:
  - `backend/app/ai/rules.py:95-100`:
    `self.accented = bool(VN_MARKS.search(self.low))`
    `self.hay = self.low if self.accented else strip_accents(self.low)`
    `key = word if self.accented else strip_accents(word)`
  - Khi câu có `"sọc"` và `"trắng"`, `self.accented` trở thành `True`, ép `_Text.find("bo cổ")` tìm đúng `"bo cổ"` có dấu trên chuỗi `"bo co ..."` nên không khớp.
- Gợi ý giải pháp: Với các cụm từ nhiều tiếng hoặc không nằm trong nhóm dễ nhầm dấu (như `"tim"` vs `"tím"` ở `rules.py:4`), cho phép đối chiếu dự phòng trên bản đã bỏ dấu khi tìm có dấu không ra.
- Trạng thái: Đã sửa PR #159 (14/12/2026; G1-EVAL offline đo lại 20/20)

### AG-063 `commands_plan.plan_rules` không tách hai lệnh chỉnh kích thước nối bằng `"và"` (`"ngắn bớt 6 hàng và hẹp bớt 4 kim"`), làm rơi `delete col` mà không báo `unknown` (`Q16`)
- Ngày giờ (giờ VN), máy: 14/12/2026 17:17, devbox (G1-EVAL Bước 2)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `backend/app/ai/commands_plan.py:130,205`
- Cách tái hiện:
  ```bash
  backend/.venv/bin/python scripts/g1_eval_run.py --rounds 2
  ```
- Thực tế / Mong đợi:
  - Thực tế: Với `Q16` (`"ngắn bớt 6 hàng và hẹp bớt 4 kim"`), `POST /api/commands/plan` chỉ trả `steps=[{"op": "delete", "axis": "row", "at": 10, "count": 6}]`, `unknown=[]` — bỏ sót hoàn toàn bước `delete` 4 kim ở trục `col` và không cảnh báo vào `unknown`.
  - Mong đợi (`docs/test-log/g1-eval-cau-hoi.md` mục 2 `Q16`): Trả đủ 2 bước `[("delete", "row", 6), ("delete", "col", 4)]`, `notes=[]`, `unknown=[]`.
- Bằng chứng:
  - `backend/app/ai/commands_plan.py:130`: `clauses = [s.strip() for s in re.split(r"[,;.\n]|\brồi\b|\bsau đó\b|\broi\b|\bsau do\b|\bxong\b", text) if s.strip()]` (không tách ở `"và"` để tránh vỡ câu như `"hoán đổi trắng và đỏ"`).
  - `backend/app/ai/commands_plan.py:205`: nhánh chỉnh kích thước chỉ gọi `re.search(...)` một lần trên cả cụm `cl.hay`, nên sau khi khớp `"ngắn bớt 6 hàng"` hàm `continue` qua cụm tiếp theo và nuốt mất `"và hẹp bớt 4 kim"`.
- Gợi ý giải pháp: Dùng `re.finditer` cho nhánh chỉnh kích thước để quét hết các cặp `(hướng, số, đơn vị)` trong cùng một cụm (chú ý phân tách `grow` và `dài/ngắn/rộng/hẹp` theo từng vế khớp hoặc tách trước tại `"và"` khi hai bên đều là động từ/tính từ chỉnh kích thước thay vì cặp tên màu).
- Trạng thái: Đã sửa PR #159 (14/12/2026; G1-EVAL offline đo lại 20/20)

### AG-064 Bộ luật không nhận `"nen"`/`"mau"` gõ không dấu trong câu gõ lẫn có dấu
- Ngày giờ (giờ VN), máy: 14/12/2026 17:50, Claude (còn sót sau sửa AG-062 ở PR #159)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `backend/app/ai/rules.py` (dò "nền" và đếm "N màu")
- Thực tế / Mong đợi: câu như `"bo co 12g sọc ngang nen xanh navy 2 mau"` vẫn bỏ sót `"nen"` (nền) và `"2 mau"` (2 màu) vì hai chỗ này còn dùng cờ `accented` theo cả câu; mong đợi nhận cả hai như khi gõ đủ dấu hoặc không dấu hoàn toàn.
- Gợi ý giải pháp: dùng cùng cách dò dự phòng trên bản bỏ dấu như `_Text.find` đã làm cho cụm nhiều tiếng, riêng với hai từ này (cẩn thận lẫn "mầu"/"màu").
- Trạng thái: Đã sửa (PR #181: dò "nền"/"nen" và đếm "N màu"/"N mau" theo từng từ, không phụ thuộc cờ `accented` cả câu; test `test_mixed_accent_nen_and_mau_without_accents`)

### AG-065 Chế độ English (EN) còn sót nhiều chuỗi tiếng Việt ở `#tao-moi/2–3`, `#tinh-dang`, `#xuat` và `#studio`
- Ngày giờ (giờ VN), máy: 15/12/2026 11:00 (UTC+7), devbox (TEST-001)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/WizardView.tsx:41,46,190,192,195,203,312,331,338`; `frontend/src/lib/help.ts:19-23,51`; `frontend/src/lib/api.ts:47,50`; `frontend/src/components/ShapingView.tsx:117`; `frontend/src/lib/i18n/en.ts:167,918`
- Cách tái hiện: Chuyển giao diện sang `English`, mở `#tao-moi` (bước 2–3), `#studio`, `#tinh-dang`, `#xuat` tại `1366×768`; chạy script kiểm tra đối chiếu từ điển `EN`, `HELP`, `PRODUCTS`, `PIECES` và các lời gọi `t("...")` trong `frontend/src/`.
- Thực tế / Mong đợi:
  - Thực tế: nhiều nhãn và chuỗi ở chế độ `EN` vẫn là tiếng Việt — tiêu đề và sidebar `#studio` vẫn giữ `"Áo len cổ tròn · Thân trước"`, `#tao-moi/2` giữ `<label>Xem nhanh</label>` và placeholder tiếng Việt, `#tinh-dang` còn chữ tiếng Việt ở phần drawer/cảnh báo offline, `#xuat` có 2 mục tiếng Việt dưới `Still open` và dòng `Source` (`"Ảnh: ..."` / `"AI vẽ: ..."`). Script đối chiếu cũng báo thiếu `11` khóa trong `HELP` và `37` khóa tổ hợp sản phẩm/chi tiết; đồng thời `en.ts:167,918` dùng cứng số nhiều `"1 errors to fix"` và `"1 items to review"`.
  - Mong đợi: khi bật `English`, toàn bộ nhãn UI, placeholder, mục `HELP`, thông báo và tên sản phẩm/chi tiết mặc định phải hiển thị bằng tiếng Anh đầy đủ.
- Bằng chứng: Ảnh `docs/test-log/img/test-001-studio-expert-en.png` (sidebar trái và thanh đầu `#studio` hiển thị `"Áo len cổ tròn · Thân trước · Snowfla..."`); kết quả đối chiếu từ điển trên `frontend/src/`: `Missing HELP keys: 11`, `Missing combo keys: 37`.
- Gợi ý giải pháp: Bổ sung bản dịch EN cho 11 khóa `HELP` và 37 tổ hợp sản phẩm/chi tiết, đưa các chuỗi còn cứng trong `WizardView.tsx`, `ShapingView.tsx`, `api.ts`, `help.ts` qua `t(...)`, và sửa phân biệt số ít/số nhiều ở `en.ts:167,918`.
- Trạng thái: Đã sửa PR #166 (11 khóa HELP, 37 tổ hợp sản phẩm/chi tiết, chuỗi cứng ở WizardView/ShapingView qua `t()`; lỗi máy chủ ở vài view khác còn hiện tiếng Việt ở EN)

### AG-066 Ở `#studio` Chuyên sâu tại `1366×768`, tab `"Lệnh"` / `"Commands"` tràn mép phải (`+4 px`) khi có badge lỗi và dải `"Mã mũi"` tràn ngang bị cắt
- Ngày giờ (giờ VN), máy: 15/12/2026 11:02 (UTC+7), devbox (TEST-001)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/StudioView.tsx:585-613`; `frontend/src/app/globals.css:250,265-270,382-387` (`#studio` tại `1366×768`, cả VI và EN)
- Cách tái hiện: Mở `#studio` ở viewport `1366×768`, bật chế độ Chuyên sâu / `Expert` khi tab kiểm AI có badge lỗi (`AI check 1`), kiểm tra kích thước `.rtabs` và thanh dải `.pal-group` ở đáy màn hình; kiểm tra thêm ở chế độ Cơ bản / `Basic`.
- Thực tế / Mong đợi:
  - Thực tế: `.rtabs` rộng `339 px` (`x = 1027..1366`) nhưng khi có badge `AI check 1`, tab thứ 5 (`[4] Commands`) bị đẩy tới `right: 1370.125 px` (tràn `+4.125 px`; bản VI `"Lệnh"` tràn tới `1370.05 px`). Ở thanh đáy, `.pal-group[1]` (`Stitch codes` / `Mã mũi`) rộng `1054.19 px`, tràn ra ngoài `.cad-right` và mép phải `1366 px`, làm khuất các nút lọc `Move`, `Cable`, `Feeder`, `Unassigned` cùng dải mã `7–19, 27–39, 47–255` (tương tự ở chế độ Cơ bản bị cắt nhãn `"Jacquard thoi"` và `"Sọc 2 hàng"`).
  - Mong đợi: ở độ phân giải đích `1366×768`, thanh tab cột phải và thanh mã mũi/mẫu ở đáy không bị tràn mất chữ hoặc cắt nút ngoài mép phải (có thể cuộn ngang rõ ràng hoặc xuống hàng gọn).
- Bằng chứng: Ảnh `docs/test-log/img/test-001-studio-expert-en.png` (tab `"Commands"` chạm cắt mép phải màn hình, thanh `"Stitch codes"` chỉ nhìn thấy tới `"Transfer"` và cột mã `0–6`).
- Gợi ý giải pháp: Cho phép `.rtabs` co gọn/xuống dòng nhẹ hoặc thu padding khi có badge số lượng, và thêm vùng cuộn ngang (`overflow-x: auto`) hoặc bọc dòng hợp lý cho `.pal-group` ở `#studio`.
- Trạng thái: Đã sửa PR #166 (tab cột phải và dải mã mũi hết tràn ở 1366×768; dải đáy cao hơn khoảng 82 px)

### AG-067 Form `#tinh-dang` lệch hàng ô nhập (`+20,25 px`) khi nhãn 2 dòng và nút `?` hướng dẫn trong `#studio` nhỏ (`20×20 px`)
- Ngày giờ (giờ VN), máy: 15/12/2026 11:04 (UTC+7), devbox (TEST-001)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `frontend/src/components/ShapingView.tsx:157-162,202` (`#tinh-dang`); `frontend/src/components/Guide.tsx:79`; `frontend/src/app/globals.css:410` (`#studio`)
- Cách tái hiện: Mở `#tinh-dang` ở `1366×768`, đo vị trí `top` các ô `<input>` trên hàng đầu tiên; mở `#studio` Chuyên sâu và đo kích thước hai nút `.guide-hint` (`?`).
- Thực tế / Mong đợi:
  - Thực tế: ở `#tinh-dang`, khi nhãn gập 2 dòng thì `<input id="sh-chest_width">` tụt xuống `top: 510.75` trong khi 4 ô nhập cùng hàng đứng ở `top: 490.5` (lệch `20,25 px`). Tại `#studio`, hai nút `.guide-hint` (`?` cạnh `Back style` và `Float threshold`) có kích thước `20×20 px`.
  - Mong đợi: các ô nhập cùng một hàng trên `#tinh-dang` căn đều theo hàng ngang, và nút `.guide-hint` (`?`) có vùng bấm thoải mái hơn trên màn hình máy tính.
- Bằng chứng: Đo DOM tại `1366×768`: `<input id="sh-chest_width">` `top = 510.75` so với 4 ô cùng hàng `top = 490.5`; hai nút `.guide-hint` đo được `20×20 px` (thấy ở cột phải trên ảnh `docs/test-log/img/test-001-studio-expert-en.png`).
- Gợi ý giải pháp: Căn đáy hàng nhập (`align-items: end` hoặc chiều cao nhãn tối thiểu) trong lưới form của `ShapingView.tsx`, và tăng kích thước vùng bấm `.guide-hint` trong `globals.css:410`.
- Trạng thái: Đã sửa PR #166

### AG-068 `backend/app/main.py:28` mặc định `KNITAI_CORS_ORIGINS` chỉ cho phép `http://localhost:3000`, thiếu `http://127.0.0.1:3000`
- Ngày giờ (giờ VN), máy: 15/12/2026 11:05 (UTC+7), devbox (TEST-001)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `backend/app/main.py:28` (đối chiếu `frontend/src/lib/api.ts:4`)
- Cách tái hiện: Chạy backend uvicorn mặc định (không đặt `KNITAI_CORS_ORIGINS`), gửi `GET http://127.0.0.1:8000/api/machines` với header `Origin: http://localhost:3000` rồi đổi sang `Origin: http://127.0.0.1:3000`.
- Thực tế / Mong đợi:
  - Thực tế: `KNITAI_CORS_ORIGINS` mặc định chỉ chứa `"http://localhost:3000"`, nên yêu cầu từ `Origin: http://localhost:3000` nhận `Access-Control-Allow-Origin: http://localhost:3000`, còn yêu cầu từ `Origin: http://127.0.0.1:3000` trả `None`. Nếu frontend được mở qua `http://127.0.0.1:3000` (trùng loopback IPv4 với `http://127.0.0.1:8000` trong `api.ts:4`), trình duyệt sẽ chặn CORS.
  - Mong đợi: giá trị mặc định của `KNITAI_CORS_ORIGINS` bao gồm cả `http://localhost:3000` và `http://127.0.0.1:3000`.
- Bằng chứng: `backend/app/main.py:28` đặt mặc định `"http://localhost:3000"`; kiểm thử HTTP trực tiếp vào `/api/machines` với `Origin: http://127.0.0.1:3000` trả `Access-Control-Allow-Origin = None`.
- Gợi ý giải pháp: Thêm `"http://127.0.0.1:3000"` vào giá trị mặc định của `KNITAI_CORS_ORIGINS` tại `backend/app/main.py:28`.
- Trạng thái: Đã sửa PR #166

### AG-069 P4: `POST /api/dat/text` kiểm `max_length=40` trước khi chuẩn hóa NFC nên từ chối chuỗi tiếng Việt NFD ≤ 40 ký tự (lệch CLI)
- Ngày giờ (giờ VN), máy: 16/12/2026 22:20 (UTC+7), devbox (TEST-002)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/app/api/dat.py:53` (đối chiếu `backend/engine/pixel_font.py:45,179-183` và CLI `backend/engine/dat_text.py:444-446`)
- Cách tái hiện: Truyền chuỗi tiếng Việt 15 ký tự tách dấu chuẩn NFD (`unicodedata.normalize("NFD", "Ầ" * 15)`, `len=45` code point, tương đương 15 chữ NFC) vào cả hai đường trên mảnh phẳng đủ chỗ (`260 × 50`):
  1. API: `POST /api/dat/text` với `text` NFD 15 chữ (`len=45`).
  2. CLI: `python -m engine.dat_text FILE "$(python3 -c 'import unicodedata; print(unicodedata.normalize("NFD", "Ầ"*15))')" -o /tmp/out`.
- Thực tế / Mong đợi:
  - Thực tế: CLI trả `exit code 0`, ghi thành công (`178 × 39`, đổi `2070` ô), vì `pixel_font.text_glyphs` (`pixel_font.py:179-183`) chuẩn hóa `NFC` trước rồi mới kiểm `len(text) > MAX_TEXT_LEN` (`40`). Ngược lại, `POST /api/dat/text` từ chối với `HTTP 422` (`string_too_long`: `"String should have at most 40 characters"`) do `dat.py:53` đặt `max_length=pixel_font.MAX_TEXT_LEN` trực tiếp lên trường `Form(...)` thô trước khi gọi `dat_text.write_text`. Chuỗi 40 chữ `"Ầ" * 40` dạng NFC qua được API (`HTTP 200`), còn dạng NFD (`len=120`) cũng trượt `HTTP 422`.
  - Mong đợi: API chuẩn hóa `NFC` (tương tự `pixel_font.py:179`) trước khi kiểm giới hạn 40 ký tự để thống nhất với CLI và hỗ trợ bộ gõ/hệ thống xuất Unicode NFD.
- Bằng chứng: Chạy thử `TEST-002` trên `uvicorn`: `NFD15 (len=45) API -> 422 [{'type': 'string_too_long', 'loc': ['body', 'text'], 'msg': 'String should have at most 40 characters', ...}]`; `NFD15 (len=45) CLI -> rc=0, 178 × 39, {'1->2': 2070}`; `text_40_vn_nfc_api -> 200` vs `text_40_vn_nfd_api (len=120) -> 422`.
- Gợi ý giải pháp: Bỏ `min_length`/`max_length` trên `Form(...)` ở `backend/app/api/dat.py:53` (hoặc chuẩn hóa `NFC` rồi mới kiểm tra), để `pixel_font.text_glyphs` kiểm độ dài sau NFC và trả lỗi thống nhất qua `DatTextError`.
- Trạng thái: Đã sửa PR #203

### AG-070 P4: `POST /api/dat/text` trả `detail` dạng mảng tiếng Anh của Pydantic khi tham số vượt biên, lệch hợp đồng `UI-008`
- Ngày giờ (giờ VN), máy: 16/12/2026 22:20 (UTC+7), devbox (TEST-002)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/app/api/dat.py:43,53-60` (đối chiếu `docs/tasks/ui/UI-008.md:8` và `backend/engine/dat_text.py:338`, `backend/engine/pixel_font.py:171-203`)
- Cách tái hiện: Gửi `POST /api/dat/text` với file `.DAT` hợp lệ kèm một trong các giá trị biên: `text=""`, `text="A"*41`, `stroke_x=1` hoặc `7`, `stroke_y=1` hoặc `7`, `spacing=-1` hoặc `5`, `piece=0` hoặc `-1`, `x=-1`, `ink=-1` hoặc `256`, hoặc file hỏng (`not_dat`). So sánh với CLI `python -m engine.dat_text`.
- Thực tế / Mong đợi:
  - Thực tế: Dù `pixel_font.py` và `dat_text.py` đã viết sẵn thông báo tiếng Việt (`"Cần nhập chữ"`, `"Chữ tối đa 40 ký tự"`, `"stroke_x phải từ 2 đến 6 (IN5: nét không mảnh hơn 2 mũi)"`, `"Khoảng cách chữ từ 0 đến 4 điểm"`, `"Không có mảnh số 0..."`, `"Mã 256 không dùng làm chữ được..."`), các ràng buộc `Form(..., min_length/max_length/ge/le)` tại `dat.py:53-60` bị FastAPI/Pydantic chặn trước nên API trả HTTP `422` với `detail` là mảng object tiếng Anh (ví dụ `[{"type": "missing", "loc": ["body", "text"], "msg": "Field required", "input": None}]` hoặc `"Input should be less than or equal to 6"`). Ngoài ra với `text=""`, trường rỗng bị báo `"Field required"` (khác `"   "` trả `"Cần nhập chữ"`). File `.DAT` hỏng qua `dat.py:43` / `dat_text.py:338` cũng nối thông báo tiếng Anh thô từ `DatFormatError` (như `"Không đọc được file .DAT: LZSS stream gives 0 bytes, header says 11776"`).
  - Mong đợi: Theo `docs/tasks/ui/UI-008.md:8` (`"Lỗi: detail tiếng Việt, mã 400, 413, 422"`), API cần trả `detail` tiếng Việt dạng chuỗi nhất quán để giao diện người dùng hiển thị trực tiếp được.
- Bằng chứng: Chạy thử `TEST-002`: `text_empty_api -> HTTP 422: [{'type': 'missing', ... 'msg': 'Field required'}]`, `stroke_x_1_api -> [{'type': 'greater_than_equal', ... 'msg': 'Input should be greater than or equal to 2'}]`, `spacing_5_api -> [{'type': 'less_than_equal', ...}]`, `piece_0_api -> [{'type': 'greater_than_equal', ...}]`, `xy_negative_api -> [{'type': 'greater_than_equal', ...}]`, `ink_256_api -> [{'type': 'less_than_equal', ...}]`; trong khi CLI cùng các giá trị đó trả `rc=2` kèm thông báo tiếng Việt từ `dat_text.py`/`pixel_font.py`.
- Gợi ý giải pháp: Bỏ `ge/le/min_length/max_length` trên `Form` (hoặc thêm handler `RequestValidationError` riêng cho `/api/dat/*`) và kiểm tọa độ `x, y < 0`, `piece < 1` trong `dat_text.py` để luôn trả `detail: str` tiếng Việt.
- Trạng thái: Đã sửa PR #203

### AG-071 P4: `_choose_ink` dùng `src.codes()` gồm cả nhãn cột Option Line (`L2..L20`/`R2..R20`) nên vẫn lấy mã 2/3 dù không mảnh nào dùng
- Ngày giờ (giờ VN), máy: 16/12/2026 22:20 (UTC+7), devbox (TEST-002)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `backend/engine/dat_text.py:187-198,207-208,349` (đối chiếu `backend/tests/test_dat_text.py:169-172` và `docs/ky-thuat/03-dinh-dang-file.md:52,100`)
- Cách tái hiện: Tạo `.DAT` có Option Line chuẩn (`L20..L2` = 20..2, `R2..R20` = 2..20, `L1=6`, `R1=7`):
  1. Bàn kim mảnh 1 chỉ toàn mã `1` (`{'1': 6000}`), không có bất kỳ ô mã `2` hay `3` nào trên bàn kim bất kỳ mảnh nào; gọi `write_text(src, "A")`.
  2. Bàn kim mảnh 1 có `{0, 1, 2, 13}` (không có mã `3` trên bàn kim); gọi `write_text(src, "A", ink=3, allow_structure_change=True)`.
- Thực tế / Mong đợi:
  - Thực tế: Ở ca (1), `dat_text.write_text` ghi thành công với `ink=2` kèm cảnh báo `"Mã chữ 2 có trong bản vẽ nhưng chưa dùng ở mảnh này"`, dù mã `2` hoàn toàn không xuất hiện trong vùng kim của bất kỳ mảnh nào mà chỉ xuất hiện làm nhãn cột Option Line (`L2`, `R2`). Ở ca (2), dù không mảnh nào có mã `3`, `ink=3` vẫn qua kiểm tra `ink not in all_codes` và ghi mã `3` vào bàn kim vì `src.codes()` quét cả mảng `L20..L2`/`R2..R20` (chứa đủ giá trị `2..20`). Test hiện có `test_one_code_drawing_has_no_text_code` (`test_dat_text.py:169`) chỉ thử trên file không có Option Line nên bỏ sót ca này.
  - Mong đợi: Xác định danh sách mã mũi sẵn có của bản vẽ chỉ xét vùng bàn kim các mảnh (`pieces`) thay vì lấy cả nhãn số cột Option Line `L20..L2`/`R2..R20` (hoặc kiểm phân biệt rõ bảng màu vs mã đã dùng trong bàn kim để không báo nhầm "có trong bản vẽ").
- Bằng chứng: Thử trên `.DAT` tự sinh có `L1=6, R1=7`, bàn kim chỉ mã `1`: `p['codes'] = {'1': 6000}`, `src.codes()` chứa `[0, 1, 2, 3, ..., 20]`, `write_text(src, "A")` trả `ink=2, warnings=['Mã chữ 2 có trong bản vẽ nhưng chưa dùng ở mảnh này']`; trên `synth_plain12_ol.DAT` (bàn kim không có mã `3`), `write_text(..., ink=3, allow_structure_change=True)` thành công với `ink=3`.
- Gợi ý giải pháp: Tính tập mã hiện dùng trong bản vẽ từ vùng kim các mảnh `pieces` (`{int(c) for p in pieces for c in np.unique(p.bed(src.cells))}`), tách biệt với cột nhãn Option Line khi kiểm `_choose_ink` (`dat_text.py:349`).
- Trạng thái: Đã sửa PR #203

### AG-072 P4: Docstring CLI `dat_text.py`, `03-dinh-dang-file.md`, `dat.py`/`UI-008` và spec B4 chưa khớp đủ cờ và quy tắc chọn mảnh/mã chữ
- Ngày giờ (giờ VN), máy: 16/12/2026 22:20 (UTC+7), devbox (TEST-002)
- Loại: Tài liệu lệch code
- Mức độ: Thấp
- Vị trí: `backend/engine/dat_text.py:30-32,143-147,187-189,328-329,426-432`; `backend/app/api/dat.py:54`; `docs/tasks/ui/UI-008.md:6`; `docs/ky-thuat/03-dinh-dang-file.md:100`; `docs/ky-thuat/tai-lieu-ky-thuat.html:201`; `docs/spec-knit-ai-design.html:534`
- Cách tái hiện: Đối chiếu các câu mô tả cách dùng CLI, `piece`, và chọn `ink` trong tài liệu/docstring với hành vi thực tế trong `dat_text.py` và kết quả chạy thử `TEST-002`.
- Thực tế / Mong đợi:
  1. Thiếu cờ CLI: `dat_text.py:30-32` chỉ liệt kê `[--piece N] [--x X --y Y] [--ink CODE] [--panel]`, thiếu 5 cờ đã cài đặt ở `dat_text.py:426-432` (`--stroke-x`, `--stroke-y`, `--spacing`, `--rotate180`, `--allow-structure-change`). `03-dinh-dang-file.md:100` (và `tai-lieu-ky-thuat.html:201`) còn thiếu cả `--ink`.
  2. Quy tắc chọn mảnh khi có nhiều mảnh: `dat.py:54` mô tả `piece`: `"Số mảnh lấy từ /inspect; bắt buộc khi bản vẽ có nhiều mảnh"` và `UI-008.md:6` viết `"Nhiều mảnh thì người dùng phải chọn một mảnh."`, nhưng thực tế `_pick_piece` (`dat_text.py:143-147`) cho phép bỏ trống `piece` nếu có truyền `(x, y)` (thử trên `synth_multipiece_ol.DAT` 2 mảnh với `x=70, y=20` và không truyền `piece` trả `HTTP 200`).
  3. Nguồn chọn `ink`: `spec-knit-ai-design.html:534` (B4 `main 16/12 (2)`) viết `"chọn mã chữ từ chính mảnh đó"` và `dat_text.py:328-329` viết `"(default: chosen from the codes of the piece)"`, nhưng thực tế `_choose_ink` (`dat_text.py:187-189`) nếu mảnh chỉ có 1 mã thì vẫn lấy mã khác từ `all_codes` toàn bản vẽ và phát cảnh báo `"Mã chữ ... có trong bản vẽ nhưng chưa dùng ở mảnh này"`.
- Bằng chứng: Chạy `[multipiece_no_piece_with_xy_p1]` trả `HTTP 200 OK chg=108`; đọc đối chiếu trực tiếp các dòng mã và tài liệu nêu trên.
- Gợi ý giải pháp: Cập nhật đủ 5 cờ CLI vào docstring `dat_text.py` và `03-dinh-dang-file.md` (cùng bản HTML); làm rõ ở `dat.py:54` là `"bắt buộc khi bản vẽ có nhiều mảnh và không nhập x, y"`, và cập nhật câu mô tả chọn mã ở spec B4 / docstring `write_text`.
- Trạng thái: Đã sửa PR #203

### AG-073 P4: Chưa cắt khoảng trắng đầu/cuối trong `text` nên làm phình vùng chữ và làm mất thêm gân khi bật `panel`
- Ngày giờ (giờ VN), máy: 16/12/2026 22:20 (UTC+7), devbox (TEST-002)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `backend/engine/pixel_font.py:179-185` (đối chiếu `backend/engine/dat_text.py:340,364-376`)
- Cách tái hiện: Gửi `POST /api/dat/text` trên `synth_plain12_ol.DAT` và `synth_rib12_ol.DAT` với `text="  KNIT  "` so với `text="KNIT"`, bật và tắt `panel=True`.
- Thực tế / Mong đợi:
  - Thực tế: `pixel_font.text_glyphs` (`pixel_font.py:180`) kiểm `if not text.strip()` để chặn chuỗi toàn khoảng trắng, nhưng không `.strip()` chuỗi đầu vào trước vòng lặp `for ch in text` (`:185`). Hai khoảng trắng đầu và cuối được vẽ thành khối trống khiến `text_box.width` phình từ `46` thành `94` kim (dễ làm một mảnh vừa đủ bị từ chối nhầm vì không đủ chỗ, và nếu bật `panel=True` trên bo gân `synth_rib12_ol.DAT` thì vùng phẳng làm mất gân phình từ `50 × 25`, `625` ô đổi lên `98 × 25`, `1225` ô đổi).
  - Mong đợi: Cắt khoảng trắng dư ở đầu/cuối `text` (giữ nguyên khoảng trắng giữa các từ) trước khi dựng bitmap, hoặc thông báo rõ cho người dùng nếu khoảng trắng được giữ cố ý để dịch chữ.
- Bằng chứng: Thử `TEST-002`: `text_leading_trailing_spaces -> width_spaced=94 vs width_plain=46`; trên `synth_rib12_ol.DAT` bật `panel=True`: `"KNIT"` có `region = (115, 27, 50, 25)`, `changed = 625`; `"  KNIT  "` có `region = (91, 27, 98, 25)`, `changed = 1225`.
- Gợi ý giải pháp: Dùng `text = text.strip()` tại `backend/engine/pixel_font.py:179` (chỉ khoảng trắng đầu/cuối; khoảng trắng giữa hai từ giữ nguyên để cách từ).
- Trạng thái: Đã sửa PR #203

### AG-074 P4: Thông báo lỗi `panel=True` khi chữ cách mép mảnh dưới 2 ô báo sai nguyên nhân sang kiểm tra mã 1 và 2
- Ngày giờ (giờ VN), máy: 16/12/2026 22:20 (UTC+7), devbox (TEST-002)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `backend/engine/dat_text.py:364-367`
- Cách tái hiện: Trên mảnh 80 × 40 không có Option Line (`x=0..79, y=0..39`) chỉ chứa toàn mã `1` và `2` (không có bất kỳ mã nào khác), gọi `POST /api/dat/text` với `text="A"`, `x=0`, `y=0`, `panel=True` (khung chữ `10 × 21` nằm gọn trong mảnh, nhưng lề `MARGIN=2` tràn ra `x=-2, y=-2`).
- Thực tế / Mong đợi:
  - Thực tế: Vì `dat_text.py:366` gộp `not target.contains(*region)` chung với kiểm tra `area <= RELIEF` và `ink in RELIEF`, hàm báo lỗi: `"Làm nền phẳng cho chữ cần vùng chỉ có mã 1 và 2, kể cả 2 ô lề mỗi phía"`, dù toàn mảnh chỉ có đúng mã `1` và `2`. Người dùng nhìn thông báo sẽ không biết lý do thật là vùng mở rộng 2 ô bị tràn mép mảnh (`x >= 2, y >= 2`).
  - Mong đợi: Tách nhánh báo lỗi riêng khi `not target.contains(*region)` (ví dụ nhắc vị trí `x, y` cần cách mép mảnh ít nhất 2 ô để chừa lề khi bật làm nền phẳng).
- Bằng chứng: Kiểm thử `TEST-002` trên mảnh `80 × 40` toàn `{1, 2}`: `x=0, y=0, panel=True -> HTTP 422: Làm nền phẳng cho chữ cần vùng chỉ có mã 1 và 2, kể cả 2 ô lề mỗi phía`; `x=2, y=2, panel=True -> HTTP 200`.
- Gợi ý giải pháp: Tách điều kiện `if not target.contains(*region): raise DatTextError(...)` trước điều kiện kiểm tra mã `RELIEF` tại `backend/engine/dat_text.py:366`.
- Trạng thái: Đã sửa PR #203

### AG-075 Dash Knit: Regex `pytest -q (\d+) pass` bỏ qua dấu `:` nên `milestones[0].pytest_pass` là `null` và KPI `pytest pass` hiện `—`
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `scripts/dash/sync_dash.py:204-207`, `docs/test-log/dash-snapshot/kd2.js:187-188`, tab `Source code` (`kpi-test`) của Dash Knit
- Cách tái hiện: Chạy `python3 scripts/dash/sync_dash.py --offline --prev docs/test-log/dash-snapshot/data --out /tmp/dash-audit-off` và mở `docs/test-log/dash-snapshot/index.html` trên tab `Source code`.
- Thực tế / Mong đợi:
  - Thực tế: `sync_dash.py:204` tìm số pass bằng `re.search(r"pytest -q (\d+) pass", tds[3])`, nên chỉ khớp 3/27 mốc (`main 12/12`, `AG-026/039/049`, `main 09/12`). Cả 16 mốc còn lại trong `docs/spec-knit-ai-design.html` mục B4 ghi dạng `pytest -q: 781 pass` (`main 16/12 (3)` ở đầu bảng), `pytest -q: 709 pass`… đều trả `pytest_pass: null`. Vì `kd2.js:187` chỉ đọc `rows('milestones')[0].pytest_pass`, KPI `pytest pass` hiển thị `—` (`Mốc main 16/12 (3)`).
  - Mong đợi: Regex nhận cả dấu `:` tuỳ chọn (`pytest -q:?\s*(\d+)\s*pass`), và `kd2.js` lùi tìm mốc mới nhất có `pytest_pass != null` nếu mốc đầu bảng không nhắc số test.
- Bằng chứng: Chạy trên `main` (`ea5e2b7`): `milestones.json` có 24/27 mốc `pytest_pass=None`; `milestones[0]` là `main 16/12 (3)` (`pytest -q: 781 pass, 1 skip, 1 xfail`) có `pytest_pass=None`; Playwright tại `1366×768` đo `k-test: "—"`, `k-test-when: "Mốc main 16/12 (3)"`.
- Gợi ý giải pháp: Sửa `sync_dash.py:204` thành `re.search(r"pytest -q:?\s*(\d+)\s*pass", tds[3], re.I)` và ở `kd2.js:187-188` dùng `(rows('milestones') || []).find((m) => m.pytest_pass != null)`.
- Trạng thái: Đã sửa PR #223 (17/12): regex nhận dấu `:`; trang lấy mốc mới nhất có số pytest (trang đã đăng).

### AG-076 Dash Knit: `card_done`, `parse_issues`, `derive_pm` (`P1..P6`) và `fetch_prs` (100 PR đóng) phân loại sai nhiều trạng thái biên
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `scripts/dash/sync_dash.py:148-151, 247-251, 290-294, 303-315, 327` (Dash Knit)
- Cách tái hiện: Truyền các chuỗi trạng thái hợp lệ/biên vào `sync_dash.card_done()`, `sync_dash.parse_issues()`, `sync_dash.derive_pm()`, và đối chiếu `fetch_prs()` với `gh api repos/davidngo242/knit_ai_studio/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=2`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `card_done()` (`sync_dash.py:249-251`): `"Chưa xong"` không khớp đầu `^(Giao|Chờ|Đang|Nháp|Làm)` nhưng chứa `xong` → trả `True` (`Hoàn thành`); `"Đợt 1 xong (PR 59), đợt 2 đang làm"` → trả `True` (`Hoàn thành`); `"Hoãn, không làm"` có `card_done=True` nhưng `:291` chỉ `re.match` đầu câu nên gán `"Hoàn thành"` thay vì `"Đã hủy"`; `"Đã hủy"` trả `False`; `"Review"` gán `"Đang làm"` dù bảng task có `"Chờ duyệt"`.
    2. `parse_issues()` (`sync_dash.py:148-151`): `"Không sửa"` (nằm trong danh sách trạng thái chuẩn của `docs/tasks/antigravity-test-log-prompt.md`) bị gán `open=True`, nhóm `"Còn mở"`; `"Đã sửa một phần"` khớp `startswith("Đã sửa")` trước `"một phần"` nên bị đóng (`open=False`, nhóm `"Xong"`).
    3. `derive_pm()` (`:284-315`): quy tắc `P(\d+)` đòi dấu ngoặc `\(P\d+\)` nên bỏ sót tiêu đề PR kiểu `P4` không ngoặc (vd PR #198) hoặc `(P4/P5)`; PR `"Nháp"` bị gán `"Đang làm"` ngang PR `"Đang mở"` dù `scripts/dash/README.md` và `docs/agent/pr-va-antigravity.md` quy định PR đang mở = `"Chờ duyệt"`; `ref` nhiều mã (`AG-050, AG-048`) hoặc mã đặt trong `title` (`T-d8`: `"AG-060 cần anh chọn"`, `ref=""`) bị bỏ qua; task có status lạ ngoài `TASK_RANK` (`TASK_RANK.get(old, 0) == 0`) vẫn bị ép ghi đè.
    4. `fetch_prs()` (`:327`): chỉ gọi 1 trang `per_page=100` nên không thấy các PR đóng ở trang 2+ (repo đã có > 200 PR đóng).
  - Mong đợi: Khớp đúng từ khóa theo ranh giới từ và nghĩa phủ định, nhận `"Không sửa"` là đóng, ưu tiên `"một phần"` trước `"Đã sửa"`, tách PR đang mở/nháp và hỗ trợ phân trang `closed` PRs.
- Bằng chứng: Chạy thử kiểm tra trên `main` (`ea5e2b7`): `card_done("Chưa xong") -> True | task.status='Hoàn thành'`; `parse_issues` với `AG-901` (`Không sửa`) -> `group='Còn mở', open=True`; `gh api ...&page=2` vẫn trả đủ `100` PR đóng (gồm `PR #21` chứa `P5` bị sót ở trang 1).
- Gợi ý giải pháp: Đặt `"Chưa xong"` / `"Đợt 1 xong... đang làm"` vào điều kiện phủ định hoặc yêu cầu khớp đầu câu; đặt kiểm tra `"một phần"` trước `"Đã sửa"` và thêm `"Không sửa"` vào `done`; lặp phân trang `fetch_prs(state=closed)` (hoặc tìm kiếm PR cho danh sách `P1..Pn`); không ép nâng status khi `old not in TASK_RANK`.
- Trạng thái: Đã sửa PR #223 (17/12): card_done xét câu phủ định ("chưa xong", "đang làm"), hủy/hoãn ra "Đã hủy", "Review" ra "Chờ duyệt"; "một phần" xét trước "Đã sửa", "Không sửa" là đóng; nhiều mã AG trong ref hoặc mã AG trong tiêu đề; PR nháp ra "Đang làm", PR mở ra "Chờ duyệt"; giữ status lạ; fetch_prs đọc tới 5 trang PR đóng. Không sửa: mã P không ngoặc (vd PR #198 "test: TEST-002 ... P4") vẫn không tính, vì đó là PR test chứ không phải bản P4; chỉ nhận dạng ngoặc như `(P4)`, `(P4/P5)`.

### AG-077 Dash Knit: Skill `/dash-sync` chưa dùng `--overlay` và `derive_overlay()` bỏ qua bản ghi `merge` thiếu `ref`/`title`
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `.claude/skills/dash-sync/SKILL.md:15-18`, `scripts/dash/sync_dash.py:426-442`, `scripts/dash/README.md:52-54` (Dash Knit)
- Cách tái hiện: Đối chiếu quy trình trong `.claude/skills/dash-sync/SKILL.md` với `scripts/dash/README.md:52-54`, và chạy `sync_dash.derive_overlay()` với tệp JSON chứa `[{"id": "T-partial", "version": 4, "data": {"status": "Đang làm"}}]` (kiểu dữ liệu ghi đè từng phần do `db_write` merge tạo ra).
- Thực tế / Mong đợi:
  - Thực tế:
    1. `.claude/skills/dash-sync/SKILL.md:15-18` chỉ tải `pm.json`, `prs.json`, `branches.json`, chạy `sync_dash.py --fetch --prev .dash/in` và `publish_files`; **không gọi `db_list` để truyền `--overlay`** và **không gọi `db_write` để đẩy `.dash/out/overlay_ops.json`**. Mọi việc từng được sửa tay hoặc bấm `"Gửi lại Claude"` trên trang (lưu ở `data/pm/tasks/<id>`, vốn đè lên `pm.json` theo `rt.js:54`) đều bị kẹt trạng thái cũ sau khi PR merge.
    2. `derive_overlay()` (`sync_dash.py:433`) dựng task từ `{**d.get("data", {}), "id": d["id"]}` mà không trộn bản gốc trong `pm.json` trước khi gọi `derive_pm()`. Nếu doc trên DB chỉ lưu các trường được sửa tay (không có `ref` hay `title`), `derive_pm()` thấy `ref=""` và bỏ qua, không tạo `op` cập nhật trạng thái lên `"Hoàn thành"`.
  - Mong đợi: `derive_overlay()` trộn bản ghi `pm.json` theo `id` làm nền trước khi chạy `derive_pm()`, và skill `/dash-sync` cập nhật đầy đủ bước `db_list` + `--overlay` + `db_write`.
- Bằng chứng: Chạy `derive_overlay()` với `T-partial` (`data={"status": "Đang làm"}`, không có `ref`) và `T-full` (`ref="P1"`): `ops` chỉ trả ra `1` lệnh cho `T-full`, bỏ qua `T-partial`. Đọc `.claude/skills/dash-sync/SKILL.md:15-18` xác nhận hoàn toàn không có `--overlay` hay `db_list`/`db_write`.
- Gợi ý giải pháp: Truyền `pm["tasks"]` vào `derive_overlay()` để hợp nhất `{**base_by_id.get(tid, {}), **d.get("data", {}), "id": tid}`, và bổ sung bước `--overlay` + `db_write` vào `.claude/skills/dash-sync/SKILL.md`.
- Trạng thái: Đã sửa PR #223 (17/12): derive_overlay lấy việc cùng id trong pm.json làm nền; skill `/dash-sync` thêm bước db_list, `--overlay`, db_write.

### AG-078 Dash Knit: Dữ liệu `pm.json` lệch `main`/`STATE.md` (`T-d8` chờ `AG-060` đã sửa, `T-b8` quá hạn sai, thiếu 3 phiếu `Giao`, thừa `decisions`/`blockers`)
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `docs/test-log/dash-snapshot/data/pm.json`, đối chiếu `docs/STATE.md`, `docs/test-log/ISSUES.md`, `docs/tasks/agent/README.md`, `docs/tasks/ui/README.md`, `docs/spec-knit-ai-design.html` mục B2 (Dash Knit)
- Cách tái hiện: Chạy `sync_dash.py --dry-run` với `docs/test-log/dash-snapshot/data/pm.json` và đối chiếu từng dòng việc đang mở với `docs/STATE.md`, `ISSUES.md`, hai `README.md` phiếu và `rt.js:49`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `T-d8` (`"AG-060 cần anh chọn"`, `status: "Chờ duyệt"`, `ref: ""`): `AG-060` đã `"Đã sửa 16/12"` trong `ISSUES.md`, nhưng `T-d8` vẫn treo `"Chờ duyệt"` trong mục `"Việc cần David xử lý"` vì `ref` để trống.
    2. `T-b8` (`"Gửi .DAT bo cổ 12G cũ đã dệt đạt..."`, `due: "2026-12-16"`, `blocked: true`): bị trang tô đỏ `"Quá hạn 16/12 · Bị chặn"` dù `docs/STATE.md` ghi rõ `"không có hạn trước đó; David chỉ ở xưởng được cuối tuần"` (19–20/12).
    3. `T-d12` (`"Chọn chữ và vị trí chữ cho miếng dệt thử"`, `due: "2026-12-17"`, `ref: "Kế hoạch tuần 2"`): PR #214 (`2d4efc3`) và `STATE.md` xác nhận chữ thử đã chốt 17/12 (in hoa không dấu), chỉ còn chọn vị trí, nhưng `pm.json` chưa cập nhật.
    4. Ba phiếu đang `Giao` trong `agtasks.json` (`TEST-002`, `DASH-AUDIT`, `UI-AUDIT`) chưa có task tương ứng trong `pm.json` (`TEST-002` đã có PR #198 merge phần 1 nhưng `docs/tasks/agent/README.md` giữ `Giao` chờ phần 2).
    5. `pm.json` vẫn giữ mảng `decisions` (12 mục) và `blockers` (10 mục, trong đó `b6, b8, b9, b10` `"Đang mở"` trùng nội dung với `tasks`), không được `rt.js:49` (`const PM = ['tasks', 'agents', 'rules', ...]`) nạp hay hiển thị. Ngoài ra trong snapshot, `work.json` dòng 2 (`spec B2`) vẫn ghi `BUG-005; UI-008` là `"Đã giao"`, và `agents.a3.doing` ghi cứng `"Đã merge PR #147, #148, #149 ngày 14/12"`.
  - Mong đợi: Dữ liệu `pm.json` và overlay trên trang khớp `STATE.md`/`main`; mọi việc gắn `ref` hợp lệ; bỏ hoặc sử dụng mảng `decisions`/`blockers` thừa.
- Bằng chứng: Chạy `sync_dash.py --fetch --prev docs/test-log/dash-snapshot/data --dry-run` cho `pm.json: 0 việc đổi trạng thái`, xác nhận 8 việc mở có `ref=""` (`T-d3..T-d9`, `T-b6`) và 4 việc có `ref` tự do (`T-b8`, `T-d11`, `T-d12`, `T-xuong`).
- Gợi ý giải pháp: Đóng/gắn `ref: "AG-060"` cho `T-d8`, bỏ hạn `2026-12-16` trên `T-b8`, cập nhật `T-d12`, đồng bộ `decisions`/`blockers` và rà mục B2 trong spec.
- Trạng thái: Đã sửa PR #223 (17/12, dữ liệu trang): T-d8 gắn ref AG-060 và đóng; T-b8 đổi hạn sang 19/12 theo câu trả lời "thứ 7" của David; T-d12 xong (chữ không dấu in hoa, vị trí ngẫu nhiên); thêm việc cho TEST-002, DASH-AUDIT, UI-AUDIT; spec B2 ghi BUG-005, UI-008 xong; `agents.a3.doing` hết ghi cứng. Mảng `decisions`/`blockers` đã bỏ khỏi `pm.json` của trang 18/12 (David duyệt).

### AG-079 Dash Knit: Lệch đếm & lọc trên trang (`u-plan` thiếu ở `urgentAll`, `AGENT_AS` thiếu `Claude Code`, `k-doing` không lọc, thiếu `Đã hủy` và `Nghiêm trọng`)
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `docs/test-log/dash-snapshot/kd2.js:118, 134-142, 154-155, 201, 275, 393, 495, 674`, `docs/test-log/dash-snapshot/rt.js:34`, `docs/test-log/dash-snapshot/index.html:61, 86, 225` (Dash Knit)
- Cách tái hiện: Mở `docs/test-log/dash-snapshot/index.html` trên trình duyệt ở `1366×768`, bấm thẻ KPI `Đang làm`, kiểm tab `Công việc`, `Issue`, `Nhóm và quy trình`, và đối chiếu mã `urgentAll()` với `u-plan`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `u-plan` (`kd2.js:275`) đếm `(rows('work') || []).filter((r) => pWork(r).urgent).length` để hiện badge đỏ trên tab `Kế hoạch, tiến độ`, nhưng `urgentAll()` (`kd2.js:134-142`) chỉ gộp `tasks`, `agtasks`, `prs`, `issues` — không có `work`, dẫn đến lệch số lượng giữa badge tab Kế hoạch và bảng `Chặn tiến độ` (`nb-ov`, `k-urg`) ngay khi có dòng `work` cấp bách.
    2. `AGENT_AS` (`kd2.js:393`) thiếu ánh xạ cho `'Claude Code'` (`a3` trong `pm.json`), nên dòng `Claude Code` trên tab `Nhóm` luôn hiển thị chuỗi cứng `r.doing` cũ thay vì đếm việc đang mở; danh sách `<select>` phụ trách ở `index.html:75, 225` có `'Lam'` nhưng không có `'Claude Code'`.
    3. Bấm thẻ KPI `Đang làm` (`k-doing`, `index.html:61`) chỉ mang `data-go="tasks"` nên `kd2.js:674` chỉ chuyển sang tab `Công việc` và giữ nguyên bộ lọc `Đang mở` (hiện 12 dòng) thay vì lọc theo trạng thái `Đang làm` (0 dòng).
    4. Nhóm chip `t-stats` (`kd2.js:201`) thiếu trạng thái `Đã hủy` (chỉ có `Đang mở`, `Cần làm`, `Đang làm`, `Chờ duyệt`, `Hoàn thành`, `Tất cả`) dù hộp thoại sửa và `TS` (`:157`) có `Đã hủy`.
    5. Mức độ `Nghiêm trọng` (nêu trong `docs/tasks/antigravity-test-log-prompt.md` mục 3) không có trong `l-sev` (`index.html:86`), `sevRank` (`kd2.js:154`), `SC` (`kd2.js:495`), `sevCls` (`kd2.js:155`), `pIss` (`kd2.js:118`) và `c_open_high` (`rt.js:34`).
  - Mong đợi: `urgentAll()` thống nhất nguồn với mọi badge tab; `k-doing` lọc đúng `S.tst = 'Đang làm'`; `AGENT_AS`, `t-stats` và `l-sev` khớp đầy đủ vai trò và giá trị dữ liệu.
- Bằng chứng: Chạy Playwright trên snapshot: bấm KPI `Đang làm` (`k-doing="0"`) ra kết quả `{'tasksVisible': True, 'tstPressed': 'open', 'tRows': 12}`; tab `Nhóm` in hàng `Claude Code` = `'Đã merge PR #147, #148, #149 ngày 14/12'`.
- Gợi ý giải pháp: Thêm nguồn `work` vào `urgentAll()` (hoặc bỏ badge đỏ nếu không tính chặn tiến độ), thêm `data-flt-status="Đang làm"` vào `k-doing`, đồng bộ `AGENT_AS`/`<select>`, bổ sung nút lọc `Đã hủy` và mức `Nghiêm trọng`.
- Trạng thái: Đã sửa PR #223 (17/12, trang đã đăng): urgentAll gộp cả dòng kế hoạch; AGENT_AS và ô chọn phụ trách có Claude Code; KPI Đang làm lọc đúng trạng thái; thêm chip Đã hủy; thêm mức Nghiêm trọng (lọc, xếp hạng, màu, đếm c_open_high).

### AG-080 Dash Knit: Bảng `Chặn tiến độ` giấu lỗi tải dữ liệu dưới thông báo rỗng và `rt.js` văng `ReferenceError: claude is not defined`
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `docs/test-log/dash-snapshot/kd2.js:254-268`, `docs/test-log/dash-snapshot/rt.js:66, 82` (Dash Knit)
- Cách tái hiện: Mở `docs/test-log/dash-snapshot/index.html` qua HTTP cục bộ bằng Playwright, hoặc mô phỏng một file JSON (`tasks`, `agtasks`, `prs`, `issues`) trả HTTP `404`/`500`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `rt.js:66, 82` gọi `claude.use('db')` và `claude.use('mcp')` không kiểm tra `typeof claude === 'undefined'`, làm văng 2 ngoại lệ `ReferenceError: claude is not defined` khi chạy ngoài runtime artifact Claude; `drive_docs` bị kẹt vĩnh viễn ở `"Đang tải…"` trên tab Tài liệu và `feedback` không nhận status lỗi.
    2. `dash.draw('urgent')` (`kd2.js:254-268`) chỉ kiểm tra `need.some((g) => g.status === 'loading')` và bỏ qua `g.status === 'error'`. Khi dữ liệu bị lỗi mạng/HTTP, `urgentAll()` trả mảng rỗng `[]` và bảng hiển thị thông báo xanh rỗng `"Không có việc nào đang chặn tiến độ."` thay vì cảnh báo lỗi tải nguồn như hàm `body()` (`kd2.js:28`).
  - Mong đợi: Chặn an toàn khi thiếu `window.claude` (đặt `status: 'error'`), và bảng `urgent` phải báo `"Không tải được nguồn dữ liệu."` khi có ít nhất 1 nguồn ở trạng thái `error`.
- Bằng chứng: Chạy Playwright trên snapshot HTTP: `page_errors: ['claude is not defined', 'claude is not defined']`, `drive-tbody: "Đang tải…"`.
- Gợi ý giải pháp: Kiểm tra `if (typeof claude === 'undefined')` ở đầu hai IIFE trong `rt.js`, và thêm `if (need.some((g) => g.status === 'error'))` trước `urgentAll()` trong `kd2.js:257`.
- Trạng thái: Đã sửa PR #223 (17/12, trang đã đăng): rt.js kiểm `claude` trước khi gọi, báo lỗi thay vì treo "Đang tải…"; bảng Chặn tiến độ báo "Không tải được nguồn dữ liệu." khi một nguồn lỗi. Ghi chú: lỗi `claude is not defined` chỉ xảy ra khi mở trang ngoài artifact, trong artifact không gặp.

### AG-081 Dash Knit: Nút `Gửi lại Claude` mở cả cho việc của David/người thường và `#week-strip` hiển thị sai trạng thái PR `Nháp`/đã merge
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `docs/test-log/dash-snapshot/kd2.js:279-292, 321-339, 612-621, 646-653`, `docs/test-log/dash-snapshot/index.html:238` (Dash Knit)
- Cách tái hiện: Trên trang Dash Knit snapshot, bấm mở hộp thoại sửa việc `T-b6` hoặc `T-d3` (`assignee = "David"`) và đọc logic `taskPrompt()` + `pState()` trong `kd2.js`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `<button class="btn tedit tresend">Gửi lại Claude</button>` (`index.html:238`) luôn hiển thị và bật cho mọi việc đang sửa (`resendVisible: True, resendDisabled: False` trên việc của `David`), dù ghi chú bên dưới vừa nói `"Dash Knit chưa tự nhắn cho người này"`. Khi bấm nút, `taskPrompt(t)` (`kd2.js:322`) gán `who = 'Claude'` rồi gửi comment đánh thức Claude bảo sửa `data/pm/tasks/<id>` cho một việc của người khác.
    2. `taskPrompt()` (`:327`) yêu cầu luồng nhận việc tự ghi thẳng vào `data/pm/tasks/<id>` bằng `db_write`, không khớp quy định cập nhật qua `/dash-sync` (`docs/agent/pr-va-antigravity.md:18-20`) và `sync_dash.py --overlay`.
    3. Hàm `pState()` của `#week-strip` (`kd2.js:279-292`): `open = prs.find((p) => p.state !== 'Đã merge')` biến cả PR `Nháp` (`Draft`) thành nhãn đỏ `"PR #N chờ duyệt"` (`:286`), trong khi PR đã merge chưa đóng task lại báo `"Có PR #N, làm tiếp"` (`:288`, trái quy tắc `PR đã merge = Hoàn thành` ở `scripts/dash/README.md:24`); regex `prMatch` (`:279`) cho phép khớp cả `"spec P4"` không có dấu ngoặc.
  - Mong đợi: Ẩn hoặc khóa `.tresend` khi `!AI.includes(t.assignee)`; đồng bộ nội dung `taskPrompt` với quy trình `--overlay`; tách PR `Nháp` khỏi `"chờ duyệt"` và cập nhật chuỗi PR đã merge theo quy tắc hiện hành.
- Bằng chứng: Chạy Playwright mở hộp thoại dòng đầu bảng `Việc cần David xử lý` (`T-b6`/`T-d3`): `{'open': True, 'assignee': 'David', 'resendVisible': True, 'resendDisabled': False, 'tnote': 'Việc lưu trong bảng cho David. Dash Knit chưa tự nhắn cho người này, anh báo trực tiếp.'}`.
- Gợi ý giải pháp: Đặt `.tresend { hidden = !AI.includes(row.assignee) }` khi mở/đổi `.ta` trong `openTask` và event `change`; sửa `pState` chỉ gán `"chờ duyệt"` cho `state === 'Đang mở'` và siết `prMatch`.
- Trạng thái: Đã sửa PR #223 (17/12, trang đã đăng): nút Gửi lại Claude chỉ hiện với việc của Claude/Antigravity chưa xong; dải Tuần này tách PR nháp, PR mở mới ghi "chờ duyệt", PR đã merge ghi Xong; prMatch dùng cùng quy tắc ngoặc với sync_dash. Không sửa: nội dung taskPrompt bảo luồng nhận việc ghi `data/pm/tasks/<id>` vẫn giữ, vì overlay đó là nơi trang đọc trạng thái và `/dash-sync` chỉ nâng trạng thái tiến lên nên hai cách không giẫm nhau.

### AG-082 Dash Knit: Bất đồng bộ múi giờ `+00:00` vs `Z` làm 21 dòng `agtasks.json` đổi giả, `when()` bỏ qua chuỗi khoảng ngày/thiếu năm và cộng `+24h` vào `due`
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `scripts/dash/sync_dash.py:79-85, 105-107, 363-365, 463, 476-477`, `docs/test-log/dash-snapshot/kd2.js:44-57, 84, 90-92, 131` (Dash Knit)
- Cách tái hiện: Chạy `python3 scripts/dash/sync_dash.py --offline --prev docs/test-log/dash-snapshot/data --dry-run` và kiểm tra cột ngày giờ của các bảng trên snapshot.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `sync_dash.py:107` lấy `updated` của `agtasks.json` từ `git log -1 --format=%cI` trả hậu tố `Z`, còn bản `dash-snapshot/data/agtasks.json` lưu `+00:00` nên `diff_rows` báo toàn bộ `21` dòng cũ bị `"đổi"` dù dữ liệu không đổi. Ngoài ra, `sync_dash.py:363-365` gắn `issues_at` (giờ commit cuối của cả file `ISSUES.md`) cho tất cả 74 issue để `derive_pm` dùng rồi xóa `updated` trước khi ghi JSON (`:476`), bỏ qua `when` riêng của từng issue.
    2. Trong `kd2.js:44-56`, `when()` trả `null` cho các chuỗi khoảng ngày như `"07–13/12"` hoặc `"19–20/12"`, khiến toàn bộ 7 dòng `Chờ xưởng (B3)` trong `work.json` hiển thị `—` ở cột Cập nhật; khi gặp chuỗi ngày thiếu năm (`dd/mm`), nếu `t - NOW() > 60 * DAY` hàm tự lùi 1 năm (`yNow - 1`) — dễ lùi sai từ đầu năm sau về năm trước vào dịp cuối năm.
    3. `fmtW` (`:57`) chỉ in `dd/mm[ HH:MM]` (mất năm), trong khi 4 bảng (`quota`, `rules`, `milestones`, `branches`) không thống nhất gọi `vn()` / `fmtW()`. Với hạn `due` (`:84`), `due.t + DAY - NOW()` luôn cộng thêm 24 giờ ngay cả khi `due` là ngày kèm giờ cụ thể.
  - Mong đợi: Chuẩn hóa ISO UTC (`Z`) trước khi ghi và so `diff_rows`; lấy ngày giờ từng issue từ `r["when"]`; giữ năm ở `fmtW` khi khác năm hiện tại và chuẩn hóa cách tính `left` cho `due`.
- Bằng chứng: Output `sync_dash.py --offline --dry-run`: `agtasks.json: 23 dòng, thêm 2 (DASH-AUDIT, UI-AUDIT); đổi 21 (BUG-001, BUG-002, SYNC-001, DATA-002, BUG-003, DOC-001, …)`; kiểm snapshot Playwright: `work_when_dash: 7` (trên 13 dòng).
- Gợi ý giải pháp: Dùng `datetime.fromisoformat(...).astimezone(timezone.utc).isoformat()` thống nhất trong `sync_dash.py`; ưu tiên `when` của từng issue trong `derive_pm`; chỉ cộng `+ DAY` trong `pTask` khi `!due.time`.
- Trạng thái: Đã sửa PR #223 (17/12): sync_dash chuẩn hóa giờ về UTC `+00:00` và so diff sau khi chuẩn hóa; issue dùng giờ ghi riêng (`when`, giờ VN) trước giờ commit file. Trang: when() nhận khoảng ngày (lấy ngày đầu), chọn năm gần nhất; fmtW in năm khi khác năm nay; hạn có giờ không cộng thêm 24 giờ.

### AG-083 Dash Knit: Hardcode mốc G0/Tuần 2 lỗi thời (`KD_WEEKS=9` vs `trên 8`), trộn nhãn Anh–Việt và cắt chuỗi dài không dấu `…`
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `docs/test-log/dash-snapshot/index.html:26, 31, 50-58, 95, 99, 141, 143, 154, 210`, `docs/test-log/dash-snapshot/rt.js:78`, `docs/test-log/dash-snapshot/kd2.js:6, 71-76, 150`, `scripts/dash/sync_dash.py:172, 205, 218-219` (Dash Knit)
- Cách tái hiện: Đọc `docs/test-log/dash-snapshot/index.html`, `kd2.js`, `rt.js` và `scripts/dash/sync_dash.py`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. Mốc ở thanh bên (`index.html:31`), dải 7 cổng (`:50-58`), chú thích kế hoạch (`:95, 99`) và `WEEK_DEF` (`kd2.js:71-76`) đều ghi cứng trong HTML/JS; `KD_WEEKS = 9` (`kd2.js:6`) dùng tính vạch "Hôm nay" trên Gantt không khớp nhãn `"Tuần X trên 8"` (`kd2.js:150`).
    2. Nhiều nhãn giao diện trộn tiếng Anh giữa tiếng Việt: `"Source code"` (`index.html:26, 67, 141`), `"Pull request"` (`:154`), `"pytest pass"` (`:143`), `"Settings, Usage"` (`:210`), `"Docs"`/`"Sheets"`/`"Slides"` (`rt.js:78`).
    3. `sync_dash.py` cắt chuỗi `[:900]` (`milestones`, `spec_history` dòng `205, 219`), `[:1500]` (`issues` dòng `172`) và xóa cụm `"Mới ..."` ở `spec_history` (`:218`) mà không chèn dấu `…` báo bị cắt.
  - Mong đợi: Đồng bộ tiêu đề/mốc G0 từ dữ liệu, nhất quán nhãn tiếng Việt (hoặc giữ thuật ngữ cố định có giải thích), căn khớp `KD_WEEKS` và thêm `…` khi cắt ngắn chuỗi.
- Bằng chứng: Chụp đối chiếu trực tiếp tại `docs/test-log/dash-snapshot/index.html:26-210`, `kd2.js:6, 71-76, 150` và `sync_dash.py:172, 205, 218-219`.
- Gợi ý giải pháp: Chuyển mốc G0/Tuần sang `pm.json`; chỉnh `KD_WEEKS = 8` hoặc đọc chiều rộng cột từ DOM; dùng helper cắt chuỗi có thêm `…`.
- Trạng thái: Đã sửa PR #223 (17/12): KD_WEEKS = 8 khớp nhãn "trên 8"; "Source code" đổi thành "Mã nguồn"; sync_dash cắt chuỗi có thêm `…`. Không sửa: thuật ngữ cố định (Pull request, pytest, Settings, Docs/Sheets/Slides) giữ nguyên vì là tên công cụ; mốc tuần đã ghi đè được qua `pm.json` "week" nên không chuyển dải 7 cổng sang dữ liệu.

### AG-084 Dash Knit: Lỗi truy cập bàn phím (6 KPI `<div>`, 9 `<h3>` lồng nút/input, `<th>` rỗng, nút dòng thiếu ngữ cảnh, `l-ty` thiếu `Hiệu năng`)
- Ngày giờ (giờ VN), máy: 17/12/2026 15:50 (UTC+7), devbox (DASH-AUDIT)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `docs/test-log/dash-snapshot/index.html:47, 59-67, 86, 105, 116, 134, 148, 154, 190, 196, 198, 207`, `docs/test-log/dash-snapshot/kd2.js:244-245, 386-389` (Dash Knit)
- Cách tái hiện: Kiểm tra cây DOM của `docs/test-log/dash-snapshot/index.html` và các bảng dữ liệu qua Playwright ở `1366×768` và `1920×1080`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. Cả 6 thẻ KPI bấm được trên Tổng quan (`index.html:60-65`: `<div class="card kpi go" data-go=...>`) không phải `<button>` và không có `role="button"`, `tabindex="0"` hay handler `keydown`, nên không dùng được bằng bàn phím.
    2. Có 9 thẻ `<h3>` chứa trực tiếp `<button>`, `.seg` hoặc `<input class="flt">` (`index.html:67, 105, 116, 134, 148, 154, 190, 196, 207`), trộn phần tử tương tác vào tiêu đề semantic.
    3. Bảng `mine` (`:47`) và `cleanup` (`:198`) có cột cuối `<th></th>` rỗng; các nút thao tác từng dòng (`Duyệt`, `Không`, `Xong`, `Gửi lại`) không ghi mã việc trong `aria-label`.
    4. Bộ lọc Loại issue `l-ty` (`:86`) thiếu `Hiệu năng` (có trong mẫu `antigravity-test-log-prompt.md` mục 3), đồng thời thiếu lưu ý phân biệt `Bug` vs `Lỗi`.
    5. Ghi chú phạm vi: Do `docs/test-log/dash-snapshot/` không kèm `base.css`, `kd.css`, `kd2.css` (`docs/test-log/dash-snapshot/README.md:3`), không kiểm được CSS tràn ngang, chữ `< 11px`, tương phản màu và cuộn bảng trong đợt rà soát này.
  - Mong đợi: Thẻ KPI điều hướng được bằng bàn phím; phần tử điều khiển đặt cạnh `<h3>` trong `div` bọc ngoài; cột và nút có nhãn trợ năng đầy đủ; bộ lọc Loại đủ các giá trị chuẩn.
- Bằng chứng: Kiểm tĩnh HTML qua Playwright & Python trên `index.html`: đếm được `6` thẻ `kpi go` dạng `<div>`, `9` thẻ `<h3>` chứa control tương tác, `2` cột `<th></th>` rỗng; `4` file CSS/JSON thiếu trong snapshot (`404`).
- Gợi ý giải pháp: Thay `<div class="card kpi go">` bằng `<button type="button">` hoặc thêm `role="button" tabindex="0"` + `Enter`/`Space`; tách toolbar khỏi `<h3>`; thêm `sr-only` text vào `<th>` và `aria-label` vào nút dòng; bổ sung `Hiệu năng` vào `l-ty` và chụp thêm 3 file CSS vào snapshot nếu cần rà soát pixel.
- Trạng thái: Đã sửa PR #223 (17/12, trang đã đăng): 6 thẻ KPI có role=button, tabindex, phím Enter/Space; 2 cột thao tác có nhãn ẩn "Thao tác"; nút Duyệt/Không/Xong/Gửi lại có aria-label kèm mã việc; l-ty thêm Hiệu năng. Không sửa: chưa tách control ra khỏi 9 thẻ `<h3>`, vì phải sửa CSS trang không có trong snapshot và dễ vỡ bố cục; trình đọc màn hình vẫn đọc được nút trong tiêu đề.

### AG-085 UI-008: tab "Ghi chữ vào bo cổ" chưa báo trạng thái mất kết nối, nút "Đặt lại" sai logic khóa (`busy && !file`), lệch hàng 3 ô nét ở EN (VI thẳng khi nạp đủ Fira Sans) và cắt placeholder ô "Mảnh"
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox (UI-AUDIT; ảnh hưởng trực tiếp buổi xưởng 19/12; đã kiểm lại trên `main` `ea5e2b7`)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `frontend/src/components/views/ExportView.tsx:216-542`; `frontend/src/app/globals.css:473-474` (`#xuat` tab `Ghi chữ vào bo cổ`, cả `1366×768` và `1920×1080`, VI & EN)
- Cách tái hiện:
  1. Mở `#xuat`, chuyển sang tab `Ghi chữ vào bo cổ` (`Collar text (.DAT)`) khi máy chủ offline hoặc khi chưa chọn file ở cả `1366×768` và `1920×1080`, tiếng Việt và English.
  2. Kiểm tra điều kiện khóa của nút `Đặt lại` (`ExportView.tsx:527`), đo tọa độ `y` hàng 3 ô `.dat-row3` trên trình duyệt trực tiếp (không qua proxy `403` font), kiểm tra placeholder ô `Mảnh` (`ExportView.tsx:438`), và khối hiển thị khi `busy === true` (`ExportView.tsx:513-541`).
  3. Lưu ý phạm vi không bấm trực tiếp được trong sandbox ban đầu: upload `.DAT` trên giao diện trình duyệt bị sandbox chặn `http://127.0.0.1:8000` (`net::ERR_FAILED`), nên khối `.dat-busy` kép và nút `Đặt lại` lúc `busy` đối chiếu trực tiếp qua code `ExportView.tsx:513-541`, còn API `/api/dat/inspect` và `/api/dat/text` kiểm trực tiếp qua HTTP trên `127.0.0.1:8000`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `CollarTextPanel` không kiểm tra `app.online === false`, nên khi mất kết nối backend, màn hình không hiện cảnh báo offline tại chỗ — người dùng vẫn chọn file, điền đủ tham số rồi bấm `Ghi chữ vào .DAT` mới nhận lỗi `ApiError`.
    2. Nút `Đặt lại` đặt `disabled={busy && !file}` (`ExportView.tsx:527`). Vì form chỉ gửi được khi đã chọn file (`!file` là `false` mỗi khi `busy` là `true`), biểu thức `busy && !file` **luôn là `false`**: nút sáng bật cả lúc form trống lẫn lúc đang xử lý 15–20 giây (`busy`), và bấm nhầm sẽ xóa sạch file/tham số/kết quả (cùng `writeReqRef` hủy kết quả đang chờ) mà không hỏi xác nhận.
    3. Hàng 3 cột `.dat-row3` dùng `align-items: start` (`globals.css:474`): khi mở ở **English** (kể cả khi nạp đủ font trực tiếp từ `next start`), hai nhãn đầu gập 2 dòng khiến ô thứ 3 lệch lên `+20 px` (`ys=[783, 783, 763]` ở cả `1366×768` và `1920×1080`; trong ảnh chụp qua proxy offline ở `1366×768`/`1920×1080` là `[386, 386, 366]` và `[839, 839, 819]`). Khi mở **Tiếng Việt** trực tiếp và nạp đủ font `Fira Sans` (`200 OK`), cả 3 ô thẳng hàng (`ys=[744, 744, 744]`); ở lượt chụp gốc qua proxy sandbox chặn asset font (`403`), font thay thế rộng hơn làm `Nét ngang (stroke_x)` gập 2 dòng nên tụt `+20 px` (`y=821` vs `y=800` ở `1920×1080`).
    4. Placeholder ô `Mảnh` (`"Tự chọn (nếu chỉ có 1 mảnh)"`) bị cắt thành `"Tự chọn (nếu chỉ có 1 m"` trong ô rộng `194 px` ở cả `1366×768` và `1920×1080`; ngoài ra khi `busy === true`, giao diện vẽ 2 hộp `.dat-busy` trùng nội dung ở cả cột trái (`:513-521`) và cột phải (`:534-541`).
  - Mong đợi: báo rõ khi mất kết nối backend như `#thu-vien`/`#cai-dat`; khóa `Đặt lại` khi `!file && !result && !err && !text` và khóa luôn lúc `busy`, hỏi xác nhận nếu đã có `result` hoặc thay đổi; căn đáy hàng `.dat-row3` (`align-items: end`) để thẳng hàng ở mọi ngôn ngữ/font; rút gọn placeholder ô `Mảnh` cho vừa khung và chỉ giữ 1 khối trạng thái đang xử lý.
- Bằng chứng: Ảnh `docs/test-log/img/ui-audit-collar-text-1366-vi.png`, `docs/test-log/img/ui-audit-collar-text-1920-vi.png`; đo Playwright trực tiếp trên `127.0.0.1:3000` + `127.0.0.1:8000` (`EN ys=[783, 783, 763]`, `VI ys=[744, 744, 744]`, `pieceWidth=194`); đọc trực tiếp `ExportView.tsx:438,513-541` và `globals.css:474`.
- Gợi ý giải pháp: Sửa `ExportView.tsx:527` thành `disabled={busy || (!file && !result && !text && !err)}` (kèm xác nhận khi có `result`), thêm banner cảnh báo khi `app.online === false`, đổi `align-items: end` cho `.dat-row3`, rút ngắn placeholder `"Tự chọn (1 mảnh)"`, và giữ một khối `.dat-busy`.
- Trạng thái: Đã sửa PR #222 (17/12): báo mất kết nối và khóa nút Ghi khi `app.online === false`; `Đặt lại` khóa khi `busy` hoặc form trống, hỏi xác nhận khi đã có kết quả; `.dat-row3` `align-items:end`; placeholder ô Mảnh còn "Tự chọn" (câu đủ ở `title`); bỏ khối `.dat-busy` cột trái. Chưa đo lại trên trình duyệt.

### AG-086 Chọn phương án hoặc bấm "Hủy" ở Tạo mẫu mới làm mất dữ liệu đang mở mà không hỏi xác nhận; Studio chưa khóa nút Hoàn tác/Làm lại khi lịch sử rỗng
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox (UI-AUDIT; liên quan an toàn dữ liệu trước buổi xưởng 19/12; đã kiểm lại trên `main` `ea5e2b7`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/views/VariantsView.tsx:54-69` (`choose`); `frontend/src/components/views/WizardView.tsx:214` (`cancel`); `frontend/src/components/views/StudioView.tsx:104,504-505` (nút Undo/Redo)
- Cách tái hiện: Mở hoặc chỉnh sửa một mẫu trong Studio sao cho `app.dirty === true`, sau đó qua `#tao-moi` tạo mẫu mới rồi bấm `"Chọn và mở Studio"` ở `#phuong-an`; hoặc đang nhập liệu ở `#tao-moi/2–3` rồi bấm `"Hủy"`; hoặc mở `#studio` lúc chưa sửa ô nào và nhìn trạng thái nút Hoàn tác/Làm lại.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `VariantsView.tsx:62` gọi `app.setDoc(doc)` đè thẳng mẫu Studio đang sửa dù `app.dirty === true`, làm mất toàn bộ chỉnh sửa chưa lưu mà không hỏi `window.confirm` (trong khi `LibraryView.tsx:61` có kiểm tra `if (app.dirty && !vary && !window.confirm(...)) return`).
    2. `WizardView.tsx:214` (`cancel`) xóa thẳng toàn bộ `wz` về `freshWz()` không hỏi lại dù người dùng đã tải ảnh/nhập mô tả/đặt tên mẫu.
    3. `StudioView.tsx:504-505` không đặt `disabled` cho nút `"Hoàn tác"` / `"Làm lại"` khi ngăn xếp lịch sử (`hist` / `redoS` ở `:104`) đang rỗng, dễ gây hiểu nhầm bấm không ăn.
  - Mong đợi: hỏi xác nhận trước khi ghi đè mẫu `app.dirty` ở `VariantsView`, hỏi xác nhận nếu wizard đã có dữ liệu khi bấm `Hủy`, và khóa (`disabled`) nút Hoàn tác/Làm lại khi không có thao tác để hoàn tác/làm lại.
- Bằng chứng: Đọc trực tiếp `VariantsView.tsx:54-69` so với `LibraryView.tsx:61`; `WizardView.tsx:214`; `StudioView.tsx:104,504-505`.
- Gợi ý giải pháp: Thêm kiểm tra `app.dirty` + `window.confirm` vào `VariantsView.tsx:55`; thêm `window.confirm` vào `WizardView.tsx:214` khi `wz.src` khác null; thêm `disabled` theo độ dài `hist`/`redoS` (chuyển sang state hoặc đếm từ ref đồng bộ render) ở `StudioView.tsx:504-505`.
- Trạng thái: Đã sửa PR #222 (17/12): `VariantsView` hỏi trước khi bỏ mẫu `app.dirty`; `Hủy` ở Tạo mẫu mới hỏi khi đã có dữ liệu; nút Hoàn tác/Làm lại khóa theo độ dài lịch sử.

### AG-087 `#studio`: thanh mất kết nối `.offline` (khi `app.online=false`; gặp lúc chụp gốc do sandbox chặn `127.0.0.1:8000`) đẩy khung CAD tràn xuống đáy (bản online không bị); `.codeinfo` cắt chữ ở cả hai chế độ và cả `1366×768` lẫn `1920×1080`
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox (UI-AUDIT; đã tách & đo lại online vs offline trên `main` `ea5e2b7`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/KnitApp.tsx:90-97`; `frontend/src/app/globals.css:223-224,250,393,452`; `frontend/src/components/views/StudioView.tsx:510`
- Cách tái hiện:
  1. Đo `#studio` (`Chuyên sâu`, bật popover `?`) ở `1366×768` và `1920×1080` trong **hai trạng thái riêng**: (a) nối trực tiếp tới backend `127.0.0.1:8000` (`app.online === true`), và (b) khi backend ngắt kết nối (`app.online === false`, cũng là trạng thái xảy ra trong lượt chụp gốc vì sandbox chặn `127.0.0.1:8000`).
  2. Đo bounding box của `.offline`, `.studio-view`, `.cad`, `.cad-status`, `.keys-pop` và `scrollHeight` / `clientHeight` của `.codeinfo` ở cả hai chế độ.
- Thực tế / Mong đợi:
  - Thực tế:
    1. **Tách riêng trường hợp chỉ do sandbox vs lỗi thật:** Trong lượt chụp ảnh gốc, thanh `.offline` chỉ xuất hiện do trình duyệt sandbox bị chặn gọi `http://127.0.0.1:8000`. Khi đo lại trực tiếp với backend online trên `127.0.0.1:8000` (`app.online === true`), `.offline` không xuất hiện và khung CAD vừa khít viewport (`1366×768`: `.studio-view`/`.cad` `0..768`, `.cad-status` `737..768`, `.keys-pop` `448..729`; `1920×1080`: `.studio-view`/`.cad` `0..1080`, `.cad-status` `1049..1080`, `.keys-pop` `760..1041`).
    2. **Lỗi CSS thật khi mất kết nối (`app.online === false`):** Dù ban đầu lộ ra vì sandbox chặn `127.0.0.1:8000`, đây vẫn là lỗi CSS thật mỗi khi backend ngừng chạy hoặc mất mạng thật (`app.online === false`). `KnitApp.tsx:90-97` đặt `<main>` `display: flex; flex-direction: column` chứa `.offline` (`56 px`) phía trên `.studio-view`, nhưng `globals.css:223` lại đặt `.studio-view { height: 100% }` thay vì `flex: 1; min-height: 0`. Khi hiện `.offline`, toàn bộ `.cad` bị đẩy xuống `+56 px`: ở `1366×768`, `.cad` nằm `56..824` (che khuất `.cad-status` ở `793..824` và đẩy `.keys-pop` tới `504..785` cắt đáy dưới `768 px`); ở `1920×1080`, `.cad` nằm `56..1097` (đẩy `.cad-status` tới `1066..1097` ra khỏi `1080 px`; ở lượt chụp proxy trước đó `.cad` lên tới `56..1121`).
    3. **Lỗi độc lập với online/offline — `.codeinfo` cắt chữ:** Hộp mô tả mã mũi `.codeinfo` (`max-height: 104px; overflow: auto`, `globals.css:393`) tràn và cắt dòng giải thích ở **cả hai chế độ online và offline**, trên cả hai cỡ màn (`1366×768`: `scrollHeight=154 > clientHeight=104`; `1920×1080`: `scrollHeight=120 > clientHeight=104`).
  - Mong đợi: `.studio-view` co giãn đúng phần chiều cao còn lại của `<main>` (`flex: 1; min-height: 0`) để `.cad-status` và `.keys-pop` luôn nằm trọn trong viewport kể cả khi mất kết nối backend (`app.online === false`); `.codeinfo` không bị cắt chữ ở `1366×768` và `1920×1080`.
- Bằng chứng: Đo Playwright trên `main` (`ea5e2b7`): `ONLINE 1366×768` (`offline=None`, `cad=0..768`, `cadStatus=737..768`, `keysPop=448..729`, `codeinfo=154>104`), `ONLINE 1920×1080` (`offline=None`, `cad=0..1080`, `cadStatus=1049..1080`, `keysPop=760..1041`, `codeinfo=120>104`); `OFFLINE 1366×768` (`offline=0..56`, `cad=56..824`, `cadStatus=793..824`, `keysPop=504..785`, `codeinfo=154>104`), `OFFLINE 1920×1080` (`offline=0..56`, `cad=56..1097`, `cadStatus=1066..1097`, `codeinfo=120>104`). Ảnh trạng thái `app.online === false` khi sandbox chặn `127.0.0.1:8000`: `docs/test-log/img/ui-audit-studio-expert-1366-en.png`, `docs/test-log/img/ui-audit-studio-shortcuts-1366-en.png`, `docs/test-log/img/ui-audit-studio-expert-1920-en.png`.
- Gợi ý giải pháp: Thay `height: 100%` ở `.studio-view` thành `flex: 1; min-height: 0` (`globals.css:223`), giữ `.keys-pop` nằm gọn trong `.scroller`/viewport (`max-height: calc(100% - 16px); overflow: auto`), và nới `max-height` hoặc thu gọn padding của `.codeinfo` khi đủ chỗ.
- Trạng thái: Đã sửa PR #222 (17/12): `.studio-view{flex:1;min-height:0}`, `.keys-pop` `max-height:calc(100% - 16px);overflow:auto`; `.codeinfo` hiện câu ngắn, câu đủ ở `title` (giữ `max-height:104px` để thanh màu không cao thêm). Chưa đo lại trên trình duyệt.

### AG-088 Chế độ English còn sót 20 chỗ lỗi API hiện nguyên `e.message` (+ 2 chỗ `t(e.message)`), lỗi/cảnh báo `/api/dat/*`, gợi ý `#tao-moi/2`, slug file xuất, dấu phẩy thập phân và cắt phụ đề sidebar
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox (UI-AUDIT; ảnh hưởng buổi xưởng nếu thử bằng tiếng Anh; đã kiểm lại trên `main` `ea5e2b7`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/views/SettingsView.tsx:48,53,58,112,117,163,170,207,215`; `frontend/src/components/CommandsPanel.tsx:65,78`; `frontend/src/components/views/ExportView.tsx:15,125,161-165,188-189,276,337,510,584`; `frontend/src/components/views/LibraryView.tsx:54,83,99`; `frontend/src/components/views/StudioView.tsx:199,455`; `frontend/src/components/views/WizardView.tsx:128,178,312-313,331,334`; `frontend/src/components/views/ProcessingView.tsx:41`; `frontend/src/components/views/SegmentPanel.tsx:30,45`; `frontend/src/lib/i18n/en.ts`; `frontend/src/components/KnitApp.tsx:55-56,67`
- Cách tái hiện: Bật `English`, kiểm tra `#tao-moi/2` (Biến tấu / Mô tả AI), `#xuat` (cả Tab 1 lẫn Tab 2), phụ đề menu trái, quét mọi lời gọi `t(...)` và xử lý `e.message` trong `frontend/src/components/`, và gọi HTTP thật tới `/api/dat/inspect`, `/api/dat/text`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. **20 chỗ bắt lỗi API lấy thẳng `e.message`** chưa qua `errorText(e, t, ...)` (`SettingsView.tsx:48,53,58,112,117,163,170,207,215` [9]; `LibraryView.tsx:54,83,99` [3]; `CommandsPanel.tsx:65,78` [2]; `StudioView.tsx:199,455` [2]; `WizardView.tsx:128,178` [2]; `ExportView.tsx:125` [1]; `ProcessingView.tsx:41` [1]), cộng **2 chỗ** dùng `t(e.message)` ở `SegmentPanel.tsx:30,45` chưa qua `errorText(...)` (tổng **22 chỗ**), nên lỗi `ApiError` tiếng Việt từ backend có thể hiện nguyên tiếng Việt khi bật EN.
    2. Tab 2 `Ghi chữ vào bo cổ` (`ExportView.tsx:276,337,584`) có gọi `errorText`, nhưng các thông báo `detail` tiếng Việt từ `/api/dat/*` (`"File rỗng"`, `"Cần nhập chữ"`, `"Chữ tối đa 40 ký tự"`, `"Ký tự chưa hỗ trợ..."`, `"Không có vùng trơn nào đủ chỗ..."`) và `rep.warnings[]` đều chưa có bản dịch trong `en.ts`. Lưu ý thêm: `docs/tasks/ui/UI-008.md:14` hiện yêu cầu hiển thị `report.warnings[]` `"đúng như API trả về, không thêm bớt"`, nên muốn dịch sang English cần thống nhất bổ sung vào hợp đồng hoặc ánh xạ chuỗi cố định.
    3. `#tao-moi/2` chế độ Mô tả & Biến tấu (`WizardView.tsx:312-313,331,334`): placeholder pha Việt (`"Example: đổi màu Noel"`, `"Example: bo cổ polo 12G, sọc ngang xanh navy viền vàng"`); 5 nút gợi ý Biến tấu (`:313`) và 5 nút gợi ý Mô tả AI (`:334`) render `{s}` trực tiếp không bọc `t(s)`, đồng thời 7/10 chuỗi (`"đổi màu Noel"`, `"nền đỏ đô, chữ vàng"` và cả 5 gợi ý Mô tả AI) chưa có khóa riêng trong `en.ts` (`en.ts:136` chỉ dịch cả câu `"Chọn mẫu của xưởng, gõ “đổi màu Noel”."`, riêng `"tông biển"`, `"đen trắng"`, `"pastel nhạt"` có trong `en.ts` nhưng `:313` không gọi `t()`).
    4. `#xuat` Tab 1 ở EN hiển thị tên file xuất mang slug tiếng Việt (`-phieu-thong-so.pdf`, `-luoi.json` ở `ExportView.tsx:161-165`) và dấu thập phân kiểu phẩy qua `vn(...)` (`~2,80 needles/cm`, `0,70` ở `ExportView.tsx:188-189`). Ngoài ra ở sidebar trái cả `1366×768` lẫn `1920×1080` (`KnitApp.tsx:55-56,67`), 2 phụ đề EN bị cắt `…`: `"Needles, rows, increase/d..."` và `"Check and download pac..."`.
    *(Ghi chú loại trừ khi đối chiếu lại trên `main`: `SettingsView.tsx:78` `t(" (từ biến môi trường)")` đã khớp `en.ts:39` nhờ `translate()` ở `i18n/index.tsx:16-17` trim khoảng trắng; 4 chuỗi `/api/ai/providers` `"Google Gemini"`, `"Claude (Anthropic)"`, `"API key (Google AI Studio)"`, `"API key (console.anthropic.com)"` vốn đã là tiếng Anh.)*
  - Mong đợi: bổ sung đủ bản dịch vào `en.ts` (kể cả chuỗi gợi ý, bộ lỗi/cảnh báo `/api/dat/*` sau khi chốt với `UI-008.md`), thống nhất dùng `errorText(e, t, ...)` ở 22 chỗ còn lại, tách thông tin tên file/dấu thập phân theo ngôn ngữ và rút gọn phụ đề sidebar EN vừa chiều rộng `150 px`.
- Bằng chứng: Ảnh `docs/test-log/img/ui-audit-wizard-describe-en.png`, `docs/test-log/img/ui-audit-export-tab1-en.png`; kết quả `rg` trên `frontend/src/components/` (`20` chỗ `e.message` + `2` chỗ `t(e.message)`), kiểm tra `frontend/src/lib/i18n/en.ts`, và HTTP test `/api/dat/*` (`empty_file -> detail='File rỗng'`, `too_long -> detail='Chữ tối đa 40 ký tự'`, `write_text('KNIT') -> warnings=['Bản vẽ không có Option Line...']`).
- Gợi ý giải pháp: Chuyển 22 dòng dùng `e.message` sang `errorText(e, t, ...)`, bổ sung các khóa thiếu vào `en.ts`, dịch hoặc tách phần hiển thị gợi ý `#tao-moi/2` (ghi rõ ô nhập vẫn nhận tiếng Việt nếu AI chỉ đọc tiếng Việt), chỉnh định dạng số ở `ExportView.tsx:188-189` theo `lang`, và viết gọn phụ đề EN sidebar.
- Trạng thái: Đã sửa PR #222 (17/12): 22 chỗ chuyển sang `errorText`; lỗi và cảnh báo `/api/dat/*` dịch theo mẫu, giữ số (`frontend/src/lib/i18n/dat.ts`, test `ag_088_dat_messages`; hợp đồng `UI-008.md` ghi thêm); dấu thập phân theo ngôn ngữ ở phiếu thông số; nút gợi ý Biến tấu / Mô tả AI giữ chữ tiếng Việt (AI chỉ đọc tiếng Việt) và có bản English ở `title`; phụ đề sidebar EN rút gọn. Không sửa tên file xuất (`-phieu-thong-so.pdf`, `-luoi.json`): đó là tên file thật trong gói máy chủ tạo, đổi theo ngôn ngữ thì danh sách lệch file tải về. Ghi chú loại trừ `" (từ biến môi trường)"` đúng: `t()` cắt khoảng trắng nên đã có bản dịch.

### AG-089 `ExportView` gán pill vàng cho `"Cần xác minh"`, dòng `.dat` mờ gây hiểu nhầm cạnh tab Ghi chữ bo cổ; `ShapingView` dùng `--danger` (2.50:1 dark) và thiếu trạng thái offline; `SettingsView` thiếu `aria-busy`
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox (UI-AUDIT; ảnh hưởng độ rõ khi xuất file buổi xưởng 19/12; đã kiểm lại trên `main` `ea5e2b7`)
- Loại: Đề xuất sửa
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/views/ExportView.tsx:136,165`; `frontend/src/components/views/ShapingView.tsx:117-120,234`; `frontend/src/components/views/SettingsView.tsx:224`
- Cách tái hiện: Mở `#xuat` Tab 1 với máy `Hengqiang HQ-PDS` trong chế độ EN/VI; mở `#tinh-dang` khi mất kết nối máy chủ hoặc khi có lỗi API ở dark mode; kiểm tra `#cai-dat` lúc đang tải.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `ExportView.tsx:136` đặt `className={"pill " + (c.l === "info" ? "warn" : c.l)}`, ép mức `"info"` (`"Cần xác minh"` / `"Needs verification"`) dùng tam giác vàng `▲` giống mức `"warn"` (`"Xem lại"`) thay vì class `"info"` (`◆` xám đá theo `UI-006`).
    2. `ExportView.tsx:165` hiện dòng `.dat` xám mờ `"mở trong KnitPaint → ra .000 · chờ bảng mã xưởng"` ngay cạnh tab `"Ghi chữ vào bo cổ"` (`UI-008`), dễ khiến người thao tác buổi xưởng hiểu nhầm app chưa có chức năng ghi `.DAT`.
    3. `ShapingView.tsx:234` hiển thị thông báo lỗi với `style={{ color: "var(--danger, #b3261e)" }}` dù `globals.css` không định nghĩa `--danger` (chỉ có `--err`). Trên nền tối dark mode (`--surface: #152033`), `#b3261e` chỉ đạt tương phản **2.50:1** (`< 4.5:1` WCAG AA). Đồng thời khi `online === false`, `#tinh-dang` chỉ hiện các ô nhập trống trơn và nút bị khóa mà không có thông báo offline như `#thu-vien`/`#cai-dat`.
    4. `SettingsView.tsx:224` dòng `"Đang tải…"` thiếu `role="status"` và `aria-busy="true"`.
  - Mong đợi: dùng `.pill.info` cho `"Cần xác minh"`; diễn đạt rõ ở dòng `.dat` là gói Studio chưa xuất `.DAT` thân áo còn ghi chữ bo cổ dùng tab `"Ghi chữ vào bo cổ"`; dùng `.block.err` + hiển thị thông báo offline ở `ShapingView`; thêm `role="status"` và `aria-busy="true"` ở `SettingsView:224`.
- Bằng chứng: Ảnh `docs/test-log/img/ui-audit-export-tab1-en.png`, `docs/test-log/img/ui-audit-shaping-offline-1366-en.png`; đọc `ExportView.tsx:136,165`, `ShapingView.tsx:234`, `SettingsView.tsx:224` và tính tỉ lệ tương phản `#b3261e` trên `#152033` = `2.50:1`.
- Gợi ý giải pháp: Sửa `c.l === "info" ? "warn" : c.l` thành `c.l`, cập nhật câu mô tả ở `ExportView.tsx:165`, thay `<div role="alert" className="block err">` và thêm hộp `.offline`/`.block.warn` ở `ShapingView`, và bổ sung `role="status" aria-busy="true"` ở `SettingsView:224`.
- Trạng thái: Đã sửa PR #222 (17/12): `"Cần xác minh"` dùng `.pill.info`; dòng `.dat` ghi rõ gói chưa có `.DAT` thân áo, ghi chữ bo cổ ở tab bên; `ShapingView` dùng `--err` và `.block.err`, thêm báo mất kết nối; `SettingsView` dòng đang tải có `role="status" aria-busy="true"`.

### AG-090 UI-008: tab "Ghi chữ vào bo cổ" lộ tên biến kỹ thuật (`ink`, `stroke_x/y`, `spacing`, `text_box`, `region`, `LZSS`) và thiếu đếm ký tự `N/40`
- Ngày giờ (giờ VN), máy: 17/12/2026 16:00 (UTC+7), devbox (UI-AUDIT; cải thiện trải nghiệm thao tác buổi xưởng 19/12; đã kiểm lại trên `main` `ea5e2b7`)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/ExportView.tsx:389,400,412-415,446,468-478,598-603`
- Cách tái hiện: Mở `#xuat` tab `Ghi chữ vào bo cổ`, rà toàn bộ nhãn ô nhập, chip thông tin file `.DAT` và bảng `Báo cáo so ô`.
- Thực tế / Mong đợi:
  - Thực tế: giao diện cho thợ/vận hành xưởng vẫn để lộ nhiều từ khóa lập trình/API trong ngoặc đơn và tên kỹ thuật: `"Có nén LZSS"`, `"Có Option Line"`, `"Mã mũi chữ (ink)"`, `"Nét ngang (stroke_x)"`, `"Nét dọc (stroke_y)"`, `"Giãn chữ (spacing)"`, `"Vùng chữ (text_box)"`, `"Vùng ghi (region)"`, `"Giữ nguyên kích thước, header, palette, wrapper"`. Ngoài ra ô `"Nội dung chữ"` chỉ ghi chú `"Tối đa 40 ký tự..."` mà chưa có bộ đếm `N/40` theo từng ký tự gõ.
  - Mong đợi: dùng ngôn ngữ xưởng dệt dễ hiểu cho người không chuyên lập trình (nếu cần tên kỹ thuật có thể đưa vào tooltip `title`), và thêm bộ đếm `N/40` ở ô nhập chữ để tránh gửi nhầm rồi chờ 15–20 giây mới báo lỗi quá độ dài.
- Bằng chứng: Ảnh `docs/test-log/img/ui-audit-collar-text-1366-vi.png`; đọc trực tiếp `ExportView.tsx:389,400,412-415,446,468-478,598-603`.
- Gợi ý giải pháp: Việt hóa tự nhiên các nhãn người dùng (ví dụ `"Có nén file"`, `"Có cột chức năng Option Line"`, `"Độ rộng nét"`, `"Độ cao nét"`, `"Khoảng cách chữ"`, `"Vị trí đặt chữ"`, `"Vùng đã xử lý"`), và hiển thị `Array.from(text.trim().normalize("NFC")).length + "/40"` ngay dưới ô `Nội dung chữ`.
- Trạng thái: Đã sửa PR #222 (17/12): nhãn đổi thành "File có nén", "Có cột Option Line", "Mã mũi chữ", "Độ rộng nét (kim)", "Độ cao nét (hàng)", "Khoảng cách chữ (kim)", "Vùng chữ", "Vùng đã xử lý", "Giữ nguyên kích thước, phần đầu file và bảng màu"; thêm bộ đếm `N/40` (đỏ khi quá) nối `aria-describedby`.

### AG-091 UI-014: Chặn nhảy cóc địa chỉ `#tao-moi/3,4` chỉ ghìm render mà không đổi URL hash nên gõ sửa tên hoặc chọn nguồn bị tự nhảy bước
- Ngày giờ (giờ VN), máy: 20/12/2026 21:05 (UTC+7), devbox (`TEST-003`)
- Loại: Bug
- Mức độ: Cao
- Vị trí: `frontend/src/components/views/WizardView.tsx:104-107`
- Cách tái hiện:
  1. Ở `#tao-moi/2`, xóa trắng ô `Tên mẫu` (`#pname`) để `kitError(...)` báo lỗi, rồi gõ thẳng địa chỉ `#tao-moi/3` hoặc `#tao-moi/4`. Màn hình hiển thị bước 2, sau đó gõ lại tên hợp lệ vào `#pname`.
  2. Hoặc khi chưa chọn nguồn (`!wz.src`), gõ thẳng địa chỉ `#tao-moi/4`. Màn hình hiển thị bước 3, sau đó bấm chọn một thẻ nguồn hoa văn (không bấm `Tiếp tục`).
- Thực tế / Mong đợi:
  - Thực tế: `WizardView.tsx:105-107` chỉ gán lại biến cục bộ `step` khi render mà không gọi `go("tao-moi/" + step, true)`. URL hash vẫn giữ `#tao-moi/4`. Ngay khi điều kiện lỗi biến mất (gõ ký tự đầu vào `#pname` ở bước 2 → `teleport_after_fix_name: {"hash": "tao-moi/4", "step": "3\nNguồn hoa văn"}`, hoặc bấm thẻ nguồn ở bước 3 → nhảy thẳng sang `4 Nạp hoa văn` mà không bấm `Tiếp tục`), giao diện tự nhảy bước đột ngột làm mất form đang thao tác.
  - Mong đợi (phiếu `TEST-003` mục 3): bị đưa về đúng bước còn thiếu (cả URL hash lẫn `wz.step`), sửa xong dữ liệu hoặc chọn nguồn xong vẫn đứng ở bước đó cho tới khi bấm `Tiếp tục`.
- Bằng chứng: Playwright trên `9b323f9` / đối chiếu code `4ba6cde`: `jump4_on_s2err` giữ `hash="tao-moi/4"` (`step 2`), gõ `"Áo len test"` vào `#pname` nhảy thẳng `step="3\nNguồn hoa văn"`; `jump4_no_src` giữ `hash="tao-moi/4"` (`step 3`), bấm thẻ ảnh nhảy thẳng `step="4\nNạp hoa văn"`. Ảnh: `docs/test-log/img/test-003-ag091-ag092-jump-and-sidebar.png`.
- Gợi ý giải pháp: Thêm `useEffect` trong `WizardView.tsx` sau dòng 107 để đồng bộ `go("tao-moi/" + step, true)` khi `Number(stepParam) !== step` và cập nhật `wz.step` khi `wz.step !== step`.
- Trạng thái: Đã sửa PR #236 (20/12), kiểm lại đạt TEST-004 (21/12)

### AG-092 UI-014: Dòng phụ Tạo mẫu mới trên thanh trái giữ `"4 bước, AI gợi ý"` ở bước 1–3 trước khi chọn nguồn và hiển thị sai số bước khi nhảy URL hoặc bấm Back/Forward trình duyệt
- Ngày giờ (giờ VN), máy: 20/12/2026 21:05 (UTC+7), devbox (`TEST-003`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/KnitApp.tsx:53`, `frontend/src/components/views/WizardView.tsx:104-107`
- Cách tái hiện:
  1. Đi lần lượt `#tao-moi/1` → `#tao-moi/2` → `#tao-moi/3` (chưa chọn nguồn) và quan sát dòng phụ dưới mục `Tạo mẫu mới` ở thanh trái.
  2. Từ `#tao-moi/1`, gõ thẳng `#tao-moi/4`, rồi bấm chọn thẻ nguồn ảnh.
  3. Từ `#tao-moi/4`, bấm bước 2 trên thanh bước, rồi bấm nút Back của trình duyệt để quay lại `#tao-moi/4`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `KnitApp.tsx:53` chỉ hiện `"Đang ở bước {n}/4"` khi `app.wz.src` khác null nên ở bước 1–3 trước khi chọn nguồn vẫn hiện `"4 bước, AI gợi ý"`.
    2. Sau khi nhảy `#tao-moi/4` (lúc `wz.step = 1`) rồi bấm chọn nguồn, màn hình nhảy lên bước 4 nhưng thanh trái hiện **`"Đang ở bước 1/4"`**.
    3. Sau khi bấm Back trình duyệt từ `#tao-moi/2` về `#tao-moi/4`, màn hình ở bước 4 nhưng thanh trái kẹt ở **`"Đang ở bước 2/4"`** vì `wz.step` không cập nhật theo URL hash.
  - Mong đợi (phiếu `TEST-003` mục 4): thanh trái hiển thị đúng `"Đang ở bước n/4"` theo bước đang đứng ở cả bước 1–4, khi quay lại thanh bước, nhảy URL và bấm Back/Forward trình duyệt.
- Bằng chứng: Playwright đo `a[href="#tao-moi"] small`: `step1_sub_at_1="4 bước, AI gợi ý"`, `step2_sub_before_src="4 bước, AI gợi ý"`, `sub_step3_after_pick_src="Đang ở bước 1/4"`, `ag91_state={"hash":"tao-moi/4","step":"4\nNạp hoa văn","sidebar_sub":"Đang ở bước 1/4"}`, `browser_back_to_s4={"hash":"tao-moi/4","step":"4\nNạp hoa văn","sub":"Đang ở bước 2/4"}`. Ảnh: `docs/test-log/img/test-003-ag091-ag092-jump-and-sidebar.png`, `docs/test-log/img/test-003-step2-1366-vi.png`.
- Gợi ý giải pháp: Sửa `KnitApp.tsx:53` hiển thị `"Đang ở bước {n}/4"` khi `route === "tao-moi" || app.wz.src || app.wz.step > 1`, và đồng bộ `wz.step` với `step` trong `useEffect` của `WizardView.tsx`.
- Trạng thái: Đã sửa PR #236 (20/12), kiểm lại đạt TEST-004 (21/12)

### AG-093 UI-014: Chế độ English còn sót placeholder tiếng Việt ở bước 4 (dù `en.ts` đã có khóa) và dấu thập phân phẩy `vn()` ở bước 1, 2, 4
- Ngày giờ (giờ VN), máy: 20/12/2026 21:05 (UTC+7), devbox (`TEST-003`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/WizardView.tsx:166,357,376,455,502,508,526,527,535,536` (ghi chú câu chữ liên quan: `WizardView.tsx:295`, `frontend/src/components/help.ts:15`)
- Cách tái hiện: Chuyển ngôn ngữ sang `English`, mở `#tao-moi/1`, `#tao-moi/2`, `#tao-moi/4` (kho mẫu & mô tả AI) và thử nạp ảnh >15 MB.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `WizardView.tsx:357` và `:376` truyền thẳng chuỗi tiếng Việt vào tham số `{ s: ... }` của `t("Ví dụ: {s}", ...)`, hiển thị `"Example: đổi màu Noel"` và `"Example: sọc ngang xanh navy viền vàng"`, dù `frontend/src/lib/i18n/en.ts:1062` và `:1197` đã có sẵn bản dịch tiếng Anh. *(Riêng các nút chip gợi ý giữ chữ tiếng Việt kèm `title={t(s)}` theo thiết kế `AG-088` PR #222.)*
    2. Các số thập phân ở bước 1, 2, 4 dùng thẳng `vn(...)` thay vì theo ngôn ngữ (khác với `ExportView.tsx:76`): hiện `pitch ~3,63 mm`, `pitch ~2,12 mm`, `+0,5/size`, `17,5`, `2,80 needles/cm`, `0,70`, `16,0 MB`.
    3. Ghi chú để Claude/David rà câu chữ: `WizardView.tsx:295` và `help.ts:15` vẫn ghi `"tiếng Việt"`, trong khi `WizardView.tsx:378` đã ghi nhận chấp nhận `"có dấu hay không dấu, sai chính tả hay tiếng Anh đều được"`.
  - Mong đợi: dùng `t(...)` cho placeholder bước 4 và định dạng dấu thập phân `.` khi `lang === "en"` (như `ExportView.tsx:76`).
- Bằng chứng: Playwright đo English: `s4_lib_placeholder="Example: đổi màu Noel"`, `s4_ai_placeholder="Example: sọc ngang xanh navy viền vàng"`; ảnh `docs/test-log/img/test-003-step1-1366-en.png`, `docs/test-log/img/test-003-step4-ai-1366-en.png`.
- Gợi ý giải pháp: Bọc `t("đổi màu Noel")` (`:357`) và `t("sọc ngang xanh navy viền vàng")` (`:376`), thêm `const num = (n: number | string) => (lang === "en" ? String(n) : vn(n));` và thay 8 chỗ gọi `vn(...)` trong `WizardView.tsx`.
- Trạng thái: Đã sửa PR #236 (20/12), kiểm lại đạt TEST-004 (21/12)

### AG-094 UI-014: Bấm chip gợi ý ở bước 4 Mô tả AI không xóa `blockPick` đã chọn trước đó
- Ngày giờ (giờ VN), máy: 20/12/2026 21:05 (UTC+7), devbox (`TEST-003`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/WizardView.tsx:379` (so với `:377`)
- Cách tái hiện: Chọn một khối họa tiết trong `Kho họa tiết` (khi kho có dữ liệu, đặt `wz.blockPick`), sau đó bấm một chip gợi ý mô tả ở bước 4 (ví dụ `"caro nâu đất"`).
- Thực tế / Mong đợi:
  - Thực tế: Handler `onChange` của ô `#aiPrompt` (`WizardView.tsx:377`) đặt lại `blockPick: undefined`, nhưng handler `onClick` của các chip gợi ý (`:379`) chỉ đặt `{ ...w, aiPrompt: s, aiImg: null, aiImgLabel: "", err: {} }` nên giữ nguyên `blockPick` cũ.
  - Mong đợi: bấm chip gợi ý xóa `blockPick` giống khi người dùng gõ thay đổi ô mô tả.
- Bằng chứng: Đọc trực tiếp `frontend/src/components/views/WizardView.tsx:377` vs `:379` (trên kho tạm trống của `TEST-003` chưa có khối họa tiết để bấm trực tiếp trên trình duyệt).
- Gợi ý giải pháp: Thêm `blockPick: undefined` vào object cập nhật `setWz` ở `WizardView.tsx:379`.
- Trạng thái: Đã sửa PR #236 (20/12), kiểm lại đạt TEST-004 (21/12)

### AG-095 UI-014: Ở English `1366×768`, hàng checkbox `"Use"` lệch `+18 px` trên 3 thẻ `12G` ở bước 2 và thanh nút chân bước 1 tràn `24 px` dưới nếp gấp `768 px`
- Ngày giờ (giờ VN), máy: 20/12/2026 21:05 (UTC+7), devbox (`TEST-003`)
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `frontend/src/app/globals.css` (`.kitc`, `.kitpick`, `.wz-foot`), `frontend/src/components/views/WizardView.tsx:440-487`
- Cách tái hiện: Chuyển sang `English` ở cửa sổ `1366×768`, xem `#tao-moi/1` (chân trang) và `#tao-moi/2` (6 thẻ bộ mảnh).
- Thực tế / Mong đợi:
  - Thực tế:
    1. Ở bước 2 English, nhãn `"12G (differs from body)"` trên `Cuff rib`, `Collar rib`, `Hem band` gập 2 dòng làm hàng checkbox `.kitchk` tụt xuống `top=403` so với `top=385` (`+18 px`) trên `Front panel`, `Back panel`, `Sleeve`.
    2. Ở bước 1 English `1366×768`, hai hàng thẻ áo và thẻ cỡ kim dài hơn tiếng Việt nên thanh nút chân `.wz-foot` (`Cancel` / `Continue`) nằm ở `y=731..792`, tụt `24 px` dưới nếp gấp `768 px` (vẫn cuộn xuống được; bản Tiếng Việt là `692..753`).
  - Mong đợi: các checkbox `Use` thẳng hàng ngang trên 6 thẻ bộ mảnh; cân nhắc thu gọn padding/lưới thẻ bước 1 để nút `Continue` hiện gọn ở `1366×768` English.
- Bằng chứng: Đo Playwright ở `1366×768`: `chk_ys_en=[385, 385, 385, 403, 403, 403]`, `foot_en_1366={top:731, bottom:792, vh:768}`, `foot_vi_1366={top:692, bottom:753, vh:768}`. Ảnh: `docs/test-log/img/test-003-step2-1366-en.png`, `docs/test-log/img/test-003-step1-1366-en.png`.
- Gợi ý giải pháp: Đặt `.kitc { display: flex; flex-direction: column }` và `.kitpick { flex: 1 }` (hoặc `margin-top: auto` cho `.kitchk`) trong `globals.css`; giữ ngoài Phần B vì `TEST-003` không cho sửa `globals.css`.
- Trạng thái: Đã sửa (PR #237), kiểm lại đạt TEST-004 (21/12)

### AG-096 TEST-005 (PR #238/#241): Rail trái hồi quy tương phản dòng phụ mục đang chọn (`4.23:1`), huy hiệu `10.5px` và nhóm 2 gập 2 dòng, thẻ `.machine` đẩy 2 nút cuối quá `768 px` ở `1366×768`
- Ngày giờ (giờ VN), máy: 21/12/2026 12:44 (UTC+7), devbox (`TEST-005`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/app/globals.css:58,516-520`; `frontend/src/components/KnitApp.tsx:86` (thanh rail trái)
- Cách tái hiện:
  1. Mở `http://localhost:3000` ở `1366×768` và `1920×1080`, cả Tiếng Việt lẫn English.
  2. Đo `boundingBox()` của `.navgrp`, `.navgrp.sep`, thẻ `em`, các mục `.nav a` và phần chân rail (`.machine`, `Tài liệu kỹ thuật`, `Giải thích màn hình`).
  3. Đối chiếu màu `.nav a[aria-current="page"] small` (`globals.css:520`) với `--rail-active` (`globals.css:19,29`) và mục 3 của `docs/tasks/ui/UI-007.md:7`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. **Hồi quy tương phản `UI-007`:** `globals.css:520` đặt `.nav a[aria-current="page"] small{color:#d7e3ff}`, ghi đè `color:#fff` ở `:58`. Ở giao diện sáng (`--rail-active:#2a63d6`), tỉ lệ tương phản giảm còn **4.23:1** (`< 4.5:1` WCAG AA; giao diện tối `#2a4f9e` đạt `6.02:1`).
    2. **Chữ huy hiệu nhỏ hơn `11px`:** `.navgrp em` (`globals.css:518`) dùng `font-size:10.5px`.
    3. **Huy hiệu nhóm 2 gập dòng thứ 2:** ở cả 4 tổ hợp (`1366×768` & `1920×1080`, VI & EN), huy hiệu `"chặng riêng · từ tuần 3"` / `"separate stage · from week 3"` xuống dòng thứ 2 (`.navgrp.sep h=51.25 px`, `em` ở `y=342.5`, `.navgrp w=173` ở `1366` / `188` ở `1920`, EN `em w=150.05 px`). Ở `1366×768` EN, nhãn `#tinh-dang` (`Shaping & size grading`) cũng gập 2 dòng (`h=79.5 px` so với `57.75 px` ở `1920`).
    4. **Tràn dọc rail ở `1366×768`:** thẻ `.machine` (`KnitApp.tsx:86`) đẩy 2 nút cuối vượt `768 px` (phải cuộn dọc `.rail`): VI `.machine bottom=868.25`, `Tài liệu kỹ thuật bottom=974.25`, `Giải thích màn hình bottom=1028.25`; EN `bottom=890.0 / 996.0 / 1050.0` (ở `1920×1080` vừa trọn, `bottom=1062`).
  - Mong đợi: dòng phụ mục đang chọn giữ `color:#fff` (`>= 4.5:1`, đúng `UI-007`); chữ huy hiệu `>= 11px`; cân nhắc rút gọn/nới rộng để huy hiệu nhóm 2 không gập dòng xấu và các nút chân rail dễ tiếp cận hơn ở `1366×768`.
- Bằng chứng: `frontend/src/app/globals.css:19,29,58,516-520`; `frontend/src/components/KnitApp.tsx:86`; báo cáo `docs/test-log/thu-rail-ma-dieu-khien-2026-12-21.md` (mục 2, 3, 4). Ảnh: `docs/test-log/img/test-005-rail-1366-vi.png`, `docs/test-log/img/test-005-rail-bottom-1366-vi.png`, `docs/test-log/img/test-005-rail-1366-en.png`, `docs/test-log/img/test-005-rail-1920-en.png`.
- Gợi ý giải pháp: Bỏ dòng `.nav a[aria-current="page"] small{color:#d7e3ff}` ở `globals.css:520` để quay về `#fff` (`:58`); tăng `.navgrp em` lên `11px`; rút gọn chữ huy hiệu nhóm 2 (hoặc cho nằm gọn dưới nhãn có chủ đích) và giảm padding/gap trong `.rail` nếu muốn vừa khít `768 px`.
- Trạng thái: Đã sửa. Tương phản dòng phụ về #fff, huy hiệu 11px (PR trước); PR #259 (22/12): huy hiệu nhóm 2 rút còn "từ tuần 3"/"from week 3", `.navgrp` không xuống dòng, EN "Shape & grading", thẻ máy thành `<details>` gập sẵn, rail gọn trong `@media (min-width:901px) and (max-height:900px)`. Chọn kiểu rail thay David (David 22/12: "xử lý hết đi"). Ước tính bằng phông Fira, chưa đo trình duyệt: chờ TEST-006

### AG-097 TEST-005 (PR #241): Màn hẹp `390×844` tràn cắt nút `"Giải thích"`/`"Explain"` trên `.appbar` và cắt đáy nhãn 2–3 dòng trong `.bnav` 5 cột (`800×768` đạt)
- Ngày giờ (giờ VN), máy: 21/12/2026 12:44 (UTC+7), devbox (`TEST-005`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/app/globals.css:319-328` (`.appbar`, `.bnav`)
- Cách tái hiện:
  1. Mở `http://localhost:3000` ở kích thước `800×768` rồi thu xuống `390×844`, cả Tiếng Việt lẫn English.
  2. Đo vị trí `right`, `width`, `height` của các nút trong `.appbar` và 5 liên kết trong `.bnav`.
- Thực tế / Mong đợi:
  - Thực tế: Ở `800×768` hiển thị đạt (`.bnav` `y=711, h=57`, 5 mục `w=160, h=56`, không cắt chữ). Ở `390×844` (bề rộng khả dụng `375 px` trừ thanh cuộn):
    1. `.appbar`: nút ngoài cùng bên phải `"Giải thích"` (`x=310.44, w=81.88, right=392.31 > 375`) / `"Explain"` (`x=307.11, w=95.27, right=402.38 > 375`) tràn cắt mép phải và sinh thanh cuộn ngang.
    2. `.bnav`: 5 mục nằm 1 hàng (`w=75, h=72.5`) nhưng nhãn dài gập 2–3 dòng và bị cắt ở đáy (`"Dáng & nhảy size"` cắt mất `"size"` ở VI; `"Shaping & size grading"` gập 3 dòng cắt mất `"size grading"` ở EN).
  - Mong đợi: *(Lưu ý: app chính chỉ dùng trên máy tính theo chốt 08/12; ghi lại theo yêu cầu mục 6 của `TEST-005`.)* Ở `<= 400 px`, nút `.appbar` không tràn ra ngoài màn hình và nhãn `.bnav` ngắn gọn/không bị cắt đáy.
- Bằng chứng: `frontend/src/app/globals.css:319-328`; báo cáo `docs/test-log/thu-rail-ma-dieu-khien-2026-12-21.md` (mục 6). Ảnh: `docs/test-log/img/test-005-narrow-390-vi.png`, `docs/test-log/img/test-005-narrow-390-en.png`.
- Gợi ý giải pháp: Nếu cần hỗ trợ màn `390 px`, ẩn nhãn chữ hoặc rút gọn gap/padding nút trên `.appbar` dưới `@media(max-width:480px)` và dùng nhãn ngắn riêng cho `.bnav` (hoặc `overflow: visible` + `min-height` đủ dòng).
- Trạng thái: Đã sửa PR #259 (22/12): ở `<= 480px` tên app trên `.appbar` ẩn (trình đọc màn hình vẫn đọc), icon trong nút chữ ẩn, `.bnav` nhãn ngắn (Thư viện, Tạo mới, Studio, Nhảy size, Xuất). Ước tính bề rộng chưa đo trình duyệt: chờ TEST-006

### AG-098 TEST-005 (PR #240): `#xuat` và `checks.ts` chưa cảnh báo khi có mã điều khiển `99/231/232/243` trên lớp mũi; gói `.zip` chỉ xuất lưới màu `g.m`
- Ngày giờ (giờ VN), máy: 21/12/2026 12:44 (UTC+7), devbox (`TEST-005`)
- Loại: Bug
- Mức độ: Cao (nâng từ Nghi vấn 22/12/2026)
- Xác nhận 22/12/2026 (Claude): gói xuất mất toàn bộ lớp mũi, không riêng mã điều khiển. Lưới thử 60 × 40, 2 màu, sọc 10 kim, ngưỡng 5: có 160 sợi dài, chèn 160 mũi bắt sợi, phiếu ghi 0; lưới màu `g.m` trong file không đổi nên đọc lại vẫn đủ 160 sợi dài. Sửa cần chốt cách đưa lớp mũi ra máy (BMP mỗi ô chỉ chứa một mã).
- Vị trí: `frontend/src/components/views/ExportView.tsx:112-117`; `frontend/src/lib/knit/checks.ts`; màn `#xuat`
- Cách tái hiện:
  1. Tạo mẫu từ ảnh mẫu sẵn (`Ảnh mảnh len bông tuyết`), vào `#studio` → `Chuyên sâu` / `Expert`.
  2. Chấm 4 mã nhóm `control` (`99, 231, 232, 243`) bằng Bút (`P`) lên lớp mũi (`g.S` / `sedits`), kiểm `AI kiểm` và mở màn `#xuat` Tab 1 (VI & EN).
  3. Gọi HTTP `POST /api/export/package` và kiểm tra danh sách file và các khóa trong `*-luoi.json` của gói `.zip`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. Trong `stitch-codes.json`, mã `99` có ghi chú `"Chưa kiểm trên máy xưởng"` và mã `231, 232, 243` đều có ghi chú `"Không đi ra máy"`.
    2. Cả `AI kiểm` lẫn màn `#xuat` (VI & EN) **không hiển thị cảnh báo hay chặn xuất** nào nhắc tới `99, 231, 232, 243` (lỗi `Float dài` hàng 177 kim 28 xuất hiện do chấm `99` ghi đè 1 mũi bắt sợi tự động, không phải do kiểm mã điều khiển).
    3. `ExportView.tsx:112-117` chỉ gửi `grid: g.m` (chỉ số màu sợi), không gửi `g.S`/`sedits`. File `*-luoi.json` trong `.zip` (`200 OK`) chỉ có khóa `['sheet', 'outside_index', 'outside_code', 'code_offset', 'grid', 'machine_profile']` (`has_sedits=False`, `has_stitch=False`); hiện chưa có xuất `.DAT` thân áo.
  - Mong đợi (nghi vấn cần David/Claude chốt thiết kế): không khẳng định lỗi engine; cần chốt xem khi sau này nối xuất `.DAT` (hoặc ngay ở `#xuat` hiện tại) có nên cảnh báo/ghi chú khi bản vẽ chứa mã có nhãn `"Không đi ra máy"` / `"Chưa kiểm trên máy xưởng"` hay không.
- Bằng chứng: `frontend/src/components/views/ExportView.tsx:112-117`; kiểm HTTP `POST /api/export/package` (`200 OK`, 4 file `.bmp`, `-phieu-thong-so.pdf`, `-luoi.json`, `-mockup.png`, không chứa `sedits`/mã mũi); `POST /api/projects` (`201`) → `GET /api/projects/{id}` (`200`) xác nhận `data.sedits == [[0,0,99],[0,1,231],[0,2,232],[0,3,243]]` vẫn lưu đúng. Ảnh: `docs/test-log/img/test-005-control-vi.png`, `docs/test-log/img/test-005-control-en.png`, `docs/test-log/img/test-005-export-vi.png`, `docs/test-log/img/test-005-export-en.png`.
- Gợi ý giải pháp: Ghi rõ ở `#xuat` (hoặc `checks.ts` dạng thông tin/cảnh báo) nếu bản vẽ có `sedits` chứa mã nhóm `control` (`99/231/232/243`), nhắc người dùng rằng gói BMP hiện chỉ xuất màu sợi và các mã `231/232/243` mang nhãn `"Không đi ra máy"`.
- Trạng thái: Đã sửa 22/12/2026: gói có `.DAT` đủ lớp màu và lớp mũi (`docs/ky-thuat/03-dinh-dang-file.md` mục 2.7); phiếu đếm từ file; lưới 60 × 40 ở trên ra 0 sợi dài và 160 mũi bắt sợi, đúng như file; `checks.ts` và API chặn mã từ 100 trở lên, mã 99 cảnh báo. Chưa mở trong KnitPaint

### AG-099 PR #263 (TEST-007): `detectMotifs` và `eachCell` cắt cụt họa tiết nằm đè vùng bo gấu (`rib="hem"`) khi tạo mẫu từ ảnh hoặc kéo xuống dưới
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#263` commit `383c82f`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/knit/layout.ts:94`, `frontend/src/lib/knit/motif.ts:65`, `frontend/src/lib/knit/engine.ts:45-46,81-104`
- Cách tái hiện:
  1. Ở `#tao-moi` → `Từ ảnh`, tải ảnh `synth-motif-263.png` (`80×80`, nền kem, chữ xanh navy `LOVE`, 2 hình thoi đỏ), chọn `Áo len cổ tròn · Thân trước`, `12G`, `80×80`, `3` màu (`B. Cân bằng, dễ dệt`).
  2. Vào `#studio` → tab `Hoa văn`, bấm `"Nhận diện họa tiết"`.
  3. Chọn `Hình thoi ×2` rồi đổi sang `Lặp kín` hoặc kéo 1 bản xuống hàng `1..27`.
- Thực tế / Mong đợi:
  - Thực tế: `buildProject` (`engine.ts:81-104`) đổ ảnh lên cả `80×80` ô (gồm hàng `1..27`, là vùng `rib="hem"` có `ribN=27`). Nhưng `detectMotifs` (`layout.ts:94`) loại trừ `!isRibRow(P, r)` nên cắt đôi 2 hình thoi ở hàng 28: chỉ nhận phần đỉnh `9×7` (`Hình thoi ×2`), để lại 17 hàng đáy chết cứng trong `Lớp nền (không kéo)`. Ở `Lặp kín`, họa tiết chỉ rải từ hàng 28 trở lên; khi kéo 1 bản xuống hàng `1..27`, `eachCell` (`motif.ts:65`, `bottom = P.H - P.ribN`) cắt sạch pixel nên chỉ còn khung chọn màu xanh rỗng.
  - Mong đợi: không để ảnh tải lên bị cắt nửa ở biên bo gấu khi nhận diện hoặc kéo thả — hoặc tách/cấm vẽ vùng bo gấu ngay lúc dựng từ ảnh, hoặc cho họa tiết nằm đúng trong vùng thân áo phía trên bo.
- Bằng chứng: `frontend/src/lib/knit/layout.ts:94`, `frontend/src/lib/knit/motif.ts:65`, `frontend/src/lib/knit/engine.ts:45-46,81-104`; báo cáo `docs/test-log/thu-studio-dat-2026-12-22.md` (mục 3, 4). Ảnh: `docs/test-log/img/test-007-pr263-after-detect-vi.png`, `docs/test-log/img/test-007-pr263-rep-fill-vi.png`, `docs/test-log/img/test-007-pr263-drag-vi.png`, `docs/test-log/img/test-007-pr263-overlap-vi.png`.
- Gợi ý giải pháp: Khi `buildProject` tạo lưới từ ảnh cho mảnh có `rib === "hem"`, giữ dải bo trơn (chỉ ánh xạ ảnh vào vùng thân `0..H-ribN`) hoặc báo rõ cho người dùng biết phần nằm trong vùng bo không nhận diện làm họa tiết di động được.
- Trạng thái: Đã sửa PR #263 (22/12): nhận đủ hình cả phần trong bo, cảnh báo khi chạm bo, nút “Làm trơn bo”

### AG-100 PR #266 (TEST-007): Kéo/bấm `"Mẫu con"` ở bước 1 (`Họa tiết`) không chuyển sang bước `2 Bố trí` và dải `"Mẫu con"` vẫn hiện ở bước 3–4 Cơ bản
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#266` commit `0119fe7`)
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/components/views/StudioView.tsx:623-627,805,845-850` (đối chiếu `toMove()`)
- Cách tái hiện:
  1. Mở mẫu `Áo len cổ tròn · Thân trước · Ảnh mảnh len bông tuyết` (`7G`, `140×248`) ở `#studio` (đang ở bước `1 Họa tiết`, bước 2–5 khóa).
  2. Kéo nút `"Vặn thừng 6×8"` từ dải `"Mẫu con (kéo thả)"` thả lên lưới mũi dệt (hoặc bấm `"Jacquard thoi"` rồi bấm lên lưới).
  3. Quan sát thanh 5 bước `.ssteps`; sau đó bấm `Tiếp` sang bước `3 Cách dệt` và `4 Kiểm tra` ở chế độ `Cơ bản`.
- Thực tế / Mong đợi:
  - Thực tế: mẫu con được chèn trực tiếp (`"Đã đặt mẫu con: Vặn thừng 6×8. Engine đã kiểm lại."` / `"Đã đặt mẫu con: Jacquard thoi. Engine đã kiểm lại."`), **nhưng thanh bước vẫn ở `1 Họa tiết` và bước 2–5 vẫn bị khóa** (`stampAt` ở `StudioView.tsx:623-627` không gọi `toMove()`). Ngoài ra ở bước `3 Cách dệt` và `4 Kiểm tra` (chế độ `Cơ bản`), dải `"Mẫu con (kéo thả)"` vẫn hiện và bấm/kéo chèn màu được dù công cụ chính đã giới hạn còn `I, H`.
  - Mong đợi (`TEST-007.md` mục 9): `"Kéo một mẫu con lên lưới ở bước 1: phải sang bước Bố trí"`; dải `"Mẫu con"` nên khớp với `SSTEPS[sstep - 1].tools.includes("stamp")`.
- Bằng chứng: Đo trình duyệt trên `127.0.0.1:3000/?pr=266#studio`; báo cáo `docs/test-log/thu-studio-dat-2026-12-22.md` (mục 9). Ảnh: `docs/test-log/img/test-007-pr266-step1-vi.png`.
- Gợi ý giải pháp: Gọi `toMove()` (hoặc mở khóa bước 2 rồi chuyển sang bước 2 khi đặt `stamp` ở bước 1 nếu đó là hành vi mong đợi); chỉ hiện dải `"Mẫu con (kéo thả)"` khi `stepTools(sstep).includes("stamp")`.
- Trạng thái: Đã sửa PR #266 (22/12): đặt mẫu con ở bước 1 thì sang Bố trí; dải Mẫu con chỉ hiện ở bước 1–2

### AG-101 PR #263/#266 (TEST-007): Chế độ English trong Studio sót nhãn công cụ `(V)`, `"Chọn hoa văn"` và chuỗi `status` cũ đã lưu trong state
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#263` `383c82f` và PR `#266` `0119fe7`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/StudioView.tsx:46,255,764`; `frontend/src/lib/i18n/en.ts:1297,1300`
- Cách tái hiện:
  1. Mở `#studio`, ở bước có công cụ `V` (trên PR `#263`, hoặc bước `2 Bố trí` trên PR `#266`), chuyển sang `English` ở chân rail.
  2. Rê chuột / đọc `title`/`aria-label` nút công cụ `(V)` và chữ cuối thanh trạng thái khi chọn công cụ `(V)`.
  3. Trên PR `#263`: nhận diện họa tiết (sinh thông báo số đoạn sợi dài ở thanh trạng thái khi đang ở tiếng Việt), rồi chuyển sang `English`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. Nút `(V)` vẫn ghi **`"Chọn, kéo, phóng hoa văn (V)"`** (`StudioView.tsx:764`, thiếu key trong `en.ts`).
    2. Thanh trạng thái khi chọn `(V)` vẫn ghi **`"Chọn hoa văn"`** (`TN.move` tại `StudioView.tsx:46`, thiếu key trong `en.ts`; `en.ts:1297` chỉ có bản dịch câu dài trong popover `?`).
    3. Thông báo **`"Hoa văn có 10 đoạn sợi dài, xem ở AI kiểm"`** vẫn giữ nguyên tiếng Việt sau khi đổi VI→EN (dù `en.ts:1300` đã có khóa dịch, vì `setStatus` tại `:255` lưu chuỗi đã dịch vào state thay vì key + vars).
  - Mong đợi: mọi nhãn công cụ và chữ thanh trạng thái trong Studio đều hiển thị tiếng Anh khi ở chế độ `English`.
- Bằng chứng: `grep` trên `wt-pr266` xác nhận `en.ts` thiếu 2 key trên và có `:1300`; báo cáo `docs/test-log/thu-studio-dat-2026-12-22.md` (mục 4, 9). Ảnh: `docs/test-log/img/test-007-pr263-after-detect-en.png`, `docs/test-log/img/test-007-pr263-overlap-en.png`.
- Gợi ý giải pháp: Thêm 2 key `"Chọn, kéo, phóng hoa văn (V)"` và `"Chọn hoa văn"` vào `en.ts`; lưu `status` dạng `{ key, vars }` hoặc dịch lại qua `t()` khi render.
- Trạng thái: Đã sửa PR #263 (22/12): thêm khóa dịch; thông báo cũ tự ẩn khi đổi ngôn ngữ

### AG-102 PR #264/#265 (TEST-007): Chế độ English của `.DAT` thiếu regex `DatResizeError` trong `dat.ts`, lệch chuỗi `Vượt khổ máy (576 kim)` và chưa dịch `v.label`
- Ngày giờ (giờ VN), máy: 22/12/2026 15:27 (UTC+7), devbox (`TEST-007`, PR `#264` `2b8dbad` và PR `#265` `c394489`)
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/i18n/dat.ts:8-75`; `frontend/src/components/views/DatResizePanel.tsx:64`; `frontend/src/components/views/DatItemView.tsx:194,275`; `backend/app/library/dat_items.py:189,209,216`
- Cách tái hiện:
  1. Kiểm `frontend/src/lib/i18n/dat.ts` đối chiếu với các thông báo lỗi `DatResizeError` trả về `422` từ `GET /api/projects/{pid}/dat/repeat`, `POST /dat/resize`, `POST /dat/grade`.
  2. Gọi `POST /api/projects/{pid}/dat/grade` trên mẫu tự sinh vượt `576` kim (`w=566, period=20` → `L=602, XL=622`) và kiểm cách `DatResizePanel.tsx:64` gọi `t(s.reason)`.
  3. Gọi `POST /dat/resize` (`w=302`) và `POST /dat/grade` (`S/L/XL`) rồi kiểm `DatItemView.tsx:194,275` hiển thị `v.label`.
- Thực tế / Mong đợi:
  - Thực tế:
    1. `dat.ts:8-75` không có regex dịch nào cho các lỗi `DatResizeError` (`"Mảnh còn màu package (mã từ 200), cần Dev. trong KnitPaint trước khi đổi khổ"`, `"Khổ mới lệch 2 kim so với nguyên chu kỳ 4 kim: chọn 298 hoặc 302 kim"`, `"Khổ ... kim vượt khổ máy..."`, `"Khổ quá hẹp..."`, `"Khung bản vẽ không đủ chỗ..."`), nên mọi lỗi `422` hiện nguyên tiếng Việt ở chế độ `English`.
    2. `dat_items.py:209` trả `reason = f"Vượt khổ máy ({maxn} kim)"` (có số `576` đã nội suy); `DatResizePanel.tsx:64` gọi `t(s.reason)` không thể khớp `en.ts:1463` (`"Vượt khổ {m} kim"`).
    3. `dat_items.py:189,216` lưu `v.label` tiếng Việt (`"Khổ 302 kim (gốc 286, +4 chu kỳ)"`, `"Size S · 270 kim (gốc M 286)"`), và `DatItemView.tsx:194` (`#datVer`) / `:275` (bước 5) render thẳng không qua hàm dịch.
  - Mong đợi: lỗi, lý do bỏ qua size và nhãn bản tự sinh hiện tiếng Anh đầy đủ khi ở chế độ `English`.
- Bằng chứng: `grep` trên `dat.ts` và kết quả `TestClient` (mục 5, 6, 8 trong `docs/test-log/thu-studio-dat-2026-12-22.md`): `MAU4_PIECE2: 422 {"detail":"Mảnh còn màu package (mã từ 200), cần Dev. trong KnitPaint trước khi đổi khổ"}`, `w=300: 422 {"detail":"Khổ mới lệch 2 kim so với nguyên chu kỳ 4 kim: chọn 298 hoặc 302 kim"}`, `skipped: [{'size': 'L', 'reason': 'Vượt khổ máy (576 kim)'}, ...]`, `label='Khổ 302 kim (gốc 286, +4 chu kỳ)'`, `label='Size S · 270 kim (gốc M 286)'`.
- Gợi ý giải pháp: Bổ sung các mẫu regex `DatResizeError`, lý do `Vượt khổ máy ({n} kim)` và nhãn `Khổ ... kim (...)` / `Size ... · ... kim (...)` vào `frontend/src/lib/i18n/dat.ts`, rồi bọc `datText(..., lang)` tại `DatResizePanel.tsx:64` và `DatItemView.tsx:194,275`.
- Trạng thái: Đã sửa PR #264, #265 (22/12): mẫu dịch trong `dat.ts`, nhãn bản qua `datText`

### AG-103 PR #264: nhảy size `.DAT` có thể ra hai size cùng khổ, không báo
- Ngày giờ (giờ VN): 22/12/2026, Claude, thử trên trình duyệt với `.DAT` tự sinh
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `backend/engine/dat_resize.py` (`grade_plan`)
- Cách tái hiện: mảnh 120 kim, chu kỳ 12 kim, size gốc M, ra S, L, XL.
- Thực tế / Mong đợi: L và XL đều ra 132 kim (6% và 12% cùng làm tròn về 1 chu kỳ), thành hai bản giống nhau. Mong đợi: báo “trùng khổ size L”, như đã báo với size trùng khổ gốc.
- Trạng thái: Đã sửa (23/12): size trùng khổ size đứng trước được báo và không ra bản thứ hai

### AG-104 TEST-006: Xuất xưởng báo “còn mục vàng” khi chỉ có mục “Cần xác minh”; bản English ghi “1 cells”
- Ngày giờ (giờ VN): 22/12/2026, Claude, `main` f940467
- Loại: Đề xuất sửa
- Mức độ: Thấp
- Vị trí: `frontend/src/components/views/ExportView.tsx` (`warns` gộp cả `info`); thông báo “Mã điều khiển” trong `frontend/src/lib/knit/checks.ts` và bản dịch `frontend/src/lib/i18n`
- Cách tái hiện: mẫu không còn cảnh báo vàng, mở `#xuat`; chấm một ô mã 243 rồi xem English.
- Thực tế / Mong đợi: banner vàng “Tải được, nhưng còn mục vàng…” trong khi danh sách chỉ có một mục xám “Cần xác minh”; English “has 1 cells”. Mong đợi: chữ banner khớp mức mục còn lại; “1 cell”.
- Trạng thái: Đã sửa (23/12): banner theo mức mục còn lại; English ghi “1 cell”

### AG-105 Bỏ màn Dáng & nhảy size: thiếu bảng lịch tăng giảm từng hàng của mảnh
- Ngày giờ (giờ VN): 22/12/2026, Claude, `main` 9f5c8b1
- Loại: Đề xuất sửa
- Mức độ: Trung bình
- Vị trí: màn `#tinh-dang` đã gỡ (`ShapingView.tsx` còn trong repo, chưa xóa); API `POST /api/shaping/plan` còn, chưa có màn gọi
- Cách tái hiện: Tạo mẫu mới bước 2 chỉ báo số kim × hàng và cảnh báo; Studio chỉ vẽ hình mảnh. Không nơi nào cho xem bảng từng đoạn (hàng, kim, tăng giảm) hay chép bảng thông số.
- Thực tế / Mong đợi: David bỏ màn (22/12) nhưng phần này chưa có chỗ thay. Mong đợi: David chốt có cần không; nếu cần, đặt ở Studio mẫu vẽ (mục Mảnh) hoặc phiếu thông số ở Xuất xưởng.
- Cách sửa (23/12/2026, David giao): Studio mẫu vẽ có hình mảnh tính từ số đo (`P.shape`), bước 2 Bố trí › tab Mảnh thêm mục gập “Lịch tăng giảm mũi” (`PiecePanel.tsx`). Mở mục thì gọi `POST /api/shaping/pieces` với đúng số đo và mật độ của mẫu (mật độ ghim ở `P.pins`), hiện hai kiểu: theo đoạn (bảng cũ của màn Tính dáng: đoạn, hàng, kim, thao tác) và từng hàng (hàng nào số kim đổi, đổi ở mép trái, mép phải hay ở giữa; `lib/schedule.ts`). Nút “Chép bảng thông số” chép bảng đang xem. Không khôi phục tab, route `#tinh-dang`. Mẫu `.DAT` nạp vào và mảnh không có `P.shape` không có mục này. Phiếu thông số ở Xuất xưởng chưa thêm bảng.
- Trạng thái: Đã sửa (23/12)

### AG-110 Bấm Tạo mẫu mới khi đang làm dở bài Tạo mẫu mới: mất số đo, tên, mô tả mà không hỏi
- Ngày giờ (giờ VN): 23/12/2026 15:20, Claude, khi sửa prototype theo bản rà giao diện 22/12 (lỗi 4)
- Loại: Bug
- Mức độ: Trung bình (mất bài nhập dở, không mất file)
- Vị trí: `frontend/src/components/views/LibraryView.tsx:131` (`newDesign`), `LibraryView.tsx:98` (Biến tấu), `StudioView.tsx:88`, `ExportView.tsx:55`: đều gọi `app.setWz(() => freshWz())` không hỏi; nháp tự lưu ở `useDrafts.ts` bị ghi đè ngay sau đó
- Cách tái hiện: Tạo mẫu mới, nhập tên và số đo ở bước 2, sang Thư viện, bấm Tạo mẫu mới (hoặc Biến tấu một mẫu).
- Thực tế / Mong đợi: bước 1 trống, tên và số đo mất. Mong đợi: có bài dở thì hỏi “Làm tiếp / Làm lại từ đầu / Ở lại”, như prototype (sửa 23/12, artifact VYExaB4Fjpc2n1FCCr6k9b, hàm `wzFresh`).
- Bằng chứng: bản rà 22/12 (https://claude.ai/artifact/LYFdYMH6jAUnnpQf79Zny9, bảng “So với app thật”); đọc code ở `main` 4da3eb7. Chưa bấm thử trên app.
- Gợi ý giải pháp: một hàm chung trong `store.tsx` dùng `wizardStarted(wz, freshWz())` để quyết định có hỏi; bốn chỗ trên gọi hàm đó.
- Cách sửa (23/12/2026, David giao: “cái nào liên quan tới code thật thì sửa luôn”): `askNewWizard`, `startNewWizard` trong `frontend/src/components/store.tsx`. Bài Tạo mẫu mới còn dở (`wizardStarted`) thì hỏi “Làm tiếp mẫu này?”; không làm tiếp thì hỏi lần hai “Bỏ … và làm lại từ đầu?”, chỉ xóa khi đồng ý. Nút Tạo mẫu mới ở Thư viện, Studio trống, Xuất xưởng trống và nút Biến tấu đều đi qua hàm này. Test `frontend/tests/ag_110_new_wizard.test.ts`. Chưa bấm thử trên trình duyệt.
- Trạng thái: Đã sửa (23/12)

### AG-107 Hoa văn nhiều màu phủ hàng bo: sợi dài có thể nằm trước mặt vải ở kim mã 2
- Ngày giờ (giờ VN): 23/12/2026 12:45, Claude, thấy khi làm AG-023
- Loại: Đề xuất sửa
- Mức độ: Nghi vấn (suy luận từ Help, chưa dệt)
- Vị trí: `backend/engine/dat_layers.py` (`_course`); hàng bo: `frontend/src/lib/knit/engine.ts` (`isRibRow`, `stitchBase`)
- Cách tái hiện: mẫu Studio có hoa văn hai màu phủ cả hàng bo, xuất `.DAT`, xem hàng bo.
- Thực tế / Mong đợi: kim mã 2 giữ vòng ở giường sau nên sợi không dệt đi qua trước vòng đó. KnitPaint khi tự khai triển jacquard S.Jersey chuyển vòng quanh mũi mã 2 (20 trước, 30 sau) để giấu sợi ra sau vải; file của app không có hai lượt chuyển này. Mong đợi: báo Vàng khi hàng bo có từ hai màu, hoặc vẽ đủ lượt chuyển.
- Bằng chứng: Help `AutoSoftE.chm/Intarsia_Jacquard/Others/structure_dev_table.htm`, dòng mã 2 và ghi chú RE1; `docs/ky-thuat/02` mục 2.1.
- Gợi ý giải pháp: hỏi xưởng có dệt hoa văn trên bo 1×1 không; trước mắt thêm cảnh báo vào bộ luật kiểm chung (bước 1).
- Cách sửa (23/12/2026, bước 1 hồ sơ bài dệt): bộ luật chung có mục “Sợi lộ mặt phải” (`float_front`): sợi không dệt đi qua kim chỉ có vòng ở giường sau thì báo Vàng, ở Studio (`frontFloats`) và ở máy chủ (`engine/passes.py`). File `.DAT` chưa vẽ cặp chuyển 20 rồi 30 để giấu sợi; làm hay không chờ xưởng.
- Trạng thái: Đã sửa 23/12/2026

### AG-108 Tự chèn mũi bắt sợi đè lên mũi sửa tay, file `.DAT` dệt mũi nền ở kim đó mà không báo
- Ngày giờ (giờ VN): 23/12/2026 12:45, Claude, thấy khi làm AG-023
- Loại: Bug
- Mức độ: Trung bình
- Vị trí: `frontend/src/lib/knit/engine.ts` (`autoTuck`); lớp nền gửi khi xuất là `P.sbase`: `frontend/src/components/views/ExportView.tsx`, `frontend/src/lib/garment/fabric.ts`
- Cách tái hiện: Studio 12G nền mã 1, sửa tay sáu mũi thành mã 2 giữa một quãng sợi dài, bấm Tự chèn mũi bắt sợi, xuất `.DAT`.
- Thực tế / Mong đợi: mũi bắt sợi rơi đúng kim đó thì thay luôn mã 2, file dệt mã 1 ở cả sáu mũi, không báo. Mong đợi: kim vẫn dệt mã 2 (mũi bắt sợi khi đó là 12) hoặc mũi bắt sợi tránh sang kim bên.
- Bằng chứng: chạy `autoTuck` rồi `write_piece` trên lưới 40 × 20, đọc lại file: lớp mũi là 11, mã dệt dưới mũi bắt sợi là 1.
- Gợi ý giải pháp: lớp nền gửi khi xuất gồm cả mũi sửa tay không phải bắt sợi; `autoTuck` chọn 11 hay 12 theo lớp đó.
- Cập nhật 23/12/2026 (bước 0 hồ sơ bài dệt): app báo “Đè lên n mũi sửa tay” mỗi lần chèn ở Studio và Xuất xưởng. Cách chèn chưa đổi, sửa ở bước 1.
- Cách sửa (23/12/2026, bước 1 hồ sơ bài dệt): `autoTuck` chọn 11 hay 12 theo mũi đang có ở kim, gồm mũi sửa tay, và né kim mang mã sửa tay khác; lớp nền gửi khi xuất là mũi thật dưới mũi bắt sợi (`GridResult.U`). Mẫu cũ đã bị đè: có mục Tin “Mũi sửa tay bị đè” và nút Đặt lại đúng giường.
- Trạng thái: Đã sửa 23/12/2026

### AG-109 Mẫu Studio chèn mũi bắt sợi trước 23/12 giữ mã 11 ở hàng bo, nút Tự chèn không đổi lại
- Ngày giờ (giờ VN): 23/12/2026 14:05, Claude, thấy khi chốt AG-023
- Loại: Đề xuất sửa
- Mức độ: Thấp (chỉ mẫu đã lưu có hoa văn phủ hàng bo; phiếu xuất đã cảnh báo)
- Vị trí: `frontend/src/lib/knit/engine.ts` (`autoTuck`); `frontend/src/lib/knit/checks.ts` (`checkGrid`) chưa có luật mũi bắt sợi khác giường, luật này mới có ở máy chủ (`catch_on_other_bed` trong `backend/engine/dat_layers.py`)
- Cách tái hiện: mở ở Studio một mẫu lưu trước 23/12 có mũi 11 trên kim mã 2 ở hàng bo, xem AI kiểm.
- Thực tế / Mong đợi: mũi 11 cũ đã chia ngắn quãng sợi, nên không còn dòng sợi dài và nút Tự chèn không hiện; AI kiểm chỉ báo chung “Bo lệch n mũi”, đếm cả mũi đúng giường. Mong đợi: nêu số mũi sai giường và có nút đổi 11 thành 12.
- Bằng chứng: chạy `autoTuck` trên ba mẫu thử có mũi cũ (12G bo gấu, 7G bo gấu, 12G bo viền): thêm 0 mũi, vẫn 60, 120, 10 mũi sai giường. `retuck` trên các hàng đó thì còn 0.
- Gợi ý giải pháp: đưa luật này vào bộ luật kiểm chung (bước 1), kèm nút sửa. Trong lúc chờ: tô mã 12 ở Lớp mũi, chế độ Chuyên sâu; hoặc dời hoa văn, hàng bị đụng được chèn lại đúng mã.
- Cách sửa (23/12/2026, bước 1 hồ sơ bài dệt): luật “Mũi bắt sợi sai giường” (Vàng) có ở Studio, Xuất xưởng và máy chủ, kèm nút Đặt lại đúng giường (`fixTucks`) đổi 11 thành 12 trong một bước hoàn tác.
- Trạng thái: Đã sửa 23/12/2026

### AG-111 Mã mũi 200 (và mã chưa có trong bảng): prototype chặn ở bước 4, app không báo ở bước Kiểm tra lẫn Xuất xưởng
- Ngày giờ (giờ VN): 23/12/2026 15:20, Claude, khi sửa prototype theo bản rà giao diện 22/12 (lỗi 1)
- Loại: Nghi vấn (luật chưa thống nhất)
- Mức độ: Trung bình
- Vị trí: bộ kiểm lỗi Studio và phiếu xuất (`frontend/src/lib/knit/`, đang có luồng khác sửa cho AG-107..109); prototype: `knitChecks`
- Cách tái hiện: ở Studio Chuyên sâu, tô mã 200 lên một ô trong vùng kim, sang bước Kiểm tra rồi Xuất xưởng.
- Thực tế / Mong đợi: bản rà 22/12 ghi app không báo ở cả hai chỗ. Prototype chặn (“Mã chưa có trong bảng của máy SES122S”). Quyết định 16/12 trong STATE: mã 2xx là màu đăng ký package, nên có thể app cố ý cho qua. Cần David chốt: mã 2xx không có trong bảng thì Chặn, Xem lại hay cho qua; rồi để bộ luật chung (bước 1 hồ sơ bài dệt) và prototype theo cùng một mức.
- Bằng chứng: bản rà 22/12 (https://claude.ai/artifact/LYFdYMH6jAUnnpQf79Zny9, lỗi 1, bảng “So với app thật”). Chưa bấm thử trên app.
- Gợi ý giải pháp: ghi mức cho mã ngoài bảng vào bộ luật chung; prototype đổi theo.
- Quyết định (David 23/12 17:34, ở chat chính): “Mã 2xx: Xem lại”. Mã 200–255 không có trong bảng: mức Xem lại (vàng), vẫn tạo được gói, phiếu ghi để thợ kiểm khi Auto Process. Mã 100–199 trong vùng kim vẫn là lỗi đỏ (P5); mã khác ngoài bảng vẫn chặn.
- Đã làm: prototype sửa theo quyết định (23/12, `knitChecks`, dòng “Mã 2xx ngoài bảng”).
- Còn trong app (để luồng “Gộp một bộ luật kiểm” AG-107..109 làm, không sửa riêng): Studio `frontend/src/lib/knit/checks.ts` (`checkGrid`) chưa báo mã 2xx; `backend/engine/dat_check.py` đang để mã >= 200 ở mức `info`, cần nâng lên `warning`. Mức này phải giống nhau ở bước Kiểm tra, AI kiểm và phiếu xuất.
- Cách sửa (23/12/2026, bước 1 hồ sơ bài dệt): mã 2xx ngoài bảng là Vàng ở Studio, AI kiểm, phiếu xuất và máy chủ (`codes_package`): ký nhận thì tạo được gói, phiếu ghi để thợ kiểm khi chạy Auto Process. Mã 100–199 trong vùng kim và mã khác ngoài bảng vẫn Đỏ. File `.DAT` cũ có mã dưới 100 ngoài bảng (21, 24, 31, 34) không báo, vì 12 mẫu đó đã dệt đạt.
- Trạng thái: Đã sửa 23/12/2026

### AG-106 Bỏ màn Dáng & nhảy size: thiếu nhảy size cho mẫu vẽ trong app theo số đo
- Ngày giờ (giờ VN): 22/12/2026, Claude, `main` 9f5c8b1
- Loại: Đề xuất sửa
- Mức độ: Trung bình
- Vị trí: màn `#tinh-dang` đã gỡ; API `POST /api/shaping/grade` còn (`lib/garment/pieces.ts` dùng cho Áo 3D)
- Cách tái hiện: nhảy size chỉ còn cho `.DAT` (Studio `.DAT` bước Bố trí, đổi khổ theo nguyên chu kỳ). Mẫu vẽ trong app đổi size ở Tạo mẫu mới bước 2 (bảng số đo S/M/L/XL) nhưng không có bảng so kim/hàng giữa các size sau khi vẽ.
- Thực tế / Mong đợi: mong đợi David chốt có dựng lại không, hay dùng đường sửa từ `.DAT` đã dệt đạt là đủ.
- Cách sửa (23/12/2026): Studio bước 2 Bố trí › tab Mảnh có mục “Nhảy size” (`SizeGrade.tsx`, `lib/knit/grade.ts`): bảng kim × hàng từng size và lệch so với size đang mở; nút tạo bản dệt các size khác vào cùng hồ sơ `program.json` (mỗi size một bản dệt, khuôn hồ sơ không đổi), báo trước mũi sửa tay bị bỏ và size sắp bị ghi đè. Xuất xưởng › “Xuất size khác” kiểm, ký và đóng gói từng size. Không khôi phục màn Dáng & nhảy size.
- Trạng thái: Đã sửa (23/12)

### AG-112 Đổi size, nhảy size làm hỏng bo: bo sửa tay leo lên thân, bo cổ rời mất bo 1×1
- Ngày giờ (giờ VN): 24/12/2026, Claude, soát code xuất `.DAT` trước buổi xưởng, `main` fcd4812
- Loại: Bug
- Mức độ: Cao (file dệt ra sai cấu trúc, không báo gì)
- Vị trí: `frontend/src/lib/knit/pieceShape.ts` (`refit`), dùng cho đổi size, đổi số đo, nhảy size (`grade.ts`)
- Cách tái hiện: (a) thân trước 12G size M, sửa tay bo gấu 40 hàng thành bo 2×2, tạo bản dệt size L; (b) mở bo cổ của Áo 3D ở Studio (PR #327), đổi size hoặc tạo bản dệt các size.
- Thực tế / Mong đợi: (a) size L có 14 hàng 1×1 ở mép dưới, 40 hàng 2×2 bị đẩy lên, 14 hàng nằm trong thân; mong đợi bo 2×2 bám mép dưới. (b) bo cổ ra toàn mã 1 (vải trơn); mong đợi bo 1×1 cả mảnh. Cả hai xuất được, bộ kiểm báo đạt.
- Cách sửa: mũi (và màu) sửa tay ở bo dời theo mép dưới; mũi của thân rơi vào bo khi mảnh ngắn lại thì bỏ và được đếm để báo; dải bo dệt rời luôn là bo cả mảnh; chèn, xóa hàng trong bo thì số hàng bo đổi theo (`lines.ts`).
- Còn: chỗ bo rộng thêm hai bên vẫn là 1×1, bo kiểu khác phải vẽ nối.
- Trạng thái: Đã sửa 24/12/2026. Mẫu nào đã nhảy size với bo sửa tay hoặc bo cổ từ Áo 3D trước bản này thì phải tạo lại bản dệt các size.

### AG-113 Đổi màu sau khi có nhiều size: màu mới không có cò (chặn xuất), sợi nền rời cò 5
- Ngày giờ (giờ VN): 24/12/2026, Claude, soát code xuất `.DAT`
- Loại: Bug
- Mức độ: Trung bình (chặn nhầm; R3 không theo quy ước nền cò 5)
- Vị trí: `backend/engine/program.py` (`assign_carriers`)
- Cách tái hiện: mẫu 3 màu đã nhảy size, đổi màu nền rồi lưu: nền ra cò 2. Đổi thêm một màu rồi xuất: Đỏ “chưa có cò: bảng sợi chỉ có 4 cò”, dù bản đang xuất chỉ có 3 màu. Áo 3D lưu nhiều size, mỗi size một màu nền cũng bị.
- Nguyên nhân: cò chia theo mọi size cộng lại, màu cũ còn ở size chưa tạo lại vẫn giữ cò.
- Cách sửa: chỉ những sợi gặp nhau trong cùng một size mới phải khác cò; mỗi sợi vẫn một cò ở mọi size.
- Trạng thái: Đã sửa 24/12/2026

### AG-114 Mũi bắt sợi đặt tay sai giường: máy chủ không thấy nên mục Vàng biến mất
- Ngày giờ (giờ VN): 24/12/2026, Claude, soát code xuất `.DAT`
- Loại: Bug (bộ kiểm để lọt)
- Mức độ: Trung bình
- Vị trí: `backend/engine/passes.py` (`measure`); `frontend/src/lib/knit/serverIssues.ts` bỏ mục Vàng mà máy chủ đo không thấy
- Cách tái hiện: thân trơn mã 1, tô mã 12 lên một kim ở hàng một màu. Màn hình có luật “Mũi bắt sợi sai giường”, nhưng bước Kiểm tra không hiện và xuất không phải ký.
- Nguyên nhân: máy chủ chỉ so với vòng của kim trong cùng hàng; kim chỉ bắt sợi ở hàng đó thì không có vòng nào để so.
- Cách sửa: so với vòng gần nhất ở hàng dưới và hàng trên. Kim đổi giường ở chỗ bo nối thân thì không báo. Chỉ áp cho file app vẽ; 12 `.DAT` xưởng không đổi kết quả.
- Trạng thái: Đã sửa 24/12/2026

### AG-115 Tách từng mảnh .DAT của mẫu 7G bị kiểm theo khổ máy 12G
- Ngày giờ (giờ VN): 24/12/2026, Claude, soát code xuất `.DAT`
- Loại: Bug
- Mức độ: Thấp
- Vị trí: `frontend/src/lib/api.ts` (`datSplit`) không gửi cỡ kim, máy chủ lấy mặc định 12G
- Thực tế / Mong đợi: mảnh 7G rộng hơn giường 7G nhưng vừa giường 12G không bị báo trong bảng kê; mong đợi kiểm theo cỡ kim của mẫu.
- Cách sửa: gửi cỡ kim của mẫu.
- Trạng thái: Đã sửa 24/12/2026
