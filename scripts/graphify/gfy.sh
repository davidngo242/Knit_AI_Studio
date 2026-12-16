#!/usr/bin/env bash
# Run the graphify CLI wherever session_start.sh installed it.
# Used by the Claude Code hooks in .claude/settings.json. Never fails:
# if graphify is missing it prints nothing and exits 0.
#
# Extra subcommands of this wrapper (not graphify's own):
#   update [PATH]   graphify update, then link UI API calls to FastAPI handlers (link_api.py)
#   refresh         the same update in the background; returns at once (PostToolUse hook)
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$HERE/../.." && pwd)}"
VENV="$HOME/.cache/knitai-graphify/venv"

# Hook fast path: decide in bash whether graphify has anything to say, so most
# tool calls (pytest, git, npm, reading a .json) do not start Python at all.
# graphify still makes the final call on what reaches it.
if [ "$1" = "hook-guard" ] && { [ "$2" = "search" ] || [ "$2" = "read" ]; }; then
  [ -f "$ROOT/graphify-out/graph.json" ] || exit 0
  IN="$(cat)"
  if [ "$2" = "search" ]; then
    re='(^|[^A-Za-z0-9_.-])(grep|egrep|fgrep|zgrep|rg|ripgrep|find|fd|ack|ag|sed|awk)([^A-Za-z0-9_-]|$)|"tool_name" *: *"Grep"'
  else
    re='\.(py|ts|tsx|js|jsx|mjs|cjs|sh|ps1|cs|md)"'
  fi
  [[ "$IN" =~ $re ]] || exit 0
fi

find_graphify() {
  for c in "$(command -v graphify 2>/dev/null)" \
           "$HOME/.local/bin/graphify" "$HOME/.local/bin/graphify.exe" \
           "$VENV/bin/graphify" "$VENV/Scripts/graphify.exe"; do
    if [ -n "$c" ] && [ -x "$c" ]; then echo "$c"; return 0; fi
  done
  return 1
}

find_python() {
  for p in python3 python py; do
    if command -v "$p" >/dev/null 2>&1 && \
       "$p" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 8) else 1)' 2>/dev/null; then
      echo "$p"; return 0
    fi
  done
  return 1
}

G="$(find_graphify)" || exit 0

case "$1" in
  update)
    shift
    "$G" update "${@:-.}"
    PY="$(find_python)" && "$PY" "$HERE/link_api.py" "${1:-.}" 2>/dev/null
    exit 0
    ;;
  refresh)
    ( cd "$ROOT" && nohup bash "$HERE/gfy.sh" update . >/dev/null 2>&1 & ) >/dev/null 2>&1
    exit 0
    ;;
  hook-guard)
    if [ -n "${IN+x}" ]; then
      printf '%s' "$IN" | "$G" "$@" 2>/dev/null
    else
      "$G" "$@" 2>/dev/null
    fi
    exit 0
    ;;
esac

"$G" "$@" 2>/dev/null
exit 0
