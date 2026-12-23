"""Engine xử lý lưới dệt kim phẳng (spec A2).

Thứ tự thực thi thật (app/api/grid.py, POST /api/grid/from-image; đảo thứ tự sẽ sinh viền màu
giả và báo float sai):
    1-2. color_vote – K2 + K3 (image_to_labels): giữ 4 × 4 điểm mỗi mũi, Bilateral Filter, tách màu
                      CIELAB trên các điểm này, nhập sắc độ do ánh sáng, bỏ màu lai ở mép, rồi mỗi
                      mũi lấy màu chiếm nhiều điểm nhất
    3. denoise      – K6, K7: khử cụm nhỏ CCA, lọc Mode giữ nét
    4. quantize     – K5: ép số màu/hàng (enforce_row_color_limit) chạy SAU khử nhiễu để bước lọc
                      không làm hàng vượt lại giới hạn cò sợi
    5. float_check  – K8: quét RLE phát hiện float (locate.check_grid)
    6. export_pack  – xuất .bmp + Tech Sheet (EX4, EX5)
K4 (map_to_yarn_palette) có hàm nhưng chưa nối API/UI.
Họa tiết từ ảnh vào kho (motif_blocks.from_image) cũng dùng color_vote. resample_to_grid và quantize_lab
(thu về 1 điểm/mũi rồi K-Means) chỉ còn là đường dự phòng ở đó khi hình quá nhạt so với nền.

Tạo mẫu mới từ ảnh gọi /api/grid/from-image, chỉ lấy bước 1-2 (tắt 3, 4): khử chấm lẻ và số màu đi theo
từng phương án ở frontend/src/lib/knit/variants.ts. Hình tự vẽ từ mô tả vẫn tách màu trên trình duyệt
(frontend/src/lib/knit/engine.ts).

Quy ước dữ liệu: lưới màu là mảng numpy 2D `int` kích thước (số hàng, số kim),
mỗi phần tử là chỉ số màu trong bảng màu sợi; hàng 0 là hàng trên cùng màn hình (hàng dệt
cuối cùng), giống frontend, API và bmp_export. Số hàng hiển thị cho người dùng là hàng dệt đếm
từ dưới lên, bắt đầu từ 1 (locate.knit_row_no). Riêng subpatterns.build_text và shaping trả
kết quả theo thứ tự dệt (phần tử 0 = hàng dệt đầu tiên), cần lật dọc trước khi ghép vào lưới.
"""

# Thứ tự bước (resample, quantize nay làm chung ở color_vote);
# riêng K5 (quantize.enforce_row_color_limit) chạy sau denoise.
PIPELINE_ORDER = ("resample", "quantize", "denoise", "float_check", "export_pack")
