/* Bản tiếng Anh cho lỗi và cảnh báo của /api/dat/* (AG-088).
   Engine (backend/engine/dat_text.py, pixel_font.py, app/api/dat.py) trả câu tiếng Việt có số ở giữa,
   nên không tra thẳng trong en.ts được: ở đây khớp theo mẫu và giữ nguyên các số.
   Hợp đồng UI-008 vẫn giữ: chế độ tiếng Việt hiện đúng chuỗi API trả về. */
import type { Lang } from "./index";

const N = "(-?\\d+)", ANY = "(.+?)";
const RULES: [RegExp, string][] = ([
  ["File \\.DAT quá lớn \\(tối đa 8 MB\\)", "The .DAT file is too large (max 8 MB)"],
  ["File rỗng", "The file is empty"],
  ["Cần nhập chữ", "Enter the text"],
  [`Chữ tối đa ${N} ký tự`, "Text can be at most $1 characters"],
  [`Ký tự chưa hỗ trợ: ${ANY}`, "Unsupported character: $1"],
  [`stroke_x phải từ ${N} đến ${N} \\(IN5: nét không mảnh hơn ${N} mũi\\)`, "Stroke width must be $1 to $2 (IN5: strokes no thinner than $3 stitches)"],
  [`stroke_y phải từ ${N} đến ${N} \\(IN5: nét không mảnh hơn ${N} mũi\\)`, "Stroke height must be $1 to $2 (IN5: strokes no thinner than $3 stitches)"],
  ["Khoảng cách chữ từ 0 đến 4 điểm", "Letter spacing must be 0 to 4 dots"],
  ["Không đọc được file \\.DAT: file hỏng hoặc không phải bản vẽ KnitPaint \\(\\.DAT\\)", "Cannot read the .DAT file: it is damaged or not a KnitPaint drawing (.DAT)"],
  ["Cần nhập cả x và y, hoặc bỏ trống cả hai để tự chọn vị trí", "Enter both x and y, or leave both empty to pick the position automatically"],
  ["Bản vẽ có Option Line nhưng không tách được mảnh nào đủ lớn để ghi chữ", "The drawing has an Option Line but no piece large enough for text could be found"],
  [`Không có mảnh số ${N} \\(bản vẽ có mảnh 1 đến ${N}\\)`, "There is no piece $1 (the drawing has pieces 1 to $2)"],
  [`Vị trí x=${N}, y=${N} không nằm trong vùng kim của mảnh nào`, "Position x=$1, y=$2 is not inside the needle area of any piece"],
  [`Bản vẽ có ${N} mảnh, cần chọn mảnh để ghi chữ \\(số mảnh: kim × hàng\\): ${ANY}`, "The drawing has $1 pieces; choose the piece for the text (piece: needles × rows): $2"],
  [`Vùng chữ có mã ${ANY} không phải mũi trơn \\(ô trống, chuyển mũi, điểm cò hoặc mã điều khiển\\), không ghi đè\\. Chọn vị trí khác`, "The text area has codes $1 that are not plain stitches (empty, transfer, yarn carrier or control codes), so they are not overwritten. Choose another position"],
  [`Nền chữ trộn các mã ${ANY}: chỉ ghi được trên nền 1 mã, hoặc nền gồm mã 1 và 2`, "The text background mixes codes $1: text can only go on a single-code background, or one made of codes 1 and 2"],
  [`Nền chỉ có mã ${N} và bản vẽ không có mã mũi trơn nào khác để làm chữ; thêm mã mới phải làm trong KnitPaint`, "The background only has code $1 and the drawing has no other plain stitch code for the text; adding a new code must be done in KnitPaint"],
  [`Mã ${N} không dùng làm chữ được \\(chỉ ${ANY}\\)`, "Code $1 cannot be used for text (only $2)"],
  [`Mã ${N} chưa có trong bản vẽ gốc, không thêm mã mới`, "Code $1 is not in the original drawing; no new code is added"],
  [`Mã chữ ${N} trùng mã nền, chữ sẽ không hiện`, "The text code $1 matches the background code, so the text would not show"],
  [`Cần đổi cấu trúc mũi \\(${ANY}\\), không chỉ đổi mặt mũi như cặp mã 1 và 2\\. Chọn vùng nền mã 1 hoặc 2, hoặc bật cho phép đổi cấu trúc mũi để thử \\(thợ phải kiểm trong KnitPaint\\)`, "This needs a stitch structure change ($1), not just a face swap like codes 1 and 2. Choose a background of code 1 or 2, or allow structure changes to try it (the technician must check it in KnitPaint)"],
  [`Đổi cấu trúc mũi \\(nền ${N}, chữ ${N}\\): một giường kim dừng hoặc thêm mũi trong nét chữ, dễ kéo giãn hoặc đứt sợi\\. Thợ phải kiểm và thêm hàng chuyển mũi trong KnitPaint trước khi dệt`, "Stitch structure change (background $1, text $2): one needle bed stops or adds stitches inside the letters, which can stretch or break the yarn. The technician must check it and add transfer rows in KnitPaint before knitting"],
  [`Mã chữ ${N} có trong bản vẽ nhưng chưa dùng ở mảnh này`, "Text code $1 is in the drawing but not used in this piece"],
  [`Không có vùng trơn nào đủ chỗ cho chữ ${N} kim × ${N} hàng \\(thêm ${N} ô lề mỗi phía\\) trong mảnh ${N} × ${N}\\. Rút ngắn chữ, giảm cỡ nét hoặc chọn mảnh khác`, "No plain area fits text of $1 needles × $2 rows (plus a $3-cell margin on each side) in the $4 × $5 piece. Shorten the text, reduce the stroke size or choose another piece"],
  [`Chữ ${N} kim × ${N} hàng tại x=${N}, y=${N} ra ngoài vùng kim của mảnh ${N} \\(x ${N} đến ${N}, y ${N} đến ${N}\\)`, "Text of $1 needles × $2 rows at x=$3, y=$4 falls outside the needle area of piece $5 (x $6 to $7, y $8 to $9)"],
  [`Làm nền phẳng cần chừa ${N} ô lề mỗi phía: chữ phải cách mép mảnh ít nhất ${N} kim và ${N} hàng \\(mảnh ${N}: x ${N} đến ${N}, y ${N} đến ${N}\\)`, "A flat background needs a $1-cell margin on each side: the text must be at least $2 needles and $3 rows from the piece edge (piece $4: x $5 to $6, y $7 to $8)"],
  [`Làm nền phẳng cho chữ cần vùng chỉ có mã 1 và 2, kể cả ${N} ô lề mỗi phía`, "A flat background needs an area with only codes 1 and 2, including the $1-cell margin on each side"],
  [`Mã ${N} chưa có trong bản vẽ gốc, không làm nền phẳng được`, "Code $1 is not in the original drawing, so the flat background cannot be made"],
  [`Nền quanh chữ đổi thành mã ${N}: chỗ này mất gân nên kém co giãn hơn phần bo xung quanh`, "The background around the text becomes code $1: it loses the rib there, so it stretches less than the rest of the collar"],
  [`Chỉ ${ANY} số ô của nét chữ khác nền \\(nền gân hoặc kẻ\\), chữ khó đọc\\. Có thể bật làm nền phẳng quanh chữ hoặc tăng cỡ nét`, "Only $1 of the letter cells differ from the background (rib or stripes), so the text is hard to read. Turn on the flat background around the text or increase the stroke size"],
  ["Bản vẽ không có Option Line: cò, độ chặt do KnitPaint Auto Process đặt, chưa kiểm được ở đây", "The drawing has no Option Line: yarn carriers and tension are set by KnitPaint Auto Process and cannot be checked here"],
  [`Các hàng của chữ dùng nhiều tổ hợp cò \\(R3\\): ${ANY}`, "The text rows use several yarn carrier sets (R3): $1"],
  [`Các hàng của chữ dùng nhiều độ chặt \\(R6\\): ${ANY}`, "The text rows use several tension values (R6): $1"],
  [`Các hàng của chữ dùng nhiều số lặp \\(R([12])\\): ${ANY}`, "The text rows use several repeat values (R$1): $2"],
  [`${N} hàng của chữ có R5 = 1 \\(hủy dệt\\): nét chữ ở các hàng đó không được dệt`, "$1 text rows have R5 = 1 (knit cancel): the letters are not knitted on those rows"],
  [`Mã chữ ${N} trùng mã nền ở mọi ô của nét chữ, chữ sẽ không hiện`, "Text code $1 is the same as the background in every letter cell, so the text will not show"],
  [`Chữ cách mép mảnh hoặc ô không phải mũi trơn dưới ${N} ô, nét ngoài cùng dễ méo hoặc tuột mũi`, "The text is less than $1 cells from the piece edge or from cells that are not plain stitches, so the outer strokes may distort or drop stitches"],
  ["Bản vẽ có Option Line nhưng không tách được mảnh nào", "The drawing has an Option Line but no piece could be separated"],
  [`Không tách được từng mảnh: ${N} hàng có khối Option Line hỏng hoặc thiếu một bên, hàng đầu tiên y=${N}: các hàng này không thuộc mảnh nào nên chưa được kiểm`, "The pieces cannot be separated: $1 rows have a damaged or one-sided Option Line block, first at row y=$2; these rows belong to no piece, so they were not checked"],
  // Kiểm trước khi lên máy (backend/engine/dat_check.py), trả trong report.check của /api/dat/text (UI-009)
  [`Dùng ${N} tổ hợp cò khác nhau \\(R3: ${ANY}\\), nhiều hơn MaxCarrier ${N} của hồ sơ KnitPaint SES122S\\. Hỏi thợ số cò thật`, "Uses $1 different yarn carrier sets (R3: $2), more than MaxCarrier $3 of the KnitPaint SES122S profile. Ask the technician for the real carrier count"],
  [`R3 có giá trị ${ANY} lớn hơn ${N}: R3 là chỉ mục tổ hợp cò, không phải số cò`, "R3 has values $1 above $2: R3 is a yarn carrier set index, not a carrier number"],
  ["Vùng kim của mảnh trống, không có mũi nào", "The needle area of the piece is empty, it has no stitches"],
  [`Mảnh rộng ${N} kim, giường kim ${ANY} có ${N} kim \\(số tạm, chờ đếm ở xưởng\\)`, "The piece is $1 needles wide; the $2 needle bed has $3 needles (provisional, to be counted at the workshop)"],
  [`Mã điều khiển nằm trong vùng kim \\(mã: số ô\\) ${ANY}, ô đầu tiên x=${N}, y=${N}\\. Mã 100 đến 199 chỉ được ở cột chức năng; màu 101 trở lên của Jacquard, Intarsia phải qua Dev\\. trong KnitPaint trước`, "Control codes inside the needle area (code: cells) $1, first cell x=$2, y=$3. Codes 100 to 199 belong only in the function columns; Jacquard and Intarsia colours 101 and up must go through Dev. in KnitPaint first"],
  [`Màu đăng ký package \\(mã: số ô\\) ${ANY}: nghĩa do KnitPaint của xưởng định nghĩa, bộ kiểm không dịch\\. Thợ kiểm khi chạy Auto Process`, "Registered package colours (code: cells) $1: their meaning is set by the workshop's KnitPaint; the checker does not interpret them. The technician checks them when running Auto Process"],
  [`${N} hàng có khối Option Line hỏng hoặc thiếu một bên, hàng đầu tiên y=${N}: các hàng này không thuộc mảnh nào nên chưa được kiểm`, "$1 rows have a damaged or one-sided Option Line block, first at row y=$2: these rows belong to no piece, so they were not checked"],
  [`Khối hẹp ${N} kim, ${N} hàng ở x=${N}, y=${N} chưa được kiểm \\(dưới ${N} kim không tính là mảnh\\)`, "A narrow block of $1 needles, $2 rows at x=$3, y=$4 was not checked (under $5 needles does not count as a piece)"],
  [`Khổ bản vẽ ${N} × ${N} khác file gốc ${N} × ${N}`, "Drawing size $1 × $2 differs from the original file $3 × $4"],
  ["Header khác file gốc", "The header differs from the original file"],
  ["Bảng màu khác file gốc", "The palette differs from the original file"],
  [`Khung mảnh \\(Option Line\\) khác file gốc: ${N} mảnh, file gốc ${N} mảnh`, "Piece frames (Option Line) differ from the original file: $1 pieces, the original has $2"],
  [`Option Line khác file gốc ở cột ${ANY} \\(${N} ô\\)`, "The Option Line differs from the original file in columns $1 ($2 cells)"],
  [`${N} ô ngoài vùng kim và Option Line khác file gốc, ô đầu tiên x=${N}, y=${N}`, "$1 cells outside the needle area and Option Line differ from the original file, first cell x=$2, y=$3"],
  [`${N} ô trong vùng kim khác file gốc`, "$1 cells in the needle area differ from the original file"],
  // Luật đo theo đường sợi: câu luật + số chỗ + vị trí, ghép ở datText (PLACES)
  [`Hàng ${N} dùng ${N} sợi, quá ${N} sợi một hàng`, "Row $1 uses $2 yarns, more than $3 per row"],
  [`Có hàng dùng ${N} màu, nhiều hơn mức thường ${N} màu một hàng`, "Some rows use $1 colours, more than the usual $2 per row"],
  [`Sợi dài quá ${N} kim ở mặt sau \\(ngưỡng ${ANY} tạm\\)`, "Floats longer than $1 needles on the back (provisional $2 limit)"],
  ["Sợi không dệt đi qua trước kim mã 2, có thể lộ ra mặt phải vải \\(hoa văn nhiều màu trên hàng bo\\)", "Idle yarn passes in front of code 2 needles and may show on the right side (multi-colour motif on rib rows)"],
  [`Một sợi đi qua khe trống rộng hơn ${N} kim`, "One yarn crosses an open gap wider than $1 needles"],
  [`Cò kéo sợi qua khe trống từ ${N} kim trở lên \\(K11, ngưỡng sổ tay Hengqiang, có chỗ trên ${N} kim\\)`, "A carrier pulls yarn across an open gap of $1 needles or more (K11, Hengqiang manual limit, some over $2 needles)"],
  [`Cò kéo sợi qua khe trống từ ${N} kim trở lên \\(K11, ngưỡng sổ tay Hengqiang\\)`, "A carrier pulls yarn across an open gap of $1 needles or more (K11, Hengqiang manual limit)"],
  ["Hai mũi bắt sợi liền nhau, dễ thủng vải", "Two tucks side by side, the fabric may get holes"],
  ["Mũi bắt sợi khác giường với vòng của kim, phải chuyển mũi thêm \\(kim mã 1 dùng 11, kim mã 2 dùng 12\\)", "The tuck is on another bed than the needle's loop and needs an extra transfer (code 1 needles use 11, code 2 needles use 12)"],
  [`Giảm kim cách nhau dưới ${N} hàng, mép dễ bị rút ngắn`, "Decreases less than $1 rows apart, the edge may pull short"],
  [`Giảm kim cách nhau dưới ${N} hàng, mép dễ bị rút ngắn, có chỗ giảm ${N} kim một lần \\(nên tối đa ${N}\\)`, "Decreases less than $1 rows apart, the edge may pull short; some take $2 needles at once (at most $3 advised)"],
  [`Bo 2×2 rộng ${N} kim, không chia hết cho 4 nên hai mép lệch gân: đổi thành ${N} hoặc ${N} kim`, "The 2×2 rib is $1 needles wide, not a multiple of 4, so its edges do not match: change it to $2 or $3 needles"],
  [`Bo 2×1 rộng ${N} kim, không phải bội của 3 cộng 2 nên hai mép lệch gân: đổi thành ${N} hoặc ${N} kim`, "The 2×1 rib is $1 needles wide, not a multiple of 3 plus 2, so its edges do not match: change it to $2 or $3 needles"],
  [`Chi số sợi tham khảo cho máy (\\d+G), Nm: ${ANY}\\. Hai nguồn khác nhau, dệt miếng thử trước`, "Yarn count for the $1 machine, Nm: $2. The two sources differ, so knit a swatch first"],
  [`Đường cổ cắt vào hình ${ANY}, mất ${N} mũi`, "The neckline cuts into $1: $2 stitches lost"],
  // Bộ xuất .DAT (backend/engine/dat_layers.py)
  [`Lớp mũi có mã ${ANY} chưa có trong bảng mã, chưa xuất được\\. Đổi các mũi này trong Studio`, "The stitch layer has codes $1 that are not in the code table, so it cannot be exported. Change these stitches in Studio"],
  [`Lớp mũi có mã điều khiển ${ANY} \\(không phải mã mũi\\), không ra máy được\\. Xóa các mũi này trong Studio`, "The stitch layer has control codes $1 (not stitch codes), which cannot go to the machine. Remove these stitches in Studio"],
  [`Không so được với file gốc: ${ANY}`, "Could not compare with the original file: $1"],
  [`Không đọc được file \\.DAT: ${ANY}`, "Cannot read the .DAT file: $1"],
  // Đổi khổ, nhảy size (backend/engine/dat_resize.py, app/library/dat_items.py) và nhãn bản tự sinh (AG-102)
  ["Mảnh còn màu package \\(mã từ 200\\), cần Dev\\. trong KnitPaint trước khi đổi khổ", "The piece still has package colours (codes from 200); run Dev. in KnitPaint before changing the width"],
  ["Không tách được mảnh này thành một file riêng để đổi khổ", "This piece could not be separated into its own file to change the width"],
  [`Không có mảnh số ${N}`, "There is no piece $1"],
  ["Bản vẽ có nhiều mảnh nhưng không tách được từng mảnh", "The drawing has several pieces but they could not be separated"],
  ["Mảnh có dáng \\(khoét cổ, nách, đầu tay\\): đổi khổ cần Tính dáng khi nhảy size, đang phát triển", "This piece is shaped (neck, armhole, sleeve cap): changing its width needs shaping when grading, still in development"],
  ["Không tìm thấy chu kỳ hoa văn lặp theo khổ ngang", "No pattern repeat found across the width"],
  ["Mảnh không có mũi dệt", "The piece has no stitches"],
  ["Khổ quá hẹp để cắt bớt số chu kỳ này", "The piece is too narrow to cut this many repeats"],
  ["Không còn chỗ trống để thêm bớt mà không chạm chữ hoặc họa tiết riêng trên mảnh: đổi khổ trên bản chưa ghi chữ, rồi ghi chữ lại", "There is no place to add or cut repeats without touching the text or single motif on the piece: change the width on the version without text, then write the text again"],
  ["Khổ mới bằng khổ gốc", "The new width is the same as the original"],
  [`Khổ mới lệch ${N} kim so với nguyên chu kỳ ${N} kim: chọn ${N} hoặc ${N} kim`, "The new width is $1 needles off a whole repeat of $2 needles: choose $3 or $4 needles"],
  [`Khổ ${N} kim vượt khổ máy \\(${N} kim\\), thừa ${N} kim`, "$1 needles is wider than the machine ($2 needles), $3 too many"],
  [`Khổ quá nhỏ: cần ít nhất ${N} kim`, "Too narrow: at least $1 needles are needed"],
  ["Khung bản vẽ không đủ chỗ bên phải để nới khổ", "The drawing frame has no room on the right to widen the piece"],
  ["Sau khi đổi khổ không còn đúng một mảnh: không ghi", "The result is no longer exactly one piece: nothing was saved"],
  ["Khung mảnh sau khi đổi khổ không khớp \\(Option Line lệch\\): không ghi", "The piece frame does not match after the change (Option Line shifted): nothing was saved"],
  [`Bản sau khi đổi khổ có khung hỏng: ${ANY}`, "The resized drawing has a broken frame: $1"],
  ["Trùng khổ gốc \\(chênh dưới 1 chu kỳ\\)", "Same as original (less than one repeat apart)"],
  ["Trùng khổ size (S|M|L|XL)", "Same width as size $1"],
  [`Vượt khổ máy \\(${N} kim\\)`, "Wider than the machine ($1 needles)"],
  [`Khổ ${N} kim \\(gốc ${N}, ([+-]?\\d+) chu kỳ\\)`, "$1 needles wide (original $2, $3 repeats)"],
  [`Size (S|M|L|XL) · ${N} kim \\(gốc (S|M|L|XL) ${N}\\)`, "Size $1 · $2 needles (original $3 $4)"],
  [`Ghi chữ “${ANY}”`, "Text “$1”"],
  [`Mẫu đã có ${N} bản; nạp thành mẫu mới nếu cần thêm`, "The pattern already has $1 versions; import it as a new pattern to add more"],
  [`Không có bản ${N}`, "There is no version $1"],
  // Sửa từng mũi (backend/engine/dat_stitch.py, app/library/dat_items.py)
  ["Sửa quá nhiều chỗ trong một lần, lưu làm nhiều bản", "Too many edits at once; save them as several versions"],
  ["Có mũi sửa nằm ngoài vùng kim của mảnh", "Some edits are outside the needle area of the piece"],
  ["Chưa có mũi nào khác bản đang làm", "No stitch differs from the working version"],
  [`${N} mũi sửa nằm ở hàng khởi đầu, kết thúc hoặc chỗ nối hai mảnh \\(đầu tiên kim ${N}, hàng ${N}\\), các hàng này phải sửa trong KnitPaint`, "$1 edits are on cast-on, bind-off or join rows (first: needle $2, row $3); edit those rows in KnitPaint"],
  [`Mã ${ANY} không ghi được ở đây \\(chỉ ${ANY}\\)`, "Codes $1 cannot be written here (only $2)"],
  [`Có mũi sửa đè lên mã ${ANY} \\(ô trống, chuyển mũi, điểm cò hoặc mã điều khiển\\), đầu tiên kim ${N}, hàng ${N}`, "Some edits overwrite codes $1 (empty cell, transfer, feeder point or control code), first: needle $2, row $3"],
  [`Mã ${ANY} đổi cấu trúc mũi, phải bật cho phép đổi cấu trúc`, "Codes $1 change the stitch structure; allow structure changes first"],
  [`Mã ${ANY} chưa có trong bản vẽ gốc, không thêm mã mới`, "Codes $1 are not in the original drawing; no new code is added"],
  [`${N} mũi đổi cấu trúc \\(mã 3, 51, 52\\): một giường kim dừng hoặc thêm mũi, dễ kéo giãn hoặc tuột mũi\\. Thợ phải kiểm và thêm hàng chuyển mũi trong KnitPaint trước khi dệt`, "$1 stitches change structure (codes 3, 51, 52): one needle bed stops or adds stitches, which may stretch or drop. A technician must check it and add transfer rows in KnitPaint before knitting"],
  [`${N} mũi sửa nằm sát hàng chuyển mũi \\(đầu tiên kim ${N}, hàng ${N}\\): kiểm lại trong KnitPaint`, "$1 edits are next to a transfer row (first: needle $2, row $3): check them in KnitPaint"],
  [`${N} mũi sửa cách mép mảnh dưới ${N} kim: mũi mép dễ méo hoặc tuột`, "$1 edits are less than $2 needles from the piece edge: edge stitches may distort or drop"],
  [`${N} hàng sửa có số lặp \\(R1, R2\\): chỗ sửa sẽ lặp lại theo số lần đặt trong KnitPaint`, "$1 edited rows have a repeat count (R1, R2): the edit repeats as many times as set in KnitPaint"],
  [`${N} hàng sửa có R5 = 1 \\(hủy dệt\\): mũi sửa ở các hàng đó không được dệt`, "$1 edited rows have R5 = 1 (knit cancel): edits on those rows are not knitted"],
  [`Sửa ${N} mũi ở mảnh ${N}`, "$1 stitches edited in piece $2"],
  // Lý do “chưa kiểm” (not_run)
  ["không có file gốc để so", "no original file to compare with"],
  ["không tách được mảnh", "the pieces could not be separated"],
  ["bản vẽ không có Option Line", "the drawing has no Option Line"],
  ["không đọc được file", "the file could not be read"],
  [`file gốc: ${ANY}`, "original file: $1"],
] as [string, string][]).map(([re, en]) => [new RegExp(`^${re}$`, "s"), en]);

const PLACES = /^([\s\S]+): (\d+) chỗ trên (\d+) hàng(?:, dài nhất (\d+) kim)?, ở (?:hàng (\d+), kim (\d+)|(x=\d+, y=\d+))( \(có sẵn trong mẫu đã dệt đạt\))?$/;

/** Câu lỗi hoặc cảnh báo của /api/dat/* theo ngôn ngữ; câu chưa có mẫu thì giữ nguyên. */
export function datText(msg: string, lang: Lang): string {
  if (lang !== "en") return msg;
  const red = /^Bản sửa còn (\d+) lỗi đỏ, không lưu: ([\s\S]+)$/.exec(msg);
  if (red) return `The edit still has ${red[1]} red errors and was not saved: ${datText(red[2], lang)}`;
  const open = /^([\s\S]*?)Còn (\d+) mục Vàng chưa ký nhận: ([\s\S]+)$/.exec(msg);
  if (open) return `${open[1]}${open[2]} yellow item(s) not signed off: ${datText(open[3], lang)}`;
  const fail = /^File \.DAT chưa đạt kiểm trước khi lên máy: ([\s\S]+)$/.exec(msg);
  if (fail) return `The .DAT file fails the pre-machine check: ${datText(fail[1], lang)}`;
  const at = PLACES.exec(msg);
  if (at) return `${datText(at[1], lang)}: ${at[2]} place(s) on ${at[3]} row(s)${at[4] ? `, longest ${at[4]} needles` : ""}, at ${at[7] ?? `row ${at[5]}, needle ${at[6]}`}${at[8] ? " (already in the pattern that was knitted OK)" : ""}`;
  for (const [re, en] of RULES) if (re.test(msg)) return msg.replace(re, en);
  return msg;
}
