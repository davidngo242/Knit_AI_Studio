# Graphify trong KnitAI Studio

Graphify (Apache-2.0) dựng bản đồ code (hàm, lớp, ai gọi ai) để Claude Code tra thay vì đọc nhiều file. Chỉ dùng phần phân tích code và đề mục Markdown: chạy trên máy, không gọi model, không tốn token.

- Nguồn: bản sao riêng `davidngo242/graphify`, nhánh `release-0.9.130` (khớp gói PyPI `graphifyy` 0.9.130). Bản gốc: `Graphify-Labs/graphify`.
- Gói PyPI đúng tên là `graphifyy` (hai chữ y). Các gói tên gần giống không phải của họ.

## Tự cài khi mở Claude Code

Không cần gõ lệnh. Mỗi lần mở phiên Claude Code trong repo, hook `scripts/graphify/session_start.sh` chạy:

1. Máy chưa có Graphify thì cài từ bản sao riêng `git+https://github.com/davidngo242/graphify@release-0.9.130`. Dùng `uv tool install` nếu máy có `uv`; không có thì tạo môi trường riêng ở `~/.cache/knitai-graphify/venv` (cần Python 3.11.5 trở lên).
2. Không cài được từ bản sao riêng (máy chưa đăng nhập GitHub cho git, hoặc phiên Claude Code trên web không với tới repo riêng tư) thì cài `graphifyy==0.9.130` từ PyPI và in một dòng báo.
3. Có Graphify rồi thì chạy `gfy.sh update` ở nền: `graphify update .` rồi `link_api.py` nối API (xem dưới). Lần đầu cài mất khoảng 10 giây đến 1 phút, các lần sau gần như tức thì.

Trong phiên, mỗi lần Claude Code sửa file (Edit, Write), hook `PostToolUse` chạy lại bước 3 ở nền (khoảng 1–2 giây, có khóa nên các lượt không đè nhau), để bản đồ không cũ.

Cài lỗi thì phiên vẫn chạy bình thường, chỉ thiếu bản đồ. Log cài ở `~/.cache/knitai-graphify/install.log`. Tắt hook: đặt biến môi trường `KNITAI_GRAPHIFY=0`.

## Cài tay (nếu cần)

```powershell
uv tool install "git+https://github.com/davidngo242/graphify@release-0.9.130"
bash scripts/graphify/gfy.sh update
```

Máy chưa đăng nhập GitHub cho git thì dùng `uv tool install graphifyy==0.9.130`. Kết quả nằm ở `graphify-out/` (đã có trong `.gitignore`).

## Đã cài sẵn trong repo

- `.claude/skills/graphify/`: skill `/graphify` cho Claude Code.
- `.claude/settings.json`: hook mở phiên (tự cài, cập nhật bản đồ), hook cập nhật sau khi sửa file, và hook nhắc Claude Code tra bản đồ trước khi grep hoặc đọc file code. Hook nhắc tối đa 5 lần mỗi phiên (khoảng 1.000 token). Máy chưa cài `graphify` thì các hook im lặng.
- `scripts/graphify/gfy.sh`: tìm và chạy `graphify` ở nơi đã cài. Lệnh Bash không có grep/rg/find/sed/awk và lệnh đọc file không phải code thì bỏ qua ngay bằng bash, không khởi động Python (6 ms thay vì 75 ms mỗi lệnh, đo trên Linux).
- `scripts/graphify/session_start.sh`: tự cài.
- `scripts/graphify/link_api.py`: Graphify đọc từng ngôn ngữ riêng nên không thấy giao diện gọi backend qua HTTP. Script này thêm một nút cho mỗi đường API (vd `POST /api/commands/plan`) và cạnh `calls` từ hàm frontend tới hàm xử lý FastAPI. Chạy lại sau mỗi lần cập nhật, chỉ thay phần do nó thêm (`_origin: knitai-api`).
- `.claude/CLAUDE.md`: quy tắc dùng bản đồ.
- `.graphifyignore`: bản đồ có code và đề mục Markdown của `docs/STATE.md`, `docs/g0/`, `docs/ky-thuat/`, `docs/thong-so-may/` (đọc một mục bằng `graphify section "<đề mục>"`). Phần còn lại của `docs/`, ảnh, `.DAT`, mẫu khách ở ngoài.

Spec là HTML nên không có trong bản đồ. Đọc theo mục bằng `python scripts/spec_section.py b2` (chỉ phần chữ: mục A1 khoảng 6 KB thay vì 154 KB HTML).

## Gỡ

Xóa khối `hooks` trong `.claude/settings.json`, thư mục `.claude/skills/graphify/` và `scripts/graphify/`, file `.claude/CLAUDE.md`, rồi `uv tool uninstall graphifyy` và xóa `~/.cache/knitai-graphify/`.
