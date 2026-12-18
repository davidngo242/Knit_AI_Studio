# TEST-002 Thử tính năng ghi chữ vào `.DAT` có sẵn (P4, PR #195) và ghi lỗi vào `ISSUES.md`

- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`. Mỗi mục ghi vào log phải có lệnh, output hoặc file:dòng tái hiện được; chỉ nghi ngờ thì Mức độ "Nghi vấn". Không chắc thì ghi "không kiểm được" và lý do.
- **Vì sao:** P4 (PR #195) cho ghi chữ vào bản vẽ `.DAT` bo cổ có sẵn; mới thử trên 12 `.DAT` 12G của `pm.zip` bằng script của Claude, chưa ai thử như người dùng thật, chưa thử giá trị biên và lỗi. David cần danh sách lỗi và điểm lạ trước buổi xưởng 19–20/12 (`docs/g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md`).
- **Nguồn (đọc trước):** `backend/engine/dat_text.py` (đầu file: quy tắc mã chữ; CLI ở `main`, dòng 412 trở đi), `backend/app/api/dat.py` (API `POST /api/dat/inspect`, `POST /api/dat/text`; giới hạn 8 MB ở dòng 21), `backend/engine/pixel_font.py` (chữ tối đa 40 ký tự dòng 45, nét 2 đến 6 dòng 41–44), `backend/tests/test_dat_text.py` (những gì đã có test), `docs/ky-thuat/03` mục 2.3 (cột Option Line), mục A5 spec (`python scripts/spec_section.py a5`, dòng 16/12 về quy tắc mã chữ), `docs/STATE.md` dòng P4.
- **Luật:** `docs/tasks/antigravity-test-log-prompt.md` mục 1 (luật) và mục 3 (mẫu mục `ISSUES.md`). Phần chuẩn bị theo `START.md` ("test-log": ghi log thẳng `main`). Mã mới tiếp theo số AG cuối trong file.

## Dữ liệu thử

- **Phần 1, luôn làm (không có dữ liệu khách):** 6 file `.DAT` trong `backend/tests/fixtures/knitpaint_dat/` (kể cả `compress_off/`), và các `.DAT` tự sinh bằng `backend/engine/dat_io.py` hoặc `samples/` nếu cần trường hợp biên.
- **Phần 2, David đã mở quyền đọc `customer/` (16/12, `scripts/antigravity/agy-permissions.json`; David chạy lại `install-permissions.ps1` trên máy để có hiệu lực):** 12 `.DAT` 12G `MAU 1` đến `MAU 12` trong `pm.zip` (nguồn: `docs/tham-khao/bo-tai-lieu-g0-07-12.md` mục 1), giải nén ở `customer/` (nếu chưa có). Prompt test-log cấm đụng `customer/` nhưng phiếu này được David cho phép đọc; công cụ `write_file` vào `customer/` vẫn bị chặn, kết quả ghi bằng lệnh (`-o customer/_out`). Nếu vẫn bị chặn đọc thì DỪNG Phần 2, ghi "Phần 2 chưa làm: bị chặn quyền `customer/`" vào mô tả PR, KHÔNG tìm cách vòng, KHÔNG copy file khách ra ngoài `customer/`.
- Với dữ liệu khách: kết quả (`.DAT` mới, PNG, báo cáo) chỉ ghi trong `customer/_out/`; KHÔNG commit, KHÔNG đưa ảnh khách vào `docs/test-log/img/`, KHÔNG dán nội dung ô/ảnh khách vào `ISSUES.md` (chỉ ghi tên file `MAU n`, số mảnh, mã lỗi, số liệu tổng).

## Việc (không sửa code app, chỉ chạy và ghi)

1. **Lập bảng đầu vào.** Với từng file: `python -m engine.dat_text FILE --list` (chạy trong `backend/`) và `POST /api/dat/inspect` (chạy backend thật). Kiểm hai đường cho ra CÙNG danh sách mảnh (số mảnh, vị trí, kim × hàng, số ô từng mã). Lệch thì là lỗi.
2. **Ghi chữ, đường vui.** Mỗi mảnh ghi được: ghi chữ `KNIT`, `TÂM`, `HÙNG` bằng CLI và API (mặc định, rồi `--panel` khi nền gân mã 1 và 2). Sau mỗi lần kiểm bằng cách ĐỘC LẬP với `dat_text` (đọc lại bằng `dat_io.read_dat` hoặc `python -m engine.dat2png`): (a) số ô đổi ngoài khung chữ phải bằng 0; (b) khổ bản vẽ, vùng Option Line, bảng màu không đổi; (c) mã dùng làm chữ đã có sẵn trong bản vẽ gốc; (d) `report.diff`, `letter_cells`, `text_box` khớp với số ô đổi thật; (e) `before_png`/`after_png` nhìn đúng chỗ khung chữ. Mở PNG xem bằng mắt ít nhất 3 file.
3. **Giá trị biên và lỗi.** Mỗi mục: ghi lệnh, mã HTTP/thông báo thật, và nói rõ có đúng với `dat_text.py`/`dat.py` hay không (thông báo sai hướng dẫn, 500 thay vì 4xx, treo, ghi file hỏng đều là lỗi):
   - chữ rỗng, 40 và 41 ký tự, khoảng trắng đầu/cuối, chữ thường, chữ có dấu tiếng Việt (gõ dạng NFC và NFD), ký tự không có trong font (số, `@`, emoji);
   - `stroke_x`/`stroke_y` ở 1, 2, 6, 7; `spacing` 0 và 5;
   - `piece` không tồn tại, thiếu `piece` khi nhiều mảnh, chỉ `x` mà không `y`, `x`/`y` ngoài vùng kim, chữ tràn mép mảnh;
   - `ink` là 0, mã chưa có trong bản vẽ, trùng mã nền, mã 100 trở lên; `allow_structure_change` bật/tắt trên nền mã 3, 51, 52;
   - `rotate180`, `panel` trên nền không phải mã 1/2;
   - file rỗng (400), quá 8 MB (413), file không phải `.DAT` hoặc `.DAT` cắt cụt/hỏng (422 hay 500?), tên file có dấu, khoảng trắng, đường dẫn kiểu Windows (`filename` trả về);
   - ghi chữ hai lần liên tiếp lên kết quả lần trước (file `-KNITAI.DAT` làm đầu vào); gửi cùng yêu cầu hai lần cho ra cùng byte hay không.
4. **Đối chiếu tài liệu.** So thông báo và quy tắc thực tế với mục A5 spec (quy tắc mã chữ 16/12), docstring đầu `dat_text.py` và `docs/STATE.md` dòng P4: chỗ nào tài liệu nói khác code thì ghi mục "Tài liệu lệch code". Kiểm số liệu STATE ("56 ghi được, 15 phải bật cho phép, 36 từ chối" trên `pm.zip`) chỉ khi làm được Phần 2; khác số thì ghi số đo được.
5. **Chạy test:** `cd backend && pytest -q tests/test_dat_text.py` (và `pytest -q` nếu máy kịp), ghi số pass/fail/skip.

## Ghi kết quả

- Mỗi lỗi hoặc điểm lạ thành một mục `AG-0xx` trong `docs/test-log/ISSUES.md` theo mẫu mục 3 của prompt test-log (trạng thái "Mới"; trùng thì thêm dòng "Gặp lại ngày ..."). Loại: `Bug`, `Đề xuất sửa`, `Thiếu test`, hoặc `Tài liệu lệch code`. Lỗi làm hỏng `.DAT` (ghi ngoài khung chữ, đổi Option Line, file KnitPaint không mở được) là Mức độ "Nghiêm trọng". Tiêu đề mục ghi tiền tố `P4:`.
- Thêm `docs/test-log/p4-thu-ghi-chu-<YYYY-MM-DD>.md`: bảng mỗi dòng một phép thử (mục việc | lệnh | kết quả | đạt/lỗi/lạ | mã AG), cuối file 3 đến 5 dòng tóm tắt cho David (bao nhiêu phép thử, bao nhiêu lỗi theo mức độ, cái nặng nhất). File này không chứa dữ liệu khách.
- `ISSUES.md` và `docs/test-log/img/` ghi thẳng `main`; file `p4-thu-ghi-chu-*.md` đi nhánh `ag/test-002` + 1 PR. Mô tả PR ghi: tên máy, số phép thử, số pass/fail của pytest, các mã AG mới, Phần 2 làm hay bị chặn.

## KHÔNG làm

- Không sửa code (`backend/`, `frontend/`), `stitch-codes.json`, `option-lines.json`, spec, `CLAUDE.md`, phiếu khác; không đổi trạng thái mục AG cũ.
- Không đoán ý nghĩa mã máy, không kết luận "dệt được/không dệt được" (chưa dệt kiểm chứng, nhãn "thử nghiệm" của P4); chỉ ghi điều đo được.
- Không mở file kết quả bằng KnitPaint (không có trên máy chạy phiếu); mục "mở được trong KnitPaint" ghi là "chưa kiểm" cho David.
- Không commit `.DAT`, ảnh, báo cáo sinh từ file khách; không gửi file khách lên dịch vụ online.

## Tiêu chí đạt

Bảng ghi chú đủ mọi mục 1–5 (mục nào không làm được ghi lý do); mỗi dòng "lỗi/lạ" có mã AG và bằng chứng chạy lại được; số pass/fail pytest ghi rõ; diff PR chỉ là `p4-thu-ghi-chu-*.md`; `git status` sạch file rác; không có file hay ảnh khách trong git.
- **Bước cuối (Dash Knit):** chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
