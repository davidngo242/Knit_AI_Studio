---
name: rea
description: Dịch ngược/đọc mã exe, dll của KnitPaint (hoặc phần mềm xưởng có bản quyền) bằng REA + Ghidra để đánh giá định dạng file. Dùng khi David bảo "dịch ngược", "xem mã thật", "rea".
---

# REA: dịch ngược khi đánh giá (KnitAI)

David cho dùng (09/12/2026) **chỉ khi cần đánh giá**, trên bản có bản quyền của xưởng. Mặc định vẫn ưu tiên file dữ liệu (`.DAT`, `.flg`) và bài thử hộp đen. Đọc `docs/tham-khao/rea-dich-nguoc.md` trước.

## Quy tắc
- Giải nén bộ cài vào thư mục tạm (ngoài repo). Không commit exe/dll, không chép mã dịch ngược vào repo.
- Ghi kết quả vào `docs/ky-thuat/` kèm nhãn tin cậy (Đã kiểm chứng / Chưa biết). Nêu rõ cái gì chỉ là suy luận.
- Chỉ chạy được trên Linux x64 (máy cloud). Bộ cài nằm ở `/mnt/project-files/*.zip` (KnitPaint.zip, SHIMA SEIKI.zip...).

## Cách chạy
```
scripts/rea.sh setup                       # lần đầu, ~1 phút (JDK 25 + Ghidra 12.2 vào ~/.cache/knitai-rea)
scripts/rea.sh info <file>                 # metadata, không cần Ghidra
scripts/rea.sh search <file> <regex>       # tìm chuỗi (lần đầu phân tích ~2 phút, sau dùng snapshot)
scripts/rea.sh procs <file> <regex>        # tìm tên hàm
scripts/rea.sh xrefs <file> <địa chỉ>      # tham chiếu tới địa chỉ
scripts/rea.sh decompile <file> <địa chỉ>  # mã giả của hàm
scripts/rea.sh run <lệnh rea khác...>
```

## Đã biết (09/12)
- `slogica.dll` (Delphi, thư viện ảnh của Paint) có bộ lọc `Dat 8Bpp` / `Dat 7Bpp` (chuỗi tại 0x5F0E30, 0x5F1DD0, 0x5F1DE8).
- Chuỗi `LZSS` không có dạng chữ trong exe/dll của `KnitPaint.zip`; chưa định vị hàm LZSS hay bảng màu.
