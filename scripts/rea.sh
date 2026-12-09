#!/usr/bin/env bash
# REA (reverse engineering) helper for KnitAI. Linux x64 / cloud sessions.
# Only for analysis of software the team holds a licence for (see docs/tham-khao/rea-dich-nguoc.md).
# Tools go to $REA_TOOLS_DIR (default ~/.cache/knitai-rea), never into the repo.
#
# Usage:
#   scripts/rea.sh setup                          install JDK 25 + Ghidra 12.2 (once)
#   scripts/rea.sh doctor                         check readiness
#   scripts/rea.sh info   <file>                  file metadata, no Ghidra needed
#   scripts/rea.sh search <file> <regex>          search strings (first run analyzes: ~2 min)
#   scripts/rea.sh procs  <file> <regex>          search procedure names
#   scripts/rea.sh xrefs  <file> <addr>           references to an address
#   scripts/rea.sh decompile <file> <addr>        pseudo-code of the function at addr
#   scripts/rea.sh run <rea-args...>              any other rea command (env already set)
# Analysis snapshot is cached next to the tools, so repeat calls on one file are fast.
set -euo pipefail

TOOLS="${REA_TOOLS_DIR:-$HOME/.cache/knitai-rea}"
JDK_VER="25.0.1+8"; JDK_FILE="OpenJDK25U-jdk_x64_linux_hotspot_25.0.1_8.tar.gz"
JDK_URL="https://github.com/adoptium/temurin25-binaries/releases/download/jdk-25.0.1%2B8/$JDK_FILE"
GH_DIR="ghidra_12.2_PUBLIC"
GH_URL="https://github.com/NationalSecurityAgency/ghidra/releases/download/Ghidra_12.2_build/ghidra_12.2_PUBLIC_20261016.zip"

setup_env() {
  export JAVA_HOME="$TOOLS/jdk-$JDK_VER"
  export GHIDRA_INSTALL_DIR="$TOOLS/$GH_DIR"
  export GHIDRA_HEADLESS_MAXMEM="${GHIDRA_HEADLESS_MAXMEM:-3G}"
  export PATH="$JAVA_HOME/bin:$PATH"
}
rea() { npx --yes rea-agents@latest "$@"; }
snap() { echo "$TOOLS/snap/$(sha1sum "$1" | cut -c1-12).snap"; }

cmd="${1:-help}"; shift || true
case "$cmd" in
  setup)
    [ "$(uname -s)-$(uname -m)" = "Linux-x86_64" ] || { echo "Chi ho tro Linux x64 (Windows: cai Ghidra tay, xem docs)" >&2; exit 1; }
    mkdir -p "$TOOLS/snap"; cd "$TOOLS"
    [ -d "jdk-$JDK_VER" ] || { curl -fsSL -o jdk.tgz "$JDK_URL" && tar xzf jdk.tgz && rm jdk.tgz; }
    if [ ! -d "$GH_DIR" ]; then
      curl -fsSL -o gh.zip "$GH_URL"
      python3 -I -c "import zipfile;zipfile.ZipFile('gh.zip').extractall('.')" && rm gh.zip
    fi
    chmod +x "$GH_DIR"/support/* "$GH_DIR"/ghidraRun "$GH_DIR"/Ghidra/Features/Decompiler/os/*/* 2>/dev/null || true
    setup_env; rea doctor --provider ghidra --json | python3 -I -c "import sys,json;d=json.load(sys.stdin);print('healthy:',d.get('healthy'))"
    ;;
  doctor) setup_env; rea doctor --provider ghidra --json ;;
  info)   rea inspect-artifact "$1" --json ;;
  search) setup_env; rea search "$1" --pattern "$2" --mode regex --provider ghidra --snapshot "$(snap "$1")" --format json ;;
  procs)  setup_env; rea search "$1" --kind procedures --pattern "$2" --mode regex --provider ghidra --snapshot "$(snap "$1")" --format json ;;
  xrefs)  setup_env; rea xrefs "$1" "$2" --provider ghidra --snapshot "$(snap "$1")" --format json ;;
  decompile) setup_env; rea decompile "$1" "$2" --provider ghidra --snapshot "$(snap "$1")" --format json ;;
  run)    setup_env; rea "$@" ;;
  *) sed -n 2,16p "$0" ;;
esac
