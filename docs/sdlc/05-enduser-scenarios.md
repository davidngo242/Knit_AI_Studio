# Kịch bản End-user: thợ/nhân viên mẫu không biết vẽ

Mục đích: xem người thật có làm được không cần hướng dẫn miệng. Người quan sát ghi: làm được (Y/N), thời gian, chỗ do dự, câu hỏi họ hỏi. **Đây là việc của người thật**; Claude chỉ chuẩn bị và ghi nhận, không tự điền "đạt".

## Chuẩn bị
- Máy xưởng Win 10/11, Chrome/Edge. App mở sẵn ở Thư viện, có 2–3 mẫu cũ (không phải mẫu khách nhạy cảm).
- Ảnh/logo thử: 1 logo 2 màu, 1 ảnh chụp mảnh Jacquard 3 màu.
- Dặn người thử: "Cứ làm như bình thường, em không chỉ gì cả. Chỗ nào không hiểu thì nói to."
- Chấm bài: không hỏi gợi ý trước 2 phút kể từ lúc họ kẹt.

## E1: Làm bo cổ polo 12G từ logo khách (mục tiêu ≤ 15 phút)
1. Mở app, bấm tạo mẫu mới từ ảnh, chọn logo.
2. Chọn bo cổ 12G (40×8 cm), nhận 3 phương án, chọn cái trông ổn nhất.
3. Đọc cảnh báo; sửa 1 chỗ bằng bút (ví dụ nét chữ bị đứt).
4. Kiểm lỗi cho tới khi hết lỗi đỏ.
5. Xuất gói, tìm file BMP trong zip.
Câu hỏi sau: "Phương án 1/2/3 khác nhau chỗ nào?" "Cảnh báo float nghĩa là gì, em làm gì tiếp?" "Em có tin lưới này nạp máy được không? Vì sao?"

## E2: Biến tấu mẫu cũ (mục tiêu ≤ 10 phút)
1. Mở mẫu cũ trong Thư viện, chọn Biến tấu.
2. Đổi bảng màu (ví dụ "đổi màu Noel"), chọn phương án.
3. Lưu thành mẫu mới, kiểm mẫu gốc không đổi.

## E3: Mẫu Jacquard 7G từ ảnh chụp (mục tiêu ≤ 15 phút)
1. Tạo mới từ ảnh chụp, 7G, giảm về 3 màu.
2. Dùng Studio Cơ bản, kéo thanh trượt Độ sạch cho tới khi gọn.
3. Bật Vân sợi len để xem mockup, chụp gửi "khách".
4. Xuất gói và phiếu thông số, in phiếu.

## E4 (chuyên sâu, cho người đã biết KnitPaint, ≤ 10 phút)
Chuyển Chuyên sâu, sửa từng mũi một vùng, kiểm lỗi, xuất. So cảm giác với KnitPaint: thiếu gì mà họ cần ngay.

## E5: Cài đặt AI (David)
Vào Cài đặt, hiểu mặc định là Bộ luật; thử kết nối Gemini/Ollama nếu có khóa; thử ngắt. Ghi: thông báo có đủ hiểu không.

## Thang đo (ghi vào `docs/tasks/ag-reports/`)
| Chỉ số | Đạt |
|---|---|
| Hoàn thành E1–E3 không cần hướng dẫn miệng | ≥ 1 thợ không biết vẽ, cả 3 kịch bản |
| Số lần kẹt phải hỏi | ≤ 2 mỗi kịch bản |
| Hiểu cảnh báo bằng lời của mình | Giải thích đúng ý ≥ 2/3 loại cảnh báo |
| Tin tưởng mức nạp máy | Ghi nguyên văn, không chấm điểm |

## Việc chỉ xưởng làm được (ghi rõ trong báo cáo)
1. Nạp gói BMP từ E1/E3 vào KnitPaint/APEX3 (và HQ-PDS/KnitCAD nếu có) và báo mở được không, màu đúng không, kích thước đúng không.
2. Dệt thử 1 mảnh; đo mật độ Wale × Course thật để chốt `pending_workshop`.
3. Cho biết float bao nhiêu mũi thì phải xử lý ở 7G và 12G.
