# Phiếu việc UI

Đợt 1 (08/12/2026): chỉ sửa lỗi hiển thị và độ dễ dùng, vì lúc đó `main` đóng băng tính năng (c18). Từ 15/12/2026 David gỡ c18; phiếu UI mới chỉ nhận việc có trong kế hoạch tuần 2 (`../../g0/ke-hoach-tuan-2-phan-mem-truoc-xuong.md`).

| Mã | Màn | Trạng thái | Việc |
|---|---|---|---|
| [UI-001](UI-001.md) | Studio | Xong (PR 54) | Thanh công cụ tràn ngang ở màn laptop |
| [UI-002](UI-002.md) | Khung app trên điện thoại | Không làm | Thanh trên và thanh điều hướng dưới bị vỡ |
| [UI-003](UI-003.md) | Studio trên điện thoại | Không làm | Điều khiển chiếm quá nửa màn, lưới bị ép |
| [UI-004](UI-004.md) | Thư viện (tiếng Anh) | Xong (PR 92) | Nhãn sản phẩm, chi tiết còn tiếng Việt |
| [UI-005](UI-005.md) | Menu, Studio, Xuất xưởng | Xong (PR 92) | Tên dài bị cắt và gãy giữa chữ |
| [UI-006](UI-006.md) | Studio, Xuất xưởng, Thư viện, toàn app | Xong (PR 105) | Tách màu thương hiệu/trạng thái, nền CAD xám và tối, 4 trạng thái hệ thống, phông local |
| [UI-007](UI-007.md) | Studio, menu | Xong (PR 114) | Chữ nhỏ dưới 11px và tương phản thấp (quét Impeccable, 10 mục) |
| [UI-008](UI-008.md) | Xuất xưởng | Xong (PR 212) | Màn “Ghi chữ vào bo cổ” (tuần 2, cắt được nếu trễ) |
| [UI-AUDIT](UI-AUDIT.md) | Toàn app | Xong (PR #220; sửa ở PR #222) | Rà giao diện trước buổi xưởng 19/12, chỉ ghi lỗi vào `ISSUES.md`, không sửa code |
| [UI-009](UI-009.md) | Thư viện, Ghi chữ .DAT | Review | Kiểm trước khi lên máy (P5): API rồi khóa nút tải khi có lỗi đỏ (Cần cho G1) |
| [UI-010](UI-010.md) | Xuất xưởng | Xong (22/12) | Gói xuất có `.DAT` đủ lớp màu và lớp mũi, phiếu đọc số từ file (Cần cho G1) |
| [UI-011](UI-011.md) | Studio, Tạo mới | Nháp | Mẫu con và chữ lấy từ backend, chữ đúng kim cho UAT-01 (Cần cho G1) |
| [UI-012](UI-012.md) | Tạo mới, Studio, Xuất xưởng | Nháp | Nối dựng lưới (xong 23/12, Claude làm) và kiểm lỗi (vào bước 1 gộp bộ luật) sang engine Python |
| [UI-013](UI-013.md) | Thư viện | Nháp | Nhập `.DAT` cũ của xưởng để biến tấu, UAT-03 (Nên, chờ David chốt) |

Trạng thái: Nháp, Giao, Đang làm, Review, Xong, Không làm. Nháp là phiếu viết sẵn chưa giao: Antigravity không nhận, David chọn thì Claude đổi sang Giao (UI-009, 011..013 từ bảng soát `docs/ui-ux/soat-app-vs-backend.md`, 18/12/2026). App chỉ dùng trên máy tính (David chốt 08/12/2026). Chỉ Claude đổi trạng thái.

**Luật tránh đè nhau:** khi một phiếu đang giao (Giao, Đang làm, Review), Claude không sửa các file ghi trong phiếu đó. Antigravity làm lần lượt từng phiếu, PR trước merge xong mới làm phiếu sau.
