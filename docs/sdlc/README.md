# SDLC KnitAI: mục lục và điểm cần David chốt

Quy trình: `.claude/skills/sdlc/SKILL.md`. Mục tiêu: bản dùng thử nội bộ 04/12/2026.

| File | Vai | Nội dung |
|---|---|---|
| `01-ba-user-stories.md` | BA | User story US-01..US-10 + tiêu chí nghiệm thu |
| `03-test-plan-e2e.md` | Test | Kế hoạch test, ca E2E, dữ liệu mẫu |
| `04-qa-review-checklist.md` | QA, Reviewer | Checklist nghiệm thu chất lượng và review code |
| `05-enduser-scenarios.md` | End-user | Kịch bản cho thợ không biết vẽ |
| `01-ba-yeu-cau.md` | BA | Yêu cầu của mốc dùng thử v0.4 (03/12) |
| `ho-so-moc.md` | 6 vai còn lại | Hồ sơ mốc: kết quả từng vai của bản dùng thử v0.4 (gộp 6 file nhỏ ngày 22/12) |

## Mâu thuẫn và rủi ro trong spec (cần David chốt)

> **Ghi chú 09/12/2026:** danh sách dưới đây là ảnh chụp ngày 03/12, phần lớn đã chốt (12G đã vào spec, lưu trữ chuyển local-first...). Trạng thái hiện hành xem spec mục P1, bảng "Mâu thuẫn và rủi ro"; không cập nhật song song ở đây.

1. **14G hay 12G.** Spec trên `main` vẫn ghi 14G; bản 2.3 (nhánh `claude/project-thread-05m8v6`) đã đổi sang 12G và thêm mô hình 3 tầng. Chưa merge thì mọi người đọc spec sai. Test plan này dùng 7G và 12G; cần merge spec 2.3 trước khi cập nhật B4.
2. **Spec A3 (4 màn hình, Wizard) lệch prototype** (Thư viện, Tạo mới, Studio 2 chế độ, Cài đặt, Xuất). Chốt 03/12 của David chưa vào spec: cần ghi vào A3 và A5.
3. **IN3/IN4 ("AI sinh 3–4 phương án", "tạo hoa văn từ mô tả") mâu thuẫn quyết định "không dùng API trả phí".** Bộ luật tích hợp không sinh được hình mới. Đề xuất cho 04/12: "3 phương án" = biến thể tất định (bảng màu khác, ngưỡng số màu/làm sạch khác, kiểu khử nhiễu khác) từ ảnh/mẫu có sẵn, UI ghi đúng "Bộ luật", không gọi là AI sinh ảnh. Sinh hoa văn từ chữ mô tả chỉ qua Gemini/Claude/Ollama khi người dùng kết nối; không có kết nối thì ẩn hoặc hiện "cần kết nối AI". Nếu không chốt, nút "Mô tả" sẽ là chỗ hứa quá.
4. **Tên "AI" cho phần tư vấn.** Tư vấn bằng bộ luật phải hiện nguồn ("Bộ luật tích hợp"), không để thợ tưởng là mô hình đã học xưởng.
5. **Ngưỡng float chưa có số thật** (`pending_workshop`; Lmax mặc định 5, 12G tạm 5–7). Demo trước đó cho thấy 12G float 6 thì chữ cao 14 hàng luôn float dài. Nghiệm thu 04/12 chỉ kiểm "áp ngưỡng đúng và báo đúng chỗ", không kiểm "ngưỡng đúng với máy xưởng".
6. **EX4 chưa nạp thử CAD thật** (8-bit idx hay 24-bit vẫn "Chờ nạp thử CAD"). Không ai trong cloud kiểm được. Cổng "dùng thực tế" cần David nạp thử ít nhất 1 gói vào KnitPaint/APEX3 và xưởng dệt thử.
7. **"Dùng thực tế và tung sản phẩm ngày mai"** quá rộng so với 4–6 tuần của spec. Đề xuất định nghĩa: 04/12 = bản dùng thử nội bộ cho David và 1–2 người xưởng, đủ luồng ảnh → lưới → kiểm lỗi → gói BMP + phiếu; chưa phải bản tung cho khách. IN1 (kéo 4 góc), IN6 (tách nền) hạ xuống "Nên có/Có thể".
8. **Thư viện lưu ở đâu.** Spec không nói. Đề xuất: thư mục/SQLite trên máy chạy backend, một xưởng, không đăng nhập (đúng quyết định "nội bộ, không SaaS"). Không có sao lưu thì mất mẫu khi đổi máy: ghi vào rủi ro.
9. **Ảnh khách:** thư viện sẽ chứa ảnh khách; thư mục dữ liệu phải nằm ngoài git (`customer/` hoặc `data/` trong `.gitignore`).
10. **Mô phỏng sợi (EX3)** chỉ là hiển thị; đừng để nó được hiểu là mô phỏng máy chạy (đó là v1.5).
