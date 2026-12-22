"""Sinh lại danh sách hình dựng sẵn trong brain-draw.js từ backend/engine/pictograms.py.

    python scripts/dash/page/gen_brain_draw.py          # ghi đè khối /*PICTO*/ ... /*/PICTO*/
    python scripts/dash/page/gen_brain_draw.py --check  # chỉ kiểm, lệch thì trả mã 1
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
JS = Path(__file__).resolve().parent / "brain-draw.js"
A, B = "/*PICTO*/", "/*/PICTO*/"


def data() -> list[dict]:
    sys.path.insert(0, str(ROOT / "backend"))
    from engine.pictograms import ART  # noqa: E402

    out = []
    for chunk in ART.split("@")[1:]:
        lines = [ln.strip() for ln in chunk.strip().splitlines() if ln.strip()]
        pid, name, aliases, sym = (lines[0].split("|") + ["", "", ""])[:4]
        names = [a.strip() for a in [name, *aliases.split(",")] if a.strip()]
        out.append({"id": pid, "name": name, "aliases": list(dict.fromkeys(names)), "sym": sym == "sym",
                    "shapes": [json.loads(ln) for ln in lines[1:]]})
    return out


def block() -> str:
    rows = ",\n".join("    " + json.dumps(d, ensure_ascii=False, separators=(",", ":")) for d in data())
    return A + "const SHAPES = [\n" + rows + ",\n  ];" + B


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    src = JS.read_text(encoding="utf-8")
    new = re.sub(re.escape(A) + r".*?" + re.escape(B), lambda _: block(), src, count=1, flags=re.S)
    if a.check:
        ok = new == src
        print("brain-draw.js khớp pictograms.py" if ok else "brain-draw.js lệch pictograms.py: chạy gen_brain_draw.py")
        return 0 if ok else 1
    JS.write_text(new, encoding="utf-8")
    print(f"{len(data())} hình → {JS.name}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
