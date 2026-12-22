#!/usr/bin/env bash
# One-command setup of the Obsidian + Graphify reading environment on a new machine.
#   bash scripts/setup_obsidian.sh
# Idempotent: safe to run again. Never commits, never deletes, no AI calls.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$HERE/.." && pwd)"
cd "$ROOT"

# 1) keep .obsidian/ out of git (local only)
EXC="$(git rev-parse --git-path info/exclude)"
grep -qxF ".obsidian/" "$EXC" 2>/dev/null || echo ".obsidian/" >> "$EXC"

# 2) hide the generated map from Obsidian search and Graph View (merge, keep other keys)
mkdir -p .obsidian
PY=""; for c in python python3 py; do "$c" -c "" >/dev/null 2>&1 && { PY="$c"; break; }; done; [ -n "$PY" ] || { echo "python not found" >&2; exit 1; }
"$PY" - <<'PYEOF'
import json, pathlib
p = pathlib.Path(".obsidian/app.json")
txt = p.read_text(encoding="utf-8").strip() if p.exists() else ""
d = json.loads(txt) if txt else {}
want = ["graphify-out/", "node_modules/", "frontend/.next/", "customer/"]
cur = d.get("userIgnoreFilters", [])
d["userIgnoreFilters"] = cur + [w for w in want if w not in cur]
p.write_text(json.dumps(d, indent=2, ensure_ascii=False) + chr(10), encoding="utf-8")
PYEOF

# 3) account-level rule for every Claude project (append once)
CM="$HOME/.claude/CLAUDE.md"
mkdir -p "$HOME/.claude"
grep -qs "Graphify để tìm, Obsidian để đọc" "$CM" || cat >> "$CM" <<'MD'

- Graphify để tìm, Obsidian để đọc: trong repo có `graphify-out/graph.json` thì tra bản đồ trước (`graphify def/callers/outline`, hoặc `bash scripts/graphify/gfy.sh ...`) rồi mới grep; người đọc mở Obsidian theo `docs/obsidian.md` của repo đó (nếu có). Không chạy `/graphify .` trên cả repo (tốn hạn mức).
MD

# 4) build the code map (installs graphify first if the session hook has not)
CLAUDE_PROJECT_DIR="$ROOT" bash scripts/graphify/session_start.sh >/dev/null 2>&1 || true
bash scripts/graphify/obsidian_refresh.sh

# 5) Obsidian itself: winget if present, else print the link. Never download an .exe by hand here.
if command -v obsidian >/dev/null 2>&1 || [ -d "${LOCALAPPDATA:-/nonexistent}/Programs/Obsidian" ] || [ -d "/Applications/Obsidian.app" ]; then
  echo "Obsidian: found."
elif command -v winget >/dev/null 2>&1; then
  winget install --id Obsidian.Obsidian -e --accept-package-agreements --accept-source-agreements || echo "winget failed; get Obsidian from https://obsidian.md"
else
  echo "Obsidian: NOT installed. Get it from https://obsidian.md"
fi
echo "Done. Open Obsidian > Open folder as vault > $ROOT"
