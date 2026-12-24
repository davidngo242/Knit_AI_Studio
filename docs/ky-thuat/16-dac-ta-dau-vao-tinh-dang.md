# 16. Đặc tả đầu vào module tính dáng và nhảy size (bản đề xuất)

Bản 1.0, 10/12/2026. Rút từ `10` (Shaping), `13` (tạo mẫu WG theo số đo), `14` (shaping, Curve, co rút), `15` (bảng mã từng bước WG) và đối chiếu với code hiện có `backend/engine/shaping.py` (SH1, mô tả ở `04` mục 7, kiến thức nền ở `01` mục 6). **Đây là đề xuất thiết kế, chưa phải quyết định**: mọi mục cần David và xưởng chốt; câu hỏi gom ở mục 9 để đưa vào Phiếu chốt. Không đổi code trong lúc `main` đóng băng tới G0.

**Cập nhật 22/12/2026:** SH1 đã thêm cổ U, cổ V, thân mở giữa, bo/nẹp, kiểu gập từng nấc cho 12G và kiểm đường ráp tay với nách (`04` mục 7, `03` mục 2.3b). Phần còn lại vẫn là đề xuất.

Nhãn: **[Có trong SH1]** = đã có trong code (đã đọc `shaping.py`); **[Từ KnitPaint]** = có trong help KnitPaint (file nguồn ghi kèm); **[Đề xuất]** = em đề xuất, chưa có nguồn xưởng.

> **Ý chính**
> - SH1 hiện **đã tính được** áo chui đầu tay set-in (thân trước, thân sau, tay) từ 15 số đo + một mật độ, ra số kim, số hàng, lịch "s kim mỗi k hàng × n lần", profile từng hàng và nhảy size tuyến tính. Thiếu nhiều thứ KnitPaint coi là đầu vào bắt buộc.
> - **Thiếu lớn nhất (P0)**: (1) **mật độ theo vùng** (thân, tay, bo/rib, cổ) và **co rút %** sau giặt; (2) **bảng size đầy đủ** làm đầu vào chính thay cho gia số tuyến tính; (3) **kiểu đường giảm** (hiện chỉ rải đều; KnitPaint có Original, S, J, đều); (4) **kiểu giảm** (outside hay inside có fashion mark, số mũi chuyển) và **làm tròn theo bội rib**.
> - **P1**: thêm kiểu áo raglan, sleeveless, cổ V, cổ cao; chênh dài thân trước/sau; tay phình (arm width/arm length); rib tính hay không tính trong số đo.
> - **Không làm** (P2): tỉ lệ dệt nách (2:4:3…), Machi, mũ tay phẳng, vai sau 14 kiểu: đó là kỹ thuật **WHOLEGARMENT nối liền trên máy**, xưởng dệt mảnh rời trên GD-H122S nên không dùng.
> - Quy tắc mặc định trong SH1 (`Rules`) đều là **số tạm**; mục 9 liệt kê câu hỏi xưởng phải trả lời trước khi bỏ chữ "tạm".

## 1. Phạm vi

- **Sản phẩm**: mảnh rời (panel) dệt phẳng rồi may ghép: thân trước, thân sau, tay; bo cổ và nẹp tính riêng. Máy xưởng GD-H122S (12G, 2 giường) và máy 7G. [Có trong SH1] (SH1 chỉ có thân, tay)
- **Đầu vào**: số đo cm (khổ phẳng nửa vòng), mật độ đo trên miếng thử đã giặt, kiểu áo, lựa chọn kiểu giảm, bảng size. **Đầu ra**: như SH1 (số kim, số hàng, lịch, profile, cảnh báo) cộng phần ở mục 7.
- **Không trong phạm vi**: sinh `.DAT`/`.000`, mã vẽ KnitPaint cho từng bước (để v1.5, sau G2), WG.

## 2. Số đo

Bảng đối chiếu tên số đo SH1 với tên trong bảng số đo KnitPaint WG (ảnh màn hình ở `13` mục 3). Đơn vị cm, khổ phẳng.

| Số đo | SH1 (`Measurements`) | KnitPaint WG | Đề xuất |
|---|---|---|---|
| Dài áo | `body_length` (gấu tới đỉnh vai, gồm bo) | BODY LENGTH | Giữ; thêm cờ "số đo gồm bo hay không" (mục 2.1) |
| Rộng ngực | `chest_width` | CHEST WIDTH | Giữ |
| Rộng gấu | không có (gấu = ngực) | HEM WIDTH | **Thêm** (P0): áo thường bó gấu hoặc xòe; có thì sinh đoạn tăng/giảm eo |
| Cao bo gấu | `hem_height` | HEM RIB LENGTH | Giữ |
| Rộng vai | `shoulder_width` | SHOULDER WIDTH | Giữ |
| Cao nách | `armhole_depth` (đầu nách tới đỉnh vai) | STRAIGHT ARM HOLE (nách thẳng) | Giữ; ghi rõ định nghĩa vì hai bên khác gốc đo |
| Tỉ lệ đoạn cong nách | `Rules.armhole_shaping_ratio` (0,6) | CURVE PART/A.H. DEPTH RATIO | Chuyển thành **số đo** (người dùng thấy), không phải quy tắc ẩn |
| Gập nách | `Rules.armhole_bindoff` (3 kim) | BIND OFF WIDTH (cm) | Nhập theo cm, quy ra kim |
| Rộng cổ | `neck_width` | BACK NECK WIDTH | Giữ |
| Sâu cổ trước, sau | `neck_depth_front`, `neck_depth_back` | FRONT NECK DEPTH, BACK NECK DEPTH | Giữ |
| Xuôi vai | `shoulder_slope` | (dốc vai trong mẫu) | Giữ |
| Dài tay | `sleeve_length` (gồm bo) | SLEEVE LENGTH | Giữ |
| Rộng bắp tay | `upper_arm_width` | SLEEVE WIDTH | Giữ |
| Rộng, cao bo tay | `cuff_width`, `cuff_height` | CUFFS WIDTH, CUFFS RIB LENGTH | Giữ |
| Cao, rộng đỉnh mũ tay | `cap_height`, `cap_top_width` | (Width of Sleeve Top) | Giữ |
| Tay phình | không có | SLEEVE EXPAND WIDTH, ARM LENGTH | **Thêm** (P1): rộng tay tại một điểm giữa bo và bắp tay, cho tay không thẳng |
| Chênh dài thân sau so với trước | không có | Difference of body length (B>F) | **Thêm** (P1): thân sau dài hơn thân trước bao nhiêu cm |

### 2.1 Cờ đi kèm số đo
- **Rib NOT Included** [Từ KnitPaint, `14` mục 3]: số đo dài có gồm bo hay không. SH1 coi là gồm bo. Đề xuất cờ `includes_rib` mặc định `true` để giữ hành vi cũ.
- **Nửa thân / cả thân, mirror** [Từ KnitPaint, `14` mục 1]: SH1 luôn đối xứng; giữ, chỉ cần khi có mẫu bất đối xứng (để sau).

## 3. Mật độ và co rút

Hiện SH1 dùng **một** `Density` (kim, hàng / 10 cm) cho cả áo; `density_from_swatch` quy từ miếng thử. [Có trong SH1]

Đề xuất (P0):
1. **Mật độ theo vùng**: `ground` (thân, tay), `rib` (bo gấu, bo tay), `collar` (bo cổ). Không nhập vùng nào thì lấy `ground`. Nguồn: Gauge Input của KnitPaint có ô riêng cho thân trước, thân sau, tay, cổ và cờ *Rib size setting* [Từ KnitPaint, `13` mục 1]; Plural Gauges để rib là gauge riêng [Từ KnitPaint, `14` mục 6]. Lý do: bo rib co ngang mạnh, dùng mật độ thân thì bo quá rộng.
2. **Co rút %** sau giặt/ủi: 4 ô `body_width`, `body_length`, `sleeve_width`, `sleeve_length` (100 = không đổi) [Từ KnitPaint, `14` mục 3, ADJUST %]. Áp vào số đo trước khi quy ra kim. Nếu mật độ đã đo trên miếng **đã giặt** thì để 100; ghi rõ trên giao diện để không bù hai lần.
3. Giữ cờ `provisional` cho mật độ chưa đo thật (đã có).

## 4. Kiểu áo và kiểu chi tiết

SH1 chỉ có **áo chui đầu tay set-in, cổ tròn**. [Có trong SH1]

| Kiểu | Ưu tiên | Đầu vào thêm | Ghi chú |
|---|---|---|---|
| Set-in, cổ tròn | có | | đã có |
| Set-in, **cổ V** | P1 | sâu cổ V; số hàng dệt tách trước lần giảm đầu (*No. of V sep. courses*) [Từ KnitPaint, `13` mục 5] | cổ V giảm từ giữa, không gập giữa |
| **Raglan** | P1 | độ dài đường raglan (tự tính), vị trí nách từ cổ | thân và tay giảm cùng số hàng; **số hàng giảm raglan thân phải bằng tay** để may khớp [Suy luận từ `13` mục 2: raglan thân sau và mũ tay sau giảm, mũ tay trước flechage] |
| **Sleeveless** (không tay) | P1 | kiểu đầu nách (gập ngang hay dệt tiếp) | bỏ tay, nách thành viền |
| Cổ cao (turtle) | P1 | cao cổ, kiểu rib cổ | bo cổ là mảnh riêng; chỉ cần số kim theo vòng cổ |
| Cardigan (xẻ trước) | P2 | rộng nẹp, số khuy | thân trước tách đôi |
| WG (Machi, tỉ lệ dệt nách, mũ tay phẳng, vai sau 14 kiểu) | Không làm | | kỹ thuật nối liền trên máy WG, xưởng không có (`11`, `13`, `15`) |

## 5. Quy tắc giảm và tăng

Hiện `Rules` của SH1 có: số kim gập nách (3), số kim mỗi lần giảm nách/cổ/mũ tay, tăng tay (1), các tỉ lệ chia chiều cao (0,6; 0,5; 0,7; 0,85), số bậc gập vai (3), `even_rows`, `force_even_needles`. Hàm `schedule` **rải đều** số lần đổi trên số hàng, khoảng cách là bội 2 khi `even_rows`. [Có trong SH1]

Đề xuất:
1. **Kiểu đường giảm** (P0) [Từ KnitPaint, `14` mục 2]: `even` (rải đều, như hiện tại), `original` (bám đường cong mẫu, bỏ qua nhịp), `s_curve` (Curve 1: hàng chẵn, nhịp ngắn ở đầu và cuối), `j_curve` (Curve 5: hàng chẵn, nhịp tăng dần). Áp riêng cho thân/eo, nách, cổ, tăng tay, mũ tay. Lý do: nách và cổ trong thực tế không giảm đều; giảm đều cho đường gãy.
2. **Hai tham số nhịp** (P0) [Từ KnitPaint, `14` mục 2]: `x_stitches` (số kim mỗi lần, đã có dạng `*_dec_step`) và `y_min_courses` (số hàng tối thiểu giữa hai lần, mới). Không đủ hàng thì cảnh báo như hiện nay.
3. **Kiểu giảm** (P0) [Từ KnitPaint, `10` mục 3]: `outside` (giảm ở mép, số mũi chuyển = số mũi giảm) hoặc `inside` (chuyển nhiều mũi hơn số giảm, sinh **fashion mark**); thêm `transfer_stitches` (số mũi chuyển, ví dụ 3 cho fashion mark 2 mũi). Ảnh hưởng hình thức vải, không đổi số kim.
4. **Gập (bind off) hay giảm từ từ ở vai** (P1): SH1 gập vai theo bậc; thêm lựa chọn giảm chuyển mũi (KnitPaint gọi là *shoulder narrowing*), vì máy 2 giường của xưởng có thể làm cả hai [Đề xuất, cần xưởng xác nhận].
5. **Làm tròn theo bội rib** (P0) [Từ KnitPaint, `13` mục 6.3 và `15` mục 8]: số kim bo phải là bội của kiểu rib (1x1: chẵn; 2x2: bội 4, cộng 2 nếu hai mép là mũi mặt) và số kim thân nối với bo phải khớp. SH1 hiện chỉ ép chẵn (`force_even_needles`).

## 6. Nhảy size

Hiện SH1: size i = size gốc + (i − vị trí gốc) × gia số từng số đo (`DEFAULT_GRADE_STEP`, tạm), ghi đè bằng `overrides`. [Có trong SH1]

Đề xuất:
1. **Bảng size là đầu vào chính** (P0) [Từ KnitPaint, `13` mục 3]: nhận bảng nhiều cột (S, M, L, XL…) như KnitPaint WG (cột BASE, USER, S, M, L, LL); gia số chỉ là cách điền nhanh khi chưa có bảng. Nhập/xuất **CSV** để xưởng dán bảng có sẵn (KnitPaint lưu `.csv` cho grading theo đường).
2. **Kiểm thứ tự size**: số đo phải tăng (hoặc không giảm) từ S tới XL; báo lỗi khi một ô ngược chiều [Đề xuất].
3. **Lặp họa tiết theo size** (P1) [Từ KnitPaint, `13` mục 7]: khi số kim đổi, mẫu hoa văn lặp lại theo kiểu *Continue* (liên tục), *Facing copy* (đối xứng), *Only one side*; phần dư chia hai bên. Liên quan K-checks hiện có của lưới, làm khi gắn tính dáng với hoa văn.
4. **Gộp size cho bo cổ, nẹp** (P1): theo quy luật xưởng ở `01` mục 6 (cổ và nẹp gộp 2–3 size một file) [Nguồn ngoài, chưa tự kiểm].

## 7. Kiểm tra và đầu ra thêm

Luật kiểm cho tính dáng (mỗi luật có nguồn; cột "SH1" cho biết đã có trong code chưa):

| Mã | Luật | Nguồn | SH1 |
|---|---|---|---|
| T-01 | Rộng vai < rộng ngực; rộng cổ < rộng vai; bo + nách < dài áo; đỉnh mũ tay ≤ bắp tay | logic hình học | có (`Measurements.check`) |
| T-02 | Đủ hàng để giảm với nhịp đã chọn; không đủ thì cảnh báo | `10`, logic | có |
| T-03 | Số kim ≤ vùng kim dùng được của máy | `01` (K1) | có (`machine_checks`) |
| T-04 | Nhịp tăng/giảm ở hàng chẵn (hai bên đối xứng, carriage đi về) | `14` mục 2 (Curve 1, 3 chỉ dùng hàng chẵn), `11` (C knitting hàng chẵn) | có (`even_rows`) |
| T-05 | Số kim bo là bội của kiểu rib và khớp thân | `13`, `15` | một phần: kiểm bội số khi xuất (`rib_multiple`, `03` mục 2.8); chưa kiểm khớp thân |
| T-06 | Vùng giảm liên tục: ít nhất 1 lần giảm mỗi 2 hàng nếu chọn giảm liên tục (tránh thủng) | `15` mục 4 (quy tắc mũ tay phẳng WG; áp cho mảnh rời cần xưởng xác nhận). Ngược với `narrow_fast` (`03` mục 2.8: cách từ 4 hàng, nguồn đo mảnh rời 10G) | **chưa** |
| T-07 | Raglan: số hàng giảm thân = số hàng giảm tay; số kim giảm thân và tay khớp đường may | Suy luận từ `13` | **chưa** |
| T-08 | Rộng cổ của thân sau so với thân trước: SH1 dùng chung `neck_width`; KnitPaint Set in B yêu cầu thân sau = thân trước + 2 đến 8 kim | `13` mục 2 (luật WG; với mảnh rời cần xưởng xác nhận có chênh hay không) | **chưa** |
| T-09 | Bảng size đơn điệu (mục 6.2) | Đề xuất | **chưa** |
| T-10 | Mật độ còn "tạm" thì cảnh báo ở mọi kết quả | đã có cờ | có (`provisional`) |

**Đầu ra thêm** (P1): (a) lịch giảm in kiểu thợ quen: "hàng 1–40 thẳng; giảm 1 kim mỗi 4 hàng × 6 lần; …" (SH1 đã có dạng `render_text`, cần thêm số hàng tuyệt đối); (b) tổng hàng và chiều dài dự kiến sau co rút; (c) danh sách chỗ dùng kiểu giảm inside (để thợ biết có fashion mark).

## 8. Thứ tự làm đề xuất

1. P0 nhóm dữ liệu: mật độ theo vùng + co rút (mục 3), bảng size + CSV (mục 6.1–6.2), cờ `includes_rib` (mục 2.1). Không đổi thuật toán giảm, chỉ đổi đầu vào.
2. P0 nhóm quy tắc: kiểu đường giảm + `y_min_courses` (mục 5.1–5.2), làm tròn theo bội rib (T-05).
3. P1: cổ V, raglan, sleeveless, rộng gấu, tay phình, chênh dài trước/sau.
4. Mỗi bước có test trong `backend/tests/test_shaping.py`; giữ tương thích API `/api/shaping` (trường mới đều có mặc định cũ).

Đóng băng tính năng đã gỡ ngày 15/12/2026, nhưng tuần 2 (15–20/12) chỉ làm việc ghi `.DAT` bo cổ và kiểm trước máy; các bước trên xếp từ tuần 3 trở đi và vẫn chờ xưởng trả lời mục 9.

## 9. Câu hỏi cho xưởng (đưa vào Phiếu chốt, nhóm tính dáng)

1. Xưởng đo mật độ trên miếng thử **đã giặt/ủi** hay chưa? Có đo riêng mật độ bo rib và bo cổ không?
2. Co rút sau giặt thường bao nhiêu % theo chiều ngang và dọc cho sợi đang dùng?
3. Bảng size thật của khách: có những số đo nào? Gửi một bảng mẫu (S–XL) để đối chiếu tên ở mục 2.
4. Giảm nách và cổ: thợ giảm **mép (outside)** hay **có fashion mark (inside)**? Mỗi lần mấy kim, cách mấy hàng?
5. Gập nách đầu tiên bao nhiêu kim (cm) ở 7G và 12G?
6. Vai: gập bậc hay giảm chuyển mũi? Mấy bậc?
7. Bo 2x2: số kim lấy theo quy tắc nào ở hai mép (mũi mặt hay mũi trái ở mép)?
8. Raglan và cổ V có cần trong 3 tháng tới không, hay chỉ set-in cổ tròn?
9. Thân sau có dài hơn thân trước không, bao nhiêu?
