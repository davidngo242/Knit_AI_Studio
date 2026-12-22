# Phiếu việc cho Antigravity ngoài UI và test-log

Đợt 1 (08/12/2026, David duyệt): trong lúc `main` đóng băng tới G0, Antigravity nhận thêm 3 loại việc. Claude chỉ review. Phiếu UI nằm ở [`../ui/README.md`](../ui/README.md); log test theo [`../antigravity-test-log-prompt.md`](../antigravity-test-log-prompt.md). Prompt chung: [`../antigravity-tasks-prompt.md`](../antigravity-tasks-prompt.md).

Đợt 2 (15/12/2026): David gỡ đóng băng c18; Antigravity nhận phiếu theo kế hoạch tuần 2 ([`../../g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md`](../../g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md)): BUG-005 trước, UI-008 khi API P4 đã merge.

| Mã | Việc | Trạng thái | Kết quả |
|---|---|---|---|
| [BUG-001](BUG-001.md) | Sửa lỗi AG mức Thấp/Trung bình (frontend), gom 2–3 mục mỗi PR | Đợt 1 xong (PR 59), đợt 2 xong (PR 67) | PR `ag/bug-xxx` |
| [BUG-002](BUG-002.md) | Sửa lỗi backend/API và frontend: AG-024, AG-040, AG-047 (code), AG-012 | PR 1 xong (PR 112); PR 2 bỏ vì AG-040/047 đã sửa trên main | PR `ag/bug-xxx` |
| [SYNC-001](SYNC-001.md) | Đối chiếu AG-001…060, tài liệu và code sau G0, ra bảng việc còn lại | Xong (PR 123) | `docs/test-log/doi-chieu-main.md` |
| [DATA-002](DATA-002.md) | Thêm mã, thanh Option Line còn thiếu vào JSON app theo dữ liệu đã kiểm chứng (sau SYNC-001) | Xong (PR 125); 99, 231/232/243 thêm 21/12 (nhóm `control`) | PR `ag/data-002` |
| [BUG-003](BUG-003.md) | Sửa chuỗi và lỗi hiển thị còn sót sau G0 (ExportView, help, machines.json...), 2 PR | Xong (Claude làm thay vì Antigravity hết hạn mức) | PR #131 và PR này |
| [DOC-001](DOC-001.md) | Sửa tài liệu lệch code (code là sự thật), 16 mục AG | Xong | PR #129, #130; spec HTML đã sửa ở PR #132; còn lại AG-037 chưa có nguồn (script `.PAK` ngoài git), giữ nguyên |
| [G1-EVAL](G1-EVAL.md) | Soạn 20 câu hỏi mẫu cho cổng G1 và đo bộ luật mặc định | Xong (Bước 1 PR #144, Bước 2 PR #157 đo 16/20, sửa AG-061..063 ở PR #159, đo lại 20/20) | `docs/test-log/g1-eval.md` |
| [TEST-001](TEST-001.md) | Rà issue trên main: mục AG còn mở và lỗi mới (David hỏi 14/12), không sửa code | Xong (PR #165) | `docs/test-log/ra-soat-2026-12-14.md`, mục AG mới trong `ISSUES.md` |
| [BUG-004](BUG-004.md) | Dọn lỗi AG còn sót đợt 14/12: ký hiệu mũi dịch/chuyển (6, 7, 8, 80, 90) ở Studio (AG-014); các mục AG khác của đợt đã sửa hoặc thuộc Claude/David, xem phiếu | Xong (PR #158) | PR `ag/bug-004` |
| [CODE-AUDIT](CODE-AUDIT.md) | Đối chiếu bảng mã trong code với [`docs/ky-thuat/02-bang-ma-va-option-line.md`](../../ky-thuat/02-bang-ma-va-option-line.md), chỉ ghi lệch | Xong (PR 64) | mục "Tài liệu lệch code" trong `ISSUES.md` |
| [DATA-001](DATA-001.md) | Chuyển bảng mã, Option Line, mã package, tham số WG và luật kiểm trong `docs/ky-thuat` thành JSON và bảng luật (chỉ docs, liệt kê lệch với code) | Xong (PR 117, 118) | PR `ag/data-codes`, `ag/data-rules` |
| [BUG-005](BUG-005.md) | Hai lỗi chặn buổi xưởng 19/12: “Bo cổ rời” ra 7G (AG-050), frontend nhả khóa mẫu (AG-048) | Xong (PR #170) | PR `ag/bug-005` |
| [TEST-002](TEST-002.md) | Thử ghi chữ vào `.DAT` có sẵn (P4, PR #195): đường vui, giá trị biên, lỗi; ghi lỗi vào `ISSUES.md`, không sửa code | Xong (PR #198); 6 lỗi AG-069..074 đã sửa ở PR #203 | `docs/test-log/p4-thu-ghi-chu-2026-12-16.md` |
| [DASH-AUDIT](DASH-AUDIT.md) | Rà Dash Knit một lượt (17/12): `sync_dash.py`, dữ liệu so với `main`, quy tắc trạng thái và hạn, việc tay không theo PR, giao diện trang; chỉ ghi lỗi vào `ISSUES.md`, không sửa | Xong (PR #219; sửa ở PR #222 và PR Dash) | `docs/test-log/ra-soat-dash-knit-2026-12-17.md`, mục AG mới |
| [UI-008](../ui/UI-008.md) | Màn “Ghi chữ vào bo cổ” ở Xuất xưởng (tuần 2), API ghi chữ (P4) đã có | Xong (PR 212) | PR `ag/ui-008` |
| [TEST-003](TEST-003.md) | Thử tay Tạo mẫu mới 4 bước (UI-014, PR #230) trên trình duyệt: 3 nguồn hoa văn, báo lỗi, quay lại, English, BMP 24-bit khóa; ghi AG và sửa lỗi frontend | Giao (20/12) | PR `ag/test-003` |
| [TEST-004](TEST-004.md) | Thử lại AG-091..095 (ưu tiên Back/Forward với `#tao-moi/3`), chạy sau khi PR #236 và PR sửa AG-095 merge; chỉ ghi, không sửa code | Giao (21/12) | PR `ag/test-004` |
| [TEST-005](TEST-005.md) | Thử rail chia nhóm (PR #238, #241: 4 nhóm, huy hiệu, thẻ máy 48 inch, nút ngôn ngữ gộp, thanh dưới 5 mục, đối chiếu prototype) và nhóm mã "Điều khiển" 99/231/232/243 (PR #240, AG-017); chỉ ghi, không sửa code | Giao (21/12) | PR `ag/test-005` |
| [TEST-006](TEST-006.md) | Thử lại AG-096 (rail `1366×768`), AG-097 (màn `390 px`) sau PR #259, AG-098 (gói xuất Studio có `.DAT`); chỉ ghi, không sửa code | Xong (22/12, Claude làm thay, đạt; thêm AG-104) | `docs/test-log/thu-lai-ag-096-097-2026-12-22.md` |
| [TEST-007](TEST-007.md) | Chạy test và thử tay 4 PR Studio, .DAT (#263 bố trí từng họa tiết, #264 đổi khổ và nhảy size, #265 Studio .DAT 5 bước, #266 Studio 5 bước); chỉ ghi, không sửa code | Xong (22/12), 4 lỗi đã sửa | PR #268 |

Trạng thái: Giao, Đang làm, Review, Xong, Không làm. Chỉ Claude đổi trạng thái.

Laptop có thể chạy Antigravity theo lịch để tự nhận phiếu Giao đầu tiên: xem `scripts/antigravity/README.md`.

**Luật chung:** mỗi lúc chỉ chạy MỘT việc (dùng chung thư mục laptop); phiếu UI đang giao có file nào thì BUG-001 không đụng file đó. Không sửa lõi engine (`backend/engine/`: quét float, bảng mã, xuất BMP/.DAT) và không sửa `stitch-codes.json`, `option-lines.json`: để Claude. Không dùng logo, ảnh hay file khách (c19); chỉ mẫu tự vẽ trong `samples/`.

## Mẫu phiếu

Phiếu mới theo khung: tiêu đề `MÃ Việc`, rồi các mục đầu phiếu theo thứ tự sau.

- **Chuẩn xác:** theo mục 5 của `docs/tasks/START.md`.
- **Vì sao**, **Nguồn**, **Phạm vi** (nhánh `ag/<mã>`, số PR), **KHÔNG làm**, **Tiêu chí đạt**, **Sau khi sửa** (nếu có).
- **Bước cuối (Dash Knit):** bắt buộc ở mọi phiếu, ghi một dòng như bên dưới (David 17/12).

```text
chạy `python scripts/dash/sync_dash.py --fetch --prev .dash/in` rồi đăng các file trong `.dash/out/publish.json` lên Dash Knit, theo `scripts/dash/README.md` (cách Claude Code chạy). Không có công cụ đăng thì ghi "Dash Knit: chưa đăng" vào mô tả PR để luồng Dash Knit làm. Chi tiết: `docs/tasks/START.md` mục 4.
```
