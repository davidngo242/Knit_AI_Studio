"""Sinh backend/engine/icons/icons.json (lưới 12G, 7G) từ icons.txt và font biểu tượng Noto Emoji đơn sắc.

    npm pack @fontsource/noto-emoji && tar xf fontsource-noto-emoji-*.tgz   # ra thư mục package/
    python scripts/dash/page/gen_brain_icons.py package/files
    python scripts/dash/page/gen_brain_icons.py package/files --sheet bang.png   # thêm bảng ảnh để xem mắt

Cần fonttools, brotli, opencv-python-headless, pillow (chỉ để sinh, app và trang không cần). Không gọi AI.
Nguồn hình: Noto Emoji, Copyright 2013 Google LLC, SIL Open Font License 1.1 (OFL-1.1). Hình nét mảnh được đổi
thành khối theo tỉ lệ mũi, nét trong khoét thành khe rộng một mũi; mũi đỡ sợi do engine thêm khi dùng (md.repair).
"""

from __future__ import annotations

import argparse
import io
import json
import sys
from pathlib import Path

import cv2
import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "backend"))
from engine import motif_draw as md  # noqa: E402
from engine import motif_shapes as ms  # noqa: E402
from engine.motif_blocks import float_limit, float_report  # noqa: E402

ICONS = HERE.parents[2] / "backend" / "engine" / "icons"
TXT, OUT = ICONS / "icons.txt", ICONS / "icons.json"
EM = 480  # cỡ dựng hình, pixel
SOLID = 0.27  # tỉ lệ mảng mực đặc từ mức này thì giữ nguyên nét vẽ, dưới mức này thì đổi thành bóng đặc
CREDIT = "Hình: Noto Emoji (Google), giấy phép SIL OFL 1.1, đã đổi thành lưới mũi"


def read_list() -> list[dict]:
    """Đọc danh sách, báo lỗi nếu hai hình trùng tên hoặc đè hình dựng sẵn mà không ghi "!"."""
    built = {a.lower() for p in md.PICTOGRAMS for a in (p.name, *p.aliases)}
    seen: dict[str, str] = {}
    out = []
    for ln in TXT.read_text(encoding="utf-8").splitlines():
        if not ln.strip() or ln.startswith("#"):
            continue
        ch, names, coarse = ln.split("|")
        al = []
        for raw in (n.strip() for n in names.split(",")):
            n = raw.lstrip("!")
            if n in built and not raw.startswith("!"):
                raise SystemExit(f"{ch} {n}: trùng hình dựng sẵn")
            more = [n, "trái " + n[4:]] if n.startswith("quả ") else [n]
            for m in more:
                if seen.setdefault(m, ch) != ch:
                    raise SystemExit(f"{ch} {m}: trùng tên với {seen[m]}")
                if m not in al:
                    al.append(m)
        out.append({"ch": ch, "aliases": al, "coarse": coarse.strip() == "7"})
    return out


class Glyphs:
    def __init__(self, folder: Path):
        from fontTools.ttLib import TTFont

        self.at: dict[int, bytes] = {}
        for f in sorted(folder.glob("noto-emoji-*-300-normal.woff2")):
            font = TTFont(f)
            font.flavor = None
            buf = io.BytesIO()
            font.save(buf)
            for c in font.getBestCmap():
                self.at.setdefault(c, buf.getvalue())
        self.stroke = self._stroke()

    def ink(self, ch: str) -> np.ndarray:
        from PIL import Image, ImageDraw, ImageFont

        im = Image.new("L", (800, 800))
        ImageDraw.Draw(im).text((120, 100), ch, fill=255, font=ImageFont.truetype(io.BytesIO(self.at[ord(ch)]), EM))
        b = np.asarray(im) > 127
        ys, xs = np.nonzero(b)
        return np.pad(b[ys.min():ys.max() + 1, xs.min():xs.max() + 1], 34).astype(np.uint8)

    def _stroke(self) -> float:
        """Bề dày nét của bộ hình, đo trên hình chỉ có nét (xe đạp)."""
        b = self.ink("🚲")
        d = cv2.distanceTransform(b, cv2.DIST_L2, 5)
        return float(2 * np.median(d[cv2.erode(b, _ell(3)) == 1]) + 2)


def _ell(k: int) -> np.ndarray:
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))


def _odd(v: float) -> int:
    return int(v) | 1


def to_grid(b: np.ndarray, stroke: float, wales: int, asp: float) -> list[list[int]]:
    """Nét vẽ → lưới 0/1 rộng hoặc cao tối đa `wales` kim (hàng nhân tỉ lệ mũi)."""
    def grow(m, to):
        k = int(round(to - stroke)) + 1
        return cv2.dilate(m, _ell(k)) if k > 1 else m

    bg = b.copy()
    cv2.floodFill(bg, None, (0, 0), 2)
    sil = (bg != 2).astype(np.uint8)  # bóng đặc: mọi chỗ nền ngoài không chảy vào được
    ys, xs = np.nonzero(sil)
    u = max(np.ptp(ys), np.ptp(xs)) / wales + 1e-6  # pixel một mũi
    core = _ell(_odd(stroke * 1.8))
    solid = cv2.dilate(cv2.erode(b, core), core) & b  # mảng mực đặc, còn lại là nét
    line = b & (1 - solid)
    if solid.sum() / sil.sum() > SOLID:
        img = solid | grow(line, u * 1.05)
    else:
        kk = max(3, _odd(u * 0.9))
        thin = sil & (1 - cv2.dilate(cv2.erode(sil, _ell(kk)), _ell(kk + 2)))
        fat = sil | grow(thin, u * 1.05)  # râu, chân: dày ít nhất một mũi
        inner = cv2.erode(sil, _ell(_odd(2 * stroke + 2)))
        cut = grow(line & inner, u) | (solid & inner)
        cut &= cv2.erode(sil, _ell(_odd(1.7 * u)))  # chừa viền ngoài
        img = fat & (1 - cut)
    ys, xs = np.nonzero(img)
    img = img[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    h, w = img.shape
    u = max(h, w) / wales
    size = max(3, int(w / u + 0.5)), max(3, int(h / u * asp + 0.5))
    g = cv2.resize(img.astype(np.float32), size, interpolation=cv2.INTER_AREA) >= 0.5
    ys, xs = np.nonzero(g)
    return g[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(int).tolist()


def pack(g: list[list[int]]) -> str:
    """Lưới → "rộng:hàng,hàng" với mỗi hàng là số hệ 36 (bit cao là kim trái)."""
    def b36(n: int) -> str:
        s = ""
        while True:
            n, r = divmod(n, 36)
            s = "0123456789abcdefghijklmnopqrstuvwxyz"[r] + s
            if not n:
                return s

    return f"{len(g[0])}:" + ",".join(b36(int("".join(map(str, row)), 2)) for row in g)


def build(folder: Path) -> tuple[dict, list]:
    font = Glyphs(folder)
    icons, shown = [], []
    for d in read_list():
        ink = font.ink(d["ch"])
        it = {"name": d["aliases"][0], "aliases": d["aliases"]}
        for gauge in ("12G", "7G") if d["coarse"] else ("12G",):
            g = to_grid(ink, font.stroke, md.size_of(gauge)["max"], ms.aspect(gauge))
            fixed = md.repair(g, gauge)
            if not (fixed.checks["ok"] and float_report(np.asarray(fixed.cells), float_limit(gauge)).ok):
                raise SystemExit(f"{it['name']} {gauge}: không qua bộ kiểm")
            it[gauge] = pack(g)
            shown.append((f"{it['name']} {gauge}", fixed.cells, ms.aspect(gauge)))
        icons.append(it)
    return {"credit": CREDIT, "license": "OFL-1.1", "source": "npm @fontsource/noto-emoji", "icons": icons}, shown


def sheet(shown: list, path: Path, cols: int = 14) -> None:
    from PIL import Image, ImageDraw, ImageFont

    cw, ch = 176, 190
    im = Image.new("RGB", (cols * cw, -(-len(shown) // cols) * ch), "white")
    dr = ImageDraw.Draw(im)
    font = ImageFont.truetype("DejaVuSans.ttf", 13)
    for i, (name, g, asp) in enumerate(shown):
        x, y = i % cols * cw + 6, i // cols * ch + 4
        s = min(156 / len(g[0]), 158 * asp / len(g))
        a = np.where(np.asarray(g)[..., None] == 1, np.uint8([31, 58, 95]), np.uint8([239, 230, 210])).astype(np.uint8)
        im.paste(Image.fromarray(a).resize((int(len(g[0]) * s), int(len(g) * s / asp)), Image.NEAREST), (x, y + 19))
        dr.text((x, y), name, fill="#222", font=font)
    im.save(path)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("fonts", type=Path, help="thư mục files/ của gói @fontsource/noto-emoji")
    ap.add_argument("--sheet", type=Path)
    a = ap.parse_args()
    data, shown = build(a.fonts)
    rows = ",\n".join(json.dumps(i, ensure_ascii=False, separators=(",", ":")) for i in data.pop("icons"))
    head = json.dumps(data, ensure_ascii=False)[:-1]
    OUT.write_text(f'{head}, "icons": [\n{rows}\n]}}\n', encoding="utf-8")
    if a.sheet:
        sheet(shown, a.sheet)
    print(f"{rows.count(chr(10)) + 1} hình, {len(shown)} lưới → {OUT.name}, {OUT.stat().st_size} B")


if __name__ == "__main__":
    main()
