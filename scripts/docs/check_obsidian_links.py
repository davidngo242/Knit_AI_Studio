"""Check that every relative link in docs/obsidian.md points to an existing file.

Run: python scripts/docs/check_obsidian_links.py   (exit 1 if a link is broken)
"""
import re
import sys
from pathlib import Path

PAGE = Path(__file__).resolve().parents[2] / "docs" / "obsidian.md"
LINK = re.compile(r"\]\(([^)\s]+)\)")

broken = []
for target in LINK.findall(PAGE.read_text(encoding="utf-8")):
    if re.match(r"[a-z]+://", target):
        continue
    path = target.split("#", 1)[0]
    if path and not (PAGE.parent / path).exists():
        broken.append(target)

for b in broken:
    print(f"broken link: {b}")
print(f"{len(broken)} broken")
sys.exit(1 if broken else 0)
