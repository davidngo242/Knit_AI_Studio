# 02 · Design

Nguồn: `docs/ui-ux/mockup.html` (prototype đã duyệt). Bản thật giữ nguyên CSS, bố cục và luồng của prototype; chỉ thêm phần thể hiện AI và màn Kết nối AI.

## Luồng
Thư viện → Tạo mới (3 bước) → Đang dựng → Chọn 1 trong 3 phương án → Studio → Xuất xưởng. Cài đặt › Kết nối AI mở từ thanh trái.

## Quy ước hiển thị "AI làm gì, engine làm gì"
| Chỗ | Nhãn | Ý nghĩa |
|---|---|---|
| Bước 2 (mô tả, biến tấu) | Khung "AI hiểu là" + dòng "Hiểu bởi …" | Mỗi chip là một ý AI rút ra. Chip xanh đậm kèm tên module = module ngoài điền; còn lại do bộ luật. Chip vàng "Chưa hiểu: …" = AI không đoán bừa |
| Bước 3 | Nhãn "AI điền" cạnh Hình mảnh / Cỡ kim / Kích thước | Điền từ câu mô tả, người dùng sửa được |
| Đang dựng | Nhãn "Engine" từng bước | Thuật toán tất định, cùng đầu vào ra cùng lưới |
| Phương án | "AI khuyên dùng" + dòng "Vì sao" | Chọn theo luật: ít lỗi nhất, hòa thì giữ nhiều màu |
| Studio › AI kiểm | Nút "AI giải thích" | Hỏi module AI vì sao lỗi và cách sửa; không tự sửa lưới |
| Kết nối AI | Thẻ module: loại, chi phí, quyền riêng tư, trạng thái | Kết nối / Kiểm tra kết nối / Ngắt; chọn module cho từng việc |

## Trạng thái
Mất máy chủ: dải đỏ trên cùng + nút Thử lại; tạo mới và Studio vẫn chạy (engine trong trình duyệt, bộ hiểu mô tả rút gọn), lưu/xuất bị khóa có lời nhắc.
