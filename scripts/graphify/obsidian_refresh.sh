#!/usr/bin/env bash
# Refresh the Obsidian map of the code (no AI, no tokens).
# Run after pulling new code:  bash scripts/graphify/obsidian_refresh.sh
# 1) gfy.sh update .   -> rebuild graphify-out/graph.json from the code (AST only)
# 2) gfy.sh export obsidian --dir graphify-out/obsidian -> notes + graph.canvas
# graphify-out/ is gitignored, so nothing here ever reaches a commit.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="${CLAUDE_PROJECT_DIR:-$(cd "$HERE/../.." && pwd)}"
cd "$ROOT"
OUT="graphify-out/obsidian"

bash scripts/graphify/gfy.sh update .
[ -f graphify-out/graph.json ] || { echo "no graphify-out/graph.json; see docs/graphify.md" >&2; exit 1; }
bash scripts/graphify/gfy.sh export obsidian --dir "$OUT"
echo "notes: $(find "$OUT" -name '*.md' | wc -l) in $OUT"
