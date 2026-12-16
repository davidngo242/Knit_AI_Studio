# Graphify trong KnitAI Studio

Graphify (Apache-2.0) dựng bản đồ code (hàm, lớp, ai gọi ai) để Claude Code tra thay vì đọc nhiều file. Chỉ dùng phần phân tích code: chạy trên máy, không gọi model, không tốn token.

- Nguồn: bản sao riêng `davidngo242/graphify`, nhánh `release-0.9.130` (khớp gói PyPI `graphifyy` 0.9.130). Bản gốc: `Graphify-Labs/graphify`.
- Gói PyPI đúng tên là `graphifyy` (hai chữ y). Các gói tên gần giống không phải của họ.

## Cài trên máy (một lần)

Cần Python 3.11 trở lên và `uv`.

```powershell
uv tool install "git+https://github.com/davidngo242/graphify@release-0.9.130"
```

Nếu máy chưa đăng nhập GitHub cho git (repo bản sao là riêng tư), cài bản cùng phiên bản từ PyPI:

```powershell
uv tool install graphifyy==0.9.130
```

## Dựng bản đồ (trong thư mục repo)

```powershell
graphify update .
graphify hook install   # tùy chọn: tự cập nhật bản đồ sau mỗi commit
```

Kết quả nằm ở `graphify-out/` (đã có trong `.gitignore`). Sau `git pull` chạy lại `graphify update .`.

## Đã cài sẵn trong repo

- `.claude/skills/graphify/`: skill `/graphify` cho Claude Code.
- `.claude/settings.json`: hook nhắc Claude Code tra bản đồ trước khi grep/đọc file. Máy chưa cài `graphify` thì hook im lặng.
- `.claude/CLAUDE.md`: quy tắc dùng bản đồ.
- `.graphifyignore`: loại tài liệu, ảnh, `.DAT`, mẫu khách để bản đồ chỉ có code.

## Gỡ

Xóa khối `hooks` trong `.claude/settings.json`, thư mục `.claude/skills/graphify/`, file `.claude/CLAUDE.md`, rồi `uv tool uninstall graphifyy`.
