# Bộ câu khó (bước Mô tả hoa văn)

- 260 câu ở `scripts/eval/cau_kho.json`, **do Claude viết** theo cách thợ và khách hay nói, không phải câu thu từ người thật.
- Chế độ: offline, bộ luật + kho dựng sẵn, không model ngôn ngữ, không model nhúng. Không tính vào mốc G1 17/20.
- Lệnh: `backend/.venv/bin/python scripts/eval/cau_kho_eval_run.py --md docs/test-log/cau-kho-eval.md`
- Chấm chặt: sai một ý (màu, nền, mảnh, cỡ kim, khổ, chữ), hay tự thêm ý câu không nói, là cả câu sai.

## Trước và sau khi sửa (25/12/2026)

| Phần | Số câu | Code cũ (`4d50b33`) | Chấm lần đầu sau khi sửa | Bản cuối |
|---|---|---|---|---|
| Sửa: được xem lỗi để sửa | 120 | 68 | (dùng để sửa) | 120 |
| Giữ lại: tách bằng mã băm trước khi sửa | 90 | 49 | 85 | 90 |
| Câu mới: viết sau khi sửa xong | 50 | 30 | **44** | 50 |

Số đáng tin nhất là **44/50 (88%)** so với 30/50 (60%) của code cũ. Người viết phần giữ lại cũng là người sửa, nên 85/90 cao hơn
thực tế; cột bản cuối đã sửa theo lỗi của cả ba phần nên chỉ dùng để canh không tụt (`backend/tests/test_phrases.py`).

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

## Còn lại

- Chưa đo với câu thật của thợ và khách, cũng chưa đo khi bật Ollama hay Gemini.
- Sắc độ ("đỏ tươi", "xám nhạt", "tím than") quy về màu gần nhất trong bảng 18 màu, chưa có sắc riêng.
- Vị trí ("ngực trái"), cỡ hình ("5cm"), khoảng cách, hai hình trong một mẫu: chưa có chỗ trong thông số mẫu, nên không đọc.
- Cỡ kim ngoài 7G, 12G và mảnh chưa có (mũ, găng, cổ lọ) thì để trống, chưa báo riêng cho người dùng.
- "Hoa hồng" không rõ màu hồng hay loài hoa ("hoa hồng nền đen") thì đang hiểu là hoa nhí màu hồng.

## Bảng điểm (25/12/2026 16:44 giờ VN, commit `9d9f332`)

| Nhóm | Phần sửa | Phần giữ lại | Câu mới |
|---|---|---|---|
| Tổng | 120/120 | 90/90 | 50/50 |
| A. Cách nói của thợ | 8/8 | 6/6 | - |
| B. Cách nói của khách | 8/8 | 6/6 | - |
| C. Không dấu | 8/8 | 6/6 | - |
| D. Gõ sai, viết tắt | 8/8 | 6/6 | - |
| E. Tiếng vùng miền | 8/8 | 6/6 | - |
| F. Lẫn tiếng Anh | 8/8 | 6/6 | - |
| G. Tên màu dân dã | 8/8 | 6/6 | - |
| H. Nhiều hình, nhiều màu | 8/8 | 6/6 | - |
| I. Vị trí, kích thước, con số | 8/8 | 6/6 | - |
| J. Phủ định, sửa lời | 8/8 | 6/6 | - |
| K. Màu nền và màu hình | 8/8 | 6/6 | - |
| L. Mảnh và cỡ kim | 8/8 | 6/6 | - |
| M. Kho chưa có hình | 8/8 | 6/6 | - |
| N. Không phải yêu cầu hoa văn | 8/8 | 6/6 | - |
| O. Chữ cần dệt | 8/8 | 6/6 | - |
| P. Câu mới viết sau khi sửa | - | - | 50/50 |

## Từng câu

| Mã | Phần | Câu | Kết quả | Máy hiểu |
|---|---|---|---|---|
| H001 | sửa | `thân trước jacquard 2 màu bông tuyết, nền đen hình trắng, 12 kim` | Đạt | hình=snow, màu=Đen/Trắng, nền=#1d1d1f, mảnh=front, kim=12G, số màu=2 |
| H002 | sửa | `bo cổ 12 ghê sọc 2 đỏ 2 trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo, kim=12G |
| H003 | giữ | `chạy cho anh cái bo gấu quả trám máy 7 nền xám trám đen` | Đạt | hình=diamond, màu=Xám/Đen, nền=#8a8f98, mảnh=hemband, kim=7G |
| H004 | sửa | `dệt nền đỏ đô, nổi ngôi sao vàng, 3 cò` | Đạt | hình=seed-ngoi-sao, màu=Đỏ đô/Vàng, nền=#8a1f2b |
| H005 | giữ | `lên bài thân sau caro xanh navy kem 7gg` | Đạt | hình=check, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy, mảnh=back, kim=7G |
| H006 | giữ | `bo tay kẻ ngang 3 màu đen xám trắng, hàng kẻ 4 row` | Đạt | hình=stripe, màu=Đen/Xám/Trắng, nền=#1d1d1f, mảnh=cuff, số màu=3 |
| H007 | sửa | `nẹp áo zic zắc trắng đen cỡ kim 12` | Đạt | hình=seed-zigzag, màu=-, nền=#1d1d1f, bảng=bw, mảnh=placket, kim=12G |
| H008 | giữ | `thân trước rải chấm bi, nền navy bi trắng, float không quá 6 mũi` | Đạt | hình=seed-cham-bi, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=front |
| H009 | sửa | `mẫu cổ V 7G, thân đặt 1 hàng bông tuyết ngang ngực, sợi chính đen sợi phụ trắng` | Đạt | hình=snow, màu=Đen/Trắng, nền=#1d1d1f, mảnh=vneck, kim=7G |
| H010 | sửa | `dệt lót birdseye hình trái tim nền kem tim đỏ` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2 |
| H011 | sửa | `cổ polo 12G hai màu, thân cổ navy, viền sọc trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G, số màu=2 |
| H012 | giữ | `áo len 12G hoa nhí rải thưa, nền be hoa nâu` | Đạt | hình=flower, màu=Be/Nâu, nền=#d8c3a5, mảnh=body, kim=12G |
| H013 | giữ | `tay áo dệt trơn màu ghi, không hoa văn` | Đạt | hình=không, màu=Xám, nền=#8a8f98, mảnh=sleeve |
| H014 | sửa | `thân sau thêu chữ KNIT trắng nền đen 12G` | Đạt | hình=text, chữ=KNIT, màu=Đen/Trắng, nền=#1d1d1f, mảnh=back, kim=12G |
| H015 | giữ | `chị muốn cái áo len màu đỏ có mấy bông tuyết trắng cho con gái mặc Tết` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=body |
| H016 | giữ | `em ơi làm giúp anh cái khăn quàng kẻ ô đen với đỏ nhé` | Đạt | hình=check, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=scarf |
| H017 | sửa | `mình thích kiểu trái tim nhỏ nhỏ hồng trên nền trắng, nhìn dễ thương` | Đạt | hình=heart, màu=Trắng/Hồng, nền=#f6f5ef |
| H018 | sửa | `cho chị hỏi có làm được áo hình con gấu nâu nền kem không` | Đạt | hình=không, màu=Kem/Nâu, nền=#efe6d2, thiếu=['con gấu'] |
| H019 | sửa | `áo đôi cho hai vợ chồng, sọc ngang xanh navy trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H020 | giữ | `bé nhà em 5 tuổi thích khủng long, làm áo nền vàng nhé` | Đạt | hình=không, màu=Vàng, nền=#d9a441, thiếu=['khủng long'] |
| H021 | sửa | `công ty anh cần áo đồng phục có chữ "AN PHÚ" màu trắng trên nền xanh dương` | Đạt | hình=text, chữ=AN PHÚ, màu=Xanh biển/Trắng, nền=#1d4e89 |
| H022 | sửa | `tặng mẹ nên muốn hoa nhí thôi, tông nhẹ nhàng, nền kem hoa hồng nhạt` | Đạt | hình=flower, màu=Kem/Hồng, nền=#efe6d2 |
| H023 | giữ | `shop làm áo gia đình hình cây thông xanh lá nền đỏ cho Giáng sinh` | Đạt | hình=seed-cay-thong, màu=Đỏ/Xanh lá, nền=#b3262e, bảng=noel |
| H024 | sửa | `tôi muốn áo giống trong phim Hàn, caro nâu với be` | Đạt | hình=check, màu=Nâu/Be, nền=#6b4226 |
| H025 | giữ | `anh cần 200 cái áo sát nách sọc đen trắng giao trước 15/1` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=vest |
| H026 | giữ | `làm cho con trai anh cái áo có hình ô tô đỏ, nền xám` | Đạt | hình=không, màu=Xám/Đỏ, nền=#8a8f98, thiếu=['ô tô'] |
| H027 | sửa | `chị thích đơn giản, sang trọng, đen là chính, điểm vài ngôi sao vàng` | Đạt | hình=seed-ngoi-sao, màu=Đen/Vàng, nền=#1d1d1f |
| H028 | sửa | `áo cho đội bóng, nền đỏ sọc trắng nha em` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f |
| H029 | sửa | `ao len co tron hinh trai tim do nen trang` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=body |
| H030 | sửa | `lam cho anh cai khan ke ca ro xam den` | Đạt | hình=check, màu=Xám/Đen, nền=#8a8f98, mảnh=scarf |
| H031 | sửa | `tay ao soc ngang vang nau 7g` | Đạt | hình=stripe, màu=Vàng/Nâu, nền=#d9a441, mảnh=sleeve, kim=7G |
| H032 | sửa | `ao co v hinh qua tram nen den tram do` | Đạt | hình=diamond, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=vneck |
| H033 | sửa | `bo co 12g ngoi sao trang nen xanh navy` | Đạt | hình=seed-ngoi-sao, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G |
| H034 | sửa | `con meo den nen vang` | Đạt | hình=không, màu=Vàng/Đen, nền=#d9a441, thiếu=['mèo'] |
| H035 | giữ | `ao sat nach bong hoa tim nen kem` | Đạt | hình=flower, màu=Kem/Tím, nền=#efe6d2, mảnh=vest |
| H036 | sửa | `trai tim tim nen trang` | Đạt | hình=heart, màu=Trắng/Tím, nền=#f6f5ef |
| H037 | giữ | `than sau cham bi xanh la nen trang` | Đạt | hình=seed-cham-bi, màu=Trắng/Xanh lá, nền=#f6f5ef, mảnh=back |
| H038 | giữ | `mau nen do do, chu trang ghi TET 2027` | Đạt | hình=text, chữ=TET 2027, màu=Đỏ đô/Trắng, nền=#8a1f2b |
| H039 | sửa | `khan choang bong tuyet xanh duong trang` | Đạt | hình=snow, màu=Xanh biển/Trắng, nền=#1d4e89, mảnh=scarf |
| H040 | giữ | `ao len hinh con ga trong do nen kem` | Đạt | hình=không, màu=Kem/Đỏ, nền=#efe6d2, mảnh=body, thiếu=['con ga trong'] |
| H041 | giữ | `ao tre em hinh con ca heo xanh nen trang` | Đạt | hình=không, màu=Trắng/Xanh biển, nền=#f6f5ef, thiếu=['con ca heo'] |
| H042 | giữ | `gau ao zigzag cam den` | Đạt | hình=seed-zigzag, màu=Cam/Đen, nền=#e07b39, mảnh=hemband |
| H043 | giữ | `áo len bôg tuyết đỏ nền trắng` | Đạt | hình=snow, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=body |
| H044 | sửa | `bo cỗ polo kẽ sọc xanh navy vàg` | Đạt | hình=stripe, màu=Xanh navy/Vàng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H045 | giữ | `khăn quàg caro đen trằng` | Đạt | hình=check, màu=-, nền=#1d1d1f, bảng=bw, mảnh=scarf |
| H046 | giữ | `a muốn làm bc 12g sọc đỏ trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo, kim=12G |
| H047 | sửa | `tt hình ngôi sao, nền đen sao vàng, 7g nha e` | Đạt | hình=seed-ngoi-sao, màu=Đen/Vàng, nền=#1d1d1f, mảnh=front, kim=7G |
| H048 | giữ | `áo len quả tám đỏ đen` | Đạt | hình=diamond, màu=Đỏ/Đen, nền=#b3362f, mảnh=body |
| H049 | sửa | `trái tym hồng nền trắng` | Đạt | hình=heart, màu=Trắng/Hồng, nền=#f6f5ef |
| H050 | sửa | `ao lenn kẻ ca rô naâu kem` | Đạt | hình=check, màu=Nâu/Kem, nền=#6b4226, mảnh=body |
| H051 | giữ | `áo cổ tròn hoạ tiết bông tuyêt xanh dươg trắng` | Đạt | hình=snow, màu=Trắng/Xanh biển, nền=#f6f5ef, mảnh=body |
| H052 | sửa | `nền dỏ chữ "LOVE" trắng` | Đạt | hình=text, chữ=LOVE, màu=Đỏ/Trắng, nền=#b3362f |
| H053 | sửa | `áo sát nách ko tay sọc nganh đen xám` | Đạt | hình=stripe, màu=Đen/Xám, nền=#1d1d1f, mảnh=vest |
| H054 | sửa | `hình con thõ trắng nền hồg` | Đạt | hình=không, màu=Hồng/Trắng, nền=#e9b8c8, thiếu=['con thỏ'] |
| H055 | sửa | `ngoi sao vàng nèn đỏ` | Đạt | hình=seed-ngoi-sao, màu=Đỏ/Vàng, nền=#b3362f |
| H056 | giữ | `caro đỏ đenn thân truớc` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=front |
| H057 | giữ | `áo len cổ tim màu đỏ có sọc trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=vneck |
| H058 | giữ | `bo lai áo kẻ sọc đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=hemband |
| H059 | giữ | `áo ba lỗ hình trái thơm vàng nền trắng` | Đạt | hình=không, màu=Trắng/Vàng, nền=#f6f5ef, mảnh=vest, thiếu=['trái thơm'] |
| H060 | sửa | `áo len hình con heo hồng nền xám` | Đạt | hình=không, màu=Xám/Hồng, nền=#8a8f98, mảnh=body, thiếu=['con heo'] |
| H061 | giữ | `áo ghi lê sọc nâu kem` | Đạt | hình=stripe, màu=Nâu/Kem, nền=#6b4226, mảnh=vest |
| H062 | sửa | `khăn choàng cổ ca rô đỏ đen` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=scarf |
| H063 | sửa | `áo thun len cổ bẻ kẻ ngang trắng xanh lá` | Đạt | hình=stripe, màu=Trắng/Xanh lá, nền=#f6f5ef, mảnh=polo |
| H064 | sửa | `áo sơ mi len bông nhỏ trên nền đen, bông màu đỏ` | Đạt | hình=flower, màu=Đen/Đỏ, nền=#1d1d1f |
| H065 | sửa | `áo tay dài hình con cọp cam đen` | Đạt | hình=không, màu=Cam/Đen, nền=#e07b39, thiếu=['con cọp'] |
| H066 | sửa | `mần cho tui cái áo len có trái tim đỏ, nền đen nghen` | Đạt | hình=heart, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=body |
| H067 | giữ | `áo len hình bông mai vàng nền đỏ` | Đạt | hình=không, màu=Đỏ/Vàng, nền=#b3362f, mảnh=body, thiếu=['bông mai'] |
| H068 | giữ | `áo có hình cái dù đỏ, nền trắng` | Đạt | hình=không, màu=Trắng/Đỏ, nền=#f6f5ef, thiếu=['cái dù'] |
| H069 | sửa | `bo tay áo sọc màu gạch với màu kem` | Đạt | hình=stripe, màu=Đỏ/Kem, nền=#b3362f, mảnh=cuff |
| H070 | sửa | `áo gi-lê hình thoi mốc trắng xanh dương` | Đạt | hình=diamond, màu=Trắng/Xanh biển, nền=#f6f5ef, mảnh=vest |
| H071 | sửa | `áo sweater reindeer đỏ trắng cho Christmas` | Đạt | hình=không, màu=Đỏ/Trắng, nền=#b3262e, bảng=noel, thiếu=['reindeer'] |
| H072 | sửa | `v-neck argyle navy and cream 12G` | Đạt | hình=diamond, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy, mảnh=vneck, kim=12G |
| H073 | giữ | `black sweater with small white stars` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f |
| H074 | giữ | `scarf plaid red black` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=scarf |
| H075 | sửa | `polo collar stripe white on navy 12gg` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo, kim=12G |
| H076 | sửa | `heart pattern pink background white` | Đạt | hình=heart, màu=Hồng/Trắng, nền=#e9b8c8 |
| H077 | sửa | `áo form oversize logo "KNIT CO" màu cream nền black` | Đạt | hình=text, chữ=KNIT CO, màu=Đen/Kem, nền=#1d1d1f |
| H078 | sửa | `front panel houndstooth black and white` | Đạt | hình=không, màu=Đen/Trắng, nền=#1d1d1f, mảnh=front, thiếu=['houndstooth'] |
| H079 | sửa | `floral pattern on a beige background, brown flowers` | Đạt | hình=flower, màu=Be/Nâu, nền=#d8c3a5 |
| H080 | giữ | `vest cable knit màu grey` | Đạt | hình=không, màu=Xám, nền=#8a8f98, mảnh=vest, thiếu=['cable knit'] |
| H081 | giữ | `sleeve với chevron trắng, nền dark green` | Đạt | hình=seed-zigzag, màu=Xanh rêu/Trắng, nền=#2f5d50, bảng=forest, mảnh=sleeve |
| H082 | giữ | `size M, thân trước, polka dot white, base màu đỏ` | Đạt | hình=seed-cham-bi, màu=Đỏ/Trắng, nền=#b3362f, mảnh=front |
| H083 | sửa | `cat face sweater orange on cream` | Đạt | hình=không, màu=Kem/Cam, nền=#efe6d2, thiếu=['cat face'] |
| H084 | giữ | `áo crewneck stripe xanh navy trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=body |
| H085 | sửa | `áo sọc tím than với trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H086 | sửa | `áo len xanh cổ vịt hình ngôi sao trắng` | Đạt | hình=seed-ngoi-sao, màu=Xanh ngọc/Trắng, nền=#58a4b0, mảnh=body |
| H087 | giữ | `caro nâu da bò với kem` | Đạt | hình=check, màu=Nâu/Kem, nền=#6b4226 |
| H088 | sửa | `trái tim tím hoa cà nền trắng` | Đạt | hình=heart, màu=Trắng/Tím, nền=#f6f5ef |
| H089 | sửa | `bông tuyết trắng nền xanh lá cây` | Đạt | hình=snow, màu=Xanh lá/Trắng, nền=#2f6b3a |
| H090 | giữ | `sọc xám lông chuột và đen` | Đạt | hình=stripe, màu=Xám/Đen, nền=#8a8f98 |
| H091 | giữ | `áo len vàng mù tạt có chấm bi đen` | Đạt | hình=seed-cham-bi, màu=Vàng/Đen, nền=#d9a441, mảnh=body |
| H092 | giữ | `khăn đỏ bọc đô kẻ ô be` | Đạt | hình=check, màu=Đỏ đô/Be, nền=#8a1f2b, mảnh=scarf |
| H093 | giữ | `quả trám hồng cánh sen nền xám tro` | Đạt | hình=diamond, màu=Xám/Hồng, nền=#8a8f98 |
| H094 | giữ | `nền xanh nước biển, bông hoa trắng ngà` | Đạt | hình=flower, màu=Xanh biển/Kem, nền=#1d4e89 |
| H095 | sửa | `ngôi sao vàng nền xanh bộ đội` | Đạt | hình=seed-ngoi-sao, màu=Xanh rêu/Vàng, nền=#2f5d50, bảng=forest |
| H096 | sửa | `zigzag màu cà phê sữa với màu cà phê đen` | Đạt | hình=seed-zigzag, màu=Nâu/Đen, nền=#6b4226 |
| H097 | sửa | `bo cổ xanh đen sọc trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H098 | sửa | `áo màu da cam hình mặt trời vàng` | Đạt | hình=không, màu=Cam/Vàng, nền=#e07b39, thiếu=['mặt trời'] |
| H099 | sửa | `áo len bông tuyết và tuần lộc, nền đỏ hình trắng` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=body, thiếu=['tuần lộc'] |
| H100 | sửa | `thân trước có trái tim với ngôi sao, đỏ vàng nền đen` | Đạt | hình=heart, màu=Đen/Đỏ/Vàng, nền=#1d1d1f, mảnh=front, thiếu=['sao'], chưa hiểu=['ngôi sao', 'sao'] |
| H101 | giữ | `sọc ngang đỏ trắng xanh navy` | Đạt | hình=stripe, màu=Đỏ/Trắng/Xanh navy, nền=#b3362f, bảng=navy |
| H102 | sửa | `caro 4 màu đỏ đen trắng xám` | Đạt | hình=check, màu=Đỏ/Đen/Trắng/Xám, nền=#b3362f, số màu=4 |
| H103 | giữ | `nền kem, thoi nâu, viền thoi màu cam` | Đạt | hình=diamond, màu=Kem/Nâu/Cam, nền=#efe6d2 |
| H104 | sửa | `cây thông xanh lá, ngôi sao vàng trên ngọn, nền trắng` | Đạt | hình=seed-cay-thong, màu=Trắng/Xanh lá/Vàng, nền=#f6f5ef, thiếu=['sao'], chưa hiểu=['ngôi sao', 'sao'] |
| H105 | giữ | `con mèo đen và con chó nâu nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Đen/Nâu, nền=#1d4e89, thiếu=['mèo', 'chó'] |
| H106 | sửa | `chữ "HAPPY" đỏ với bông tuyết trắng, nền xanh navy` | Đạt | hình=text, chữ=HAPPY, màu=Xanh navy/Đỏ/Trắng, nền=#1f3a5f, bảng=navy, chưa hiểu=['bông tuyết'] |
| H107 | giữ | `bông hoa hồng, lá xanh lá, nền trắng` | Đạt | hình=flower, màu=Trắng/Hồng/Xanh lá, nền=#f6f5ef |
| H108 | sửa | `thân sọc ngang xanh navy trắng, ngực có mỏ neo` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, chưa hiểu=['mỏ neo'] |
| H109 | sửa | `người tuyết trắng khăn đỏ, nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Đỏ/Trắng, nền=#1d4e89, thiếu=['người tuyết'] |
| H110 | sửa | `chấm bi nhiều màu xen kẽ, đỏ vàng xanh lá trên nền đen` | Đạt | hình=seed-cham-bi, màu=Đen/Đỏ/Vàng/Xanh lá, nền=#1d1d1f |
| H111 | giữ | `hai con voi xám quay mặt vào nhau, nền vàng` | Đạt | hình=không, màu=Vàng/Xám, nền=#d9a441, thiếu=['con voi'] |
| H112 | giữ | `họa tiết thổ cẩm đỏ đen vàng` | Đạt | hình=không, màu=Đỏ/Đen/Vàng, nền=#b3362f, thiếu=['thổ cẩm'] |
| H113 | giữ | `ngôi sao vàng to giữa ngực, nền đỏ, áo rộng 50 dài 65` | Đạt | hình=seed-ngoi-sao, màu=Đỏ/Vàng, nền=#b3362f, khổ=50x65 |
| H114 | sửa | `bo cổ 40cm x 8cm sọc đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=polo, khổ=40x8 |
| H115 | sửa | `trái tim nhỏ 5cm bên ngực trái, tim đỏ nền kem` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2 |
| H116 | giữ | `bo tay ngang 22 cao 7 caro xám đen` | Đạt | hình=check, màu=Xám/Đen, nền=#8a8f98, mảnh=cuff, khổ=22x7 |
| H117 | giữ | `khăn quàng rộng 30cm, bông tuyết trắng hai đầu khăn, nền đỏ` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=scarf |
| H118 | giữ | `hoa nhí cách nhau 3 cm, nền đen hoa trắng` | Đạt | hình=flower, màu=Đen/Trắng, nền=#1d1d1f |
| H119 | sửa | `thân trước 45 x 58 cm quả trám 2 màu xám trắng` | Đạt | hình=diamond, màu=Xám/Trắng, nền=#8a8f98, mảnh=front, số màu=2, khổ=45x58 |
| H120 | sửa | `sọc đỏ 3 hàng, sọc trắng 5 hàng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f |
| H121 | sửa | `chữ KNIT cao 5cm ở giữa lưng, nền đen chữ vàng` | Đạt | hình=text, chữ=KNIT, màu=Đen/Vàng, nền=#1d1d1f, mảnh=back |
| H122 | sửa | `bo cổ dài 38,5 cao 7,5 kẻ ngang xanh lá trắng` | Đạt | hình=stripe, màu=Xanh lá/Trắng, nền=#2f6b3a, mảnh=polo, khổ=38.5x7.5 |
| H123 | giữ | `hàng bông tuyết chạy ngang ngực, từ đó xuống dưới để trơn, nền xanh navy tuyết trắng` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H124 | sửa | `zigzag quanh gấu áo, nền xám zigzag đỏ` | Đạt | hình=seed-zigzag, màu=Xám/Đỏ, nền=#8a8f98, mảnh=hemband |
| H125 | sửa | `12 ngôi sao trắng xếp vòng tròn nền xanh dương` | Đạt | hình=seed-ngoi-sao, màu=Xanh biển/Trắng, nền=#1d4e89 |
| H126 | giữ | `size L, 7 bông tuyết trắng dọc tay áo, nền đỏ` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f, mảnh=sleeve |
| H127 | sửa | `bông tuyết đỏ, không lấy màu trắng` | Đạt | hình=snow, màu=Đỏ, nền=#efe6d2 |
| H128 | giữ | `không phải sọc mà là caro đen trắng` | Đạt | hình=check, màu=-, nền=#1d1d1f, bảng=bw |
| H129 | sửa | `nền đen, à nhầm nền xanh navy, ngôi sao vàng` | Đạt | hình=seed-ngoi-sao, màu=Xanh navy/Vàng, nền=#1f3a5f, bảng=navy |
| H130 | giữ | `bỏ trái tim đi, thay bằng bông tuyết trắng nền đỏ` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f |
| H131 | giữ | `áo trơn màu đen, không hình gì hết` | Đạt | hình=không, màu=Đen, nền=#1d1d1f |
| H132 | sửa | `đừng làm chữ, chỉ sọc ngang xám trắng thôi` | Đạt | hình=stripe, màu=Xám/Trắng, nền=#8a8f98 |
| H133 | giữ | `caro đỏ đen nhưng đừng dùng trắng` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f |
| H134 | sửa | `không cần cổ polo, làm cổ tròn, chấm bi trắng nền navy` | Đạt | hình=seed-cham-bi, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=body |
| H135 | giữ | `hoa nhí hồng thay vì đỏ, nền kem` | Đạt | hình=flower, màu=Kem/Hồng, nền=#efe6d2 |
| H136 | sửa | `ko thích ngôi sao, thích trái tim đỏ nền trắng hơn` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef |
| H137 | giữ | `sọc xanh lá, không phải xanh dương, nền trắng` | Đạt | hình=stripe, màu=Trắng/Xanh lá, nền=#f6f5ef |
| H138 | sửa | `7G nhé, không phải 12G, thân trước quả trám đen đỏ` | Đạt | hình=diamond, màu=Đen/Đỏ, nền=#1d1d1f, mảnh=front, kim=7G |
| H139 | sửa | `áo len không có tay, sọc đen trắng` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, mảnh=vest |
| H140 | sửa | `nền trắng chứ không phải nền đen, bông tuyết xanh dương` | Đạt | hình=snow, màu=Trắng/Xanh biển, nền=#f6f5ef |
| H141 | sửa | `nền trắng bông tuyết xanh navy` | Đạt | hình=snow, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy |
| H142 | giữ | `bông tuyết xanh navy trên nền trắng` | Đạt | hình=snow, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy |
| H143 | sửa | `áo len đen, ngôi sao trắng` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f, mảnh=body |
| H144 | giữ | `trái tim đỏ, còn lại màu kem` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2 |
| H145 | sửa | `khăn màu xám có chấm bi hồng` | Đạt | hình=seed-cham-bi, màu=Xám/Hồng, nền=#8a8f98, mảnh=scarf |
| H146 | sửa | `hình màu vàng, nền thì đen, quả trám` | Đạt | hình=diamond, màu=Đen/Vàng, nền=#1d1d1f |
| H147 | giữ | `đáy đỏ hoa trắng` | Đạt | hình=flower, màu=Đỏ/Trắng, nền=#b3362f |
| H148 | sửa | `cây thông xanh lá trên áo trắng` | Đạt | hình=seed-cay-thong, màu=Trắng/Xanh lá, nền=#f6f5ef |
| H149 | sửa | `màu chủ đạo là nâu, điểm hoa nhí kem` | Đạt | hình=flower, màu=Nâu/Kem, nền=#6b4226 |
| H150 | giữ | `thân áo màu đỏ đô, họa tiết thoi vàng` | Đạt | hình=diamond, màu=Đỏ đô/Vàng, nền=#8a1f2b, mảnh=body |
| H151 | giữ | `con cá vàng nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Vàng, nền=#1d4e89, thiếu=['con cá'] |
| H152 | giữ | `bông tuyết màu gì cũng được, nền đỏ` | Đạt | hình=snow, màu=Đỏ, nền=#b3362f |
| H153 | sửa | `trên nền xanh lá là những trái tim đỏ` | Đạt | hình=heart, màu=Xanh lá/Đỏ, nền=#2f6b3a |
| H154 | sửa | `phần nền để màu be, zigzag thì nâu` | Đạt | hình=seed-zigzag, màu=Be/Nâu, nền=#d8c3a5 |
| H155 | sửa | `cổ lọ sọc đen trắng 7G` | Đạt | hình=stripe, màu=-, nền=#1d1d1f, bảng=bw, kim=7G |
| H156 | giữ | `mũ len bông tuyết đỏ trắng` | Đạt | hình=snow, màu=Đỏ/Trắng, nền=#b3362f |
| H157 | sửa | `đôi găng tay hình trái tim đỏ nền đen` | Đạt | hình=heart, màu=Đen/Đỏ, nền=#1d1d1f |
| H158 | giữ | `áo len máy 12, chấm bi đen nền trắng` | Đạt | hình=seed-cham-bi, màu=Trắng/Đen, nền=#f6f5ef, mảnh=body, kim=12G |
| H159 | giữ | `cổ U hoa nhí tím nền kem 12 gauge` | Đạt | hình=flower, màu=Kem/Tím, nền=#efe6d2, mảnh=uneck, kim=12G |
| H160 | sửa | `mặt lưng áo caro đỏ đen, 7 gauge` | Đạt | hình=check, màu=Đỏ/Đen, nền=#b3362f, mảnh=back, kim=7G |
| H161 | sửa | `ống tay sọc ngang trắng xanh navy` | Đạt | hình=stripe, màu=Trắng/Xanh navy, nền=#f6f5ef, bảng=navy, mảnh=sleeve |
| H162 | giữ | `áo cổ chữ V quả trám xám đỏ` | Đạt | hình=diamond, màu=Xám/Đỏ, nền=#8a8f98, mảnh=vneck |
| H163 | giữ | `măng séc kẻ sọc nâu trắng` | Đạt | hình=stripe, màu=Nâu/Trắng, nền=#6b4226, mảnh=cuff |
| H164 | sửa | `bo cổ 14G sọc đỏ trắng` | Đạt | hình=stripe, màu=Đỏ/Trắng, nền=#b3362f, mảnh=polo |
| H165 | sửa | `cả thân trước lẫn thân sau zigzag đen trắng` | Đạt | hình=seed-zigzag, màu=-, nền=#1d1d1f, bảng=bw, mảnh=front |
| H166 | giữ | `áo khoác cardigan họa tiết bông tuyết trắng nền xanh navy` | Đạt | hình=snow, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H167 | sửa | `kim 12 bo gấu tay kẻ caro xanh dương vàng` | Đạt | hình=check, màu=Xanh biển/Vàng, nền=#1d4e89, mảnh=cuff, kim=12G |
| H168 | sửa | `khăn ống ngôi sao trắng nền đen cỡ 7` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f, mảnh=scarf |
| H169 | sửa | `áo len hình con công xanh nền trắng` | Đạt | hình=không, màu=Trắng/Xanh biển, nền=#f6f5ef, mảnh=body, thiếu=['con công xanh'] |
| H170 | sửa | `họa tiết trống đồng vàng nền nâu` | Đạt | hình=không, màu=Nâu/Vàng, nền=#6b4226, thiếu=['trống đồng'] |
| H171 | giữ | `áo hình hoa hồng đỏ nền đen` | Đạt | hình=không, màu=Đen/Đỏ, nền=#1d1d1f, thiếu=['hoa hồng'] |
| H172 | sửa | `vặn thừng màu kem 7G` | Đạt | hình=không, màu=Kem, nền=#efe6d2, kim=7G, thiếu=['vặn thừng'] |
| H173 | sửa | `áo có hình đầu lâu trắng nền đen` | Đạt | hình=không, màu=Đen/Trắng, nền=#1d1d1f, thiếu=['đầu lâu'] |
| H174 | sửa | `họa tiết da báo nâu đen` | Đạt | hình=không, màu=Nâu/Đen, nền=#6b4226, thiếu=['da báo'] |
| H175 | sửa | `hình chim lạc vàng, nền đỏ đô, thân trước` | Đạt | hình=không, màu=Đỏ đô/Vàng, nền=#8a1f2b, mảnh=front, thiếu=['chim lạc'] |
| H176 | giữ | `khăn hoa văn sóng nước xanh dương trắng` | Đạt | hình=không, màu=Xanh biển/Trắng, nền=#1d4e89, mảnh=scarf, thiếu=['sóng nước'] |
| H177 | giữ | `áo len hình máy bay trắng nền xanh dương` | Đạt | hình=không, màu=Xanh biển/Trắng, nền=#1d4e89, mảnh=body, thiếu=['máy bay'] |
| H178 | giữ | `họa tiết paisley đỏ kem` | Đạt | hình=không, màu=Đỏ/Kem, nền=#b3362f, thiếu=['paisley'] |
| H179 | giữ | `hình con bọ cạp đen nền vàng` | Đạt | hình=không, màu=Vàng/Đen, nền=#d9a441, thiếu=['con bọ cạp'] |
| H180 | giữ | `áo sát nách hình quả bơ xanh lá nền kem` | Đạt | hình=không, màu=Kem/Xanh lá, nền=#efe6d2, mảnh=vest, thiếu=['quả bơ'] |
| H181 | sửa | `họa tiết vảy cá bạc nền đen` | Đạt | hình=không, màu=Đen/Xám, nền=#1d1d1f, thiếu=['vảy cá'] |
| H182 | sửa | `sọc dọc đen trắng` | Đạt | hình=không, màu=-, nền=#1d1d1f, bảng=bw, thiếu=['sọc dọc'] |
| H183 | giữ | `máy bị rớt mũi ở hàng 40 thì làm sao` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H184 | giữ | `cò số 3 đứt sợi hoài` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H185 | giữ | `cảm ơn em nhé` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H186 | giữ | `mật độ 12G là bao nhiêu hàng một phân` | Đạt | hình=không, màu=-, nền=#1f3a5f, kim=12G |
| H187 | sửa | `sao bo cổ cứ bị xoắn vậy em` | Đạt | hình=không, màu=-, nền=#1f3a5f, mảnh=polo |
| H188 | sửa | `in giúp anh cái phiếu thông số` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H189 | sửa | `giá một cái áo khoảng bao nhiêu tiền` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H190 | sửa | `hôm nay trời đẹp ghê` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H191 | sửa | `lưu mẫu này lại rồi mở mẫu hôm qua` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H192 | sửa | `kim gãy nhiều quá, đổi kim loại nào` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H193 | sửa | `alo có ai ở đó không` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H194 | giữ | `xuất file DAT cho máy Weihuan kiểu gì` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H195 | giữ | `sợi hoa mắt quá, chỉnh màn hình tối lại` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H196 | sửa | `tim giup anh file hom truoc` | Đạt | hình=không, màu=-, nền=#1f3a5f |
| H197 | giữ | `dệt tên bé Minh Anh lên áo, chữ trắng nền hồng` | Đạt | hình=text, chữ=MINH ANH, màu=Hồng/Trắng, nền=#e9b8c8 |
| H198 | sửa | `chữ 'Tổ Ấm' màu đỏ nền kem` | Đạt | hình=text, chữ=TỔ ẤM, màu=Kem/Đỏ, nền=#efe6d2 |
| H199 | sửa | `bo cổ dệt chữ HẢI PHÒNG vàng nền đỏ 12G` | Đạt | hình=text, chữ=HẢI PHÒNG, màu=Đỏ/Vàng, nền=#b3362f, mảnh=polo, kim=12G |
| H200 | giữ | `số 10 trắng sau lưng, nền đỏ` | Đạt | hình=text, chữ=10, màu=Đỏ/Trắng, nền=#b3362f, mảnh=back |
| H201 | sửa | `áo đen có dòng chữ đỏ "Hoa Sen"` | Đạt | hình=text, chữ=HOA SEN, màu=Đen/Đỏ, nền=#1d1d1f |
| H202 | sửa | `viết chữ SÀI GÒN màu trắng, áo xanh navy` | Đạt | hình=text, chữ=SÀI GÒN, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H203 | sửa | `logo công ty anh lên ngực trái, nền trắng` | Đạt | hình=text, màu=Trắng, nền=#f6f5ef, chưa hiểu=['nội dung chữ'] |
| H204 | giữ | `chữ nhỏ thôi: "since 1998", nền nâu chữ kem` | Đạt | hình=text, chữ=SINCE 1998, màu=Nâu/Kem, nền=#6b4226 |
| H205 | giữ | `chu "NOEL 2026" do nen trang` | Đạt | hình=text, chữ=NOEL 2026, màu=Trắng/Đỏ, nền=#f6f5ef |
| H206 | sửa | `lặp chữ XƯỞNG MAY quanh gấu áo, xám trên đen` | Đạt | hình=text, chữ=XƯỞNG MAY, màu=Đen/Xám, nền=#1d1d1f, mảnh=hemband |
| H207 | sửa | `áo ghi chữ Mẹ Là Nhất, nền đỏ chữ vàng` | Đạt | hình=text, chữ=MẸ LÀ NHẤT, màu=Đỏ/Vàng, nền=#b3362f |
| H208 | giữ | `thêm chữ "A&B" ở tay áo, đen trên trắng` | Đạt | hình=text, chữ=A&B, màu=Trắng/Đen, nền=#f6f5ef, mảnh=sleeve |
| H209 | giữ | `khăn cổ vũ chữ VIỆT NAM VÔ ĐỊCH vàng nền đỏ` | Đạt | hình=text, chữ=VIỆT NAM VÔ ĐỊCH, màu=Đỏ/Vàng, nền=#b3362f, mảnh=scarf |
| H210 | sửa | `chữ cái đầu tên em là T, màu vàng, nền đen` | Đạt | hình=text, chữ=T, màu=Đen/Vàng, nền=#1d1d1f |
| H211 | mới | `thân trước 12G caro ô to đỏ rượu với trắng ngà` | Đạt | hình=check, màu=Đỏ đô/Kem, nền=#8a1f2b, mảnh=front, kim=12G |
| H212 | mới | `cho chị mẫu áo gile kẻ thoi, nền xám lông chuột, thoi đỏ mận` | Đạt | hình=diamond, màu=Xám/Đỏ đô, nền=#8a8f98, mảnh=vest |
| H213 | mới | `sọc trắng nền đen nhưng sọc mảnh thôi` | Đạt | hình=stripe, màu=Đen/Trắng, nền=#1d1d1f |
| H214 | mới | `em muốn hoa văn bông tuyết như áo Bắc Âu, xanh than với kem` | Đạt | hình=snow, màu=Xanh navy/Kem, nền=#1f3a5f, bảng=navy |
| H215 | mới | `ao co lo mau den co ngoi sao trang` | Đạt | hình=seed-ngoi-sao, màu=Đen/Trắng, nền=#1d1d1f |
| H216 | mới | `mau do lam nen, hinh trai tim trang, 7g` | Đạt | hình=heart, màu=Đỏ/Trắng, nền=#b3362f, kim=7G |
| H217 | mới | `áo len xám, trước ngực có con gấu trúc` | Đạt | hình=không, màu=Xám, nền=#8a8f98, mảnh=body, thiếu=['con gấu trúc'] |
| H218 | mới | `đừng để nền trắng, để nền kem, chấm bi nâu` | Đạt | hình=seed-cham-bi, màu=Kem/Nâu, nền=#efe6d2 |
| H219 | mới | `chỉ dùng đúng hai màu trắng và xanh lá, sọc ngang` | Đạt | hình=stripe, màu=Trắng/Xanh lá, nền=#f6f5ef, số màu=2 |
| H220 | mới | `khăn len caro nâu trắng, hai đầu có tua rua` | Đạt | hình=check, màu=Nâu/Trắng, nền=#6b4226, mảnh=scarf |
| H221 | mới | `bo cổ với bo tay cùng sọc navy trắng` | Đạt | hình=stripe, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy, mảnh=polo |
| H222 | mới | `áo cặp, áo nam nền đen tim đỏ` | Đạt | hình=heart, màu=Đen/Đỏ, nền=#1d1d1f |
| H223 | mới | `thêu chữ cái K trước ngực, chữ đỏ áo trắng` | Đạt | hình=text, chữ=K, màu=Trắng/Đỏ, nền=#f6f5ef, mảnh=front |
| H224 | mới | `chữ Hà Nội 1954 vàng trên nền đỏ, bo cổ` | Đạt | hình=text, chữ=HÀ NỘI 1954, màu=Đỏ/Vàng, nền=#b3362f, mảnh=polo |
| H225 | mới | `áo dệt slogan "cháy hết mình" cam trên nền đen` | Đạt | hình=text, chữ=CHÁY HẾT MÌNH, màu=Đen/Cam, nền=#1d1d1f |
| H226 | mới | `kẻ ngang to nhỏ xen kẽ, đỏ đô, be, nâu` | Đạt | hình=stripe, màu=Đỏ đô/Be/Nâu, nền=#8a1f2b |
| H227 | mới | `áo màu trắng thôi, không họa tiết` | Đạt | hình=không, màu=Trắng, nền=#f6f5ef |
| H228 | mới | `con thỏ trắng tai hồng, nền xanh ngọc` | Đạt | hình=không, màu=Xanh ngọc/Trắng/Hồng, nền=#58a4b0, thiếu=['con thỏ'] |
| H229 | mới | `họa tiết con cá heo nhảy, nền xanh dương, cá màu trắng` | Đạt | hình=không, màu=Xanh biển/Trắng, nền=#1d4e89, thiếu=['con cá heo nhảy'] |
| H230 | mới | `hình quả dâu đỏ lá xanh, nền kem` | Đạt | hình=không, màu=Kem/Đỏ/Xanh biển, nền=#efe6d2, thiếu=['quả dâu'] |
| H231 | mới | `làm giống hình em gửi nhưng đổi đỏ thành xanh navy` | Đạt | hình=không, màu=Xanh navy, nền=#1f3a5f, bảng=navy |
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
| H243 | mới | `ngôi sao nhỏ xíu rải đều, sao trắng, nền xanh đen` | Đạt | hình=seed-ngoi-sao, màu=Xanh navy/Trắng, nền=#1f3a5f, bảng=navy |
| H244 | mới | `bông bự màu cam trên nền trắng nha` | Đạt | hình=flower, màu=Trắng/Cam, nền=#f6f5ef |
| H245 | mới | `cái áo màu chi cũng được, miễn có trái tim đỏ` | Đạt | hình=heart, màu=Đỏ, nền=#efe6d2 |
| H246 | mới | `mền len quả trám xanh dương kem` | Đạt | hình=diamond, màu=Xanh biển/Kem, nền=#1d4e89 |
| H247 | mới | `áo lạnh cổ tròn kẻ sọc tím trắng` | Đạt | hình=stripe, màu=Tím/Trắng, nền=#9b7fcf, mảnh=body |
| H248 | mới | `bo tay 20 x 6 hoa nhí trắng nền đỏ` | Đạt | hình=flower, màu=Đỏ/Trắng, nền=#b3362f, mảnh=cuff, khổ=20x6 |
| H249 | mới | `thân sau dài 62 rộng 48 zigzag xám đen, 7G` | Đạt | hình=seed-zigzag, màu=Xám/Đen, nền=#8a8f98, mảnh=back, kim=7G, khổ=48x62 |
| H250 | mới | `logo hình trái tim đỏ góc dưới bên phải, nền trắng` | Đạt | hình=heart, màu=Trắng/Đỏ, nền=#f6f5ef |
| H251 | mới | `lúc nãy nói nền đỏ, giờ đổi lại nền đen, hoa trắng` | Đạt | hình=flower, màu=Đen/Trắng, nền=#1d1d1f |
| H252 | mới | `trái tim hoặc ngôi sao đều được, đỏ trên kem` | Đạt | hình=heart, màu=Kem/Đỏ, nền=#efe6d2, thiếu=['sao'], chưa hiểu=['ngôi sao', 'sao'] |
| H253 | mới | `sọc nào cũng được miễn đừng có màu vàng, lấy đỏ với đen` | Đạt | hình=stripe, màu=Đỏ/Đen, nền=#b3362f |
| H254 | mới | `nền chia hai nửa, nửa đỏ nửa trắng, ở giữa trái tim đen` | Đạt | hình=heart, màu=Đỏ/Trắng/Đen, nền=#b3362f |
| H255 | mới | `cây thông với bông tuyết trắng trên nền xanh lá` | Đạt | hình=seed-cay-thong, màu=Xanh lá/Trắng, nền=#2f6b3a, chưa hiểu=['bông tuyết'] |
| H256 | mới | `vải len lông cừu màu be, thoi nâu đất` | Đạt | hình=diamond, màu=Be/Nâu, nền=#d8c3a5, bảng=earth |
| H257 | mới | `áo len lông thỏ hồng, tim trắng` | Đạt | hình=heart, màu=Hồng/Trắng, nền=#e9b8c8, mảnh=body |
| H258 | mới | `nẹp áo cardigan đen, bông tuyết xám nhạt` | Đạt | hình=snow, màu=Đen/Xám, nền=#1d1d1f, mảnh=placket |
| H259 | mới | `gau ao ke soc xanh la do, kim 7` | Đạt | hình=stripe, màu=Xanh lá/Đỏ, nền=#2f6b3a, mảnh=hemband, kim=7G |
| H260 | mới | `áo len có chữ mẹ yêu con màu đỏ nền kem` | Đạt | hình=text, chữ=MẸ YÊU CON, màu=Kem/Đỏ, nền=#efe6d2, mảnh=body |
