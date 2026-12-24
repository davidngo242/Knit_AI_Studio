/* Câu đời thường cho từng luật kiểm. Luật không có ở đây thì dùng nguyên câu của bộ kiểm. */
export const PLAIN: Record<string, string> = {
  float: "Mặt trong có đoạn sợi thả dài, mặc vào dễ vướng tay. Để phần mềm ghim sợi lại bằng nút bên dưới.",
  float_front: "Hoa văn nằm trên phần bo, sợi màu khác chạy ngang phía trước nên có thể lộ ra mặt phải. Dời hoa văn khỏi bo, hoặc giữ nguyên nếu chấp nhận được.",
  gap: "Sợi chạy ngang qua chỗ trống rộng, như khe cổ. Nhờ thợ máy xem trước khi chạy.",
  k11: "Cò kéo sợi đi xa qua chỗ trống, như khe cổ. Nhờ thợ máy xem trước khi chạy.",
  narrow_fast: "Mép áo bớt kim dày quá, dệt ra dễ ngắn hơn số tính. Tăng chiều cao đoạn giảm (sâu cổ, cao mũ tay, cao nách), hoặc giữ nguyên nếu thợ đồng ý.",
  rib_multiple: "Số kim không chia hết theo gân của bo nên hai mép không đều. Đổi bề rộng mảnh vài kim.",
  tuck_adjacent: "Hai mũi bắt sợi nằm sát nhau, vải dễ bị thủng. Đổi một trong hai mũi ở bước Cách dệt, chế độ Chuyên sâu.",
};
/** Như trên, cho chỗ không có nút sửa của Studio: Áo 3D và ô ký nhận. */
export const PLAIN_AWAY: Record<string, string> = {
  ...PLAIN,
  float: "Mặt trong có đoạn sợi thả dài, mặc vào dễ vướng tay. Nhờ thợ xem trước khi dệt.",
  tuck_adjacent: "Hai mũi bắt sợi nằm sát nhau, vải dễ bị thủng. Nhờ thợ xem trước khi dệt.",
};
