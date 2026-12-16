#!/usr/bin/env bash
# Run the graphify CLI wherever session_start.sh installed it.
# Used by the Claude Code hooks in .claude/settings.json. Never fails:
# if graphify is missing it prints nothing and exits 0.
VENV="$HOME/.cache/knitai-graphify/venv"
for c in "$(command -v graphify 2>/dev/null)" \
         "$HOME/.local/bin/graphify" "$HOME/.local/bin/graphify.exe" \
         "$VENV/bin/graphify" "$VENV/Scripts/graphify.exe"; do
  if [ -n "$c" ] && [ -x "$c" ]; then
    "$c" "$@" 2>/dev/null
    exit 0
  fi
done
exit 0
