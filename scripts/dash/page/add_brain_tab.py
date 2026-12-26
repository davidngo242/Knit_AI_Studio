"""Thêm (hoặc thay) tab "Bộ não AI" vào index.html của Dash Knit.

Trang Dash Knit chỉ sống trong artifact (index.html, kd2.js... không có trong repo). Nguồn tab nằm ở
scripts/dash/page/: brain_tab.html (nút trên thanh bên + khối section), brain.js, brain_kb.js,
brain-draw.js, brain.css, brain.json (phần "Cần anh" và bảng khả năng), brain_motifs.json, brain_kb.json và brain_fit.json (xuất bằng export_brain_data.py).

    python scripts/dash/page/add_brain_tab.py INDEX_HTML_ĐANG_CÓ [--out .dash/page]

Ghi ra thư mục --out: index.html (đã chèn tab), các file brain*.js/css, data/brain*.json và publish.json
(danh sách {as, path} cho publish_files, mode patch). Chạy lại nhiều lần vẫn cho cùng kết quả: khối cũ
nằm giữa các dấu <!-- brain:... --> được thay, không chèn thêm lần nữa. Không đụng phần khác của trang.
"""

from __future__ import annotations

import argparse
import json
import re
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
NAV_A, NAV_B = "<!-- brain:nav -->", "<!-- /brain:nav -->"
SEC_A, SEC_B = "<!-- brain:section -->", "<!-- /brain:section -->"
CSS_TAG = '<link rel="stylesheet" href="brain.css">'
JS_TAG = '<script src="brain.js"></script>'
KB_TAG = '<script src="brain_kb.js"></script>'
DRAW_TAG = '<script src="brain-draw.js"></script>'


def _parts() -> tuple[str, str]:
    src = (HERE / "brain_tab.html").read_text(encoding="utf-8")
    nav = src.split("<!--NAV-->", 1)[1].split("<!--SECTION-->", 1)[0].strip()
    sec = src.split("<!--SECTION-->", 1)[1].strip()
    return nav, sec


def _put(html: str, a: str, b: str, body: str, before: str) -> str:
    block = f"{a}\n{body}\n{b}"
    if a in html and b in html:
        return re.sub(re.escape(a) + r".*?" + re.escape(b), lambda _: block, html, count=1, flags=re.S)
    if before not in html:
        raise SystemExit(f"Không tìm thấy chỗ chèn: {before!r}")
    return html.replace(before, block + "\n" + before, 1)


def patch(html: str) -> str:
    nav, sec = _parts()
    html = _put(html, NAV_A, NAV_B, nav, " </nav>")
    html = _put(html, SEC_A, SEC_B, sec, "</main>")
    if CSS_TAG not in html:
        html = html.replace("</head>", CSS_TAG + "\n</head>", 1)
    for tag in (KB_TAG, DRAW_TAG, JS_TAG):  # brain.js nạp cuối vì gọi hai file kia
        html = html.replace(tag + "\n", "")
    html = html.replace("</body>", f"{KB_TAG}\n{DRAW_TAG}\n{JS_TAG}\n</body>", 1)
    return html


ICONS = HERE.parents[2] / "backend" / "engine" / "icons" / "icons.json"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("index", type=Path, help="index.html hiện tại của trang (tải bằng read_file)")
    ap.add_argument("--out", type=Path, default=Path(".dash/page"))
    a = ap.parse_args()
    out = a.out.resolve()
    (out / "data").mkdir(parents=True, exist_ok=True)
    (out / "index.html").write_text(patch(a.index.read_text(encoding="utf-8")), encoding="utf-8")
    for n in ("brain.js", "brain_kb.js", "brain-draw.js", "brain.css"):
        shutil.copyfile(HERE / n, out / n)
    for n in ("brain.json", "brain_motifs.json", "brain_kb.json", "brain_fit.json"):
        json.loads((HERE / n).read_text(encoding="utf-8"))  # kiểm JSON hợp lệ trước khi đăng
        shutil.copyfile(HERE / n, out / "data" / n)
    shutil.copyfile(ICONS, out / "data" / "brain_icons.json")
    names = ("index.html", "brain.js", "brain_kb.js", "brain-draw.js", "brain.css", "data/brain.json", "data/brain_motifs.json", "data/brain_kb.json", "data/brain_fit.json", "data/brain_icons.json")
    files = [{"as": n, "path": str(out / n)} for n in names]
    (out / "publish.json").write_text(json.dumps(files, ensure_ascii=False, indent=1), encoding="utf-8")
    print("\n".join(f"{f['as']}: {Path(f['path']).stat().st_size} B" for f in files))


if __name__ == "__main__":
    main()
