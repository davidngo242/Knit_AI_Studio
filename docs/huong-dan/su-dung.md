# Hướng dẫn sử dụng KnitAI Studio

Nguồn của tab "Cách dùng" trong popup Hướng dẫn. Viết cho người dùng phần mềm, không viết cho người lập trình. Ảnh chụp bằng `frontend/scripts/shoot-guide.mjs`; giao diện đổi thì chụp lại và sửa danh sách số bên dưới ảnh.

## KnitAI làm được gì {#bat-dau}

Bạn chọn áo, đặt hình, đổi màu, xem áo mặc trên người, rồi tải một gói file cho thợ máy. Không cần biết vẽ lưới.

![Các mục ở thanh bên](bat-dau.jpg)

1. **Thư viện mẫu:** mẫu đã lưu của xưởng.
2. **Studio:** chỉnh từng mảnh dệt trên lưới mũi.
3. **Áo 3D:** làm áo trên ma nơ canh.
4. **Xuất xưởng:** kiểm lần cuối và tải gói cho thợ máy.
5. **Cài đặt:** kết nối AI, bảng size, số đo ma nơ canh, thư mục và máy.
6. **Hướng dẫn:** mở popup này, đúng mục của màn đang xem.

## Áo đầu tiên trong 5 phút {#ao-dau-tien}

Vào **Áo 3D**, chọn **Từng bước**.

1. **Chọn áo:** bấm một áo mẫu, hoặc **Tự chọn từ đầu** để chọn kiểu cổ, người mặc, size.
2. **Chọn hình:** hình có sẵn, tả bằng lời, hoặc lấy từ ảnh.
3. **Đổi màu:** bấm một bộ phối màu, hoặc đổi riêng màu áo, màu hình, màu cổ.
4. **Mặc thử:** xoay áo, kéo hình cho đúng chỗ, rồi bấm **Lưu**. Áo đã lưu nằm trong Thư viện mẫu.

## Thư viện mẫu {#thu-vien}

Tìm lại mẫu cũ, sửa tiếp hoặc làm mẫu mới từ nó.

![Màn Thư viện mẫu](thu-vien.jpg)

1. **Tìm kiếm:** theo tên mẫu, khách hàng hoặc thẻ. Bên cạnh là bộ lọc nguồn và cỡ kim.
2. **Tạo mẫu mới:** bấm rồi chọn **Vẽ mới** (bốn bước, từ ảnh, mẫu cũ, câu mô tả hoặc áo trơn), **Từ mẫu đã dệt đạt** (cách an toàn nhất) hoặc **Nạp file .DAT** (đưa file KnitPaint cũ vào, file gốc giữ nguyên).
3. **Kho họa tiết:** hình cắt từ file cũ hoặc thêm từ ảnh.

Mỗi thẻ mẫu có nút **Mở**, **Biến tấu** và xóa. Xóa luôn hỏi lại trước.

## Tạo mẫu mới {#tao-mau}

Bốn bước: chọn áo và cỡ kim, chọn mảnh và số đo, chọn nguồn hoa văn, nạp hoa văn.

![Bước 1 của Tạo mẫu mới](tao-mau.jpg)

1. **Hôm nay làm gì:** chọn việc hoặc loại sản phẩm, rồi chọn cỡ kim cho thân.
2. **Tiếp tục:** sang bước sau. Dùng mặc định thì chỉ cần bấm tiếp.

Ở bước 3, **Áo trơn / tự vẽ** bỏ qua bước 4 và mở thẳng Studio với mảnh trơn. Các cách còn lại: ở bước cuối, phần mềm đưa ra ba phương án lưới để bạn chọn: nhiều chi tiết hơn hay dễ dệt hơn.

## Áo 3D (cách Chi tiết) {#ao-3d}

Đặt hoa văn ngay trên áo đang mặc. Máy tính ra lưới mũi của từng mảnh.

![Màn Áo 3D](ao-3d.jpg)

1. **Từng bước / Chi tiết:** đổi cách làm, vẫn cùng một áo.
2. **Trước, Bên, Sau:** xoay nhanh. Cũng có thể kéo chỗ trống để xoay.
3. **Chọn mảnh:** thân trước, thân sau, tay, bo cổ (thêm bo gấu, bo tay khi dệt rời).
4. **Bốn tab:** Kiểu áo (màu, cổ, bo gấu, bo tay, size), Hoa văn, Cách dệt, Người mặc.
5. **Xuất cả áo:** một gói, mỗi mảnh một file, kèm các bo.

**Bo gấu, bo tay** chọn riêng từng chỗ: **Dệt liền**, **Dệt rời** (ra thêm mảnh bo) hoặc **Không bo**. Không bo thì máy dệt thêm 2 cm ở mép dưới để gập vào trong rồi may, vì mép dệt trơn dễ cuốn; 2 cm là số tạm. Áo dài như cũ ở cả ba cách.

Muốn sửa từng mũi thì bấm **Sửa ở Studio** trên đầu màn.

## Studio {#studio}

Chỉnh từng mảnh dệt trên hình vải. Làm lần lượt năm bước ở đầu màn: Họa tiết, Bố trí, Cách dệt, Kiểm tra, Xuất xưởng.

![Màn Studio](studio.jpg)

1. **Tiếp:** sang bước sau. Bước đang làm được tô đậm.
2. **Công cụ:** vẽ, tô, lấy màu, kéo vải, thước, hoàn tác. Mỗi bước chỉ hiện thứ cần dùng. **Thêm** mở kệ mẫu dệt và hoa văn.
3. **Cách nhìn:** vân sợi, lưới màu, lớp mũi, sợi dài hoặc song song.
4. **Các mảnh của áo:** bấm để chuyển mảnh.
5. **Cuộn sợi:** bấm để chọn màu đang vẽ, rê chuột để xem mã màu. Lấy màu trên vải thì cuộn đó được chọn luôn.
6. **Bảng của bước:** Bố trí là kệ **Thêm vào vải**, Cách dệt là **Phiếu dệt**, Kiểm tra là danh sách lỗi cần sửa.

Đổi số đo hoặc cỡ áo ở **Phiếu dệt**: bấm vào số trên hình mảnh áo, gõ số mới rồi bấm **Tính lại mảnh**.

**Thước** (phím R): bật lên là thấy ngay chiều rộng, chiều cao của mảnh.

- Bấm vào hoa văn để xem cỡ hoa văn và khoảng cách tới các mép.
- Kéo để đo chỗ khác; thước tự dính vào mép và giữ thẳng.

**Số đo thật** (bảng của Thước): dệt xong, trải phẳng mảnh, đo theo hai đường trên hình rồi gõ hai số. Chọn đo trước hay sau giặt, bấm **Lưu số đo thật**. App hiện lệch bao nhiêu % và nhớ riêng theo cỡ kim, kiểu dệt.

- **Thước theo số thật:** chỉ đổi số trên thước, mẫu giữ nguyên.
- **Tính lại mảnh theo số thật:** đổi số kim, số hàng để mảnh dệt ra đúng số đo.

**Chừa đường may** (ở Phiếu dệt, hoặc Áo 3D › Cách dệt): phần vải mỗi cạnh nằm trong đường ráp, máy cộng thêm vào mảnh. Áo mới để sẵn 0,5 cm mỗi cạnh, là số tạm. **Bù ngang**, **Bù dọc** dệt to hơn số đo theo %, để trừ co.

Chế độ **Cơ bản** đủ cho người mới. Chế độ **Chuyên sâu** hiện lưới số và cho sửa từng mũi bằng mã KnitPaint.

## Xuất xưởng {#xuat-xuong}

Bước cuối trước khi gửi thợ máy.

![Màn Xuất xưởng](xuat-xuong.jpg)

1. **Kiểm tra:** mục đạt gom một dòng, bấm để xem. Mục cần sửa hiện to, kèm nút sửa. Dòng có dấu ⓘ là điều nên đọc.
2. **Phiếu thông số:** kích thước, số kim và hàng, mật độ, máy, và bảng sợi. Gõ mã sợi của kho vào đây.
3. **Xem trước:** vải dệt hoặc lưới màu, kèm kích thước thật.
4. **Máy, mã bài, loại sợi:** mã bài được ghép vào tên file.
5. **Tạo gói .zip:** tải về bản vẽ .DAT, lớp màu .BMP, ảnh gửi khách, phiếu in và file lưới.

| Mức | Nghĩa | Làm gì |
|---|---|---|
| Đỏ | Không dệt được hoặc không ghi được file | Phải sửa, nút tạo gói bị khóa |
| Vàng | Có rủi ro | Sửa, hoặc ghi tên người chấp nhận và lý do |
| Tin | Nên biết | Đọc rồi quyết |

## Cài đặt {#cai-dat}

![Màn Thư mục và máy](cai-dat.jpg)

1. **Bốn tab:** Kết nối AI, Bảng size xưởng, Số đo ma nơ canh, Thư mục và máy.
2. **Số đo ma nơ canh:** sửa số đo người size S–XL dùng cho "Phổ thông" ở Áo 3D. Chỉ đổi hình ma nơ canh, không đổi mảnh dệt.
3. **Thư mục thư viện:** nơi lưu mẫu, có thể là ổ máy, ổ mạng hoặc Google Drive.
4. **Mật độ từ miếng thử:** nhập số đếm và số đo sau giặt để tính mật độ.

Không kết nối AI nào thì phần mềm vẫn chạy bằng bộ luật tích hợp, miễn phí.

## Hỏi nhanh {#hoi-nhanh}

| Gặp gì | Làm gì |
|---|---|
| Báo "Chưa kết nối máy chủ KnitAI" | Mở lại KnitAI Studio trên máy, rồi bấm **Thử lại** |
| Nút Tạo gói bị mờ | Đọc dòng ngay trên nút: còn mục Đỏ, hoặc còn mục Vàng chưa ký |
| "Sợi dài mặt sau" | Một màu chạy ngầm quá xa ở mặt trái, dễ móc rách. Bấm **Tự chèn mũi bắt sợi** |
| Kích thước ghi "(tạm)" | Xưởng chưa đo miếng thử. Dệt thử rồi nhập mật độ ở Cài đặt |
| Sửa nhầm | Studio có nút **Hoàn tác** |
