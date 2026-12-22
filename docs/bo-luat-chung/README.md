# Bộ luật chung (bản nháp, chờ David duyệt)

Phần quy tắc không riêng KnitAI, tách ra để đặt ở tầng tài khoản một lần, dự án nào cũng dùng. Chưa ghi vào `~/.claude` máy nào. Luật riêng dệt kim (7G/12G, `.DAT`, `customer/`, Antigravity, spec, Dash Knit) vẫn ở lại repo KnitAI.

## Cái gì vào đâu
| Bản nháp | Đặt vào | Ghi chú |
|---|---|---|
| `CLAUDE.md` (3,2 KB) | `~/.claude/CLAUDE.md` | Cách làm, mức xác nhận, báo cáo 3 mục, một việc một phiên, cách dùng Graphify, nguyên tắc đổi quy tắc |
| `skills/grill-me/` | `~/.claude/skills/grill-me/` | Đã bỏ tham chiếu KnitAI; chỉ chạy khi gõ `/grill-me` |
| `diagram-design` | Tài khoản Claude (Customize › Skills) | Đã cài 22/12/2026 bản rút gọn 187 file (giới hạn tải lên 200); bản đủ 340 file ở `~/.claude/skills/diagram-design/` trên laptop và trong git tại `cad2d4a`. Đã gỡ khỏi repo |

Không đưa lên tầng tài khoản: `graphify`, `sdlc`, `ui-ux-pro-max`, `impeccable` (nặng hoặc riêng dự án; cài theo dự án), `rea`, `dash-sync` (riêng KnitAI).

## Nạp sẵn mỗi phiên
Tầng tài khoản thêm khoảng 3,2 KB. Bản CLAUDE.md của KnitAI (3,5 KB) sau này có thể bỏ các dòng trùng (tiếng Việt ngắn gọn, báo cáo 3 mục, xác nhận chung) để không nạp hai lần; chưa làm, vì không sửa `CLAUDE.md` của repo trong việc này.

## Quyền khác nhau giữa tầng tài khoản và KnitAI
Tầng tài khoản ghi "push, mở PR, merge: chờ đồng ý, trừ khi CLAUDE.md dự án cho quyền sẵn". KnitAI đã cho quyền sẵn (03/12/2026) nên không đổi hành vi. Dự án mới không có dòng cấp quyền thì Claude sẽ hỏi trước khi push.

## Dự án mới: dùng Graphify (5 dòng)
1. Chép `scripts/graphify/gfy.sh` và `session_start.sh` từ repo KnitAI sang `scripts/graphify/` của dự án. Không chép `link_api.py` (chỉ nối React với FastAPI của KnitAI; thiếu file thì `gfy.sh` bỏ qua).
2. Trong `.claude/settings.json` của dự án, thêm khối `hooks` ở dưới.
3. Thêm vào `.gitignore`: `graphify-out/`.
4. Mở phiên Claude Code trong repo: hook tự cài Graphify (cần Python 3.11.5 trở lên) và dựng bản đồ khoảng 1 phút, không gọi model. Đặt `KNITAI_GRAPHIFY=0` để tắt.
5. Container cloud mở ngoài thư mục repo thì hook không chạy: `CLAUDE_PROJECT_DIR=$PWD bash scripts/graphify/session_start.sh` rồi `bash scripts/graphify/gfy.sh update .`.

```json
"hooks": {
  "PostToolUse": [{ "matcher": "Edit|Write|MultiEdit|NotebookEdit",
    "hooks": [{ "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/scripts/graphify/gfy.sh\" refresh || true", "timeout": 10 }] }],
  "SessionStart": [{ "matcher": "startup|resume",
    "hooks": [{ "type": "command", "command": "bash \"$CLAUDE_PROJECT_DIR/scripts/graphify/session_start.sh\" || true", "timeout": 300 }] }]
}
```

Lưu ý: tên thư mục cache `~/.cache/knitai-graphify` và biến `KNITAI_GRAPHIFY` còn mang tên KnitAI; dùng chung một bản cài giữa các dự án được, chỉ là tên. Chưa đổi tên để không đụng script đang chạy.
