"""Engine xử lý lưới dệt kim phẳng (spec A2).

Thứ tự bắt buộc (đảo thứ tự sẽ sinh viền màu giả và báo float sai):
    1. resample     – bù tỷ lệ cỡ kim (K2)
    2. quantize     – giảm màu CIELAB, ép màu/hàng (K3, K4, K5)
    3. denoise      – khử nhiễu CCA + Mode filter (K6, K7)
    4. float_check  – quét RLE phát hiện float (K8)
    5. export_pack  – xuất .bmp + Tech Sheet (EX4, EX5)

Quy ước dữ liệu: lưới màu là mảng numpy 2D `int` kích thước (số hàng, số kim),
mỗi phần tử là chỉ số màu trong bảng màu sợi; hàng 0 là hàng trên cùng màn hình (hàng dệt
cuối cùng), giống frontend, API và bmp_export. Số hàng hiển thị cho người dùng là hàng dệt đếm
từ dưới lên, bắt đầu từ 1 (locate.knit_row_no). Riêng subpatterns.build_text và shaping trả
kết quả theo thứ tự dệt (phần tử 0 = hàng dệt đầu tiên), cần lật dọc trước khi ghép vào lưới.
"""

PIPELINE_ORDER = ("resample", "quantize", "denoise", "float_check", "export_pack")
