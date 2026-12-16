#!/usr/bin/env bash
# Claude Code SessionStart hook: make sure graphify is installed, then
# refresh the code map in the background. Never blocks or fails the session.
# Set KNITAI_GRAPHIFY=0 to turn it off.
[ "${KNITAI_GRAPHIFY:-1}" = "0" ] && exit 0

FORK="git+https://github.com/davidngo242/graphify@release-0.9.130"
PYPI="graphifyy==0.9.130"
DIR="$HOME/.cache/knitai-graphify"
VENV="$DIR/venv"
LOG="$DIR/install.log"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$HERE/../.." && pwd)}"
mkdir -p "$DIR" 2>/dev/null

has_graphify() {
  command -v graphify >/dev/null 2>&1 && return 0
  for c in "$HOME/.local/bin/graphify" "$HOME/.local/bin/graphify.exe" \
           "$VENV/bin/graphify" "$VENV/Scripts/graphify.exe"; do
    [ -x "$c" ] && return 0
  done
  return 1
}

find_python() {
  for p in python3 python py; do
    if command -v "$p" >/dev/null 2>&1 && \
       "$p" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 11, 5) else 1)' 2>/dev/null; then
      echo "$p"; return 0
    fi
  done
  return 1
}

# install SPEC -> 0 on success. uv tool first, else a private venv.
install_spec() {
  if command -v uv >/dev/null 2>&1; then
    uv tool install --force "$1" >>"$LOG" 2>&1 && return 0
  fi
  PY="$(find_python)" || return 1
  [ -d "$VENV" ] || "$PY" -m venv "$VENV" >>"$LOG" 2>&1 || return 1
  VPY="$VENV/bin/python"; [ -x "$VPY" ] || VPY="$VENV/Scripts/python.exe"
  "$VPY" -m pip install --quiet --upgrade "$1" >>"$LOG" 2>&1
}

if ! has_graphify; then
  echo "--- $(date) install" >>"$LOG"
  if GIT_TERMINAL_PROMPT=0 install_spec "$FORK"; then
    :
  elif install_spec "$PYPI"; then
    echo "graphify: could not install from the private fork, installed $PYPI from PyPI instead."
  else
    echo "graphify: install failed (see $LOG); working without the code map."
    exit 0
  fi
fi

# Refresh the code map (AST only, no model calls) without holding the session.
( cd "$ROOT" && nohup bash "$HERE/gfy.sh" update . >/dev/null 2>&1 & ) >/dev/null 2>&1
exit 0
