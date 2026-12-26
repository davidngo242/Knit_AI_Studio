import type { Route } from "./store";

export const HELP: Record<Route, { t: string; p: string; c: string[]; ai: string[]; o: string[] }> = {
  "thu-vien": {
    t: "Thư viện mẫu",
    p: "Tìm lại mẫu cũ trong vài giây, mở để sửa tiếp, hoặc biến tấu thành mẫu mới. Mỗi mẫu là một thư mục trong thư mục thư viện (chọn ở Cài đặt); SQLite chỉ là chỉ mục để tìm nhanh.",
    c: ["Tìm theo tên, khách, thẻ; chọn nguồn (mẫu vẽ trong app hoặc .DAT tải lên); lọc 7G/12G; sắp xếp.", "Thẻ mẫu: ảnh lưới thật, kim × hàng, trạng thái Nháp/Đã xuất.", "Mở, Biến tấu, Xóa (có hỏi lại).", "Nạp .DAT có sẵn: file gốc giữ nguyên trong kho; mở mẫu để ghi chữ bo cổ, sửa từng mũi, xem cỡ từng mảnh, lưu bản mới.", "Kho họa tiết: cắt từ .DAT cũ hoặc thêm từ ảnh."],
    ai: ["Không có AI ở màn này."],
    o: ["Quyền xem theo khách hàng (để bản sau).", "Sửa cỡ và nhảy size thẳng trên .DAT là việc v1.5."],
  },
  "tao-moi": {
    t: "Tạo mẫu mới (4 bước)",
    p: "Chọn áo trước, rồi mới tới hoa văn. Mỗi bước một quyết định; dùng mặc định thì 4 cú bấm là có lưới.",
    c: ["Bước 1: chọn áo và cỡ kim cho thân; cỡ khác thói quen của áo thì có cảnh báo.", "Bước 2: bộ mảnh gợi ý theo áo (bỏ tick mảnh không làm), số đo S/M/L/XL, chọn mảnh vẽ hoa văn trước; số kim × hàng tính ngay theo hồ sơ máy.", "Bước 3: chọn nguồn (ảnh / kho mẫu / mô tả).", "Bước 4: nạp ảnh, chọn mẫu gốc + câu biến tấu, hoặc gõ mô tả."],
    ai: ["Bộ mảnh và số đo theo size là gợi ý của bộ luật (số tạm, chờ bảng size của xưởng); sửa tay từng dòng được.", "AI đọc câu mô tả tiếng Việt và rút ra họa tiết, màu, chữ.", "Khung “AI hiểu là” cho thấy từng ý AI hiểu và module nào đã hiểu (bộ luật tích hợp hoặc module đã kết nối).", "Ý AI chưa hỗ trợ được báo lại, không đoán bừa."],
    o: ["Mật độ hàng 7G/12G còn là số tạm (P1 câu 3).", "Lịch tăng giảm mũi từng hàng xem ở Studio, bước Bố trí › tab Mảnh; mật độ đo từ miếng thử ở Cài đặt › Thư mục và máy."],
  },
  "dang-tao": {
    t: "AI đang dựng lưới",
    p: "Cho thấy từng bước theo đúng thứ tự phần mềm và ai làm bước nào.",
    c: ["Các bước có trạng thái chờ / đang chạy / xong.", "Nút hủy quay về bước 4, giữ nguyên đầu vào."],
    ai: ["Bước dựng lưới (resample, quantize, denoise, kiểm sợi dài mặt sau) do phần mềm làm, không phải AI: cùng đầu vào luôn ra cùng lưới."],
    o: [],
  },
  "phuong-an": {
    t: "Chọn phương án",
    p: "AI không tự quyết thay người: đưa 3 phương án đánh đổi chi tiết ↔ dễ dệt, số liệu đếm thật trên lưới.",
    c: ["Mỗi thẻ: ảnh lưới, số màu, số chỗ sợi dài mặt sau, màu tối đa/hàng, lỗi mũi.", "Tạo lại đổi mức làm sạch."],
    ai: ["Nhãn “AI khuyên dùng” chọn theo luật: ít lỗi nhất mà vẫn giữ nhiều màu nhất, lý do ghi ngay dưới thẻ.", "Mũi bắt sợi ở phương án B và C do phần mềm chèn theo luật chia đều."],
    o: [],
  },
  studio: {
    t: "Studio",
    p: "Vẽ và sửa ngay trên miếng vải. Cơ bản: vẽ, tô, thêm hoa văn, phần mềm tự kiểm. Chuyên sâu: sửa từng mũi bằng mã 0–255 như KnitPaint.",
    c: ["Trên: tên áo, 5 bước, Lưu, Tiếp. Nút ba chấm: Xuất xưởng, đổi nền, phím tắt.", "Trái: Vẽ, Tô, Hoàn tác, Thêm (lấy màu, kéo, mẫu dệt, hoa văn).", "Trên vải: đổi Cơ bản/Chuyên sâu, 5 kiểu xem, Tùy chỉnh.", "Dưới vải: các mảnh của áo và cuộn len; Thêm sợi để thêm màu.", "Bảng phải: hiện khi chọn một hình, và ở bước Cách dệt, Kiểm tra."],
    ai: ["Kiểm lỗi (sợi dài mặt sau, mũi bắt sợi liền nhau, số màu/hàng, bo) do phần mềm làm sau mỗi lần sửa.", "Nút “AI giải thích” hỏi module AI vì sao lỗi và cách sửa; AI chỉ giải thích, không tự sửa lưới.", "“Tự chèn mũi bắt sợi” là luật chia đều của engine, không phải AI."],
    o: ["Bảng mã KnitPaint thật của xưởng.", "Ai được vào chế độ Chuyên sâu."],
  },
  "ao-3d": {
    t: "Áo 3D",
    p: "Cái áo là bản gốc: đặt hoa văn ngay trên áo đang mặc, máy tính ra lưới mũi của từng mảnh theo size và cỡ kim. Mảnh, màu, hoa văn dùng chung với Studio.",
    c: ["Áo mặc trên ma nơ canh nam hoặc nữ size S–XL; kéo hoa văn để dời, kéo chỗ trống để xoay, xem độ căng.", "Mảnh phẳng và ô soi mũi: đúng lưới sẽ mở ở Studio.", "Từ ảnh: kéo 4 góc trên ảnh vải, nhập cỡ thật, ra hoa văn vector.", "Nút Sửa từng mũi ở Studio; ở Studio có nút Xem trên áo 3D để đưa phần đã sửa về áo.", "Bảng bên có bốn tab: Kiểu áo (màu, cổ, size), Hoa văn (hình có sẵn, từ ảnh, từ mẫu đã vẽ), Cách dệt (cỡ kim, mặt trong, kiểm áo), Người mặc.", "Bấm tên áo ở đầu màn để đổi tên, làm áo mới, lưu thành mẫu khác hoặc mở áo đã lưu.", "Kiểm cả áo: tự chèn mũi bắt sợi và chạy bộ kiểm của Studio cho ba mảnh và bo cổ; bấm một mục thì áo xoay tới đúng chỗ.", "Xuất cả áo: một gói .zip, mỗi mảnh một .DAT riêng, có cả bo cổ."],
    ai: ["Đọc ảnh và may áo là thuật toán tất định, chạy trên máy này; ảnh không gửi đi đâu."],
    o: ["Mới có áo cổ tròn tay dài.", "Độ rũ và độ căng là số giả định, chờ đo vải thật.", "Bắp tay, cổ, dài tay của ma nơ canh còn là ước lượng.", "Bo cổ chưa vẽ hoa văn được trên áo 3D."],
  },
  xuat: {
    t: "Xuất xưởng",
    p: "Cửa cuối trước khi gửi thợ máy. Checklist tính lại từ lưới; lỗi đỏ khóa nút tạo gói. Máy chủ kiểm lại giới hạn cứng trước khi ghi BMP.",
    c: ["Checklist xanh/vàng/đỏ có nút làm tiếp.", "Gói .zip: BMP 8-bit, phiếu thông số PDF (lùi về HTML nếu máy chủ thiếu reportlab), ảnh mô phỏng PNG, lưới JSON.", "Ô nhập mã sợi theo kho."],
    ai: ["Không có AI quyết định ở màn này; mọi kiểm tra là luật tất định."],
    o: ["Chỉ APEX3 / KnitPaint đã nạp thử BMP 8-bit, mã từ 1 (G0 09/12); HQ-PDS và Raynen chưa.", "Vùng ngoài hình mảnh ghi mã gì (đang tạm là số màu + 1, chờ xưởng chốt)."],
  },
  "bang-size": {
    t: "Cài đặt › Bảng size xưởng",
    p: "Rộng khổ phẳng S, M, L, XL của xưởng cho từng loại mảnh.",
    c: ["Một dòng đủ 4 size thì chọn được ở Studio › Nhảy size của mẫu .DAT.", "Lưu trong thư mục thư viện nên các máy dùng chung."],
    ai: ["Không có AI ở màn này."],
    o: ["Chưa có bảng thật của xưởng.", "Tính dáng & nhảy size (số đo) chưa dùng bảng này."],
  },
  "ma-no-canh": {
    t: "Cài đặt › Số đo ma nơ canh",
    p: "Chọn chuẩn số đo người cho size Phổ thông ở Áo 3D.",
    c: ["Chọn Việt Nam, Châu Âu hoặc Nhật", "Sửa từng số, hoặc về số chuẩn"],
    ai: [],
    o: ["Chỉ đổi dáng ma nơ canh, không đổi mảnh dệt"],
  },
  "thu-muc": {
    t: "Cài đặt › Thư mục và máy",
    p: "Nơi lưu thư viện mẫu và máy dệt mặc định.",
    c: ["Đường dẫn thư mục thư viện: ổ máy, ổ mạng hoặc Google Drive.", "Quét lại thư viện khi chỉ mục lệch.", "Thẻ máy mặc định (số liệu tạm)."],
    ai: ["Không có AI ở màn này."],
    o: ["Chọn máy khác chưa có."],
  },
  "cai-dat": {
    t: "Kết nối AI",
    p: "Chọn module AI cho từng việc. Không kết nối gì thì app vẫn chạy bằng bộ luật tích hợp, miễn phí.",
    c: ["Danh sách module: chi phí, quyền riêng tư, ô nhập địa chỉ/khóa.", "Kiểm tra kết nối: gọi thử một câu mẫu, đo thời gian.", "Chọn module cho “Hiểu mô tả” và “Giải thích lỗi”."],
    ai: ["Khóa API chỉ lưu ở máy chủ của xưởng, không gửi về trình duyệt.", "Module ngoài lỗi hoặc hết giờ thì tự quay về bộ luật và ghi lý do."],
    o: ["Có dùng dịch vụ trả phí hay không là quyết định của xưởng."],
  },
};

/** Áo 3D, cách Từng bước. */
export const QUICK_HELP: (typeof HELP)[Route] = {
  t: "Áo 3D: từng bước",
  p: "Đường có dẫn cho người mở app lần đầu: bốn màn, mỗi màn một việc, làm ra một chiếc áo hoàn chỉnh.",
  c: ["Chọn áo: kiểu cổ, người mặc, size.", "Chọn hình: hình có sẵn, tả bằng lời, hoặc từ ảnh.", "Đổi màu: bấm một bảng màu, hoặc đổi riêng màu áo, màu hình, màu cổ.", "Mặc thử: xoay áo, kéo hình, đổi cỡ, đặt một hình hay vòng quanh, rồi Lưu.", "Áo đã lưu nằm ở Thư viện (nhãn Vẽ 3D), sửa tiếp được ở Chi tiết và Studio."],
  ai: ["Bộ luật đọc câu mô tả và vẽ hình; từ chưa hiểu thì báo lại, không đoán.", "Hình Bộ não vẽ được đưa vào kho họa tiết khi bấm Lưu áo, nhãn chưa dệt thử."],
  o: ["Mới có áo chui đầu tay dài, 12G.", "Mỗi áo một hình; thêm hình ở Chi tiết."],
};
