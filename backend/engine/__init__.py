"""Engine xử lý lưới dệt kim phẳng (spec A2).

Thứ tự thực thi thật (app/api/grid.py, POST /api/grid/from-image; đảo thứ tự sẽ sinh viền màu
giả và báo float sai):
    1. resample     – K2: thu sơ bộ INTER_AREA về ≤ PRESHRINK (4) × lưới đích, Bilateral Filter,
                      rồi INTER_AREA về đúng rows × needles
    2. quantize     – K3: giảm màu CIELAB (quantize_lab) + merge_similar_colors (gộp màu gần nhau)
    3. denoise      – K6, K7: khử cụm nhỏ CCA, lọc Mode giữ nét
    4. quantize     – K5: ép số màu/hàng (enforce_row_color_limit) chạy SAU khử nhiễu để bước lọc
                      không làm hàng vượt lại giới hạn cò sợi
    5. float_check  – K8: quét RLE phát hiện float (locate.check_grid)
    6. export_pack  – xuất .bmp + Tech Sheet (EX4, EX5)
K4 (map_to_yarn_palette) có hàm nhưng chưa nối API/UI.

Đây là engine Python (API + pytest). Web UI hiện chưa gọi /api/grid/from-image: lưới trên giao diện
dựng bằng engine riêng trên trình duyệt (frontend/src/lib/knit/engine.ts); nối UI sang API dự kiến
sau G0.

Quy ước dữ liệu: lưới màu là mảng numpy 2D `int` kích thước (số hàng, số kim),
mỗi phần tử là chỉ số màu trong bảng màu sợi; hàng 0 là hàng trên cùng màn hình (hàng dệt
cuối cùng), giống frontend, API và bmp_export. Số hàng hiển thị cho người dùng là hàng dệt đếm
từ dưới lên, bắt đầu từ 1 (locate.knit_row_no). Riêng subpatterns.build_text và shaping trả
kết quả theo thứ tự dệt (phần tử 0 = hàng dệt đầu tiên), cần lật dọc trước khi ghép vào lưới.
"""

# Thứ tự module lần đầu được gọi; riêng K5 (quantize.enforce_row_color_limit) chạy sau denoise.
PIPELINE_ORDER = ("resample", "quantize", "denoise", "float_check", "export_pack")
