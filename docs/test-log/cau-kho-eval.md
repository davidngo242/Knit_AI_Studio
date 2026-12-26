# Bộ câu khó (bước Mô tả hoa văn)

- 610 câu ở `scripts/eval/cau_kho.json`, **do Claude viết** theo cách thợ và khách hay nói, không phải câu thu từ người thật.
- Chế độ: offline, bộ luật + kho dựng sẵn, không model ngôn ngữ, không model nhúng. Không tính vào mốc G1 17/20.
- Lệnh: `backend/.venv/bin/python scripts/eval/cau_kho_eval_run.py --md docs/test-log/cau-kho-eval.md`
- Chấm chặt: sai một ý (màu, nền, mảnh, cỡ kim, khổ, chữ, số đo dệt, cảnh báo, câu hỏi lại), hay tự thêm ý câu không nói, là cả câu sai.

## Điểm từng lượt (25/12/2026)

"Lần đầu" là điểm chấm khi chưa xem câu nào sai, chưa sửa gì theo bộ đó: đây là số đáng tin. "Bản cuối" đã sửa theo lỗi của
chính bộ đó nên chỉ dùng để canh không tụt.

| Bộ | Nguồn câu | Số câu | Code cũ (`4d50b33`) | Lần đầu | Bản cuối |
|---|---|---|---|---|---|
| Sửa: được xem lỗi | Claude viết, cũng là người sửa | 120 | 68 | (dùng để sửa) | 120 |
| Giữ lại: tách bằng mã băm | như trên | 90 | 49 | 85 | 90 |
| Mới | Claude viết sau khi sửa | 50 | 30 | **44** | 50 |
| Lượt 2 | phỏng theo lời rao, lời đặt hàng áo len trên mạng | 60 | 23 | **39** | 51 |
| Siêu khó 1 (hình, màu, bố cục) | người viết không được xem code, luật | 80 | 9 | **12** | 64 |
| Siêu khó 2, nửa đầu | như trên, 53/66 câu kỹ thuật dệt | 66 | 0 | (dùng để sửa) | 57 |
| Siêu khó 2, nửa sau | như trên, 51/64 câu kỹ thuật dệt | 64 | 1 | **16** | 56 |
| Siêu khó 3 | viết mới hoàn toàn sau khi sửa xong, 64/80 câu kỹ thuật dệt | 80 | 1 | **20** | 42 |

### Riêng câu kỹ thuật dệt

| Bộ | Lần đầu, đúng cả câu | Từng thông số đúng | Cảnh báo bắt được | Báo thừa |
|---|---|---|---|---|
| Trước khi dạy phần dệt | 0/104 | | | |
| Siêu khó 2, nửa sau | 14/51 (27%) | chưa đo riêng | chưa đo riêng | |
| Siêu khó 3 | 17/64 (27%) | 144/192 (75%) | 17/31 | 4 |
| Siêu khó 3 sau khi sửa | 36/64 | 176/192 | 30/31 | 2 |

Hai bộ siêu khó viết mù liên tiếp cùng ra 27%: thêm luật theo lỗi thì bộ đã xem tăng, còn câu lạ không tăng. Nên dừng thêm luật ở
đây; phần còn lại để dành cho model chạy trên máy và cho câu thật của thợ.

Sau khi chấm lần đầu có sửa ba đáp án cho đúng: H231, H316 (phải hỏi lại), H414 (sọc dọc: app chưa có, phải báo thiếu).

## Câu còn sai, chia theo việc phải làm

Mỗi câu còn sai mang ô `con_sai` trong `cau_kho.json`. `pytest` bắt mọi câu không mang ô này phải đạt, và 260 câu đầu không câu nào được mang.

| `con_sai` | Số câu | Là gì |
|---|---|---|
| `model` | 37 | phải hiểu nghĩa, tính toán hay biết chuyện đời: "con bò chậm rì cõng cái nhà", "đơn 48 cái, dưới 50 thì làm 2 màu". Bộ này để thử model trên máy |
| `luat` | 55 | thêm luật chung thì đọc được, phần nhiều là "báo thừa" một từ lạ hoặc nhầm loại câu |
| `app` | 3 | app chưa có: sọc dọc, mũ len |

## Nhóm lỗi đã sửa

| Nhóm | Ví dụ hiểu sai trước đây |
|---|---|
| Tên màu dân dã | "tím than" ra tím; "xanh đen" ra hai màu; "bộ đội", "da bò", "bọc đô" bị bỏ |
| Từ thường bị coi là màu | "có ai ở đó" ra đỏ; "trong", "tặng", "trống" ra trắng |
| Phủ định, nói lại | "không lấy màu trắng" vẫn lấy trắng; "nền đen, à nhầm nền navy" lấy nền đen |
| Màu nền | "nền thì đen", "đen là chính", "còn lại màu kem", "xám trên đen", "white on navy" |
| Hai hình trong một câu | hình thứ hai bị bỏ mà không báo; "trái tim với ngôi sao" ra ngôi sao |
| Hoa văn kho chưa có | "sọc dọc" lặng lẽ thành sọc ngang; "chim lạc" thành chim |
| Mảnh, cỡ kim, khổ | "cổ tim", "ống tay", "mặt lưng", "cổ bẻ", "12 kim", "7gg", "40cm x 8cm", "dài 38,5 cao 7,5" |
| Chữ cần dệt | "chữ KNIT cao 5cm" dệt cả "CAO 5CM"; "logo công ty anh lên ngực trái" dệt nguyên câu |
| Câu không xin mẫu | "tim giup anh file" ra trái tim; "sao bo cổ bị xoắn" báo thiếu hình sao |
| Đổi ý theo lượt nói | "bỏ con gấu, thay con thỏ, thôi lấy lại con đầu", "con ở giữa là chính", lời kể chuyện lẫn vào yêu cầu |
| Kỹ thuật dệt | mặt sau, bo, số kim và hàng, mật độ từ miếng thử, nhịp giảm kim, chi số sợi, cò, sợi vắt qua khe trống |

## Còn lại

- Chưa đo với câu thật của thợ và khách, cũng chưa đo khi bật Ollama hay Gemini.
- Vị trí, cỡ hình, số hình, hình thứ hai: đã đọc ra thông số (`place`, `motif_cm`, `motif_count`, `extras`) nhưng **lưới chưa vẽ theo**; hình thứ hai vẫn báo "Chưa hiểu".
- Thông số dệt (`knit`) mới dùng để cảnh báo và hỏi lại, chưa tự đặt vào mẫu.
- Tab Bộ não AI trên Dash Knit chạy lớp thay chữ giống app trên cả 610 câu, chưa có phần đọc theo lượt nói và phần kỹ thuật dệt.
- Sắc độ ("đỏ tươi", "xám nhạt") quy về màu gần nhất trong bảng 18 màu, chưa có sắc riêng.
- "Hoa hồng" không rõ màu hồng hay loài hoa ("hoa hồng nền đen") thì đang hiểu là hoa nhí màu hồng.

## Bảng điểm (25/12/2026 18:24 giờ VN, commit `33e8683`)

| Nhóm | Sửa | Giữ lại | Mới | Lượt 2 | Siêu khó 1 | Dệt, sửa | Dệt, nửa hai | Dệt, bộ mới |
|---|---|---|---|---|---|---|---|---|
| Tổng | 120/120 | 90/90 | 50/50 | 51/60 | 64/80 | 57/66 | 56/64 | 42/80 |
| A. Cách nói của thợ | 8/8 | 6/6 | - | - | - | - | - | - |
| B. Cách nói của khách | 8/8 | 6/6 | - | - | - | - | - | - |
| C. Không dấu | 8/8 | 6/6 | - | - | - | - | - | - |
| D. Gõ sai, viết tắt | 8/8 | 6/6 | - | - | - | - | - | - |
| E. Tiếng vùng miền | 8/8 | 6/6 | - | - | - | - | - | - |
| F. Lẫn tiếng Anh | 8/8 | 6/6 | - | - | - | - | - | - |
| G. Tên màu dân dã | 8/8 | 6/6 | - | - | - | - | - | - |
| H. Nhiều hình, nhiều màu | 8/8 | 6/6 | - | - | - | - | - | - |
| I. Vị trí, kích thước, con số | 8/8 | 6/6 | - | - | - | - | - | - |
| J. Phủ định, sửa lời | 8/8 | 6/6 | - | - | - | - | - | - |
| K. Màu nền và màu hình | 8/8 | 6/6 | - | - | - | - | - | - |
| L. Mảnh và cỡ kim | 8/8 | 6/6 | - | - | - | - | - | - |
| M. Kho chưa có hình | 8/8 | 6/6 | - | - | - | - | - | - |
| N. Không phải yêu cầu hoa văn | 8/8 | 6/6 | - | - | - | - | - | - |
| O. Chữ cần dệt | 8/8 | 6/6 | - | - | - | - | - | - |
| P. Câu mới viết sau khi sửa | - | - | 50/50 | - | - | - | - | - |
| Q. Lượt 2: lời rao và câu hỏi thật, viết gọn lại | - | - | - | 51/60 | - | - | - | - |
| R1. Siêu khó: kể lể dài dòng | - | - | - | - | 7/8 | - | - | - |
| R2. Siêu khó: đổi ý nhiều lần | - | - | - | - | 8/8 | - | - | - |
| R3. Siêu khó: nói trỏ lại | - | - | - | - | 7/8 | - | - | - |
| R4. Siêu khó: có điều kiện | - | - | - | - | 4/8 | - | - | - |
| R5. Siêu khó: so cỡ, đếm, chia khoảng | - | - | - | - | 8/8 | - | - | - |
| R6. Siêu khó: nhiều hình | - | - | - | - | 7/8 | - | - | - |
| R7. Siêu khó: tả chứ không gọi tên | - | - | - | - | 2/8 | - | - | - |
| R8. Siêu khó: mâu thuẫn | - | - | - | - | 8/8 | - | - | - |
| R9. Siêu khó: tiếng địa phương, teencode | - | - | - | - | 7/8 | - | - | - |
| R10. Siêu khó: thiếu thông tin, số lẫn lộn | - | - | - | - | 6/8 | - | - | - |
| T1. Dệt: mặt sau, sợi dài | - | - | - | - | - | 6/7 | 7/7 | 5/9 |
| T2. Dệt: màu mỗi hàng, cò | - | - | - | - | - | 6/6 | 6/6 | 4/8 |
| T3. Dệt: bo, cấu trúc mũi | - | - | - | - | - | 6/6 | 6/6 | 4/7 |
| T4. Dệt: cỡ kim, chi số sợi | - | - | - | - | - | 5/5 | 5/5 | 2/6 |
| T5. Dệt: mật độ, đổi cm sang kim, hàng | - | - | - | - | - | 6/7 | 6/7 | 5/8 |
| T6. Dệt: giảm kim, chiết | - | - | - | - | - | 5/5 | 5/5 | 5/6 |
| T7. Dệt: báo lỗi, hỏi cách sửa | - | - | - | - | - | 4/6 | 5/6 | 5/8 |
| T8. Dệt: đổi ý, điều kiện | - | - | - | - | - | 4/4 | 4/4 | 3/5 |
| T9. Dệt: mâu thuẫn, không dệt được | - | - | - | - | - | 4/4 | 3/3 | 1/4 |
| T10. Dệt: lẫn chuyện xưởng | - | - | - | - | - | 2/3 | 2/2 | 2/3 |
| P2. Hình và màu, siêu khó | - | - | - | - | - | 9/13 | 7/13 | 6/16 |

Bố cục (chỉ câu có nói vị trí, cỡ, số hình): siêu khó 1 40/48, dệt, sửa 9/11, dệt, nửa hai 7/13, dệt, bộ mới 3/12

## Từng câu

| Mã | Phần | Câu | Kết quả | Máy hiểu |
|---|---|---|---|---|
| H001 | sửa | `thân trước jacquard 2 màu bông tuyết, nền đen hình trắng, 12 kim` | Đạt | hình=snow, màu=Đen/Trắng, nền=#1d1d1f, mảnh=front, kim=12G, số màu=2, dệt={'kieu': 'jacquard'} |
| H002 | sửa | `bo cổ 12 ghê sọc 2 đỏ 2 trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo, kim=12G |
| H003 | giữ lại | `chạy cho anh cái bo gấu quả trám máy 7 nền xám trám đen` | Đạt | hình=diamond, màu=Xám/Đen, nền=#8a8f98, mảnh=hemband, kim=7G |
| H004 | sửa | `dệt nền đỏ đô, nổi ngôi sao vàng, 3 cò` | Đạt | hình=seed-ngoi-sao, màu=Đỏ đô/Vàng, nền=#8a1f2b, dệt={'so_co': 3} |
| H005 | giữ lại | `lên bài thân sau caro xanh navy kem 7gg` | Đạt | hình=check, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy, mảnh=back, kim=7G |
| H006 | giữ lại | `bo tay kẻ ngang 3 màu đen xám trắng, hàng kẻ 4 row` | Đạt | hình=stripe, màu=Đen/Xám/Trắng, nền=#1d1d1f, mảnh=cuff, số màu=3 |
| H007 | sửa | `nẹp áo zic zắc trắng đen cỡ kim 12` | Đạt | hình=seed-zigzag, màu=-, nền=#1d1d1f, bảng=bw, mảnh=placket, kim=12G |
| H008 | giữ lại | `thân trước rải chấm bi, nền navy bi trắng, float không quá 6 mũi` | Đạt | hình=seed-cham-bi, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=front, dệt={'mat_sau': 'float'} |
| H009 | sửa | `mẫu cổ V 7G, thân đặt 1 hàng bông tuyết ngang ngực, sợi chính đen sợi phụ trắng` | Đạt | hình=snow, màu=Đen/Trắng, nền=#1d1d1f, mảnh=vneck, kim=7G |
| H010 | sửa | `dệt lót birdseye hình trái tim nền kem tim đỏ` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2, dệt={'mat_sau': 'birdseye'} |
| H011 | sửa | `cổ polo 12G hai màu, thân cổ navy, viền sọc trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G, số màu=2 |
| H012 | giữ lại | `áo len 12G hoa nhí rải thưa, nền be hoa nâu` | Đạt | hình=flower, màu=Be/Nâu, nền=#d8c3a5, mảnh=body, kim=12G |
| H013 | giữ lại | `tay áo dệt trơn màu ghi, không hoa văn` | Đạt | hình=không, màu=Xám, nền=#8a8f98, mảnh=sleeve |
| H014 | sửa | `thân sau thêu chữ KNIT trắng nền đen 12G` | Đạt | hình=text, chữ=KNIT, màu=Đen/Trắng, nền=#1d1d1f, mảnh=back, kim=12G |
| H015 | giữ lại | `chị muốn cái áo len màu đỏ có mấy bông tuyết trắng cho con gái mặc Tết` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=body |
| H016 | giữ lại | `em ơi làm giúp anh cái khăn quàng kẻ ô đen với đỏ nhé` | Đạt | hình=check, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=scarf |
| H017 | sửa | `mình thích kiểu trái tim nhỏ nhỏ hồng trên nền trắng, nhìn dễ thương` | Đạt | hình=heart, màu=Trắng/Hồng, nền=#f6f5ef, cỡ hình=nho |
| H018 | sửa | `cho chị hỏi có làm được áo hình con gấu nâu nền kem không` | Đạt | hình=không, màu=Kem/Nâu, nền=#efe6d2, thiếu=['con gấu'] |
| H019 | sửa | `áo đôi cho hai vợ chồng, sọc ngang xanh navy trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H020 | giữ lại | `bé nhà em 5 tuổi thích khủng long, làm áo nền vàng nhé` | Đạt | hình=không, màu=Vàng, nền=#d9a441, thiếu=['khủng long'] |
| H021 | sửa | `công ty anh cần áo đồng phục có chữ "AN PHÚ" màu trắng trên nền xanh dương` | Đạt | hình=text, chữ=AN PHÚ, màu=Xanh biển/Trắng, nền=#1d4e89 |
| H022 | sửa | `tặng mẹ nên muốn hoa nhí thôi, tông nhẹ nhàng, nền kem hoa hồng nhạt` | Đạt | hình=flower, màu=Kem/Hồng, nền=#efe6d2 |
| H023 | giữ lại | `shop làm áo gia đình hình cây thông xanh lá nền đỏ cho Giáng sinh` | Đạt | hình=seed-cay-thong, màu=Đỏ/Xanh lá, nền=#b3262e, bảng=noel |
| H024 | sửa | `tôi muốn áo giống trong phim Hàn, caro nâu với be` | Đạt | hình=check, màu=Nâu/Be, nền=#6b4226 |
| H025 | giữ lại | `anh cần 200 cái áo sát nách sọc đen trắng giao trước 15/1` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=vest |
| H026 | giữ lại | `làm cho con trai anh cái áo có hình ô tô đỏ, nền xám` | Đạt | hình=không, màu=Xám/Đỏ, nền=#8a8f98, thiếu=['ô tô'] |
| H027 | sửa | `chị thích đơn giản, sang trọng, đen là chính, điểm vài ngôi sao vàng` | Đạt | hình=seed-ngoi-sao, màu=Đen/Vàng, nền=#1d1d1f |
| H028 | sửa | `áo cho đội bóng, nền đỏ sọc trắng nha em` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f |
| H029 | sửa | `ao len co tron hinh trai tim do nen trang` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=body |
| H030 | sửa | `lam cho anh cai khan ke ca ro xam den` | Đạt | hình=check, màu=Xám/Đen, nền=#8a8f98, mảnh=scarf |
| H031 | sửa | `tay ao soc ngang vang nau 7g` | Đạt | hình=stripe, màu=Vàng/Nâu, nền=#d9a441, mảnh=sleeve, kim=7G |
| H032 | sửa | `ao co v hinh qua tram nen den tram do` | Đạt | hình=diamond, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=vneck |
| H033 | sửa | `bo co 12g ngoi sao trang nen xanh navy` | Đạt | hình=seed-ngoi-sao, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G |
| H034 | sửa | `con meo den nen vang` | Đạt | hình=không, màu=Vàng/Đen, nền=#d9a441, thiếu=['mèo'] |
| H035 | giữ lại | `ao sat nach bong hoa tim nen kem` | Đạt | hình=flower, màu=Kem/Tím, nền=#efe6d2, mảnh=vest |
| H036 | sửa | `trai tim tim nen trang` | Đạt | hình=heart, màu=Trắng/Tím, nền=#f6f5ef |
| H037 | giữ lại | `than sau cham bi xanh la nen trang` | Đạt | hình=seed-cham-bi, màu=Trắng/Xanh lá, nền=#f6f5ef, mảnh=back, số hình=6 |
| H038 | giữ lại | `mau nen do do, chu trang ghi TET 2027` | Đạt | hình=text, chữ=TET 2027, màu=Đỏ đô/Trắng, nền=#8a1f2b |
| H039 | sửa | `khan choang bong tuyet xanh duong trang` | Đạt | hình=snow, màu=Xanh biển/Trắng, nền=#1d4e89, mảnh=scarf |
| H040 | giữ lại | `ao len hinh con ga trong do nen kem` | Đạt | hình=không, màu=Kem/Đỏ, nền=#efe6d2, mảnh=body, thiếu=['con ga trong'] |
| H041 | giữ lại | `ao tre em hinh con ca heo xanh nen trang` | Đạt | hình=không, màu=Trắng/Xanh biển, nền=#f6f5ef, thiếu=['con ca heo'] |
| H042 | giữ lại | `gau ao zigzag cam den` | Đạt | hình=seed-zigzag, màu=Cam/Đen, nền=#e07b39, mảnh=hemband |
| H043 | giữ lại | `áo len bôg tuyết đỏ nền trắng` | Đạt | hình=snow, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=body |
| H044 | sửa | `bo cỗ polo kẽ sọc xanh navy vàg` | Đạt | hình=stripe, màu=Xanh navy/Vàng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H045 | giữ lại | `khăn quàg caro đen trằng` | Đạt | hình=check, màu=-, nền=#1d1d1f, bảng=bw, mảnh=scarf |
| H046 | giữ lại | `a muốn làm bc 12g sọc đỏ trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo, kim=12G |
| H047 | sửa | `tt hình ngôi sao, nền đen sao vàng, 7g nha e` | Đạt | hình=seed-ngoi-sao, màu=Đen/Vàng, nền=#1d1d1f, mảnh=front, kim=7G |
| H048 | giữ lại | `áo len quả tám đỏ đen` | Đạt | hình=diamond, màu=Đỏ/Đen, nền=#b3362f, mảnh=body |
| H049 | sửa | `trái tym hồng nền trắng` | Đạt | hình=heart, màu=Trắng/Hồng, nền=#f6f5ef |
| H050 | sửa | `ao lenn kẻ ca rô naâu kem` | Đạt | hình=check, màu=Nâu/Kem, nền=#6b4226, mảnh=body |
| H051 | giữ lại | `áo cổ tròn hoạ tiết bông tuyêt xanh dươg trắng` | Đạt | hình=snow, màu=Trắng/Xanh biển, nền=#f6f5ef, mảnh=body |
| H052 | sửa | `nền dỏ chữ "LOVE" trắng` | Đạt | hình=text, chữ=LOVE, màu=Đỏ/Trắng, nền=#b3362f |
| H053 | sửa | `áo sát nách ko tay sọc nganh đen xám` | Đạt | hình=stripe, màu=Đen/Xám, nền=#1d1d1f, mảnh=vest |
| H054 | sửa | `hình con thõ trắng nền hồg` | Đạt | hình=không, màu=Hồng/Trắng, nền=#e9b8c8, thiếu=['con thỏ'] |
| H055 | sửa | `ngoi sao vàng nèn đỏ` | Đạt | hình=seed-ngoi-sao, màu=Đỏ/Vàng, nền=#b3362f |
| H056 | giữ lại | `caro đỏ đenn thân truớc` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=front |
| H057 | giữ lại | `áo len cổ tim màu đỏ có sọc trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=vneck |
| H058 | giữ lại | `bo lai áo kẻ sọc đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=hemband |
| H059 | giữ lại | `áo ba lỗ hình trái thơm vàng nền trắng` | Đạt | hình=không, màu=Trắng/Vàng, nền=#f6f5ef, mảnh=vest, thiếu=['trái thơm'] |
| H060 | sửa | `áo len hình con heo hồng nền xám` | Đạt | hình=không, màu=Xám/Hồng, nền=#8a8f98, mảnh=body, thiếu=['con heo'] |
| H061 | giữ lại | `áo ghi lê sọc nâu kem` | Đạt | hình=stripe, màu=Nâu/Kem, nền=#6b4226, mảnh=vest |
| H062 | sửa | `khăn choàng cổ ca rô đỏ đen` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=scarf |
| H063 | sửa | `áo thun len cổ bẻ kẻ ngang trắng xanh lá` | Đạt | hình=stripe, màu=Trắng/Xanh lá, nền=#f6f5ef, mảnh=polo |
| H064 | sửa | `áo sơ mi len bông nhỏ trên nền đen, bông màu đỏ` | Đạt | hình=flower, màu=Đen/Đỏ, nền=#1d1d1f, cỡ hình=nho |
| H065 | sửa | `áo tay dài hình con cọp cam đen` | Đạt | hình=không, màu=Cam/Đen, nền=#e07b39, thiếu=['con cọp'] |
| H066 | sửa | `mần cho tui cái áo len có trái tim đỏ, nền đen nghen` | Đạt | hình=heart, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=body |
| H067 | giữ lại | `áo len hình bông mai vàng nền đỏ` | Đạt | hình=không, màu=Đỏ/Vàng, nền=#b3362f, mảnh=body, thiếu=['bông mai'], chưa hiểu=['hoa mai'], hình khác=['hoa mai'] |
| H068 | giữ lại | `áo có hình cái dù đỏ, nền trắng` | Đạt | hình=không, màu=Trắng/Đỏ, nền=#f6f5ef, thiếu=['cái dù'] |
| H069 | sửa | `bo tay áo sọc màu gạch với màu kem` | Đạt | hình=stripe, màu=Đỏ/Kem, nền=#b3362f, mảnh=cuff |
| H070 | sửa | `áo gi-lê hình thoi mốc trắng xanh dương` | Đạt | hình=diamond, màu=Trắng/Xanh biển, nền=#f6f5ef, mảnh=vest |
| H071 | sửa | `áo sweater reindeer đỏ trắng cho Christmas` | Đạt | hình=không, màu=Đỏ/Trắng, nền=#b3262e, bảng=noel, thiếu=['reindeer'] |
| H072 | sửa | `v-neck argyle navy and cream 12G` | Đạt | hình=diamond, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy, mảnh=vneck, kim=12G |
| H073 | giữ lại | `black sweater with small white stars` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f |
| H074 | giữ lại | `scarf plaid red black` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=scarf |
| H075 | sửa | `polo collar stripe white on navy 12gg` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G |
| H076 | sửa | `heart pattern pink background white` | Đạt | hình=heart, màu=Trắng/Hồng, nền=#f6f5ef |
| H077 | sửa | `áo form oversize logo "KNIT CO" màu cream nền black` | Đạt | hình=text, chữ=KNIT CO, màu=Đen/Kem, nền=#1d1d1f |
| H078 | sửa | `front panel houndstooth black and white` | Đạt | hình=không, màu=Đen/Trắng, nền=#1d1d1f, mảnh=front, thiếu=['houndstooth'] |
| H079 | sửa | `floral pattern on a beige background, brown flowers` | Đạt | hình=flower, màu=Be/Nâu, nền=#d8c3a5 |
| H080 | giữ lại | `vest cable knit màu grey` | Đạt | hình=không, màu=Xám, nền=#8a8f98, mảnh=vest, thiếu=['cable knit'], dệt={'kieu': 'cable'} |
| H081 | giữ lại | `sleeve với chevron trắng, nền dark green` | Đạt | hình=seed-zigzag, màu=Xanh rêu/Trắng, nền=#2f5d50, bảng=forest, mảnh=sleeve |
| H082 | giữ lại | `size M, thân trước, polka dot white, base màu đỏ` | Đạt | hình=seed-cham-bi, màu=Đỏ/Trắng, nền=#b3362f, mảnh=front |
| H083 | sửa | `cat face sweater orange on cream` | Đạt | hình=không, màu=Kem/Cam, nền=#efe6d2, thiếu=['cat face'] |
| H084 | giữ lại | `áo crewneck stripe xanh navy trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=body |
| H085 | sửa | `áo sọc tím than với trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H086 | sửa | `áo len xanh cổ vịt hình ngôi sao trắng` | Đạt | hình=seed-ngoi-sao, màu=Xanh ngọc/Trắng, nền=#58a4b0, mảnh=body |
| H087 | giữ lại | `caro nâu da bò với kem` | Đạt | hình=check, màu=Nâu/Kem, nền=#6b4226 |
| H088 | sửa | `trái tim tím hoa cà nền trắng` | Đạt | hình=heart, màu=Trắng/Tím, nền=#f6f5ef |
| H089 | sửa | `bông tuyết trắng nền xanh lá cây` | Đạt | hình=snow, màu=Xanh lá/Trắng, nền=#2f6b3a |
| H090 | giữ lại | `sọc xám lông chuột và đen` | Đạt | hình=stripe, màu=Xám/Đen, nền=#8a8f98 |
| H091 | giữ lại | `áo len vàng mù tạt có chấm bi đen` | Đạt | hình=seed-cham-bi, màu=Vàng/Đen, nền=#d9a441, mảnh=body |
| H092 | giữ lại | `khăn đỏ bọc đô kẻ ô be` | Đạt | hình=check, màu=Đỏ đô/Be, nền=#8a1f2b, mảnh=scarf |
| H093 | giữ lại | `quả trám hồng cánh sen nền xám tro` | Đạt | hình=diamond, màu=Xám/Hồng, nền=#8a8f98 |
| H094 | giữ lại | `nền xanh nước biển, bông hoa trắng ngà` | Đạt | hình=flower, màu=Xanh biển/Kem, nền=#1d4e89 |
| H095 | sửa | `ngôi sao vàng nền xanh bộ đội` | Đạt | hình=seed-ngoi-sao, màu=Xanh rêu/Vàng, nền=#2f5d50, bảng=forest |
| H096 | sửa | `zigzag màu cà phê sữa với màu cà phê đen` | Đạt | hình=seed-zigzag, màu=Nâu/Đen, nền=#6b4226 |
| H097 | sửa | `bo cổ xanh đen sọc trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H098 | sửa | `áo màu da cam hình mặt trời vàng` | Đạt | hình=không, màu=Cam/Vàng, nền=#e07b39, thiếu=['mặt trời'] |
| H099 | sửa | `áo len bông tuyết và tuần lộc, nền đỏ hình trắng` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=body, chưa hiểu=['tuần lộc'], hình khác=['tuần lộc'] |
| H100 | sửa | `thân trước có trái tim với ngôi sao, đỏ vàng nền đen` | Đạt | hình=heart, màu=Đen/Đỏ/Vàng, nền=#1d1d1f, mảnh=front, chưa hiểu=['ngôi sao'], hình khác=['ngôi sao'] |
| H101 | giữ lại | `sọc ngang đỏ trắng xanh navy` | Đạt | hình=stripe, màu=Đỏ/Trắng/Xanh navy, nền=#b3362f, bảng=navy |
| H102 | sửa | `caro 4 màu đỏ đen trắng xám` | Đạt | hình=check, màu=Đỏ/Đen/Trắng/Xám, nền=#b3362f, số màu=4 |
| H103 | giữ lại | `nền kem, thoi nâu, viền thoi màu cam` | Đạt | hình=diamond, màu=Kem/Nâu/Cam, nền=#efe6d2 |
| H104 | sửa | `cây thông xanh lá, ngôi sao vàng trên ngọn, nền trắng` | Đạt | hình=seed-cay-thong, màu=Trắng/Xanh lá/Vàng, nền=#f6f5ef, chưa hiểu=['ngôi sao'], hình khác=['ngôi sao'] |
| H105 | giữ lại | `con mèo đen và con chó nâu nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Đen/Nâu, nền=#1d4e89, thiếu=['mèo'], chưa hiểu=['mèo', 'chó'], hình khác=['chó'] |
| H106 | sửa | `chữ "HAPPY" đỏ với bông tuyết trắng, nền xanh navy` | Đạt | hình=text, chữ=HAPPY, màu=Xanh navy/Đỏ/Trắng, nền=#1f3a5f, bảng=navy, chưa hiểu=['bông tuyết'], hình khác=['bông tuyết'] |
| H107 | giữ lại | `bông hoa hồng, lá xanh lá, nền trắng` | Đạt | hình=flower, màu=Trắng/Hồng/Xanh lá, nền=#f6f5ef |
| H108 | sửa | `thân sọc ngang xanh navy trắng, ngực có mỏ neo` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, chưa hiểu=['mỏ neo'], hình khác=['mỏ neo'] |
| H109 | sửa | `người tuyết trắng khăn đỏ, nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Đỏ/Trắng, nền=#1d4e89, thiếu=['người tuyết'] |
| H110 | sửa | `chấm bi nhiều màu xen kẽ, đỏ vàng xanh lá trên nền đen` | Đạt | hình=seed-cham-bi, màu=Đen/Đỏ/Vàng/Xanh lá, nền=#1d1d1f |
| H111 | giữ lại | `hai con voi xám quay mặt vào nhau, nền vàng` | Đạt | hình=không, màu=Vàng/Xám, nền=#d9a441, thiếu=['con voi'], số hình=2 |
| H112 | giữ lại | `họa tiết thổ cẩm đỏ đen vàng` | Đạt | hình=không, màu=Đỏ/Đen/Vàng, nền=#b3362f, thiếu=['thổ cẩm'] |
| H113 | giữ lại | `ngôi sao vàng to giữa ngực, nền đỏ, áo rộng 50 dài 65` | Đạt | hình=seed-ngoi-sao, màu=Đỏ/Vàng, nền=#b3362f, khổ=50x65, chỗ=giua_nguc, cỡ hình=to |
| H114 | sửa | `bo cổ 40cm x 8cm sọc đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=polo, khổ=40x8 |
| H115 | sửa | `trái tim nhỏ 5cm bên ngực trái, tim đỏ nền kem` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2, chỗ=nguc_trai, cỡ hình=nho |
| H116 | giữ lại | `bo tay ngang 22 cao 7 caro xám đen` | Đạt | hình=check, màu=Xám/Đen, nền=#8a8f98, mảnh=cuff, khổ=22x7, số hình=7 |
| H117 | giữ lại | `khăn quàng rộng 30cm, bông tuyết trắng hai đầu khăn, nền đỏ` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=scarf |
| H118 | giữ lại | `hoa nhí cách nhau 3 cm, nền đen hoa trắng` | Đạt | hình=flower, màu=Đen/Trắng, nền=#1d1d1f |
| H119 | sửa | `thân trước 45 x 58 cm quả trám 2 màu xám trắng` | Đạt | hình=diamond, màu=Xám/Trắng, nền=#8a8f98, mảnh=front, số màu=2, khổ=45x58 |
| H120 | sửa | `sọc đỏ 3 hàng, sọc trắng 5 hàng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f |
| H121 | sửa | `chữ KNIT cao 5cm ở giữa lưng, nền đen chữ vàng` | Đạt | hình=text, chữ=KNIT, màu=Đen/Vàng, nền=#1d1d1f, mảnh=back, chỗ=giua_than, cỡ hình cm=5.0 |
| H122 | sửa | `bo cổ dài 38,5 cao 7,5 kẻ ngang xanh lá trắng` | Đạt | hình=stripe, màu=Xanh lá/Trắng, nền=#2f6b3a, mảnh=polo, khổ=38.5x7.5, số hình=5 |
| H123 | giữ lại | `hàng bông tuyết chạy ngang ngực, từ đó xuống dưới để trơn, nền xanh navy tuyết trắng` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, chỗ=hang_ngang |
| H124 | sửa | `zigzag quanh gấu áo, nền xám zigzag đỏ` | Đạt | hình=seed-zigzag, màu=Xám/Đỏ, nền=#8a8f98, mảnh=hemband |
| H125 | sửa | `12 ngôi sao trắng xếp vòng tròn nền xanh dương` | Đạt | hình=seed-ngoi-sao, màu=Xanh biển/Trắng, nền=#1d4e89, số hình=12 |
| H126 | giữ lại | `size L, 7 bông tuyết trắng dọc tay áo, nền đỏ` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=sleeve, số hình=7 |
| H127 | sửa | `bông tuyết đỏ, không lấy màu trắng` | Đạt | hình=snow, màu=Đỏ, nền=#efe6d2 |
| H128 | giữ lại | `không phải sọc mà là caro đen trắng` | Đạt | hình=check, màu=-, nền=#1d1d1f, bảng=bw |
| H129 | sửa | `nền đen, à nhầm nền xanh navy, ngôi sao vàng` | Đạt | hình=seed-ngoi-sao, màu=Xanh navy/Vàng, nền=#1f3a5f, bảng=navy |
| H130 | giữ lại | `bỏ trái tim đi, thay bằng bông tuyết trắng nền đỏ` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f |
| H131 | giữ lại | `áo trơn màu đen, không hình gì hết` | Đạt | hình=không, màu=Đen, nền=#1d1d1f |
| H132 | sửa | `đừng làm chữ, chỉ sọc ngang xám trắng thôi` | Đạt | hình=stripe, màu=Xám/Trắng, nền=#8a8f98 |
| H133 | giữ lại | `caro đỏ đen nhưng đừng dùng trắng` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f |
| H134 | sửa | `không cần cổ polo, làm cổ tròn, chấm bi trắng nền navy` | Đạt | hình=seed-cham-bi, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=body |
| H135 | giữ lại | `hoa nhí hồng thay vì đỏ, nền kem` | Đạt | hình=flower, màu=Kem/Hồng, nền=#efe6d2 |
| H136 | sửa | `ko thích ngôi sao, thích trái tim đỏ nền trắng hơn` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef |
| H137 | giữ lại | `sọc xanh lá, không phải xanh dương, nền trắng` | Đạt | hình=stripe, màu=Trắng/Xanh lá, nền=#f6f5ef |
| H138 | sửa | `7G nhé, không phải 12G, thân trước quả trám đen đỏ` | Đạt | hình=diamond, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=front, kim=7G |
| H139 | sửa | `áo len không có tay, sọc đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=vest |
| H140 | sửa | `nền trắng chứ không phải nền đen, bông tuyết xanh dương` | Đạt | hình=snow, màu=Trắng/Xanh biển, nền=#f6f5ef |
| H141 | sửa | `nền trắng bông tuyết xanh navy` | Đạt | hình=snow, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy |
| H142 | giữ lại | `bông tuyết xanh navy trên nền trắng` | Đạt | hình=snow, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy |
| H143 | sửa | `áo len đen, ngôi sao trắng` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f, mảnh=body |
| H144 | giữ lại | `trái tim đỏ, còn lại màu kem` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2 |
| H145 | sửa | `khăn màu xám có chấm bi hồng` | Đạt | hình=seed-cham-bi, màu=Xám/Hồng, nền=#8a8f98, mảnh=scarf |
| H146 | sửa | `hình màu vàng, nền thì đen, quả trám` | Đạt | hình=diamond, màu=Đen/Vàng, nền=#1d1d1f |
| H147 | giữ lại | `đáy đỏ hoa trắng` | Đạt | hình=flower, màu=Đỏ/Trắng, nền=#b3362f |
| H148 | sửa | `cây thông xanh lá trên áo trắng` | Đạt | hình=seed-cay-thong, màu=Trắng/Xanh lá, nền=#f6f5ef |
| H149 | sửa | `màu chủ đạo là nâu, điểm hoa nhí kem` | Đạt | hình=flower, màu=Nâu/Kem, nền=#6b4226 |
| H150 | giữ lại | `thân áo màu đỏ đô, họa tiết thoi vàng` | Đạt | hình=diamond, màu=Đỏ đô/Vàng, nền=#8a1f2b, mảnh=body |
| H151 | giữ lại | `con cá vàng nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Vàng, nền=#1d4e89, thiếu=['con cá'] |
| H152 | giữ lại | `bông tuyết màu gì cũng được, nền đỏ` | Đạt | hình=snow, màu=Đỏ, nền=#b3362f |
| H153 | sửa | `trên nền xanh lá là những trái tim đỏ` | Đạt | hình=heart, màu=Xanh lá/Đỏ, nền=#2f6b3a |
| H154 | sửa | `phần nền để màu be, zigzag thì nâu` | Đạt | hình=seed-zigzag, màu=Be/Nâu, nền=#d8c3a5 |
| H155 | sửa | `cổ lọ sọc đen trắng 7G` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, kim=7G |
| H156 | giữ lại | `mũ len bông tuyết đỏ trắng` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f |
| H157 | sửa | `đôi găng tay hình trái tim đỏ nền đen` | Đạt | hình=heart, màu=Đen/Đỏ, nền=#1d1d1f |
| H158 | giữ lại | `áo len máy 12, chấm bi đen nền trắng` | Đạt | hình=seed-cham-bi, màu=Trắng/Đen, nền=#f6f5ef, mảnh=body, kim=12G |
| H159 | giữ lại | `cổ U hoa nhí tím nền kem 12 gauge` | Đạt | hình=flower, màu=Kem/Tím, nền=#efe6d2, mảnh=uneck, kim=12G |
| H160 | sửa | `mặt lưng áo caro đỏ đen, 7 gauge` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=back, kim=7G |
| H161 | sửa | `ống tay sọc ngang trắng xanh navy` | Đạt | hình=stripe, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy, mảnh=sleeve |
| H162 | giữ lại | `áo cổ chữ V quả trám xám đỏ` | Đạt | hình=diamond, màu=Xám/Đỏ, nền=#8a8f98, mảnh=vneck |
| H163 | giữ lại | `măng séc kẻ sọc nâu trắng` | Đạt | hình=stripe, màu=Nâu/Trắng, nền=#6b4226, mảnh=cuff |
| H164 | sửa | `bo cổ 14G sọc đỏ trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo |
| H165 | sửa | `cả thân trước lẫn thân sau zigzag đen trắng` | Đạt | hình=seed-zigzag, màu=-, nền=#1d1d1f, bảng=bw, mảnh=front |
| H166 | giữ lại | `áo khoác cardigan họa tiết bông tuyết trắng nền xanh navy` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H167 | sửa | `kim 12 bo gấu tay kẻ caro xanh dương vàng` | Đạt | hình=check, màu=Xanh biển/Vàng, nền=#1d4e89, mảnh=cuff, kim=12G |
| H168 | sửa | `khăn ống ngôi sao trắng nền đen cỡ 7` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f, mảnh=scarf |
| H169 | sửa | `áo len hình con công xanh nền trắng` | Đạt | hình=không, màu=Trắng/Xanh biển, nền=#f6f5ef, mảnh=body, thiếu=['con công xanh'] |
| H170 | sửa | `họa tiết trống đồng vàng nền nâu` | Đạt | hình=không, màu=Nâu/Vàng, nền=#6b4226, thiếu=['trống đồng'] |
| H171 | giữ lại | `áo hình hoa hồng đỏ nền đen` | Đạt | hình=không, màu=Đen/Đỏ, nền=#1d1d1f, thiếu=['hoa hồng'], chưa hiểu=['hoa hồng', 'bông hoa'], hình khác=['bông hoa'] |
| H172 | sửa | `vặn thừng màu kem 7G` | Đạt | hình=không, màu=Kem, nền=#efe6d2, kim=7G, thiếu=['vặn thừng'], dệt={'kieu': 'cable'} |
| H173 | sửa | `áo có hình đầu lâu trắng nền đen` | Đạt | hình=không, màu=Đen/Trắng, nền=#1d1d1f, thiếu=['đầu lâu'] |
| H174 | sửa | `họa tiết da báo nâu đen` | Đạt | hình=không, màu=Nâu/Đen, nền=#6b4226, thiếu=['da báo'] |
| H175 | sửa | `hình chim lạc vàng, nền đỏ đô, thân trước` | Đạt | hình=không, màu=Đỏ đô/Vàng, nền=#8a1f2b, mảnh=front, thiếu=['chim lạc'] |
| H176 | giữ lại | `khăn hoa văn sóng nước xanh dương trắng` | Đạt | hình=không, màu=Xanh biển/Trắng, nền=#1d4e89, mảnh=scarf, thiếu=['sóng nước'] |
| H177 | giữ lại | `áo len hình máy bay trắng nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Trắng, nền=#1d4e89, mảnh=body, thiếu=['máy bay'] |
| H178 | giữ lại | `họa tiết paisley đỏ kem` | Đạt | hình=không, màu=Đỏ/Kem, nền=#b3362f, thiếu=['paisley'] |
| H179 | giữ lại | `hình con bọ cạp đen nền vàng` | Đạt | hình=không, màu=Vàng/Đen, nền=#d9a441, thiếu=['con bọ cạp'] |
| H180 | giữ lại | `áo sát nách hình quả bơ xanh lá nền kem` | Đạt | hình=không, màu=Kem/Xanh lá, nền=#efe6d2, mảnh=vest, thiếu=['quả bơ'] |
| H181 | sửa | `họa tiết vảy cá bạc nền đen` | Đạt | hình=không, màu=Đen/Xám, nền=#1d1d1f, thiếu=['vảy cá'] |
| H182 | sửa | `sọc dọc đen trắng` | Đạt | hình=không, màu=-, nền=#1d1d1f, bảng=bw, thiếu=['sọc dọc'] |
| H183 | giữ lại | `máy bị rớt mũi ở hàng 40 thì làm sao` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H184 | giữ lại | `cò số 3 đứt sợi hoài` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H185 | giữ lại | `cảm ơn em nhé` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H186 | giữ lại | `mật độ 12G là bao nhiêu hàng một phân` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'viec': 'hoi_kt'} |
| H187 | sửa | `sao bo cổ cứ bị xoắn vậy em` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=polo |
| H188 | sửa | `in giúp anh cái phiếu thông số` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H189 | sửa | `giá một cái áo khoảng bao nhiêu tiền` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H190 | sửa | `hôm nay trời đẹp ghê` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H191 | sửa | `lưu mẫu này lại rồi mở mẫu hôm qua` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H192 | sửa | `kim gãy nhiều quá, đổi kim loại nào` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H193 | sửa | `alo có ai ở đó không` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H194 | giữ lại | `xuất file DAT cho máy Weihuan kiểu gì` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H195 | giữ lại | `sợi hoa mắt quá, chỉnh màn hình tối lại` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H196 | sửa | `tim giup anh file hom truoc` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H197 | giữ lại | `dệt tên bé Minh Anh lên áo, chữ trắng nền hồng` | Đạt | hình=text, chữ=MINH ANH, màu=Hồng/Trắng, nền=#e9b8c8 |
| H198 | sửa | `chữ 'Tổ Ấm' màu đỏ nền kem` | Đạt | hình=text, chữ=TỔ ẤM, màu=Kem/Đỏ, nền=#efe6d2 |
| H199 | sửa | `bo cổ dệt chữ HẢI PHÒNG vàng nền đỏ 12G` | Đạt | hình=text, chữ=HẢI PHÒNG, màu=Đỏ/Vàng, nền=#b3362f, mảnh=polo, kim=12G |
| H200 | giữ lại | `số 10 trắng sau lưng, nền đỏ` | Đạt | hình=text, chữ=10, màu=Đỏ/Trắng, nền=#b3362f, mảnh=back |
| H201 | sửa | `áo đen có dòng chữ đỏ "Hoa Sen"` | Đạt | hình=text, chữ=HOA SEN, màu=Đen/Đỏ, nền=#1d1d1f |
| H202 | sửa | `viết chữ SÀI GÒN màu trắng, áo xanh navy` | Đạt | hình=text, chữ=SÀI GÒN, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H203 | sửa | `logo công ty anh lên ngực trái, nền trắng` | Đạt | hình=text, màu=Trắng, nền=#f6f5ef, chưa hiểu=['nội dung chữ'], chỗ=nguc_trai |
| H204 | giữ lại | `chữ nhỏ thôi: "since 1998", nền nâu chữ kem` | Đạt | hình=text, chữ=SINCE 1998, màu=Nâu/Kem, nền=#6b4226 |
| H205 | giữ lại | `chu "NOEL 2026" do nen trang` | Đạt | hình=text, chữ=NOEL 2026, màu=Trắng/Đỏ, nền=#f6f5ef |
| H206 | sửa | `lặp chữ XƯỞNG MAY quanh gấu áo, xám trên đen` | Đạt | hình=text, chữ=XƯỞNG MAY, màu=Đen/Xám, nền=#1d1d1f, mảnh=hemband |
| H207 | sửa | `áo ghi chữ Mẹ Là Nhất, nền đỏ chữ vàng` | Đạt | hình=text, chữ=MẸ LÀ NHẤT, màu=Đỏ/Vàng, nền=#b3362f |
| H208 | giữ lại | `thêm chữ "A&B" ở tay áo, đen trên trắng` | Đạt | hình=text, chữ=A&B, màu=Trắng/Đen, nền=#f6f5ef, mảnh=sleeve |
| H209 | giữ lại | `khăn cổ vũ chữ VIỆT NAM VÔ ĐỊCH vàng nền đỏ` | Đạt | hình=text, chữ=VIỆT NAM VÔ ĐỊCH, màu=Đỏ/Vàng, nền=#b3362f, mảnh=scarf |
| H210 | sửa | `chữ cái đầu tên em là T, màu vàng, nền đen` | Đạt | hình=text, chữ=T, màu=Đen/Vàng, nền=#1d1d1f |
| H211 | mới | `thân trước 12G caro ô to đỏ rượu với trắng ngà` | Đạt | hình=check, màu=Đỏ đô/Kem, nền=#8a1f2b, mảnh=front, kim=12G, cỡ hình=to |
| H212 | mới | `cho chị mẫu áo gile kẻ thoi, nền xám lông chuột, thoi đỏ mận` | Đạt | hình=diamond, màu=Xám/Đỏ đô, nền=#8a8f98, mảnh=vest |
| H213 | mới | `sọc trắng nền đen nhưng sọc mảnh thôi` | Đạt | hình=stripe, màu=Đen/Trắng, nền=#1d1d1f |
| H214 | mới | `em muốn hoa văn bông tuyết như áo Bắc Âu, xanh than với kem` | Đạt | hình=snow, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy |
| H215 | mới | `ao co lo mau den co ngoi sao trang` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f |
| H216 | mới | `mau do lam nen, hinh trai tim trang, 7g` | Đạt | hình=heart, màu=Đỏ/Trắng, nền=#b3362f, kim=7G |
| H217 | mới | `áo len xám, trước ngực có con gấu trúc` | Đạt | hình=không, màu=Xám, nền=#8a8f98, mảnh=body, thiếu=['con gấu trúc'], chỗ=giua_nguc |
| H218 | mới | `đừng để nền trắng, để nền kem, chấm bi nâu` | Đạt | hình=seed-cham-bi, màu=Kem/Nâu, nền=#efe6d2 |
| H219 | mới | `chỉ dùng đúng hai màu trắng và xanh lá, sọc ngang` | Đạt | hình=stripe, màu=Trắng/Xanh lá, nền=#f6f5ef, số màu=2 |
| H220 | mới | `khăn len caro nâu trắng, hai đầu có tua rua` | Đạt | hình=check, màu=Nâu/Trắng, nền=#6b4226, mảnh=scarf |
| H221 | mới | `bo cổ với bo tay cùng sọc navy trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H222 | mới | `áo cặp, áo nam nền đen tim đỏ` | Đạt | hình=heart, màu=Đen/Đỏ, nền=#1d1d1f |
| H223 | mới | `thêu chữ cái K trước ngực, chữ đỏ áo trắng` | Đạt | hình=text, chữ=K, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=front, chỗ=giua_nguc |
| H224 | mới | `chữ Hà Nội 1954 vàng trên nền đỏ, bo cổ` | Đạt | hình=text, chữ=HÀ NỘI 1954, màu=Đỏ/Vàng, nền=#b3362f, mảnh=polo |
| H225 | mới | `áo dệt slogan "cháy hết mình" cam trên nền đen` | Đạt | hình=text, chữ=CHÁY HẾT MÌNH, màu=Đen/Cam, nền=#1d1d1f |
| H226 | mới | `kẻ ngang to nhỏ xen kẽ, đỏ đô, be, nâu` | Đạt | hình=stripe, màu=Đỏ đô/Be/Nâu, nền=#8a1f2b |
| H227 | mới | `áo màu trắng thôi, không họa tiết` | Đạt | hình=không, màu=Trắng, nền=#f6f5ef |
| H228 | mới | `con thỏ trắng tai hồng, nền xanh ngọc` | Đạt | hình=không, màu=Xanh ngọc/Trắng/Hồng, nền=#58a4b0, thiếu=['con thỏ'] |
| H229 | mới | `họa tiết con cá heo nhảy, nền xanh dương, cá màu trắng` | Đạt | hình=không, màu=Xanh biển/Trắng, nền=#1d4e89, thiếu=['con cá heo nhảy'] |
| H230 | mới | `hình quả dâu đỏ lá xanh, nền kem` | Đạt | hình=không, màu=Kem/Đỏ/Xanh biển, nền=#efe6d2, thiếu=['quả dâu'] |
| H231 | mới | `làm giống hình em gửi nhưng đổi đỏ thành xanh navy` | Đạt | hình=không, màu=Xanh navy, nền=#1f3a5f, bảng=navy, hỏi=['“giống hình em gửi” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H232 | mới | `máy báo lỗi lệch cò, xử lý sao` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H233 | mới | `mẫu hôm qua dệt đẹp lắm` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H234 | mới | `bao giờ có hàng em ơi` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H235 | mới | `áo len dệt mấy lớp thì ấm` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=body |
| H236 | mới | `navy crew neck sweater with white snowflakes, 12G` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=body, kim=12G |
| H237 | mới | `beige scarf, brown checks` | Đạt | hình=check, màu=Be/Nâu, nền=#d8c3a5, mảnh=scarf |
| H238 | mới | `simple black and grey zigzag, no letters` | Đạt | hình=seed-zigzag, màu=Đen/Xám, nền=#1d1d1f |
| H239 | mới | `áo polo stripe xanh green trắng` | Đạt | hình=stripe, màu=Xanh lá/Trắng, nền=#2f6b3a, mảnh=polo |
| H240 | mới | `áo ba lổ sọc ngan trắng đỏ` | Đạt | hình=stripe, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=vest |
| H241 | mới | `bông tuếyt trắng nền xanh nvay` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H242 | mới | `khn quàng ca rô đỏ đen` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=scarf |
| H243 | mới | `ngôi sao nhỏ xíu rải đều, sao trắng, nền xanh đen` | Đạt | hình=seed-ngoi-sao-nho, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, chỗ=rai_kin, cỡ hình=nho |
| H244 | mới | `bông bự màu cam trên nền trắng nha` | Đạt | hình=flower, màu=Trắng/Cam, nền=#f6f5ef, cỡ hình=to |
| H245 | mới | `cái áo màu chi cũng được, miễn có trái tim đỏ` | Đạt | hình=heart, màu=Đỏ, nền=#efe6d2 |
| H246 | mới | `mền len quả trám xanh dương kem` | Đạt | hình=diamond, màu=Xanh biển/Kem, nền=#1d4e89 |
| H247 | mới | `áo lạnh cổ tròn kẻ sọc tím trắng` | Đạt | hình=stripe, màu=Tím/Trắng, nền=#9b7fcf, mảnh=body |
| H248 | mới | `bo tay 20 x 6 hoa nhí trắng nền đỏ` | Đạt | hình=flower, màu=Đỏ/Trắng, nền=#b3362f, mảnh=cuff, khổ=20x6, số hình=6 |
| H249 | mới | `thân sau dài 62 rộng 48 zigzag xám đen, 7G` | Đạt | hình=seed-zigzag, màu=Xám/Đen, nền=#8a8f98, mảnh=back, kim=7G, khổ=48x62, số hình=48 |
| H250 | mới | `logo hình trái tim đỏ góc dưới bên phải, nền trắng` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef, chỗ=nguc_phai |
| H251 | mới | `lúc nãy nói nền đỏ, giờ đổi lại nền đen, hoa trắng` | Đạt | hình=flower, màu=Đen/Trắng, nền=#1d1d1f |
| H252 | mới | `trái tim hoặc ngôi sao đều được, đỏ trên kem` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2, chưa hiểu=['ngôi sao'], hình khác=['ngôi sao'] |
| H253 | mới | `sọc nào cũng được miễn đừng có màu vàng, lấy đỏ với đen` | Đạt | hình=stripe, màu=Đỏ/Đen, nền=#b3362f |
| H254 | mới | `nền chia hai nửa, nửa đỏ nửa trắng, ở giữa trái tim đen` | Đạt | hình=heart, màu=Đỏ/Trắng/Đen, nền=#b3362f |
| H255 | mới | `cây thông với bông tuyết trắng trên nền xanh lá` | Đạt | hình=seed-cay-thong, màu=Xanh lá/Trắng, nền=#2f6b3a, chưa hiểu=['bông tuyết'], hình khác=['bông tuyết'] |
| H256 | mới | `vải len lông cừu màu be, thoi nâu đất` | Đạt | hình=diamond, màu=Be/Nâu, nền=#d8c3a5, bảng=earth |
| H257 | mới | `áo len lông thỏ hồng, tim trắng` | Đạt | hình=heart, màu=Hồng/Trắng, nền=#e9b8c8, mảnh=body |
| H258 | mới | `nẹp áo cardigan đen, bông tuyết xám nhạt` | Đạt | hình=snow, màu=Đen/Xám, nền=#1d1d1f, mảnh=placket |
| H259 | mới | `gau ao ke soc xanh la do, kim 7` | Đạt | hình=stripe, màu=Xanh lá/Đỏ, nền=#2f6b3a, mảnh=hemband, kim=7G |
| H260 | mới | `áo len có chữ mẹ yêu con màu đỏ nền kem` | Đạt | hình=text, chữ=MẸ YÊU CON, màu=Kem/Đỏ, nền=#efe6d2, mảnh=body |
| H261 | lượt 2 | `áo gile len nữ họa tiết quả trám, màu nâu phối kem` | Đạt | hình=diamond, màu=Nâu/Kem, nền=#6b4226, mảnh=vest |
| H262 | lượt 2 | `áo gile cổ tim kẻ sọc ngang đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=vest |
| H263 | lượt 2 | `áo gile thổ cẩm đỏ đen` | Đạt | hình=không, màu=Đỏ/Đen, nền=#b3362f, mảnh=vest, thiếu=['thổ cẩm'] |
| H264 | lượt 2 | `áo gile họa tiết hình trám kim cương be nâu` | Đạt | hình=diamond, màu=Be/Nâu, nền=#d8c3a5, mảnh=vest |
| H265 | lượt 2 | `áo gile trơn cổ viền trắng, thân đen` | Đạt | hình=không, màu=Đen/Trắng, nền=#1d1d1f, mảnh=vest |
| H266 | lượt 2 | `áo len polo xanh lá và xanh dương, kẻ ngang` | Đạt | hình=stripe, màu=Xanh lá/Xanh biển, nền=#2f6b3a, mảnh=polo |
| H267 | lượt 2 | `áo len Aran vặn thừng màu kem` | Đạt | hình=không, màu=Kem, nền=#efe6d2, mảnh=body, thiếu=['vặn thừng'], dệt={'kieu': 'cable'} |
| H268 | lượt 2 | `áo len ba lỗ cổ tim khoét sâu màu đỏ đô` | Đạt | hình=không, màu=Đỏ đô, nền=#8a1f2b, mảnh=vest |
| H269 | lượt 2 | `áo len nam cổ tròn kẻ xám đen` | Đạt | hình=stripe, màu=Xám/Đen, nền=#8a8f98, mảnh=body |
| H270 | lượt 2 | `mũ len quả bông màu đỏ kẻ trắng` | **Sai** hình, báo thừa | hình=flower, màu=Đỏ/Trắng, nền=#b3362f, chưa hiểu=['sọc'], hình khác=['sọc'] |
| H271 | lượt 2 | `áo choàng len kẻ thời trang nữ, nâu be` | **Sai** hình, các màu | hình=không, màu=Nâu/Be/Trắng, nền=#6b4226 |
| H272 | lượt 2 | `dệt áo len đồng phục học sinh, cổ tim, xanh than, viền trắng` | Đạt | hình=không, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=vneck |
| H273 | lượt 2 | `áo cardigan trắng kèm gấu nâu trước ngực, viền cổ tay đen` | **Sai** hình mảnh | hình=không, màu=Trắng/Nâu/Đen, nền=#f6f5ef, mảnh=cuff, thiếu=['gấu'], chỗ=giua_nguc |
| H274 | lượt 2 | `áo khoác len họa tiết ô vuông màu sắc` | Đạt | hình=check, màu=-, nền=#1f3a5f |
| H275 | lượt 2 | `áo len dài tay họa tiết caro lông xù màu kem đen` | Đạt | hình=check, màu=Kem/Đen, nền=#efe6d2, mảnh=body |
| H276 | lượt 2 | `áo khoác len họa tiết chim cú dễ thương, nền nâu` | **Sai** hình | hình=không, màu=Nâu, nền=#6b4226, thiếu=['chim'] |
| H277 | lượt 2 | `áo khoác len nữ cổ bẻ màu trắng kẻ đen` | Đạt | hình=stripe, màu=Trắng/Đen, nền=#f6f5ef, mảnh=polo |
| H278 | lượt 2 | `áo khoác len cổ bẻ navy kẻ trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H279 | lượt 2 | `áo khoác len hoa hướng dương vàng nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Vàng, nền=#1d4e89, thiếu=['hoa hướng dương'] |
| H280 | lượt 2 | `cardigan dệt kim màu nâu hoa 5 cánh trắng` | Đạt | hình=flower, màu=Nâu/Trắng, nền=#6b4226 |
| H281 | lượt 2 | `áo cardigan hoa 4 cánh may mắn, xanh lá trên nền kem` | Đạt | hình=flower, màu=Kem/Xanh lá, nền=#efe6d2 |
| H282 | lượt 2 | `áo len gi lê dệt hình kim cương, ngực thêu gấu, màu tím than` | Đạt | hình=diamond, màu=Xanh navy, nền=#1f3a5f, bảng=navy, mảnh=vest, chưa hiểu=['gấu'], hình khác=['gấu'] |
| H283 | lượt 2 | `áo khoác len họa tiết chú voi xám nền trắng` | Đạt | hình=không, màu=Trắng/Xám, nền=#f6f5ef, thiếu=['chú voi'] |
| H284 | lượt 2 | `áo khoác len họa tiết mèo béo màu cam` | Đạt | hình=không, màu=Cam, nền=#e07b39, thiếu=['mèo'] |
| H285 | lượt 2 | `áo len thêu kim phong đỏ, nền be` | **Sai** hình | hình=diamond, màu=Be/Đỏ, nền=#d8c3a5, mảnh=body |
| H286 | lượt 2 | `áo cardigan màu cam mật ong, trơn` | Đạt | hình=không, màu=Cam, nền=#e07b39 |
| H287 | lượt 2 | `áo cardigan len trắng kem viền hồng đính nơ` | Đạt | hình=không, màu=Kem/Hồng, nền=#efe6d2 |
| H288 | lượt 2 | `áo len viền cổ trái tim màu vàng hoe` | Đạt | hình=heart, màu=Vàng, nền=#1f3a5f, mảnh=body |
| H289 | lượt 2 | `áo len lông thỏ cao cấp màu hồng` | **Sai** báo thừa | hình=không, màu=Hồng, nền=#e9b8c8, mảnh=body, thiếu=['thỏ'] |
| H290 | lượt 2 | `cardigan ngắn phong cách dân tộc đỏ đen` | Đạt | hình=không, màu=Đỏ/Đen, nền=#b3362f |
| H291 | lượt 2 | `áo len cộc tay kẻ ngang gấu có ngôi sao trước ngực` | Đạt | hình=stripe, màu=-, nền=#1f3a5f, mảnh=body, chưa hiểu=['gấu', 'ngôi sao'], hình khác=['gấu', 'ngôi sao'] |
| H292 | lượt 2 | `áo len bé trai có mặt gấu trước ngực, màu xanh navy` | Đạt | hình=không, màu=Xanh navy, nền=#1f3a5f, bảng=navy, mảnh=body, thiếu=['gấu'], chỗ=giua_nguc |
| H293 | lượt 2 | `áo len cổ tròn có gấu trước ngực cho nữ, freesize, màu be` | Đạt | hình=không, màu=Be, nền=#d8c3a5, mảnh=body, thiếu=['gấu'], chỗ=giua_nguc |
| H294 | lượt 2 | `áo cardigan có gấu, cúc hình trái tim, form rộng` | Đạt | hình=không, màu=-, nền=#1f3a5f, thiếu=['gấu'], chưa hiểu=['gấu', 'trái tim'], hình khác=['trái tim'] |
| H295 | lượt 2 | `áo kẻ đỏ trắng, logo gấu nhỏ trước ngực` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, chưa hiểu=['gấu'], hình khác=['gấu'] |
| H296 | lượt 2 | `áo đen họa tiết gấu, chữ màu sau lưng` | **Sai** báo ý thứ hai | hình=không, màu=Đen, nền=#1d1d1f, mảnh=back, thiếu=['gấu'] |
| H297 | lượt 2 | `áo len xanh, cổ tim viền đỏ` | **Sai** màu nền | hình=không, màu=Đỏ/Xanh biển, nền=#b3362f, mảnh=vneck |
| H298 | lượt 2 | `áo đen gấu trắng đính nơ` | Đạt | hình=không, màu=Đen/Trắng, nền=#1d1d1f, thiếu=['gấu'] |
| H299 | lượt 2 | `áo trắng họa tiết gấu xám hồng nhẹ` | Đạt | hình=không, màu=Trắng/Xám/Hồng, nền=#f6f5ef, thiếu=['gấu'] |
| H300 | lượt 2 | `áo polo trắng, họa tiết chữ, gấu đen` | **Sai** hình | hình=không, màu=Trắng/Đen, nền=#f6f5ef, mảnh=polo, thiếu=['gấu'] |
| H301 | lượt 2 | `họa tiết bông tuyết trên nền màu trầm như xanh đen hoặc xám ghi` | Đạt | hình=snow, màu=Xanh navy/Xám, nền=#1f3a5f, bảng=navy |
| H302 | lượt 2 | `màu chủ đạo đỏ tươi và trắng, họa tiết bông tuyết hoặc tuần lộc dễ thương` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, chưa hiểu=['tuần lộc'], hình khác=['tuần lộc'] |
| H303 | lượt 2 | `áo len bé trai khủng long đội mũ Noel, nền xanh lá` | Đạt | hình=không, màu=Xanh lá, nền=#2f6b3a, bảng=noel, mảnh=body, thiếu=['khủng long'] |
| H304 | lượt 2 | `áo len người tuyết trượt tuyết, xanh dương` | Đạt | hình=không, màu=Xanh biển, nền=#1d4e89, mảnh=body, thiếu=['người tuyết'] |
| H305 | lượt 2 | `áo len đỏ họa tiết cây thông` | Đạt | hình=seed-cay-thong, màu=Đỏ, nền=#b3362f, mảnh=body |
| H306 | lượt 2 | `áo len kẻ ngang đỏ, hồng đan xen` | Đạt | hình=stripe, màu=Đỏ/Hồng, nền=#b3362f, mảnh=body |
| H307 | lượt 2 | `họa tiết Bắc Âu trên nền đỏ gạch` | Đạt | hình=không, màu=Đỏ, nền=#b3362f, thiếu=['bắc âu'] |
| H308 | lượt 2 | `những chú người tuyết nhỏ xinh nổi bật trên nền đỏ` | Đạt | hình=không, màu=Đỏ, nền=#b3362f, thiếu=['người tuyết'], cỡ hình=nho |
| H309 | lượt 2 | `họa tiết chuông, hoa tuyết, cây thông, nền đỏ đô` | Đạt | hình=không, màu=Đỏ đô, nền=#8a1f2b, thiếu=['chuông'], chưa hiểu=['chuông', 'hoa tuyết', 'cây thông'], hình khác=['hoa tuyết', 'cây thông'] |
| H310 | lượt 2 | `sọc nhỏ đan xen hai gam hồng phấn và trắng` | Đạt | hình=stripe, màu=Hồng/Trắng, nền=#e9b8c8 |
| H311 | lượt 2 | `kẻ ngang bản nhỏ, hai gam pastel` | Đạt | hình=stripe, màu=-, nền=#e9b8c8, bảng=pastel |
| H312 | lượt 2 | `sọc đen trắng phủ kín thân trước, tay raglan và cổ tròn màu đen` | Đạt | hình=stripe, màu=Đen/Trắng, nền=#1d1d1f, mảnh=front, chỗ=rai_kin |
| H313 | lượt 2 | `kẻ ngang trắng kem, xanh và nâu đất, cổ tròn viền trắng` | Đạt | hình=stripe, màu=Kem/Nâu/Trắng/Xanh biển, nền=#efe6d2, bảng=earth, mảnh=body |
| H314 | lượt 2 | `áo len hình trái tim trước ngực, màu trắng tim đỏ` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=body, chỗ=giua_nguc |
| H315 | lượt 2 | `áo khoác len họa tiết mặt mèo đen trắng` | Đạt | hình=không, màu=-, nền=#1d1d1f, bảng=bw, thiếu=['mặt mèo'] |
| H316 | lượt 2 | `áo len gile nữ thêu hình con vật ngộ nghĩnh` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=vest, thiếu=['con vật'], hỏi=['Dệt hình gì, nền màu gì?'] |
| H317 | lượt 2 | `mún áo có bông ở giữa trước, sợi trắng, nền hồng hok bik đc ko` | Đạt | hình=flower, màu=Hồng/Trắng, nền=#e9b8c8 |
| H318 | lượt 2 | `ban oi co chart ao nay ko` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H319 | lượt 2 | `mình muốn móc cái áo cho chị gái mà không biết làm sao giờ` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H320 | lượt 2 | `áo len dáng rộng họa tiết hoa lá màu xanh rêu` | Đạt | hình=flower, màu=-, nền=#2f5d50, bảng=forest, mảnh=body |
| H321 | siêu khó 1 | `Chào em, chị Hạnh ở Hóc Môn hôm bữa có ghé xưởng á, bữa đó mưa quá chị về luôn chưa kịp nói gì. / Con gái chị sắp đi du học, bên đó lạnh nên chị tính làm cái áo len cho nó. Nó mê cú mèo từ nhỏ, phòng ngủ sơn tím mà dán toàn cú. / Nền xám cho đỡ dơ, con cú nâu là được, nằm ngay giữa ngực. / À ship Đà Nẵng bao nhiêu em, chị cần trước ngày 20 nha.` | Đạt | hình=không, màu=Xám/Nâu, nền=#8a8f98, mảnh=body, thiếu=['cú mèo'], chỗ=giua_nguc, cỡ hình=nho |
| H322 | siêu khó 1 | `Shop báo giá giúp mình 120 cái, bên cũ làm 185k mà giao trễ 12 ngày nên mình bỏ luôn rồi. / Khăn thôi nhé, áo để đợt sau. Khách mình là quán Vàng Anh, tên quán khỏi dệt, họ chỉ cần ly cà phê màu kem ở hai đầu khăn thôi, nền nâu. / Có xuất hoá đơn đỏ không shop?` | Đạt | hình=không, màu=Nâu/Kem, nền=#6b4226, mảnh=scarf, thiếu=['ly cà phê'] |
| H323 | siêu khó 1 | `Nhà em mới mất con chó, nuôi 9 năm trời, lông nó vàng ươm mà ông xã cứ đặt tên là Đen. Bé nhà em khóc mấy bữa nay nên em muốn làm cái áo có hình nó cho bé mặc. / Bé thích xanh biển nên áo màu đó, còn hình thì y như nó ngoài đời giúp em nha. / Em chuyển khoản trước một nửa được không ạ` | **Sai** bảng màu | hình=không, màu=Xanh biển/Vàng, nền=#1d4e89, bảng=sea, thiếu=['chó'] |
| H324 | siêu khó 1 | `Dạ em bên phòng mua hàng, sếp em đi công tác nên em nhắn thay, có gì sai anh thông cảm. Hôm trước bên anh có gửi mẫu 7G sếp chê dày, lần này làm 12G ạ. / Là cái bo cổ polo thôi, thân áo bên em may vải thun rồi. Nền navy chạy 3 sọc ngang trắng. / Số lượng 500, áo thun bên em màu xám nên bo cổ vậy mới nổi. Anh báo giá sớm giúp em, chiều em họp.` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G, số hình=3 |
| H325 | siêu khó 1 | `Em ơi giao về 45 Hoa Hồng, Phú Nhuận giúp chị nha, đừng giao đường Hoa Mai như lần trước, shipper chạy lòng vòng cả tiếng. / 30 cái áo gi lê cho mấy cô trong câu lạc bộ dưỡng sinh, nền be, quả trám nâu phủ đều hết áo. / Mấy cô có cô mập cô ốm, size chị gửi sau.` | Đạt | hình=diamond, màu=Be/Nâu, nền=#d8c3a5, mảnh=vest, chỗ=rai_kin, dệt={'viec': 'hoi_kt'} |
| H326 | siêu khó 1 | `Cuối năm ngoái chị đặt áo tuần lộc cho cả nhà bên em, bà nội khen miết. Mà giờ qua mùa đó rồi, mặc nữa kỳ. / Năm nay ba chị 70 tuổi, cả nhà chụp hình đầu xuân nên chị muốn hoa mai vàng rải khắp áo, nền đỏ. Chồng chị đòi nền đen mà chị không chịu, năm mới ai mặc đen. / 11 cái, có 3 cái con nít.` | Đạt | hình=không, màu=Đỏ/Vàng, nền=#b3362f, thiếu=['hoa mai'], chỗ=rai_kin |
| H327 | siêu khó 1 | `Lô vừa rồi giặt bị phai, anh trả lại 20 cái đang để trên xe, mai anh ghé luôn thể. Nhớ chừa chỗ đậu xe cho anh, xe 7 chỗ. / Tiện nói luôn mẫu mới: thân trước dài 66cm, rộng 52cm, chạy 7G, con đại bàng đen trên nền xám nằm giữa ngực, cao chừng 20 phân. / Sợi thì anh có sẵn 50 ký ở nhà rồi, khỏi mua.` | Đạt | hình=không, màu=Xám/Đen, nền=#8a8f98, mảnh=front, kim=7G, khổ=52x66, thiếu=['đại bàng'], chỗ=giua_nguc, cỡ hình cm=20.0, dệt={'co': (52.0, 66.0)} |
| H328 | siêu khó 1 | `Lớp cô có 14 đứa, ban đầu cô định dệt tên từng đứa, phụ huynh bảo tốn. Xong có người đòi con ong, có người đòi bông hoa, cãi nhau trong nhóm cả tối. / Cô mệt quá nên chốt: áo cổ tim màu be, không hình không chữ gì hết, đứa nào thích gì tự gắn huy hiệu. / Giao trước lễ tổng kết giúp cô nhé.` | Đạt | hình=không, màu=Be, nền=#d8c3a5, mảnh=vneck |
| H329 | siêu khó 1 | `Nền đen bông tuyết trắng nha chị. À đổi bông tuyết thành ngôi sao đi. Mà sao thì đụng hàng lớp bên cạnh rồi, quay lại cái ban đầu, riêng nền đổi qua navy` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H330 | siêu khó 1 | `Nền đỏ. Không, đỏ đô. Không không, đỏ tươi như lúc đầu mới đúng. Trái tim trắng ở ngực trái, thôi chuyển qua phải... à mà tim người ta nằm bên trái mà, giữ bên trái nhé em` | Đạt | hình=heart, màu=Đỏ/Trắng, nền=#b3362f, chỗ=nguc_trai |
| H331 | siêu khó 1 | `Khăn caro đen trắng. / Khoan, sếp chê caro quê, đổi zigzag. / Khách lại bảo zigzag rối mắt, về caro đi, nhưng bỏ trắng ra, thay đỏ vào chỗ đó.` | Đạt | hình=check, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=scarf |
| H332 | siêu khó 1 | `Sau lưng dệt chữ BIỂN XANH. Thôi đổi thành SÓNG. Mà SÓNG cụt lủn quá, lấy lại câu đầu nhưng bỏ chữ XANH đi. Nền be, chữ navy` | Đạt | hình=text, chữ=BIỂN, màu=Be/Xanh navy, nền=#d8c3a5, bảng=navy, mảnh=back |
| H333 | siêu khó 1 | `Con mèo cam nền kem giữa ngực nhé. À đổi mèo thành cáo, màu y vậy. Hay là để cả hai con? Mà hai con chật lắm, thôi mình con sau thôi, với lại hạ nó xuống ngay trên gấu áo chứ đừng để ở ngực` | Đạt | hình=không, màu=Kem/Cam, nền=#efe6d2, thiếu=['cáo'], chỗ=tren_gau |
| H334 | siêu khó 1 | `Gi lê hồng chấm bi trắng, 7G. À áo mỏng nên 12G. Kho báo chỉ còn sợi dày, thôi trở lại 7G. Chấm bi bỏ đi, để trơn cho sang... mà trơn nhìn buồn quá, thả chấm bi lại cho chị, nhưng chấm nhỏ thôi` | Đạt | hình=seed-cham-bi, màu=Hồng/Trắng, nền=#e9b8c8, mảnh=vest, kim=7G, cỡ hình=nho |
| H335 | siêu khó 1 | `Áo cổ tim xanh rêu, thêm con gấu nâu ở ngực. Bỏ gấu, thay con thỏ trắng. Ờ thỏ con nít quá, bỏ luôn. Khỏi thay con gì nữa hết nha` | Đạt | hình=không, màu=-, nền=#2f5d50, bảng=forest, mảnh=vneck |
| H336 | siêu khó 1 | `Rùa hay cá heo ta... lấy rùa. Không, cá heo đẹp hơn. Mà rùa sống lâu, ý nghĩa. Thôi mai chị chốt con nào sau, còn nền thì chắc chắn xanh ngọc rồi, em cứ chuẩn bị sợi` | Đạt | hình=không, màu=Xanh ngọc, nền=#58a4b0, hỏi=['Mình chốt hình nào: rùa?'] |
| H337 | siêu khó 1 | `Ngực áo có 3 hình xếp ngang: con cá, mỏ neo, con ốc theo thứ tự trái qua phải. Cái ở giữa là chính, làm to hơn và màu đỏ, hai cái kia trắng hết. Nền navy` | Đạt | hình=không, màu=Xanh navy/Đỏ/Trắng, nền=#1f3a5f, bảng=navy, thiếu=['mỏ neo'], chưa hiểu=['mỏ neo', 'cá', 'ốc'], chỗ=hang_ngang, cỡ hình=to, hình khác=['cá', 'ốc'] |
| H338 | siêu khó 1 | `Áo chồng nền đen trái tim trắng, áo vợ thì như cái đầu nhưng đảo màu. Áo chồng tuần sau tính, giờ em lên mẫu áo vợ trước thôi nhé` | Đạt | hình=heart, màu=Trắng/Đen, nền=#f6f5ef |
| H339 | siêu khó 1 | `Chị còn đúng hai cuộn sợi, một đỏ đô một kem. Làm cái khăn, nền lấy cuộn sáng hơn, cây thông lấy cuộn kia. Cây thông xếp một hàng ngang thôi đừng rải` | Đạt | hình=seed-cay-thong, màu=Kem/Đỏ đô, nền=#efe6d2, mảnh=scarf |
| H340 | siêu khó 1 | `Làm lại cho chị y như mẫu trước, chỉ đổi nền sang tím thôi, mấy cái khác giữ nguyên` | Đạt | hình=không, màu=Tím, nền=#9b7fcf, hỏi=['“Làm lại cho chị y như mẫu trước” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H341 | siêu khó 1 | `Con ngựa nâu trên nền be, bên ngực phải. Cổ thì làm giống cái hình anh gửi chị kế toán hôm qua ấy` | Đạt | hình=không, màu=Be/Nâu, nền=#d8c3a5, thiếu=['con ngựa'], chỗ=nguc_phai, hỏi=['“giống cái hình anh gửi” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H342 | siêu khó 1 | `Thuyền buồm trắng ở giữa ngực, dưới nó là chữ HẢI ÂU cùng màu với nó. Cái mỏ neo nhỏ ở góc cũng theo màu chữ luôn. Nền đỏ đô` | Đạt | hình=không, màu=Đỏ đô/Trắng, nền=#8a1f2b, thiếu=['thuyền buồm'], chưa hiểu=['thuyền buồm', 'chữ HẢI ÂU', 'mỏ neo'], chỗ=giua_nguc, hình khác=['chữ HẢI ÂU', 'mỏ neo'] |
| H343 | siêu khó 1 | `Nền vàng, 3 con: voi xám, hươu cao cổ cam, khỉ nâu. Sếp duyệt rồi, bảo bỏ con thứ hai, còn con cuối đổi sang màu của con đầu` | **Sai** hình thứ hai, các màu | hình=không, màu=Vàng/Xám/Nâu, nền=#d9a441, thiếu=['voi'] |
| H344 | siêu khó 1 | `Hoa cúc trắng rải đều cả áo nha em, nền thì lấy cái màu số 14 chị khoanh trong bảng màu hôm bữa đó` | Đạt | hình=không, màu=Trắng, nền=#1f3a5f, thiếu=['hoa cúc'], chỗ=rai_kin, hỏi=['“lấy cái màu số 14 chị khoanh trong bảng màu hôm bữa” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H345 | siêu khó 1 | `Thân trước con nai nâu nền kem, có viền zigzag đỏ. Nếu chạy 7G thì bỏ viền, chỉ để con nai, còn 12G thì giữ cả hai. Xưởng nhắn là máy 12G đang sửa, đơn này lên máy 7G` | Đạt | hình=không, màu=Kem/Nâu, nền=#efe6d2, mảnh=front, kim=7G, thiếu=['nai'] |
| H346 | siêu khó 1 | `Nền navy bông tuyết trắng. 12G thì bông nhỏ li ti rải kín, không thì một bông to giữa ngực là đủ. Anh chưa hỏi được xưởng còn máy nào` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, hỏi=['Mẫu này chạy máy 7G hay 12G?'] |
| H347 | siêu khó 1 | `Con trai thì nền xanh biển hình khủng long, con gái thì nền hồng hình kỳ lân nha em. Hôm qua chị mới đi siêu âm, bác sĩ bảo khỏi mua đồ siêu nhân rồi, sắm váy đi là vừa` | **Sai** hình, hỏi thừa | hình=không, màu=Hồng, nền=#e9b8c8, hỏi=['Mẫu này thuộc trường hợp nào: “Con trai”, hay “con gái”?'] |
| H348 | siêu khó 1 | `Kịp giao trước Tết thì dệt chữ AN KHANG vàng trên nền đỏ, không kịp thì bỏ chữ, chạy sọc ngang vàng thôi, nền vẫn vậy. Em coi lịch máy rồi tính giúp chị` | Đạt | hình=không, màu=Đỏ/Vàng, nền=#b3362f, hỏi=['Mẫu này thuộc trường hợp nào: “Kịp giao trước Tết”, hay “không kịp”?'] |
| H349 | siêu khó 1 | `Nẹp áo nền trắng có trái tim đỏ. Hết sợi đỏ thì dùng đỏ đô, hết luôn đỏ đô thì cam. Kho vừa báo: đỏ còn 200g không đủ chạy, đỏ đô đầy kệ, cam còn 2 ký` | **Sai** hỏi thừa, các màu | hình=heart, màu=Trắng/Đỏ/Đỏ đô/Cam, nền=#f6f5ef, mảnh=placket, hỏi=['Mẫu này thuộc trường hợp nào: “Hết sợi đỏ”, hay “hết luôn đỏ đô”?'] |
| H350 | siêu khó 1 | `Đơn dưới 50 cái thì làm 2 màu thôi: nền đen, chữ thập xám. Từ 50 cái trở lên thì cho thêm đỏ vào thành 3 màu. Đơn này 48 cái, mà khách vừa gọi lấy thêm 5 cái nữa đó em` | **Sai** hình, hỏi thừa, số màu | hình=không, màu=Đen/Xám/Đỏ, nền=#1d1d1f, số màu=2, hỏi=['Mẫu này thuộc trường hợp nào: “Đơn dưới 50 cái”, hay “Từ 50 cái trở lên”?', 'Nói 2 màu nhưng kể 3 màu: bỏ bớt màu nào?'] |
| H351 | siêu khó 1 | `Con gấu nâu giữa ngực, nền xanh lá. Áo người lớn thì gấu cao 25cm, áo trẻ em thì 12cm. Cái này cho thằng cháu đang học mẫu giáo` | Đạt | hình=không, màu=Xanh lá/Nâu, nền=#2f6b3a, thiếu=['gấu'], chỗ=giua_nguc, cỡ hình cm=25.0 |
| H352 | siêu khó 1 | `Sau lưng dệt LỚP 12A. Nền tối thì chữ trắng, nền sáng thì chữ đen. Lớp bỏ phiếu xong rồi: navy 14 phiếu, kem 21 phiếu, ai nhiều hơn thì lấy` | **Sai** hỏi thừa, các màu, màu nền | hình=text, chữ=LỚP 12A, màu=Trắng/Đen/Xanh navy/Kem, nền=#f6f5ef, bảng=navy, mảnh=back, hỏi=['Mẫu này thuộc trường hợp nào: “Nền tối”, hay “nền sáng”?'] |
| H353 | siêu khó 1 | `Ngực trái có con chuồn chuồn đỏ cao 6cm. Hình chính là bông sen hồng giữa ngực, to gấp đôi con kia. Nền trắng` | Đạt | hình=không, màu=Trắng/Hồng/Đỏ, nền=#f6f5ef, thiếu=['hoa sen'], chưa hiểu=['hoa sen', 'chuồn'], chỗ=giua_nguc, cỡ hình cm=12.0, hình khác=['chuồn'] |
| H354 | siêu khó 1 | `Một hàng ngang vắt qua ngực: bông tuyết trắng ở chính giữa, mỗi bên thêm hai bông y chang, khoảng hở giữa các bông bằng nhau. Nền xám` | Đạt | hình=snow, màu=Xám/Trắng, nền=#8a8f98, chỗ=giua_than, số hình=5 |
| H355 | siêu khó 1 | `Thân sau rộng 50cm, con cá voi trắng nằm ngang chiếm đúng nửa bề rộng, nền xanh ngọc` | Đạt | hình=không, màu=Xanh ngọc/Trắng, nền=#58a4b0, mảnh=back, thiếu=['con cá voi'], cỡ hình cm=25.0 |
| H356 | siêu khó 1 | `Bản cũ có 5 con thỏ thưa quá, bản này thêm 3 con nữa, vẫn xếp một hàng ngang, con nọ cách con kia bằng đúng một con. Thỏ trắng nền hồng` | Đạt | hình=không, màu=Hồng/Trắng, nền=#e9b8c8, thiếu=['thỏ'], chỗ=hang_ngang |
| H357 | siêu khó 1 | `Thân trước dài 60cm rộng 48cm, nền be. Con cua đỏ cao bằng 1/3 chiều dài áo` | Đạt | hình=không, màu=Be/Đỏ, nền=#d8c3a5, mảnh=front, khổ=48x60, thiếu=['con cua'], cỡ hình cm=20.0 |
| H358 | siêu khó 1 | `Hàng sao vàng chạy ngang ngực, ngôi to nhất đứng giữa, hai bên mỗi bên ba ngôi nhỏ dần ra ngoài. Nền đen` | Đạt | hình=seed-ngoi-sao, màu=Đen/Vàng, nền=#1d1d1f, chỗ=hang_ngang, số hình=7 |
| H359 | siêu khó 1 | `Con công trên nền tím, làm to gấp rưỡi con hôm nọ là vừa đẹp` | Đạt | hình=không, màu=Tím, nền=#9b7fcf, thiếu=['con công'], hỏi=['“gấp rưỡi con hôm nọ” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H360 | siêu khó 1 | `Khăn chạy sọc ngang navy với trắng xen nhau, sọc navy dày gấp ba sọc trắng, sọc trắng chừng 2cm. Chỉ 2 màu đó thôi` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=scarf, số màu=2, số hình=3 |
| H361 | siêu khó 1 | `Thân trước nền kem: con gà đỏ ngay giữa ngực, sát gấu chạy một hàng bông lúa vàng. Hai tay với thân sau để trơn hết, khỏi làm` | Đạt | hình=không, màu=Kem/Đỏ/Vàng, nền=#efe6d2, mảnh=front, thiếu=['gà'], chưa hiểu=['gà', 'bông lúa'], chỗ=giua_nguc, hình khác=['bông lúa'] |
| H362 | siêu khó 1 | `Áo đi team building: chữ ĐÀ LẠT trắng nằm giữa ngực là chính, trên đầu chữ có ông mặt trời cam, dưới chữ là dãy núi xanh lá, hai đầu mỗi bên một cây thông nâu. Nền xanh biển` | **Sai** hình thứ hai, bảng màu | hình=text, chữ=ĐÀ LẠT, màu=Xanh biển/Trắng/Cam/Nâu/Xanh lá, nền=#1d4e89, bảng=sea, chưa hiểu=['mặt trời', 'cây thông'], chỗ=giua_nguc, hình khác=['mặt trời', 'cây thông'] |
| H363 | siêu khó 1 | `Khăn đỏ, mỗi đầu khăn 2 người tuyết trắng, khúc giữa điểm mấy bông tuyết xám nhỏ xíu cho đỡ trống` | Đạt | hình=không, màu=Đỏ/Trắng/Xám, nền=#b3362f, mảnh=scarf, thiếu=['người tuyết'], chưa hiểu=['người tuyết', 'bông tuyết'], số hình=4, hình khác=['bông tuyết'] |
| H364 | siêu khó 1 | `Khắp thân áo cứ một con vịt rồi một chiếc lá, xen kẽ vậy tới hết. Vịt vàng, lá xanh lá, nền trắng. Bo tay để trơn nha` | Đạt | hình=không, màu=Trắng/Vàng/Xanh lá, nền=#f6f5ef, mảnh=body, thiếu=['vịt'], chưa hiểu=['vịt', 'lá'], chỗ=rai_kin, hình khác=['lá'] |
| H365 | siêu khó 1 | `Ngực phải bông hoa trắng, ngực trái con ong vàng khoang đen. Con ong mới là nhân vật chính nên làm to, bông hoa phụ thôi. Nền xanh lá` | Đạt | hình=không, màu=Xanh lá/Vàng/Đen/Trắng, nền=#2f6b3a, thiếu=['ong'], chưa hiểu=['ong', 'bông hoa'], chỗ=nguc_trai, cỡ hình=to, hình khác=['bông hoa'] |
| H366 | siêu khó 1 | `Nền đen, ba hàng từ trên xuống: chấm bi, quả trám, zigzag, màu lần lượt trắng, đỏ, xám. Nhìn chật quá nên bỏ hàng giữa, màu của nó cũng bỏ luôn` | Đạt | hình=seed-cham-bi, màu=Đen/Trắng/Xám, nền=#1d1d1f, chưa hiểu=['zigzag'], hình khác=['zigzag'] |
| H367 | siêu khó 1 | `Áo Noel cả nhà: tuần lộc nâu giữa ngực, riêng cái mũi nó đỏ, hai bên hai cây thông xanh lá, trên đầu lất phất bông tuyết trắng. Nền đỏ đô chứ đừng đỏ tươi, chìm mất cái mũi` | Đạt | hình=không, màu=Đỏ đô/Nâu/Đỏ/Xanh lá/Trắng, nền=#8a1f2b, bảng=noel, thiếu=['tuần lộc'], chưa hiểu=['tuần lộc', 'cây thông', 'bông tuyết'], chỗ=giua_nguc, hình khác=['cây thông', 'bông tuyết'] |
| H368 | siêu khó 1 | `Lưng áo con hổ cam vằn đen thật bự, gần hết cái lưng. Mặt trước chỉ có chữ CỌP nhỏ xíu bên ngực trái, đen. Nền trắng. Làm cái lưng trước, mặt trước tính sau cũng được nhưng vẫn phải có` | Đạt | hình=không, màu=Trắng/Cam/Đen, nền=#f6f5ef, mảnh=back, thiếu=['hổ'], chưa hiểu=['hổ', 'chữ CỌP'], cỡ hình=to, hình khác=['chữ CỌP'] |
| H369 | siêu khó 1 | `Con gì mà bò chậm rì, cõng nguyên cái nhà trên lưng, có hai cái râu thò ra thụt vô đó em. Không phải rùa nha. Con đó màu đất, nền màu lá chuối non` | **Sai** hình | hình=không, màu=Xanh lá/Nâu, nền=#2f6b3a, thiếu=['nhà'] |
| H370 | siêu khó 1 | `Mấy cái hình vuông mà xoay chéo, đứng bằng một góc nhọn đó, xếp sát nhau kín cả áo. Nền màu rượu vang, hình màu tro bếp` | Đạt | hình=diamond, màu=Đỏ đô/Xám, nền=#8a1f2b, chỗ=rai_kin |
| H371 | siêu khó 1 | `Bé đòi con cổ dài nhất sở thú, mình vàng đốm nâu, đứng giữa ngực. Nền màu da trời buổi sáng` | **Sai** hình, các màu, màu nền | hình=không, màu=Be/Vàng/Nâu, nền=#d8c3a5, thiếu=['cổ'], chỗ=giua_nguc |
| H372 | siêu khó 1 | `Cái thứ sáu cánh rơi trên trời xuống ở xứ lạnh, chạm tay là tan ấy, màu trắng. Nền màu trời khuya, gần như đen mà vẫn ánh xanh` | **Sai** hình, các màu, màu nền | hình=không, màu=Xanh biển/Trắng/Đen, nền=#1d4e89 |
| H373 | siêu khó 1 | `Con chim không biết bay, lúc nào cũng như mặc áo vest đen sơ mi trắng, đi lạch bạch trên băng. Nền màu bạc hà nhé shop` | **Sai** hình, các màu, màu nền, hình mảnh | hình=không, màu=Xám/Đen/Trắng, nền=#8a8f98, mảnh=vest, thiếu=['chim'] |
| H374 | siêu khó 1 | `Tay áo nền màu nghệ tươi, có con tám chân hay giăng tơ góc nhà, đen thui, nhỏ thôi không mẹ em sợ` | **Sai** hình | hình=không, màu=Vàng/Đen, nền=#d9a441, mảnh=sleeve, thiếu=['tám'], cỡ hình=nho |
| H375 | siêu khó 1 | `Cái khúc bó lại ở đầu tay áo ấy em, chị muốn có đường gấp khúc lên xuống như răng cưa, màu lông chuột, trên nền màu cánh gián` | Đạt | hình=seed-zigzag, màu=Nâu/Xám, nền=#6b4226, mảnh=cuff |
| H376 | siêu khó 1 | `Áo kiểu không có tay, giữa ngực là cái cục sắt có móc mà tàu thả xuống biển cho khỏi trôi. Cái đó màu mận chín, nền màu ngà` | **Sai** hình, hỏi thừa, hình mảnh | hình=không, màu=Kem/Đỏ đô, nền=#efe6d2, chỗ=giua_nguc, hỏi=['Dệt hình gì?'] |
| H377 | siêu khó 1 | `Chỉ 2 màu thôi cho rẻ nha: nền navy, ngôi sao vàng giữa ngực, chữ HÈ trắng ở dưới, đường viền đỏ` | Đạt | hình=seed-ngoi-sao, màu=Xanh navy/Vàng/Trắng/Đỏ, nền=#1f3a5f, bảng=navy, số màu=2, chưa hiểu=['chữ HÈ'], chỗ=giua_nguc, hình khác=['chữ HÈ'], hỏi=['Nói 2 màu nhưng kể 4 màu: bỏ bớt màu nào?'] |
| H378 | siêu khó 1 | `Áo cổ chữ U nền trắng, con thiên nga trắng tinh cùng cuộn sợi với nền, không viền, không bóng, mà nhìn từ xa phải thấy rõ con thiên nga` | Đạt | hình=không, màu=Trắng, nền=#f6f5ef, mảnh=uneck, thiếu=['thiên nga'], hỏi=['Thiên nga trùng màu nền trắng thì chìm mất: đổi màu nào?'] |
| H379 | siêu khó 1 | `Con thuyền trắng giữa ngực, góc dưới có mỏ neo navy. Nền thì lấy cùng màu mỏ neo cho đồng bộ` | Đạt | hình=không, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, thiếu=['thuyền'], chưa hiểu=['thuyền', 'mỏ neo'], chỗ=giua_nguc, hình khác=['mỏ neo'], hỏi=['Mỏ neo trùng màu nền navy thì chìm mất: đổi màu nào?'] |
| H380 | siêu khó 1 | `Thân trước rộng 50cm, dài 62cm, con sư tử vàng cao 70cm để giữa ngực, đừng để bị cắt mất đầu hay chân. Nền nâu` | Đạt | hình=không, màu=Nâu/Vàng, nền=#6b4226, mảnh=front, khổ=50x62, thiếu=['sư tử'], chỗ=giua_nguc, cỡ hình cm=70.0, hỏi=['Hình cao 70 cm lớn hơn mảnh cao 62 cm: mình thu hình lại hay làm mảnh to hơn?'] |
| H381 | siêu khó 1 | `Áo cam trơn hoàn toàn, tuyệt đối không hoạ tiết. Con mèo đen thì để giữa ngực nhé` | Đạt | hình=không, màu=Cam/Đen, nền=#e07b39, thiếu=['mèo'], chỗ=giua_nguc, hỏi=['Vừa bảo trơn vừa có mèo: mình dệt hình này hay để trơn?'] |
| H382 | siêu khó 1 | `Nền be, bông hoa hồng nhạt phủ kín từ cổ xuống gấu không chừa chỗ trống. Mà chỉ đúng một bông thôi, bé cỡ đồng xu` | Đạt | hình=flower, màu=Be/Hồng, nền=#d8c3a5, chỗ=rai_kin, cỡ hình=nho, số hình=1, hỏi=['Phủ kín áo hay chỉ một hình thôi?'] |
| H383 | siêu khó 1 | `Đồng phục bên anh chỉ được đen với trắng, thêm màu khác là không duyệt. Nền đen, ngực trái quả dâu đỏ cuống trắng` | Đạt | hình=không, màu=Đen/Đỏ/Trắng, nền=#1d1d1f, thiếu=['quả dâu'], chỗ=nguc_trai, hỏi=['Chỉ được dùng trắng, đen nhưng lại có đỏ: theo ý nào?'] |
| H384 | siêu khó 1 | `Con nhím nâu nền kem, chạy 12G cho mịn. Nguyên tấm đó phải lên máy 7G luôn nha, không được tách ra hai máy` | Đạt | hình=không, màu=Kem/Nâu, nền=#efe6d2, thiếu=['nhím'], hỏi=['Mẫu này chạy máy 7G hay 12G?'] |
| H385 | siêu khó 1 | `ad oi e mún lm áo len nền đen hình con dơi tím, to to ở chính giữa lưng nha, hok pải ngực âu. ib giá e vs, e sv nghèo lém` | Đạt | hình=không, màu=Đen/Tím, nền=#1d1d1f, mảnh=back, thiếu=['dơi'], chỗ=giua_than, cỡ hình=to |
| H386 | siêu khó 1 | `Mần cho tui cái khăn quàng nền màu rêu, mấy con tru đen đứng một hàng ngang nghe. Tru chớ không phải bò mô, mần ra giống bò là tui trả lại đó` | Đạt | hình=không, màu=Xanh rêu/Đen, nền=#2f5d50, bảng=forest, mảnh=scarf, thiếu=['trâu'], chỗ=hang_ngang |
| H387 | siêu khó 1 | `Cái bo cổ polo đó hen, mần dùm tui sọc ngang đỏ trắng xen nhau là được gòi, hổng có con vật bông hoa gì ráo trọi á nghen` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo |
| H388 | siêu khó 1 | `ao nen do do nha, hinh trai tim trang, de ben nguc trai, may 12g. k phai do tuoi dau nhe` | Đạt | hình=heart, màu=Đỏ đô/Trắng, nền=#8a1f2b, kim=12G, chỗ=nguc_trai |
| H389 | siêu khó 1 | `hi shop, mình need 1 cái sleeveless vest, background beige, polka dot màu brown nhỏ nhỏ thui, all over luôn nha. No text pls, tks` | Đạt | hình=seed-cham-bi, màu=Be/Nâu, nền=#d8c3a5, mảnh=vest, chỗ=rai_kin, cỡ hình=nho |
| H390 | siêu khó 1 | `e oi c dat ao hinh con heo hong nen xam. ah wen, con heo mau den moi dung, hong la cai no tren co no, giu cai no nha` | **Sai** các màu | hình=không, màu=Xám/Hồng, nền=#8a8f98, thiếu=['heo'] |
| H391 | siêu khó 1 | `Nàm cho anh cái áo cổ chòn, nền lâu đậm, hình con nạc đà màu vàng ở giữa ngực lhé, đừng nàm to quá` | Đạt | hình=không, màu=Nâu/Vàng, nền=#6b4226, mảnh=body, thiếu=['con lạc đà'], chỗ=giua_nguc |
| H392 | siêu khó 1 | `aos len neenf trawngs hinhf con caos mauf cam owr nguwcj phair nhes, xin looix mays em hoongr boj gox` | Đạt | hình=không, màu=Trắng/Cam, nền=#f6f5ef, mảnh=body, thiếu=['con cáo'], chỗ=nguc_phai |
| H393 | siêu khó 1 | `Cho chị cái áo nào đẹp đẹp, sang sang, kiểu mùa thu Hà Nội ấy, mặc đi cưới cũng được mà đi chợ cũng xong. Giá mềm nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, hỏi=['Dệt hình gì, nền màu gì?'] |
| H394 | siêu khó 1 | `Thân trước 240 mũi, 320 hàng, con rùa xanh lá 80 mũi bề ngang nằm giữa ngực, nền xám. Bo gấu 6cm chạy riêng, khỏi tính` | Đạt | hình=không, màu=Xám/Xanh lá, nền=#8a8f98, mảnh=front, thiếu=['rùa'], chỗ=giua_nguc, dệt={'bo_cm': 6.0, 'so_hang': 320} |
| H395 | siêu khó 1 | `Bo gấu cao 7cm, 12 hàng đầu để trơn rồi mới vô quả trám trắng, nền đen. Máy nào trống thì chạy máy đó` | Đạt | hình=diamond, màu=Đen/Trắng, nền=#1d1d1f, mảnh=hemband, dệt={'bo_cm': 7.0} |
| H396 | siêu khó 1 | `Chị gửi 12 cuộn tông pastel qua rồi đó, em lựa giùm mấy cuộn hợp nhau, dệt cái gì dễ thương dễ thương cho bé là được` | Đạt | hình=không, màu=-, nền=#e9b8c8, bảng=pastel, hỏi=['Dệt hình gì, nền màu gì?'] |
| H397 | siêu khó 1 | `Dệt tên con gái chị lên ngực trái, chữ hồng nền trắng, nhớ viết đúng dấu nha em, lần trước tiệm khác viết sai chị giận luôn` | Đạt | hình=không, màu=Trắng/Hồng, nền=#f6f5ef, chỗ=nguc_trai, hỏi=['Cần dệt chữ gì?'] |
| H398 | siêu khó 1 | `Khách cao 1m72 nặng 65 ký, vòng ngực 96cm. Lưng áo con cá chép đỏ nền đen, cá dài cỡ 30 phân. Lấy trong 7 ngày, trễ quá 12 ngày là khách huỷ` | **Sai** hình | hình=không, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=back, thiếu=['cá'], cỡ hình cm=30.0 |
| H399 | siêu khó 1 | `Làm gấp 3 cái áo, 3 màu khác nhau, mỗi cái một con vật khác nhau, mai anh cần thấy mẫu rồi` | **Sai** phải hỏi lại | hình=không, màu=-, nền=#1f3a5f |
| H400 | siêu khó 1 | `Tấm 200 kim, 300 hàng, mật độ anh chưa đo. Nền đỏ, hình cao 15cm đặt giữa ngực. Em lên file luôn cho kịp máy nhé` | Đạt | hình=không, màu=Đỏ, nền=#b3362f, chỗ=giua_nguc, cỡ hình cm=15.0, dệt={'so_kim': 200, 'so_hang': 300}, hỏi=['Dệt hình gì?'] |
| H401 | dệt, sửa | `con 7 nha em, giữa 2 con hươu nó trống 9 mũi, lưng cứ để trôi thôi khỏi mắt chim mắt cò gì hết` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, thiếu=['hươu'], số hình=2, dệt={'mat_sau': 'float', 'soi_dai': 9}, cảnh báo=['float'] |
| H402 | dệt, sửa | `ao 12G mat sau tha soi, doan trong dai nhat dem duoc 6 mui, vay la vua hay lo roi e` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'float', 'soi_dai': 6, 'viec': 'hoi_kt'} |
| H403 | dệt, nửa hai | `đồ con nít nên mặt trái đừng để sợi thòng, tụi nó xỏ ngón tay vô là tuột, làm kiểu lấm tấm so le 1 mũi 1 mũi phía sau cho chắc, 7G` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'birdseye'} |
| H404 | dệt, nửa hai | `hồi nãy kêu bag mà lên thử dày như cái mền, 620 gam lận, thôi qua thang cho nhẹ bớt nha, vẫn con 12` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'ladder'} |
| H405 | dệt, nửa hai | `12G hai bông tuyết trắng nền navy cách nhau tới 30 mũi trơn, mà anh chạy bag đặc rồi thì khỏi lo vụ sợi nổi đúng hông` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, kim=12G, số hình=2, dệt={'mat_sau': 'bag', 'soi_dai': 30, 'viec': 'hoi_kt'} |
| H406 | dệt, sửa | `sợi sau lưng cho chạy tự do, máy 7, mấy cụm đỏ trên nền trắng cách nhau 6 mũi... ủa đếm lại có 4 thôi` | Đạt | hình=không, màu=Trắng/Đỏ, nền=#f6f5ef, kim=7G, dệt={'mat_sau': 'float', 'soi_dai': 4} |
| H407 | dệt, sửa | `lưng thả trôi, chỗ trống nhất có 5 mũi à, có sao ko e?` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'mat_sau': 'float', 'soi_dai': 5, 'viec': 'hoi_kt'}, hỏi=['Chạy máy 7G hay 12G? Sợi dài 5 mũi thì 7G chỉ cho 4, 12G cho 6.'] |
| H408 | dệt, nửa hai | `máy 7, lưng vẫn để trôi nhưng cứ chỗ nào sợi chạy dài quá thì móc cho nó một mũi chập ở giữa, dính lại là được` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'float', 'bat_soi': True} |
| H409 | dệt, sửa | `12G nha, 2 trái tim cách nhau đo thước đúng 3 phân, phía sau để sợi nổi` | Đạt | hình=heart, màu=-, nền=#1f3a5f, kim=12G, số hình=2, dệt={'mat_sau': 'float'}, cảnh báo=['float'] |
| H410 | dệt, nửa hai | `chấm bi rải kín thân, chấm cách chấm chừng 1 phân, con 7, thả sợi sau có bị dài ko` | Đạt | hình=seed-cham-bi, màu=-, nền=#1f3a5f, kim=7G, chỗ=rai_kin, cỡ hình cm=1.0, dệt={'mat_sau': 'float', 'viec': 'hoi_kt'} |
| H411 | dệt, sửa | `khách chê mặt trong vướng móng tay với ngứa, em đổi sao cho dệt thành hai lớp, trong ngoài đều kín, nặng thêm trăm gam cũng chịu` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'mat_sau': 'bag'} |
| H412 | dệt, nửa hai | `bag thì nặng, mắt chim thì khách lắc đầu, còn thang với thả, mà thả thì móc tay chết. vậy còn cái nào thì lấy cái đó, 12G` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'ladder'} |
| H413 | dệt, sửa | `hang 48 co 1 khoang 8 mui trang khong co soi do len mat, con lai toan 3-4 mui, may 12 mat sau float, bo qua dc ko` | **Sai** các màu | hình=không, màu=Trắng, nền=#f6f5ef, kim=12G, dệt={'mat_sau': 'float', 'soi_dai': 8, 'viec': 'hoi_kt'}, cảnh báo=['float'] |
| H414 | dệt, nửa hai | `sọc dọc navy với kem, 7 mũi navy 7 mũi kem đều chằn chặn, 12G jacquard, sau để float cho lẹ` | Đạt | hình=không, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy, kim=12G, thiếu=['sọc dọc'], dệt={'mat_sau': 'float', 'kieu': 'jacquard', 'soi_dai': 7}, cảnh báo=['float'] |
| H415 | dệt, sửa | `cả áo 6 màu lận nhưng anh soi rồi, hàng nào nhiều nhất cũng 3 màu thôi, 12G jacquard chạy đi` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'kieu': 'jacquard', 'mau_hang': 3} |
| H416 | dệt, nửa hai | `từ hàng 30 tới hàng 44 navy, kem, đỏ, xanh lá, cam chạy chung một hàng hết, ok ko em` | Đạt | hình=không, màu=Xanh navy/Kem/Đỏ/Xanh lá/Cam, nền=#1f3a5f, bảng=navy, dệt={'mau_hang': 5, 'viec': 'hoi_kt'}, cảnh báo=['row_colors'] |
| H417 | dệt, sửa | `4 mau 1 hang chay noi ko e, may 12, sau lung mat chim` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'birdseye', 'mau_hang': 4, 'viec': 'hoi_kt'}, cảnh báo=['row_colors_many'] |
| H418 | dệt, sửa | `nền đen, cái mặt nạ 3 màu nữa không có đen, hàng ngang con mắt là đủ mặt hết không thiếu màu nào` | Đạt | hình=không, màu=Đen, nền=#1d1d1f, thiếu=['mặt nạ'], dệt={'mau_hang': 4}, cảnh báo=['row_colors_many'] |
| H419 | dệt, sửa | `xỏ 8 cò rồi mà quên mất còn thiếu 1 cò cho sợi bo với 1 cò sợi thải, tính sao đây` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'so_co': 10, 'viec': 'hoi_kt'}, cảnh báo=['max_carrier'] |
| H420 | dệt, sửa | `6 cò thân 1 cò bo 1 cò sợi thải, 12G, còn nằm trong mức chưa hay phải bớt` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'so_co': 8, 'viec': 'hoi_kt'} |
| H421 | dệt, nửa hai | `6 co mau, them 1 co chun, 1 co soi thai, 1 co day rut tach tam, len may 7 luon nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'so_co': 9}, cảnh báo=['max_carrier'] |
| H422 | dệt, nửa hai | `cò số 3 làm xong cụm bên trái là phóng qua cụm bên phải, ở giữa 18 kim không có vòng nào hết, máy 12, 2 màu một hàng thôi` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mau_hang': 2, 'khe': 18}, cảnh báo=['gap'] |
| H423 | dệt, nửa hai | `đang intarsia, cò 5 về chỗ đậu nó lôi theo sợi qua 34 kim trống, em coi giùm có gì phải né ko` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'kieu': 'intarsia', 'khe': 34, 'viec': 'hoi_kt'}, cảnh báo=['k11'] |
| H424 | dệt, nửa hai | `sợi băng qua khoảng trống đúng 13 kim, không hơn không kém, bị báo gì ko vậy` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'khe': 13, 'viec': 'hoi_kt'} |
| H425 | dệt, sửa | `hàng con mắt con cú đang dính 5 màu, anh gộp be vô kem làm một rồi đó, giờ dệt được chưa` | Đạt | hình=không, màu=-, nền=#1f3a5f, thiếu=['cú mèo'], dệt={'mau_hang': 4, 'viec': 'hoi_kt'}, cảnh báo=['row_colors_many'] |
| H426 | dệt, nửa hai | `intarsia nha, khối thứ nhất từ kim 40 tới kim 90, khối nhì từ kim 110 tới 150, hai khối xài chung một cò, khúc giữa để trống không dệt` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'kieu': 'intarsia', 'so_co': 1, 'khe': 19}, cảnh báo=['gap'] |
| H427 | dệt, sửa | `thân sau con 12 lên 282 kim, bo hai hai cao 36 hàng, chạy luôn trưa nay nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=12G, dệt={'bo': '2x2', 'bo_hang': 36, 'so_kim': 282}, cảnh báo=['rib_multiple'] |
| H428 | dệt, sửa | `bo 2x1 24 hang, than 200 kim 330 hang, 7G, dem lai giup co le nhip ko` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'bo': '2x1', 'bo_hang': 24, 'so_kim': 200, 'so_hang': 330, 'viec': 'hoi_kt'} |
| H429 | dệt, nửa hai | `210 kim chia hết cho 3 rồi, bo 2x1 là đẹp khỏi chỉnh, máy 12` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'bo': '2x1', 'so_kim': 210}, cảnh báo=['rib_multiple'] |
| H430 | dệt, sửa | `tay áo con 12, bo một một cao 7 phân chớ đừng 5 như mẫu cũ, thân tay trơn một màu` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, kim=12G, dệt={'kieu': 'plain', 'bo': '1x1', 'bo_cm': 7.0} |
| H431 | dệt, nửa hai | `bo 2x2 cao 30 hàng, xong anh muốn 5 bông tuyết 2 màu nằm luôn trên khúc bo cho lạ, đừng đưa lên thân` | Đạt | hình=snow, màu=-, nền=#1f3a5f, số màu=2, số hình=5, dệt={'bo': '2x2', 'bo_hang': 30}, cảnh báo=['float_front'] |
| H432 | dệt, nửa hai | `hàng 88 để mũi chập ở kim 56 với kim 57 luôn cho chắc, 7G` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, cảnh báo=['tuck_adjacent'] |
| H433 | dệt, nửa hai | `vòng đang nằm giường sau mà anh tô mã 11 lên kim đó để ôm sợi, vậy đúng chưa` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'viec': 'hoi_kt'}, cảnh báo=['tuck_bed'] |
| H434 | dệt, sửa | `vong o giuong truoc, cham ma 11, moi mui chap cach nhau 3 kim, vay co bi gi ko` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'soi_dai': 3, 'viec': 'hoi_kt'} |
| H435 | dệt, nửa hai | `gấu áo làm kiểu hai lên hai xuống, 18 hàng thôi, thân trước 148 kim máy 7` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, dệt={'bo': '2x2', 'bo_hang': 18, 'so_kim': 148} |
| H436 | dệt, sửa | `cổ bo 1x1 gấp đôi, thành phẩm nhìn thấy 2 phân rưỡi nên trên máy phải dệt gấp 2 chỗ đó, em ghi chiều cao dệt nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'bo': '1x1', 'bo_cm': 5.0} |
| H437 | dệt, sửa | `thân trước con 7, giữa cho chạy dây xoắn 6 mũi chéo 3 qua 3, cứ 8 hàng xoắn một lần, hai mép dây lót 2 mũi trái, một màu kem` | Đạt | hình=không, màu=Kem, nền=#efe6d2, mảnh=front, kim=7G, dệt={'kieu': 'cable'} |
| H438 | dệt, nửa hai | `bo hai một cho con 12, khách cho xê dịch từ 255 tới 258 kim, lấy con số nào mới tròn nhịp em` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'bo': '2x1', 'viec': 'hoi_kt'} |
| H439 | dệt, sửa | `sợi Nm 26/2 chạy con 12 được hông, thân 260 kim` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'so_kim': 260, 'chi_so': 13.0, 'viec': 'hoi_kt'} |
| H440 | dệt, sửa | `kho còn 40 ký Nm 5.5, tận dụng quất lên máy 12 cho hết nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'chi_so': 5.5}, cảnh báo=['yarn_count'] |
| H441 | dệt, nửa hai | `con 7 ma xo Nm 14 co hop ko, thay ben kia ho noi 7G chi chay soi to` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'chi_so': 14.0, 'viec': 'hoi_kt'} |
| H442 | dệt, nửa hai | `7G, 3 màu, sợi Nm 8.5, bo 1x1 5 phân` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, số màu=3, dệt={'bo': '1x1', 'bo_cm': 5.0, 'chi_so': 8.5}, cảnh báo=['yarn_count'] |
| H443 | dệt, nửa hai | `chiều nay con giường 336 kim mới rảnh, thân trước 290 kim đưa qua đó giùm` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, dệt={'so_kim': 290} |
| H444 | dệt, sửa | `đừng lên con 7 nữa nhìn thô lắm, qua con còn lại cho mịn, sợi 20 Nm` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'chi_so': 20.0} |
| H445 | dệt, sửa | `Nm 7.2 đó em, hôm trước chạy con 7 thì hơi mảnh nên giờ tính qua con 12` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'chi_so': 7.2}, cảnh báo=['yarn_count'] |
| H446 | dệt, sửa | `sợi 28 chập đôi lại rồi mới xỏ, máy 7 kim, coi vậy ra chỉ số bao nhiêu, vô khoảng ko` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'chi_so': 14.0, 'viec': 'hoi_kt'} |
| H447 | dệt, nửa hai | `Nm 12 thì lên con nào cũng được hả em hay chỉ một con` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'chi_so': 12.0, 'viec': 'hoi_kt'} |
| H448 | dệt, nửa hai | `may 12 xo soi don Nm 32 nha, than sau 240 kim, mong de mac mua nong` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=12G, dệt={'so_kim': 240, 'chi_so': 32.0}, cảnh báo=['yarn_count'] |
| H449 | dệt, nửa hai | `miếng thử con 7 cắt vuông 5 phân, đếm 15 kim ngang 21 hàng dọc, lấy vậy mà tính nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_do': (30, 42)} |
| H450 | dệt, sửa | `12G đo 2 tấc ngang được 94 mũi, 2 tấc dọc 134 hàng, vậy có lệch chuẩn ko em` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_do': (47, 67), 'viec': 'hoi_kt'} |
| H451 | dệt, sửa | `1 phân được 3 kim với 4,2 hàng, thân sau cần 50 ngang 60 dài, máy 7` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=7G, khổ=50x60, dệt={'co': (50.0, 60.0), 'mat_do': (30, 42)} |
| H452 | dệt, nửa hai | `khăn choàng khổ 130 phân, dài 180, con 7 dệt một tấm luôn khỏi ráp` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=scarf, kim=7G, dệt={'co': (130.0, 180.0)}, cảnh báo=['bed_width'] |
| H453 | dệt, sửa | `con 12 dệt nổi tấm ngang 1 mét 2, dài mét tám ko hay phải chia đôi` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'co': (120.0, 180.0), 'viec': 'hoi_kt'} |
| H454 | dệt, sửa | `12G kho 125 phan cao 90, khach noi them co 5 phan so voi cai 120 thoi ma` | **Sai** hình | hình=diamond, màu=-, nền=#1f3a5f, kim=12G, dệt={'co': (125.0, 90.0)}, cảnh báo=['bed_width'] |
| H455 | dệt, nửa hai | `đo miếng thật rồi: 10 phân 50 kim 70 hàng, 12G. giờ làm khổ 118 x 65, theo số đo này chứ đừng lấy số tạm` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'co': (118.0, 65.0), 'mat_do': (50, 70)}, cảnh báo=['bed_width'] |
| H456 | dệt, nửa hai | `sợi này dệt lỏng, một tấc có 26 kim 38 hàng thôi, máy 7, khổ 128 cao 70, chắc lọt giường há` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'co': (128.0, 70.0), 'mat_do': (26, 38)} |
| H457 | dệt, sửa | `240 kim 402 hàng con 12 thì ra cỡ mấy phân ngang mấy phân dài` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'so_kim': 240, 'so_hang': 402, 'viec': 'hoi_kt'} |
| H458 | dệt, nửa hai | `mieng thu 100 kim 100 hang may 12, giat xong do ngang 21,5 phan cao 15 phan, quy ra 10 phan giup a` | **Sai** các màu, kích thước, số kim, số hàng, mật độ, loại việc | hình=không, màu=Đỏ, nền=#b3362f, kim=12G, khổ=21.5x15, dệt={'so_kim': 100, 'so_hang': 100} |
| H459 | dệt, nửa hai | `con cá chép ngang 12 phân thôi nha, máy 7, thân trước 140 kim, đặt giữa ngực` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, thiếu=['cá'], chỗ=giua_nguc, cỡ hình cm=12.0, dệt={'so_kim': 140} |
| H460 | dệt, sửa | `trước giặt 28 x 40, giặt sấy xong đếm lại một tấc thành 29 kim 43 hàng, em lấy số sau giặt tính cho anh, 7G, thân 55 x 68` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, khổ=55x68, dệt={'co': (55.0, 68.0), 'mat_do': (29, 43)} |
| H461 | dệt, nửa hai | `lên giúp anh thân trước 52 ngang 66 dài, kim với hàng em tự quy ra nha anh đang chạy xe` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, khổ=52x66, dệt={'co': (52.0, 66.0)}, hỏi=['Chạy máy 7G hay 12G, mật độ đo được bao nhiêu? Có số đó mới đổi ra kim, hàng được.'] |
| H462 | dệt, sửa | `bên kia gửi số theo inch: 1 inch 7 kim 10 hàng, đổi qua 10 phân giùm, chạy máy 7` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_do': (28, 39)} |
| H463 | dệt, sửa | `nách cứ 4 hàng ăn vô 2 kim, làm 9 lần, thân trước 260 kim máy 12` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=12G, dệt={'so_kim': 260, 'giam': (2, 4)} |
| H464 | dệt, sửa | `form ôm gắt nên giảm 1 kim mỗi 2 hàng cho nó cong gấp, 7G` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'giam': (1, 2)}, cảnh báo=['narrow_fast'] |
| H465 | dệt, nửa hai | `6 hang moi giam ma, chi la moi lan giam 3 kim cho le, vay dau co nhanh` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (3, 6)}, cảnh báo=['narrow_fast'] |
| H466 | dệt, sửa | `vô nách đóng 8 kim một phát, sau đó 6 hàng giảm 2 kim tới khi còn 180, con 12` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'giam': (2, 6)} |
| H467 | dệt, nửa hai | `vai mỗi bên phải mất 24 kim mà chỉ còn đúng 36 hàng, mỗi lần lấy 2 kim, chia đều ra` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (2, 3)}, cảnh báo=['narrow_fast'] |
| H468 | dệt, sửa | `tay áo từ 120 kim xuống 80 kim, hai bên đều nhau, mỗi lần 1 kim mỗi bên, rải trong 100 hàng nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, dệt={'so_kim': 120, 'giam': (1, 5)} |
| H469 | dệt, nửa hai | `eo thi cu 5 hang chiet 2 kim, than sau may 7 156 kim, bo 2x2 5 phan` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=7G, dệt={'bo': '2x2', 'bo_cm': 5.0, 'so_kim': 156, 'giam': (2, 5)} |
| H470 | dệt, nửa hai | `tay áo đi từ cổ tay 64 kim lên, 6 hàng thêm mỗi bên 1 kim, nhớ là tăng chớ không phải giảm nha, 7G` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, kim=7G, dệt={'so_kim': 64} |
| H471 | dệt, sửa | `đầu tay lúc đầu 4 hàng 1 kim nhưng nhìn dài quá, siết lại 3 hàng 1 kim hết cho anh` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, dệt={'giam': (1, 3)}, cảnh báo=['narrow_fast'] |
| H472 | dệt, nửa hai | `cổ tim, mỗi bên phải đi 60 kim, sâu 120 hàng, một lần 2 kim, máy 12, kịp ko em` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=vneck, kim=12G, dệt={'giam': (2, 4), 'viec': 'hoi_kt'} |
| H473 | dệt, sửa | `rớt mũi hoài ở mép phải từ hàng 210, con 12, coi lại thì đang giảm 2 kim cách có 2 hàng, có phải tại nó ko` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'giam': (2, 2), 'viec': 'loi_may'}, cảnh báo=['narrow_fast'] |
| H474 | dệt, nửa hai | `khách trả 40 cái vì mặt trong lòng thòng móc vô đồng hồ, máy 7, khúc trống 11 mũi, anh vẫn muốn giữ kiểu sợi trôi thì cứu sao` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'float', 'soi_dai': 11, 'viec': 'loi_may'}, cảnh báo=['float'] |
| H475 | dệt, nửa hai | `gãy 3 cây kim liên tục chỗ kim 122 123, mở file ra thấy hai mũi chập nằm sát rạt nhau` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'viec': 'loi_may'}, cảnh báo=['tuck_adjacent'] |
| H476 | dệt, sửa | `kiem file bao do hang 64, ma 12 nam tren cay kim dang giu vong giuong truoc, sua ma nao` | **Sai** các màu | hình=không, màu=Đỏ, nền=#b3362f, dệt={'viec': 'loi_may'}, cảnh báo=['tuck_bed'] |
| H477 | dệt, sửa | `bo 2x2 mép trái bị lẻ một cột nhìn què quặt, đang 198 kim con 12, chỉnh sao cho hết` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'bo': '2x2', 'so_kim': 198, 'viec': 'loi_may'}, cảnh báo=['rib_multiple'] |
| H478 | dệt, nửa hai | `áo giặt ra hụt mất 3 phân dài, ngang thì y nguyên, sao kỳ vậy, thêm bao nhiêu hàng thì bù đủ` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'viec': 'loi_may'}, hỏi=['Chạy máy 7G hay 12G, mật độ đo được bao nhiêu? Có số đó mới đổi ra kim, hàng được.'] |
| H479 | dệt, nửa hai | `intarsia chỗ giáp hai khối đỏ với xám nó hở ra một đường lỗ, thò cây viết lọt, bị cái gì vậy em` | **Sai** các màu | hình=không, màu=-, nền=#1f3a5f, dệt={'kieu': 'intarsia', 'viec': 'loi_may'} |
| H480 | dệt, nửa hai | `đứt sợi 5 lần từ sáng, máy 12 đang mang Nm 8, căng chỉnh hết rồi vẫn đứt` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'chi_so': 8.0, 'viec': 'loi_may'}, cảnh báo=['yarn_count'] |
| H481 | dệt, sửa | `soi co 4 vat ngang 22 kim khong co vong roi bi kim cap trung, 7G, hang nao cung dinh` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'khe': 22, 'viec': 'loi_may'}, cảnh báo=['gap'] |
| H482 | dệt, sửa | `cò tông nhau cái rầm lúc 2 giờ sáng, đếm lại đang gắn 10 cò, 3 cái không biết để làm gì, gỡ 1 cái được chưa` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'so_co': 9, 'viec': 'loi_may'}, cảnh báo=['max_carrier'] |
| H483 | dệt, nửa hai | `chấm bi trắng nền đen lên hình thì có mà dệt ra mất tiêu, mỗi chấm có 1 mũi, máy 12` | Đạt | hình=seed-cham-bi, màu=Đen/Trắng, nền=#1d1d1f, kim=12G, dệt={'cum': 1, 'viec': 'loi_may'}, cảnh báo=['small_cluster'] |
| H484 | dệt, sửa | `nó không cho xuất file, ghi hàng 77 có 5 màu, mà anh nhìn thấy có 4 à, chắc lẫn trắng với kem. sửa sao lẹ nhất` | **Sai** các màu | hình=không, màu=Xám/Trắng/Kem, nền=#8a8f98, dệt={'mau_hang': 5, 'viec': 'loi_may'}, cảnh báo=['row_colors'] |
| H485 | dệt, nửa hai | `con 7, sau lưng float, khoảng trống 5 mũi. à mà con 7 đang kẹt hàng, qua con 12 đi, còn lại y vậy` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'float', 'soi_dai': 5} |
| H486 | dệt, sửa | `may 12 mat sau tha troi khoang trong 6 mui la duoc roi, nhung may 12 hu bo mach, xuong 7 det tam, giu nguyen hinh` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'float', 'soi_dai': 6}, cảnh báo=['float'] |
| H487 | dệt, sửa | `bo hai hai cao 5 phân, mà thôi khách chê bo to, xuống một một, chiều cao để nguyên, thân trước 151 kim con 7` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, dệt={'bo': '1x1', 'bo_cm': 5.0, 'so_kim': 151} |
| H488 | dệt, sửa | `hàng nặng nhất 4 màu, nếu máy không chạy nổi 4 thì bỏ màu be, còn chạy được thì để y vậy đừng đụng` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'mau_hang': 4}, cảnh báo=['row_colors_many'] |
| H489 | dệt, nửa hai | `ưu tiên mắt chim, trừ khi miếng thử dày trên 4 li thì qua thang. mới đo xong: 4 li 6` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'mat_sau': 'ladder'} |
| H490 | dệt, nửa hai | `giảm 2 kim 4 hàng... khoan, vậy nách bị gãy góc, đổi 1 kim 3 hàng cho mượt` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (1, 3)}, cảnh báo=['narrow_fast'] |
| H491 | dệt, sửa | `200 kim bo 2x2, á khách mới nhắn đòi 2x1, số kim giữ nguyên khỏi sửa chi hết nha, máy 7` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'bo': '2x1', 'so_kim': 200} |
| H492 | dệt, nửa hai | `12G, lưng bag. mà thôi thả trôi cho nhẹ. ờ mà khúc giữa trống 15 mũi lận... thôi quay lại cái đầu tiên` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'bag', 'soi_dai': 15} |
| H493 | dệt, nửa hai | `mặt sau phải hai lớp đặc ruột, mà để sợi trôi nha cho nhẹ, đúng ý khách cả hai` | Đạt | hình=không, màu=-, nền=#1f3a5f, hỏi=['Mặt sau đặc hai lớp hay để sợi nổi cho nhẹ? Chỉ chọn được một.'] |
| H494 | dệt, sửa | `7G, 5 màu chung một hàng, khách ký duyệt rồi nên cấm bỏ màu cấm gộp, lên chương trình đi em` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mau_hang': 5}, cảnh báo=['row_colors'] |
| H495 | dệt, sửa | `con 7 lên 350 kim cho rộng rãi, dư chút xíu chắc nó tự co` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'so_kim': 350}, cảnh báo=['bed_width'] |
| H496 | dệt, sửa | `12G than truoc ngang 60 cao 70 phan, len 160 kim nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=12G, khổ=60x70, dệt={'so_kim': 160, 'co': (60.0, 70.0)}, hỏi=['Rộng 60 cm ở máy 12G cần khoảng 282 kim, không khớp 160 kim: theo số nào?'] |
| H497 | dệt, nửa hai | `máy 7 mà giường 576 kim đó em, cứ vậy mà tính thân 400 kim` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'so_kim': 400}, hỏi=['Máy 7G chỉ có 336 kim, giường 576 kim là máy 12G: chạy máy nào?'] |
| H498 | dệt, nửa hai | `bo 1x1 cao 8 phân, tức là 20 hàng, con 12, làm đúng cả hai số nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'bo': '1x1', 'bo_hang': 20, 'bo_cm': 8.0}, hỏi=['Bo cao 8 cm ở máy 12G là khoảng 54 hàng, không phải 20 hàng: theo số nào?'] |
| H499 | dệt, sửa | `ao tron mot mau tu tren xuong duoi, jacquard moi hang 3 mau, 12G, lam som giup` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mau_hang': 3}, hỏi=['Trơn một màu hay hoa văn nhiều màu mỗi hàng?'] |
| H500 | dệt, nửa hai | `Sáng giờ điện chập chờn, con 7 đứng mất 2 tiếng, thợ hẹn 3 giờ mới tới, thôi 45 cái dồn qua con 12 hết. Thân trước 264 kim 420 hàng, bo hai hai 5 phân, sợi Nm 16, lưng mắt chim, thứ 5 khách lấy rồi đó` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=12G, dệt={'mat_sau': 'birdseye', 'bo': '2x2', 'bo_cm': 5.0, 'so_kim': 264, 'so_hang': 420, 'chi_so': 16.0} |
| H501 | dệt, sửa | `Kho báo còn 12 ký xanh rêu với 8 ký kem, Nm 6, xài cho hết đừng mua thêm. Làm 20 cái khăn 56 kim dài 800 hàng, sọc ngang 10 hàng rêu 10 hàng kem, con 7, tổ đóng gói 6 người chờ từ thứ 2` | Đạt | hình=stripe, màu=Kem/Xanh rêu, nền=#efe6d2, bảng=forest, mảnh=scarf, kim=7G, dệt={'so_kim': 56, 'so_hang': 800, 'chi_so': 6.0} |
| H502 | dệt, nửa hai | `Đơn 300 cái chia 2 đợt, đợt đầu 120 cái ngày 28. Con 12, hình tổng 5 màu, hàng nặng nhất 4 màu, thân xài 8 cò rồi mà bo phải thêm 1 cò riêng nữa. Lưng bag cho khỏi móc. Tiền công tính sau` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'bag', 'mau_hang': 4, 'so_co': 9}, cảnh báo=['row_colors_many', 'max_carrier'] |
| H503 | dệt, sửa | `dem qua ca 3 det hu 6 cai vi giam 2 kim 3 hang, to truong la qua troi. gio sua lai 2 kim 5 hang, con 7, than sau 150 kim 240 hang, bo 1x1 18 hang, may 2 chay truoc 10 cai coi sao da` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=7G, thiếu=['cá'], cỡ hình=to, dệt={'bo': '1x1', 'bo_hang': 18, 'so_kim': 150, 'so_hang': 240, 'giam': (2, 5)} |
| H504 | dệt, sửa | `QC mới vô 2 ngày đo miếng thử sai, anh đo lại một tấc 27 kim 39 hàng, con 7. Tấm này khổ 122 cao 60, lưng thả trôi, khoảng dài nhất 5 mũi. Sợi về trễ 3 ngày nên cho gấp trong chiều nay nghen` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'float', 'co': (122.0, 60.0), 'mat_do': (27, 39), 'soi_dai': 5}, cảnh báo=['float'] |
| H505 | dệt, sửa | `nền navy, giữa ngực con hươu kem cao 14 phân, hai bên hươu kẹp thêm hai cây thông xanh lá nho nhỏ` | Đạt | hình=không, màu=Xanh navy/Kem/Xanh lá, nền=#1f3a5f, bảng=navy, thiếu=['hươu'], chưa hiểu=['hươu', 'cây thông'], chỗ=giua_nguc, cỡ hình cm=14.0, hình khác=['cây thông'] |
| H506 | dệt, nửa hai | `cái con tám cái chân sống dưới biển đó, màu tím, bỏ lên áo trắng, để to vô` | **Sai** hình | hình=không, màu=Trắng/Tím, nền=#f6f5ef, thiếu=['tám'], cỡ hình=to |
| H507 | dệt, sửa | `3 con kéo xe cho ông già noel, đi hàng ngang ngay trên gấu, nền đỏ hình trắng, nhớ là mấy con thú thôi chứ đừng có ông già với cái xe` | **Sai** hình | hình=không, màu=Đỏ/Trắng, nền=#b3362f, bảng=noel, thiếu=['già noel'], chỗ=tren_gau |
| H508 | dệt, sửa | `lam y chang mau hom bua, chi doi nen do tuoi thanh do do la xong` | Đạt | hình=không, màu=Đỏ đô, nền=#8a1f2b, hỏi=['“y chang mau hom” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H509 | dệt, nửa hai | `áo gile đen, sau lưng để chữ lên đèo màu cam in hoa hết, không hình họa gì nha` | **Sai** chữ | hình=flower, màu=Đen/Cam, nền=#1d1d1f, mảnh=vest |
| H510 | dệt, sửa | `nền trắng mà đừng trắng tinh, kiểu trắng ngà ngà vàng, con voi màu xám nhỏ xíu bên ngực trái` | **Sai** các màu, màu nền | hình=không, màu=Trắng/Xám/Kem/Vàng, nền=#f6f5ef, thiếu=['voi'], chỗ=nguc_trai, cỡ hình=nho |
| H511 | dệt, nửa hai | `trái tim nha, ủa hay ngôi sao, thôi sao nhìn cứng quá quay lại cái đầu mà cho 3 cái xếp hàng ngang, hồng trên xám` | Đạt | hình=heart, màu=Xám/Hồng, nền=#8a8f98, chỗ=hang_ngang |
| H512 | dệt, sửa | `ao vang co chiec thuyen buom o giua than, thuyen mau gi hop thi e chon giup, mien dung den` | Đạt | hình=không, màu=Vàng, nền=#d9a441, thiếu=['thuyền'], chỗ=giua_than |
| H513 | dệt, sửa | `áo thi đấu xanh lá, chỉ số 12 trắng thôi, mấy cái sọc hôm trước bỏ hết` | **Sai** chữ | hình=không, màu=Xanh lá/Trắng, nền=#2f6b3a |
| H514 | dệt, sửa | `7G nền nâu, bông năm cánh màu vàng, bông rộng 25 mũi cao 31 hàng, rải khắp áo` | Đạt | hình=flower, màu=Nâu/Vàng, nền=#6b4226, kim=7G, chỗ=rai_kin, dệt={'hinh_kim': 25, 'hinh_hang': 31} |
| H515 | dệt, nửa hai | `ô vuông đen trắng xen nhau như bàn cờ, polo nam, đừng ra ô trám nha hôm bữa làm lộn rồi` | Đạt | hình=check, màu=-, nền=#1d1d1f, bảng=bw, mảnh=polo |
| H516 | dệt, sửa | `mấy cái hình thoi nối đuôi nhau kiểu áo ông nội hay mặc đánh gôn, xám nền, thoi đỏ đô với kem, cổ tim` | Đạt | hình=diamond, màu=Xám/Đỏ đô/Kem, nền=#8a8f98, mảnh=vneck |
| H517 | dệt, nửa hai | `chay duong rang cua len xuong len xuong ngang nguc, trang tren nen xanh bien, 2 duong thoi` | **Sai** báo thừa | hình=seed-zigzag, màu=Xanh biển/Trắng, nền=#1d4e89, bảng=sea, chưa hiểu=['họa tiết thoi'] |
| H518 | dệt, sửa | `dấu cộng nhỏ nhỏ màu be rải đều trên nền rêu, đừng nhầm ra hoa nha, nó vuông góc đàng hoàng` | Đạt | hình=seed-chu-thap, màu=Xanh rêu/Be, nền=#2f5d50, bảng=forest, chỗ=rai_kin, cỡ hình=nho |
| H519 | dệt, nửa hai | `con mèo đen nằm ngủ trên vầng trăng khuyết vàng, nền trời xanh navy, thêm lác đác vài ngôi sao cho vui` | Đạt | hình=không, màu=Xanh navy/Đen/Vàng, nền=#1f3a5f, bảng=navy, thiếu=['mèo'], chưa hiểu=['mèo', 'trăng khuyết', 'ngôi sao'], hình khác=['trăng khuyết', 'ngôi sao'] |
| H520 | dệt, nửa hai | `con gấu nâu nằm ở gấu áo, nền kem, đừng để nó leo lên ngực` | Đạt | hình=không, màu=Kem/Nâu, nền=#efe6d2, thiếu=['con gấu'], chỗ=tren_gau |
| H521 | dệt, sửa | `trái cam màu cam trên nền cam... trời chìm nghỉm, nền đổi qua xám đi, trái giữ nguyên` | Đạt | hình=không, màu=Xám/Cam, nền=#8a8f98, thiếu=['trái cam'] |
| H522 | dệt, sửa | `con ong be ti vang den dau ben nguc trai nguoi mac, nguoi mac nha khong phai nguoi nhin, ao trang` | **Sai** màu nền | hình=không, màu=Vàng/Đen/Trắng, nền=#d9a441, thiếu=['con ong ti'], chỗ=nguc_trai |
| H523 | dệt, sửa | `khăn quàng xanh ngọc, mỗi đầu 3 con vịt vàng, khúc giữa để trống trơn` | Đạt | hình=không, màu=Xanh ngọc/Vàng, nền=#58a4b0, mảnh=scarf, thiếu=['vịt'], số hình=6 |
| H524 | dệt, nửa hai | `con công xòe đuôi thiệt lớn giữa thân, nền màu than, lông xanh ngọc điểm vàng` | Đạt | hình=không, màu=Đen/Xanh ngọc/Vàng, nền=#1d1d1f, thiếu=['con công xòe đuôi thiệt lớn giữa'], chỗ=giua_than, cỡ hình=to |
| H525 | dệt, nửa hai | `thôi bông tuyết quê rồi, noel qua rồi còn gì, đổi hết thành bông hoa, màu với chỗ để nguyên: trắng trên đỏ, dàn hàng ngang` | Đạt | hình=flower, màu=Đỏ/Trắng, nền=#b3362f, bảng=noel, chỗ=hang_ngang |
| H526 | dệt, nửa hai | `5 con chim cánh cụt nắm tay nhau thành một hàng, con giữa đội nón đỏ, nền trắng thân đen, cổ tròn` | **Sai** hình, hình mảnh | hình=không, màu=Trắng/Đen/Đỏ, nền=#f6f5ef, mảnh=body, thiếu=['cánh cụt'], số hình=5 |
| H527 | dệt, nửa hai | `mau ruou vang lam nen, chu mua dong mau kem viet hoa co dau 'MÙA ĐÔNG', ben duoi chu 1 ong khoi nha dang boc khoi` | **Sai** các màu, màu nền | hình=text, chữ=MÙA ĐÔNG, màu=Vàng/Kem, nền=#d9a441 |
| H528 | dệt, sửa | `em nhìn cái áo treo trước cửa phòng mẫu đó, lấy đúng con đó bỏ qua ngực phải cho anh, nền đổi thành be` | Đạt | hình=không, màu=Be, nền=#d8c3a5, chỗ=nguc_phai, hỏi=['Dệt hình gì?'] |
| H529 | dệt, nửa hai | `hoa hồng mà màu xanh biển nha, không phải màu hồng, một bông duy nhất ngực phải, nền trắng` | **Sai** các màu | hình=flower, màu=Trắng/Hồng/Xanh biển, nền=#f2f2ec, bảng=sea, chỗ=nguc_phai, số hình=1 |
| H530 | dệt, nửa hai | `con rồng nhỏ xíu cỡ 5 phân thôi mà phải phủ kín từ cổ xuống tới gấu, một con duy nhất, vàng trên đen` | Đạt | hình=không, màu=Đen/Vàng, nền=#1d1d1f, thiếu=['rồng'], chỗ=rai_kin, cỡ hình cm=5.0, số hình=1, hỏi=['Phủ kín áo hay chỉ một hình thôi?'] |
| H531 | dệt, bộ mới | `Cái thân trước con 7G đó em, khúc nằm giữa hai bông hoa nó trống những 9 mũi, anh tính cứ cho sợi chạy tự do phía trong cho nhẹ áo, khỏi đan bắt gì hết` | Đạt | hình=flower, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, số hình=2, dệt={'mat_sau': 'float', 'soi_dai': 9}, cảnh báo=['float'] |
| H532 | dệt, bộ mới | `may 12 kim, bong tuyet 41 kim x 41 hang, soi vat ngang dai nhat dem duoc 6 mui, mat trong de troi luon co sao ko chi` | Đạt | hình=snow, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'float', 'hinh_kim': 41, 'hinh_hang': 41, 'soi_dai': 6, 'viec': 'hoi_kt'} |
| H533 | dệt, bộ mới | `Khách chê lô trước mặt trong vướng móng tay. Lô này làm loại hai lớp ôm kín sợi vào ruột đi, dày tí cũng được, 7G, có quãng 15 mũi màu mới lặp lại đấy nhé` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'bag'} |
| H534 | dệt, bộ mới | `back side con 12G này đừng floating nữa anh ơi, cho kiểu lấm tấm so le cách kim một ấy, nhìn như mắt con chim, hàng nhiều nhất 3 màu` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, kim=12G, thiếu=['chim'], dệt={'mat_sau': 'birdseye', 'mau_hang': 3} |
| H535 | dệt, bộ mới | `Nền kem, mấy con nai nâu đứng xa nhau lắm, sợi nâu vắt qua tới 13 mũi bên máy 7. Vẫn để trôi nhưng lưng chừng móc nó vô một cái cho khỏi thòng nghen` | **Sai** chèn bắt sợi | hình=không, màu=Kem/Nâu, nền=#efe6d2, kim=7G, thiếu=['nai'], dệt={'mat_sau': 'float', 'soi_dai': 13}, cảnh báo=['float'] |
| H536 | dệt, bộ mới | `Mặt sau em dựng kiểu từng nấc như cái thang, giường sau nhả bớt kim cho nhẹ, tấm 480 kim 620 hàng bên 12G, anh duyệt giúp em với` | **Sai** mặt sau | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'so_kim': 480, 'so_hang': 620} |
| H537 | dệt, bộ mới | `Sợi vắt đằng sau đo thước kẻ thấy chừng 2 phân, máy 7G cứ theo mật độ tạm của xưởng mà tính, để nó nổi vậy được hông?` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'float', 'viec': 'hoi_kt'}, cảnh báo=['float'] |
| H538 | dệt, bộ mới | `khan nay lat mat nao ng ta cung thay, nen cam de soi long thong, danh kin day 2 lop luon di, 7 kim, len 84 kim, 3 mau 1 hang` | **Sai** các màu | hình=không, màu=Cam, nền=#e07b39, mảnh=scarf, kim=7G, dệt={'mat_sau': 'bag', 'so_kim': 84, 'mau_hang': 3} |
| H539 | dệt, bộ mới | `Màu phụ nó nghỉ 5 mũi rồi mới đan lại, mặt trong để sợi nổi, vậy có bị dài quá không em, chị quên hỏi khách chạy máy nào rồi` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'mat_sau': 'float', 'soi_dai': 5, 'viec': 'hoi_kt'}, hỏi=['Chạy máy 7G hay 12G? Sợi dài 5 mũi thì 7G chỉ cho 4, 12G cho 6.'] |
| H540 | dệt, bộ mới | `Cả áo 6 màu đấy nhưng em soi từng hàng ngang thì chỗ đông nhất mới có ba thôi, 12G, mặt sau mắt chim nhé, đừng có báo quá màu oan em` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mat_sau': 'birdseye', 'mau_hang': 3} |
| H541 | dệt, bộ mới | `Hàng 118 đếm lại thấy navy, kem, đỏ đô, xám rồi thêm chỉ vàng viền con mắt nữa, cùng một hàng hết á. 7G chạy nổi không?` | **Sai** mặt sau | hình=không, màu=Xanh navy/Kem/Đỏ đô/Xám/Vàng, nền=#1f3a5f, bảng=navy, kim=7G, dệt={'mat_sau': 'float', 'mau_hang': 5, 'viec': 'hoi_kt'}, cảnh báo=['row_colors'] |
| H542 | dệt, bộ mới | `Khúc ngực em lỡ vẽ hàng nào cũng đủ bốn màu, bụng thì có 2. Có bị cấm không hay cứ cho chạy ạ?` | **Sai** loại việc | hình=không, màu=-, nền=#1f3a5f, dệt={'mau_hang': 4, 'viec': 'loi_may'}, cảnh báo=['row_colors_many'] |
| H543 | dệt, bộ mới | `Vẽ intarsia, 3 ô màu đứng sát vai nhau, ô nào tui cũng chập ba cò riêng cho dày mình, chú coi giùm giàn cò có chịu nổi` | **Sai** màu mỗi hàng, cảnh báo | hình=không, màu=-, nền=#1f3a5f, dệt={'kieu': 'intarsia', 'so_co': 3} |
| H544 | dệt, bộ mới | `Cò đỏ đan xong khối bên trái rồi phải lết không qua khối bên phải, quãng giữa 42 kim chả có mũi nào cho nó ăn, máy 7, khối nào cũng 25 kim` | **Sai** số kim, kim của hình | hình=không, màu=Đỏ, nền=#b3362f, kim=7G, dệt={'so_kim': 25, 'khe': 42}, cảnh báo=['k11'] |
| H545 | dệt, bộ mới | `giua 2 mieng khoet co 20 kim bo trong, soi em cho nhay ngang luon chu khong cat, may 12, hang 3 mau, v co bi gi ko a` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'mau_hang': 3, 'khe': 20, 'viec': 'hoi_kt'}, cảnh báo=['gap'] |
| H546 | dệt, bộ mới | `File đang xếp 7 cò, thêm một cò sợi lót nữa là hết chỗ. Vậy tổng đó đã bị máy la chưa hay còn êm hả anh?` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'so_co': 8, 'viec': 'hoi_kt'} |
| H547 | dệt, bộ mới | `Vạt trái ăn từ kim 1 tới kim 96, vạt phải bắt đầu ở kim 110, 7G, một cò kéo suốt hai bên. Có phải cắt sợi ở giữa không bác?` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'so_co': 1, 'viec': 'hoi_kt'} |
| H548 | dệt, bộ mới | `Gấu thân hai phải hai trái, cao 5 phân, dệt 7G, lên 210 kim cho tròn số, làm 40 cái trước` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'bo': '2x2', 'bo_cm': 5.0, 'so_kim': 210}, cảnh báo=['rib_multiple'] |
| H549 | dệt, bộ mới | `tay ao 12G len 128 kim, bo 2-1 cao 24 hang, het bo thi vao hoa van, ktra so kim gium e` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, kim=12G, dệt={'bo': '2x1', 'bo_hang': 24, 'so_kim': 128} |
| H550 | dệt, bộ mới | `Khúc cổ tay đan một lên một xuống cho ôm, mười tám hàng thôi, qua khỏi đó thì trơn một màu tuột tới nách` | **Sai** kiểu dệt | hình=không, màu=-, nền=#1f3a5f, mảnh=cuff, dệt={'bo': '1x1', 'bo_hang': 18} |
| H551 | dệt, bộ mới | `Kim 34 em cho ôm sợi không đan, kim 35 cũng ôm nốt cho sợi dài đằng sau nó dính vào, thế ổn chưa anh?` | **Sai** chèn bắt sợi | hình=không, màu=-, nền=#1f3a5f, dệt={'viec': 'hoi_kt'}, cảnh báo=['tuck_adjacent'] |
| H552 | dệt, bộ mới | `Vòng sợi đang treo bên giường sau mà ông lập trình để mã 11 cho mũi gài chỗ đó, vậy là trúng hay trật?` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'viec': 'hoi_kt'}, cảnh báo=['tuck_bed'] |
| H553 | dệt, bộ mới | `Cho mấy bông tuyết trắng tràn xuống đè luôn lên khúc bo 2x2, đừng chừa. Nền đỏ, bo 15 hàng, thân 200 kim` | **Sai** loại việc | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, dệt={'bo': '2x2', 'bo_hang': 15, 'so_kim': 200, 'viec': 'hoi_kt'}, cảnh báo=['float_front'] |
| H554 | dệt, bộ mới | `Thân trước 7 ga, ba dây xoắn kiểu bện tóc chạy dọc, dây nào cũng 6 kim, bắt chéo 3 qua 3, cứ 8 hàng vặn một lần. Gấu tính 2x1 mà thôi, 1x1 cho lẹ` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, dệt={'kieu': 'cable', 'bo': '1x1'} |
| H555 | dệt, bộ mới | `Sợi 28/2 đi một đầu thôi, bỏ lên con 12G, làm thử 3 cái, chị chỉ sợ mỏng` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G, dệt={'chi_so': 14.0} |
| H556 | dệt, bộ mới | `Kho còn mớ 48/2 tồn từ năm ngoái, đút hai đầu chung một cò lên 7G coi đã vừa chưa, hay phải thêm đầu nữa?` | **Sai** chi số sợi, cảnh báo | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'so_co': 1, 'chi_so': 24.0, 'viec': 'hoi_kt'}, cảnh báo=['yarn_count'] |
| H557 | dệt, bộ mới | `soi Nm 9 con 14 cuon, tui quang len may 7 dc ko, bo thi uong` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'chi_so': 9.0, 'viec': 'hoi_kt'}, cảnh báo=['yarn_count'] |
| H558 | dệt, bộ mới | `Hàng hè nên em định chạy sợi đơn Nm 32 trên con giường 576 kim cho nó mỏng tang, 2 màu mỗi hàng` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, kim=12G, thiếu=['cho'], dệt={'mau_hang': 2, 'chi_so': 32.0}, cảnh báo=['yarn_count'] |
| H559 | dệt, bộ mới | `36/2 mà đút ba đầu thì thành Nm mấy hả bác, con 7 nuốt được không, cháu mới vào nghề nên rối quá` | **Sai** chi số sợi, loại việc | hình=không, màu=-, nền=#1f3a5f, kim=7G |
| H560 | dệt, bộ mới | `Khách quăng cuộn Nm 20 kêu đan thử 1 miếng, hổng nói máy thô hay máy mịn, sợi đó hợp hông chị?` | **Sai** phải hỏi lại | hình=không, màu=-, nền=#1f3a5f, dệt={'chi_so': 20.0, 'viec': 'hoi_kt'} |
| H561 | dệt, bộ mới | `Miếng thử hấp xong đo lại: 60 kim ra 20 phân, 90 hàng ra 25 phân. Lấy đúng con số đó làm thân 180 kim nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'so_kim': 180, 'mat_do': (30, 36)} |
| H562 | dệt, bộ mới | `Một phân đếm được 4,5 kim với 6,4 hàng, xài số này đừng xài số tạm. Thân sau ngang 50 cao 62 phân, 12G` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=12G, khổ=50x62, dệt={'co': (50.0, 62.0), 'mat_do': (45, 64)} |
| H563 | dệt, bộ mới | `Khăn choàng khổ ngang 125 phân, cao 40, một tấm liền trên 7G, mật độ thì cứ lấy tạm của xưởng, giao trong 9 ngày` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=scarf, kim=7G, dệt={'co': (125.0, 40.0)}, cảnh báo=['bed_width'] |
| H564 | dệt, bộ mới | `tam phu 12G ngang 120cm cao 70cm, mat do tam, sep bao coi lai so sat mep giuong, lot ko` | **Sai** các màu | hình=không, màu=Đỏ, nền=#b3362f, kim=12G, dệt={'co': (120.0, 70.0), 'viec': 'hoi_kt'} |
| H565 | dệt, bộ mới | `7G, swatch wash xong đo 31 kim 42 hàng trên 10cm, buyer chốt ngang 110 cao 65, em nhân bằng số tạm thấy vừa mà sao anh cứ lắc đầu` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'co': (110.0, 65.0), 'mat_do': (31, 42)}, cảnh báo=['bed_width'] |
| H566 | dệt, bộ mới | `mieng thu 48 kim 64 hang do ra vuong vuc 16 x 16 cm, vay tam that 240 kim 320 hang thi duoc bao nhieu phan` | **Sai** kích thước | hình=không, màu=-, nền=#1f3a5f, khổ=16x16, dệt={'so_kim': 240, 'so_hang': 320, 'co': (16.0, 16.0), 'mat_do': (30, 40), 'viec': 'hoi_kt'} |
| H567 | dệt, bộ mới | `Đặt thước 5 phân đếm ngang 14 mũi, dọc 5 phân 21 hàng, máy 7. Bo 1x1 cao 6 phân thì theo mật độ này mà ra hàng nhé` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'bo': '1x1', 'bo_cm': 6.0, 'mat_do': (28, 42)} |
| H568 | dệt, bộ mới | `Áo mẫu trải ra bàn đo ngang 52 dọc 64 phân, quy giùm anh mấy kim mấy hàng đặng anh bấm máy liền` | **Sai** loại việc | hình=không, màu=-, nền=#1f3a5f, khổ=52x64, dệt={'co': (52.0, 64.0)}, hỏi=['Chạy máy 7G hay 12G, mật độ đo được bao nhiêu? Có số đó mới đổi ra kim, hàng được.'] |
| H569 | dệt, bộ mới | `Vô nách mỗi bên bớt 2 kim, cứ bốn hàng một bận, làm đủ 10 bận thì đi thẳng 80 hàng lên vai` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (2, 4)} |
| H570 | dệt, bộ mới | `Cổ chữ V mỗi bên phải mất 15 kim mà chỉ còn 30 hàng, lần nào cũng bớt 1 kim, chia đều ra cho anh` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=vneck, dệt={'giam': (1, 2)}, cảnh báo=['narrow_fast'] |
| H571 | dệt, bộ mới | `Mở nách chặn luôn một phát 8 kim, xong rồi cứ sáu hàng ăn vào 1 kim, đừng báo lỗi cái phát đầu nghe, thợ già ai cũng làm vậy` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (1, 6)} |
| H572 | dệt, bộ mới | `co tron 12G, moi nhip rut 3 kim, nhip no cach nhip kia 6 hang, lam 5 nhip la vua cai dau` | **Sai** hình mảnh | hình=không, màu=-, nền=#1f3a5f, mảnh=body, kim=12G, dệt={'giam': (3, 6)}, cảnh báo=['narrow_fast'] |
| H573 | dệt, bộ mới | `Mỗi bên còn dư 12 kim phải bỏ cho hết trong 36 hàng cuối, lần nào cũng 2 kim, em tính nhịp rồi điền vào giúp chị` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (2, 6)} |
| H574 | dệt, bộ mới | `Tay áo khởi 72 kim bo hai hai, lên khỏi bo thì cứ 7 hàng nở ra mỗi bên 1 kim cho tới bắp tay` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, dệt={'bo': '2x2', 'so_kim': 72} |
| H575 | dệt, bộ mới | `Sáng nay QC trả lại 12 cái 12G, lộn trái ra chỗ bông hoa sợi thò cả đoạn 8 mũi, xỏ tay vô là móc, sửa hướng nào đây em` | **Sai** loại việc | hình=flower, màu=-, nền=#1f3a5f, kim=12G, dệt={'soi_dai': 8, 'viec': 'hoi_kt'}, cảnh báo=['float'] |
| H576 | dệt, bộ mới | `Cứ tới hàng 64 là tuột mũi ngay mép, em mở file ra thấy đang để hai hàng bớt 2 kim, tại nó hay tại sợi ạ?` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (2, 2), 'viec': 'loi_may'}, cảnh báo=['narrow_fast'] |
| H577 | dệt, bộ mới | `ktra file no bao do cho cai co chay khong qua khoang rong 34 kim, may ngung 3 lan tu dau ca, xu ly sao anh` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'khe': 34, 'viec': 'loi_may'}, cảnh báo=['k11'] |
| H578 | dệt, bộ mới | `Vải ra nổi cục như hột mụn, lấy kính soi thì hai mũi gài nằm sát rạt nhau, cách 10 hàng lại lặp một cặp y vậy` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'soi_dai': 2, 'viec': 'loi_may'}, cảnh báo=['tuck_adjacent'] |
| H579 | dệt, bộ mới | `Gấu bung mí hoài à, đã thay kim 2 lần rồi. Bo 2x1, em lên 150 kim, cao 20 hàng` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, thiếu=['gấu'], dệt={'bo': '2x1', 'bo_hang': 20, 'so_kim': 150, 'viec': 'loi_may'}, cảnh báo=['rib_multiple'] |
| H580 | dệt, bộ mới | `Check fail ở kim 77 anh ơi: loop nằm giường trước mà tuck lại ghi code 12, fix chỗ nào cho pass?` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'viec': 'loi_may'}, cảnh báo=['tuck_bed'] |
| H581 | dệt, bộ mới | `Con 7G số 3 đứt sợi liên miên, một ca 11 lần, đang chạy Nm 18, chỉnh sức căng hoài hổng ăn thua` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'chi_so': 18.0, 'viec': 'loi_may'}, cảnh báo=['yarn_count'] |
| H582 | dệt, bộ mới | `Lại y như bữa qua, hư đúng cái chỗ đó, sửa lẹ giùm cho kịp chuyến 5 giờ` | **Sai** loại việc | hình=không, màu=-, nền=#1f3a5f, hỏi=['“y như bữa qua” là cái nào? Gửi ảnh hoặc tả lại giúp em.'] |
| H583 | dệt, bộ mới | `Đang tính mắt chim. Thôi vầy đi: sợi dài nhất chưa quá 4 mũi thì để trôi, quá thì đánh đặc hai lớp. Vừa đếm xong, 6 mũi, máy 7` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'mat_sau': 'bag', 'soi_dai': 4} |
| H584 | dệt, bộ mới | `Cho lên 12G nhé, ấy khoan, sợi Nm 6 to đùng thế kia thì con mịn chịu sao nổi, thôi về con kim thưa đi, 200 kim` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, kim=7G, thiếu=['kim'], dệt={'so_kim': 200, 'chi_so': 6.0} |
| H585 | dệt, bộ mới | `nach giam 2 kim moi 3 hang, a ma thoi gap qua rach mep, gian ra 5 hang mot lan, so kim van vay` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'giam': (2, 5)} |
| H586 | dệt, bộ mới | `Bo 2x2 lên 240 kim, đẹp rồi. Mà chị ngó lại thích 2x1 hơn, đổi bo thôi còn số kim để nguyên nghen em` | Đạt | hình=không, màu=-, nền=#1f3a5f, dệt={'bo': '2x1', 'so_kim': 240}, cảnh báo=['rib_multiple'] |
| H587 | dệt, bộ mới | `Máy 12 mà rảnh thì khổ 430 kim, còn kẹt thì qua con 7 rút xuống 260. Mới chạy ra hỏi tổ trưởng, con 12 kẹt tới thứ Bảy lận` | **Sai** số kim, cảnh báo | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'so_kim': 430}, cảnh báo=['bed_width'] |
| H588 | dệt, bộ mới | `Áo trơn đúng một màu từ trên xuống dưới, mặt trong nhớ để ba màu sợi nổi so le cho đẹp nha` | **Sai** mặt sau | hình=không, màu=-, nền=#1f3a5f, số màu=3, dệt={'mat_sau': 'float'}, hỏi=['Trơn một màu hay hoa văn nhiều màu mỗi hàng?'] |
| H589 | dệt, bộ mới | `Khách đòi nguyên tấm liền không ráp, ngang 380 kim, mà nhất quyết phải máy 7 vì thích mũi to` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=7G, dệt={'so_kim': 380}, cảnh báo=['bed_width'] |
| H590 | dệt, bộ mới | `7G, chấm bi li ti, mỗi chấm đúng 1 mũi, cách nhau 3 mũi, sợi để trôi đằng sau, làm sao chấm phải nét căng cho anh` | **Sai** loại việc | hình=seed-cham-bi, màu=-, nền=#1f3a5f, kim=7G, cỡ hình=nho, dệt={'mat_sau': 'float', 'cum': 1, 'viec': 'hoi_kt'}, cảnh báo=['small_cluster'] |
| H591 | dệt, bộ mới | `Một hàng đủ bảy sắc cầu vồng, cấm gộp màu, tấm 600 kim đan một lèo trên con 12. Sếp hứa với khách rồi, ráng nha` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, kim=12G, thiếu=['cầu vồng'], dệt={'so_kim': 600, 'mau_hang': 7}, cảnh báo=['bed_width', 'row_colors'] |
| H592 | dệt, bộ mới | `Đêm qua điện chập chờn, ba đứa xin nghỉ, đơn 240 cái còn 12 ngày là giao mà mới xong có 31. Thôi em nhập giùm chị cái thân trước con 7G số 4: 196 kim 260 hàng, gấu 2x2 mười sáu hàng, hàng đông nhất 3 màu, mặt sau mắt chim, rồi chị còn đi chấm công` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=front, kim=7G, dệt={'mat_sau': 'birdseye', 'bo': '2x2', 'bo_hang': 16, 'so_kim': 196, 'so_hang': 260, 'mau_hang': 3} |
| H593 | dệt, bộ mới | `anh oi nhom em ca dem con 2 nguoi, may lanh thi hu, khach giuc 5 cai mau truoc thu Sau. tay ao chay con 12, soi 30/2 mot dau, bo 1x1 cao 6 phan, dinh tay thi giam 1 kim moi 3 hang, tong 18 lan. xong e gui hinh, anh nho ky giay tang ca luon nha` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=sleeve, kim=12G, dệt={'bo': '1x1', 'bo_cm': 6.0, 'giam': (1, 3), 'chi_so': 15.0}, cảnh báo=['narrow_fast'] |
| H594 | dệt, bộ mới | `Buyer mới mail lại, PO tăng từ 1.200 lên 1.800 pcs, ship ngày 20, còn cãi nhau vụ túi nylon. Phần mình: thân sau size M ngang 54 dài 68 phân, gauge 12, density sau wash 44 kim 62 hàng trên 10 phân, back kiểu thang cho nhẹ thùng, sợi thì vẫn 32/2 như season trước. Xong sớm chị bao trà sữa` | **Sai** báo thừa | hình=không, màu=-, nền=#1f3a5f, mảnh=back, kim=12G, khổ=54x68, thiếu=['trà sữa'], dệt={'mat_sau': 'ladder', 'co': (54.0, 68.0), 'mat_do': (44, 62), 'chi_so': 16.0} |
| H595 | dệt, bộ mới | `Áo màu rượu vang, chính giữa ngực đậu một con cú trắng, đừng có thêm cành cây trăng sao gì hết` | Đạt | hình=không, màu=Đỏ đô/Trắng, nền=#8a1f2b, thiếu=['con cú'], chưa hiểu=['cú mèo'], chỗ=giua_nguc, hình khác=['cú mèo'] |
| H596 | dệt, bộ mới | `nen den thui, sao nam canh nho xiu mau mo ga vai deu khap ao, dung chua cho nao` | **Sai** hình, hỏi thừa | hình=không, màu=Đen/Vàng, nền=#1d1d1f, chỗ=rai_kin, hỏi=['Dệt hình gì?'] |
| H597 | dệt, bộ mới | `Cây thông năm ngoái làm rồi, chán. Lấy cái xe trượt tuyết của ông già Nô-en đó, xe đỏ, áo thì màu bộ đội` | **Sai** hình, các màu | hình=không, màu=-, nền=#2f5d50, bảng=forest, thiếu=['xe trượt'] |
| H598 | dệt, bộ mới | `Mấy vạch trắng chạy tuột từ vai xuống tới gấu cho người nó ốm bớt, nền xanh cổ vịt, vạch rộng 3 phân` | **Sai** hình | hình=không, màu=Xanh ngọc/Trắng, nền=#58a4b0 |
| H599 | dệt, bộ mới | `Quấn quanh bụng năm vằn lông chuột như con ong ấy, à ong là nói dáng thôi chứ không vẽ ong, nền trắng sữa` | **Sai** hình, báo thừa | hình=không, màu=Kem/Xám, nền=#efe6d2, thiếu=['ong'] |
| H600 | dệt, bộ mới | `Bên trái chỗ trái tim đập đó, một con cá heo cỡ 6 phân màu da trời, áo trắng tinh` | **Sai** hình, các màu | hình=heart, màu=Trắng/Be, nền=#f6f5ef, chưa hiểu=['cá heo'], chỗ=nguc_trai, hình khác=['cá heo'] |
| H601 | dệt, bộ mới | `Hình hủng bỏ hết, chỉ dòng NGỦ NƯỚNG in hoa nằm sát phía trên gấu, chữ đen áo hồng phấn` | **Sai** báo thừa | hình=text, chữ=NGỦ NƯỚNG, màu=Hồng/Đen, nền=#e9b8c8, chưa hiểu=['bông hoa'], hình khác=['bông hoa'] |
| H602 | dệt, bộ mới | `Hai con mèo nâu chụm đầu vô nhau, kẹp ở giữa là một trái tim đỏ, nằm ngay giữa ngực, nền be` | Đạt | hình=không, màu=Be/Nâu/Đỏ, nền=#d8c3a5, thiếu=['mèo'], chưa hiểu=['mèo', 'trái tim'], số hình=2, hình khác=['trái tim'] |
| H603 | dệt, bộ mới | `Con mà hôm nọ chị gửi trong nhóm ấy, giữ y nguyên, chỉ thay nền thành tím cà cho chị` | **Sai** các màu, màu nền | hình=không, màu=-, nền=#1f3a5f, hỏi=['Dệt hình gì, nền màu gì?'] |
| H604 | dệt, bộ mới | `Khăn thì cho ô vuông so le như bàn cờ vua, đen với trắng, phủ kín từ đầu này tới đầu kia, quân cờ thì khỏi` | Đạt | hình=check, màu=-, nền=#1d1d1f, bảng=bw, mảnh=scarf, chỗ=rai_kin |
| H605 | dệt, bộ mới | `Một đường gãy khúc lên xuống như răng cưa vòng ngang ngực, màu nghệ, trên nền cà phê sữa` | Đạt | hình=seed-zigzag, màu=Be/Vàng, nền=#d8c3a5 |
| H606 | dệt, bộ mới | `Khủng long xanh nha... ủa đơn bé gái hả, vậy kỳ lân tím đi, to gần hết thân trước, nền xanh cốm` | Đạt | hình=không, màu=Xanh lá/Tím, nền=#2f6b3a, mảnh=front, thiếu=['kỳ lân'], cỡ hình=to |
| H607 | dệt, bộ mới | `Áo gi-lê kiểu mấy ông đánh gôn, quả trám nối đuôi nhau kín người, trám xanh đít chai nền be` | Đạt | hình=diamond, màu=Be/Xanh rêu, nền=#d8c3a5, bảng=forest, mảnh=vest, chỗ=rai_kin |
| H608 | dệt, bộ mới | `Khách già rồi, họ không ưa vẽ vời gì ráo, nguyên cây sô-cô-la từ cổ xuống gấu là được` | **Sai** báo thừa, các màu, màu nền, kiểu dệt | hình=không, màu=-, nền=#1f3a5f, thiếu=['cây'] |
| H609 | dệt, bộ mới | `9 cai mo neo be ti noi nhau thanh 1 hang vat ngang nguc, neo trang, ao mau nuoc bien ban dem` | **Sai** màu nền | hình=không, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy, thiếu=['mo neo'], số hình=9 |
| H610 | dệt, bộ mới | `Con gì mà bò chậm rì, cõng cái mai trên lưng đó, cho một con bên ngực phải, áo màu củ dền, hình màu cốt dừa` | **Sai** hình, hỏi thừa, các màu, màu nền | hình=không, màu=Đen/Kem, nền=#1d1d1f, chỗ=nguc_phai, hỏi=['Dệt hình gì?'] |
