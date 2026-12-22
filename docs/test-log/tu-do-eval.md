# Bộ câu gõ tự do (bước Mô tả hoa văn)

- Đo: 20/12/2026 20:49 (giờ VN), commit gốc `cec75b5` cộng thay đổi của PR này.
- Chế độ: offline, bộ luật + kho họa tiết, không model ngôn ngữ, không model nhúng (`KNITAI_AI_PROVIDER=rules`). Không tính vào mốc G1 17/20.
- Lệnh: `backend/.venv/bin/python scripts/eval/tu_do_eval_run.py --md docs/test-log/tu-do-eval.md`
- **Vòng A** (kho chỉ có khối dựng sẵn): **20/20**. **Vòng B** (thêm khối tuần lộc từ ảnh): **4/4**.

| Mã | Câu | Loại | Kết quả | Thực tế (rút gọn) |
|---|---|---|---|---|
| T01 | `ao len 7g bong tuyêt do trang` | câu lẫn có dấu và không dấu | Đạt | motif='snow', motif_found=True, piece='body', gauge='7G', colors=['#b3362f', '#f6f5ef'] |
| T02 | `bông tuyêt đỏ trắg` | gõ sai 2 chỗ | Đạt | motif='snow', motif_found=True, colors=['#b3362f', '#f6f5ef'] |
| T03 | `snowflakes red and white` | tiếng Anh | Đạt | motif='snow', motif_found=True, colors=['#b3362f', '#f6f5ef'] |
| T04 | `bo co polo 12g soc ngang xanh navy` | không dấu | Đạt | motif='stripe', motif_found=True, piece='polo', gauge='12G', palette_id='navy', colors=['#1f3a5f', '#efe6d2'] |
| T05 | `bo coo polo kẻ caro` | gõ sai hình mảnh | Đạt | motif='check', motif_found=True, piece='polo', colors=['#1f3a5f', '#efe6d2'] |
| T06 | `than ao zic zac den trang` | không dấu, tách từ khác | Đạt | motif='diamond', motif_found=True, block_id='seed-zigzag', piece='body', palette_id='bw', colors=['#1d1d1f', '#f5f5f0'] |
| T07 | `bo cổ 12G hình ngôi xao vàng nền đỏ` | gõ sai họa tiết, màu nền | Đạt | motif='diamond', motif_found=True, block_id='seed-ngoi-sao', piece='polo', gauge='12G', colors=['#b3362f', '#d9a441'] |
| T08 | `khăn quàng cây thông noel` | họa tiết kho + bảng màu | Đạt | motif='snow', motif_found=True, block_id='seed-cay-thong', piece='scarf', palette_id='noel', colors=['#b3262e', '#f5f1e6'] |
| T09 | `ao len hoa tiet cham bi nen trắg xanh navy` | không dấu + gõ sai màu nền | Đạt | motif='diamond', motif_found=True, block_id='seed-cham-bi', piece='body', palette_id='navy', colors=['#f6f5ef', '#1f3a5f'] |
| T10 | `áo len hình chữ thập đỏ` | họa tiết bộ luật chưa có | Đạt | motif='text', motif_found=True, block_id='seed-chu-thap', piece='body', colors=['#b3362f', '#1f3a5f'] |
| T11 | `christmas tree sweater green red` | tiếng Anh, từ đồng nghĩa | Đạt | motif='snow', motif_found=True, block_id='seed-cay-thong', palette_id='noel', colors=['#b3262e', '#f5f1e6'] |
| T12 | `polka dot navy` | tiếng Anh | Đạt | motif='diamond', motif_found=True, block_id='seed-cham-bi', palette_id='navy', colors=['#1f3a5f', '#efe6d2'] |
| T13 | `áo có con mèo` | kho chưa có: báo thiếu, không bịa | Đạt | motif='diamond', colors=['#1f3a5f', '#efe6d2'], missing=['mèo'] |
| T14 | `áo sát nách 7G hình tuần lộc đỏ kem` | như G1 Q07, kho chưa có tuần lộc | Đạt | motif='diamond', piece='vest', gauge='7G', colors=['#b3362f', '#efe6d2'], missing=['tuần lộc'] |
| T15 | `hinh trai tim hong` | không dấu | Đạt | motif='heart', motif_found=True, colors=['#e9b8c8', '#1f3a5f'] |
| T16 | `tay ao ke o vuong xam` | không dấu | Đạt | motif='check', motif_found=True, piece='sleeve', colors=['#8a8f98', '#1f3a5f'] |
| T17 | `stripes blue white` | tiếng Anh | Đạt | motif='stripe', motif_found=True, colors=['#1d4e89', '#f6f5ef'] |
| T18 | `kim cuong vang den` | không dấu | Đạt | motif='diamond', motif_found=True, colors=['#d9a441', '#1d1d1f'] |
| T19 | `làm cho tôi cái áo đẹp` | không nói họa tiết: không bịa | Đạt | motif='diamond', colors=['#1f3a5f', '#efe6d2'] |
| T20 | `tại sao float dài vậy` | câu hỏi lạc đề: không chọn khối | Đạt | motif='diamond', colors=['#1f3a5f', '#efe6d2'], missing=['sao'] |
| K01 | `áo sát nách 7G hình tuần lộc đỏ kem` | kho đã có tuần lộc (C01) | Đạt | motif='diamond', motif_found=True, block_id='tuan-loc-b507b84c', piece='vest', gauge='7G', colors=['#b3362f', '#efe6d2'] |
| K02 | `ao len co con huou` | từ đồng nghĩa, không dấu | Đạt | motif='diamond', motif_found=True, block_id='tuan-loc-b507b84c', piece='body', colors=['#1f3a5f', '#efe6d2'] |
| K03 | `reindeer sweater red` | tiếng Anh | Đạt | motif='diamond', motif_found=True, block_id='tuan-loc-b507b84c', colors=['#b3362f', '#1f3a5f'] |
| K04 | `con tuần lôc` | gõ sai dấu | Đạt | motif='diamond', motif_found=True, block_id='tuan-loc-b507b84c', colors=['#1f3a5f', '#efe6d2'] |
