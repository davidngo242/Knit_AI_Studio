#!/usr/bin/env python3
"""Print one section of the spec HTML as plain text, so an agent reads a few KB instead of the whole file.

The spec (docs/spec-knit-ai-design.html) is about 480 KB on ~1,300 lines, some lines over 100 KB
(embedded figures). A section's text is usually 1-30 KB. Scripts, styles and SVG are skipped.

    python scripts/spec_section.py b2            # section #b2
    python scripts/spec_section.py a5 p4         # several sections
    python scripts/spec_section.py --list        # every id with its title and text size
    python scripts/spec_section.py --file docs/ky-thuat/tai-lieu-ky-thuat.html --list  # build it first (build_ky_thuat_html.py)

A heading id (<h2 id="b2">) runs to the next heading of the same or a higher level.
Any other element id (<div id="t1">) covers that element only.
Standard library only.
"""
from __future__ import annotations

import argparse
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_FILE = ROOT / "docs" / "spec-knit-ai-design.html"

SKIP = {"script", "style", "svg", "noscript", "template"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
BLOCK = {"p", "div", "section", "article", "li", "ul", "ol", "table", "tr", "thead", "tbody",
         "h1", "h2", "h3", "h4", "h5", "h6", "pre", "blockquote", "details", "summary", "figure",
         "figcaption", "header", "footer", "dl", "dt", "dd", "main", "aside", "nav"}
HEADING = re.compile(r"^h([1-6])$")


class _Sections(HTMLParser):
    """One pass over the file: collects the text under every element that has an id."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.depth = 0
        self.skip_depth: int | None = None
        self.open: list[dict] = []      # sections still collecting text
        self.done: list[dict] = []      # in document order
        self.order = 0

    # -- helpers -----------------------------------------------------------
    def _emit(self, s: str) -> None:
        for sec in self.open:
            sec["parts"].append(s)

    def _close_headings(self, level: int) -> None:
        keep = []
        for sec in self.open:
            if sec["level"] is not None and sec["level"] >= level:
                self.done.append(sec)
            else:
                keep.append(sec)
        self.open = keep

    # -- parser callbacks --------------------------------------------------
    def handle_starttag(self, tag, attrs):
        if self.skip_depth is not None:
            if tag not in VOID:
                self.depth += 1
            return
        if tag in SKIP:
            self.skip_depth = self.depth
            self.depth += 1
            return
        m = HEADING.match(tag)
        if m:
            self._close_headings(int(m.group(1)))
        a = dict(attrs)
        if tag == "img" and a.get("alt"):
            self._emit(f" [hình: {a['alt']}] ")
        if tag in BLOCK or tag == "br":
            self._emit("\n")
        if tag in ("td", "th"):
            self._emit(" | ")
        if tag == "li":
            self._emit("- ")
        if m:
            self._emit("#" * int(m.group(1)) + " ")
        sid = a.get("id")
        if sid and tag not in VOID:
            self.order += 1
            self.open.append({
                "id": sid, "tag": tag, "order": self.order,
                "level": int(m.group(1)) if m else None,
                "depth": self.depth, "parts": ["#" * int(m.group(1)) + " " if m else ""],
            })
        if tag not in VOID:
            self.depth += 1

    def handle_startendtag(self, tag, attrs):
        if tag not in VOID:
            # <div/> style self-closing: treat as open + close.
            self.handle_starttag(tag, attrs)
            self.handle_endtag(tag)
        else:
            self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag):
        if tag in VOID:
            return
        self.depth -= 1
        if self.skip_depth is not None:
            if self.depth <= self.skip_depth:
                self.skip_depth = None
            return
        if tag in BLOCK:
            self._emit("\n")
        keep = []
        for sec in self.open:
            if sec["level"] is None and self.depth <= sec["depth"]:
                self.done.append(sec)
            else:
                keep.append(sec)
        self.open = keep

    def handle_data(self, data):
        if self.skip_depth is None:
            self._emit(data)

    def finish(self) -> list[dict]:
        self.close()
        self.done.extend(self.open)
        self.open = []
        out = sorted(self.done, key=lambda s: s["order"])
        for s in out:
            s["text"] = _tidy("".join(s["parts"]))
        return out


def _tidy(text: str) -> str:
    lines = []
    for line in text.splitlines():
        line = re.sub(r"[ \t ]+", " ", line).strip()
        line = re.sub(r"^\| ", "", line)
        if line in ("", "|", "-"):
            if lines and lines[-1] != "":
                lines.append("")
            continue
        lines.append(line)
    return "\n".join(lines).strip() + "\n"


def parse(path: Path) -> list[dict]:
    p = _Sections()
    p.feed(path.read_text(encoding="utf-8"))
    return p.finish()


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Print spec sections as plain text.")
    ap.add_argument("ids", nargs="*", help="section ids, e.g. b2 a5 p4 (case-insensitive, # optional)")
    ap.add_argument("--file", type=Path, default=DEFAULT_FILE, help="HTML file (default: the spec)")
    ap.add_argument("--list", action="store_true", help="list ids with title and text size")
    args = ap.parse_args(argv)

    path = args.file if args.file.is_absolute() else (Path.cwd() / args.file)
    if not path.is_file():
        path = ROOT / args.file
    if not path.is_file():
        print(f"spec_section: file not found: {args.file}", file=sys.stderr)
        return 2
    sections = parse(path)
    out = sys.stdout
    if hasattr(out, "reconfigure"):
        out.reconfigure(encoding="utf-8")

    if args.list or not args.ids:
        for s in sections:
            first = s["text"].lstrip("# ").splitlines()[0] if s["text"].strip() else ""
            out.write(f"{s['id']:<14} {len(s['text']):>7}  {first[:70]}\n")
        return 0

    by_id = {s["id"].lower(): s for s in sections}
    missing = 0
    for want in args.ids:
        s = by_id.get(want.lstrip("#").lower())
        if s is None:
            print(f"spec_section: no id '{want}' in {path.name} (try --list)", file=sys.stderr)
            missing += 1
            continue
        out.write(s["text"])
        out.write("\n")
    return 1 if missing else 0


if __name__ == "__main__":
    sys.exit(main())
