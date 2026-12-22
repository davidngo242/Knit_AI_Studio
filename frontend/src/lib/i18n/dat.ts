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
] as [string, string][]).map(([re, en]) => [new RegExp(`^${re}$`, "s"), en]);

/** Câu lỗi hoặc cảnh báo của /api/dat/* theo ngôn ngữ; câu chưa có mẫu thì giữ nguyên. */
export function datText(msg: string, lang: Lang): string {
  if (lang !== "en") return msg;
  for (const [re, en] of RULES) if (re.test(msg)) return msg.replace(re, en);
  return msg;
}
