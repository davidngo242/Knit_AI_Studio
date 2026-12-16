"""Read KnitPaint ``.DAT`` drawings and save them as PNG (P2, week-2 plan).

``dat2png`` turns one ``.DAT`` file, or a whole folder of old drawings, into PNG pictures and a
read report. It is the base of the pre-machine checks (P5): every old drawing that was knitted
OK must read without error here before the checks run on it.

The PNG shows the drawing as KnitPaint shows it on screen:

* orientation: row 0 of the picture is the top row (the last knitted row); the file stores the
  bottom row first (``dat_io.rle_decode`` turns it round);
* colours: the palette inside the ``.DAT`` (the colour of code ``c`` at slot ``c ^ 1``), so a
  file saved from a BMP shows the BMP colours and a Jacquard/Miss file shows KnitPaint's default
  256 colours;
* one stitch = one pixel (``scale`` repeats each stitch as a ``scale`` x ``scale`` block).

The picture is an 8-bit palette PNG whose pixel value **is** the stitch code, so no code is lost
even when two codes share the same RGB; :func:`png_codes` reads the codes back.

CLI::

    python -m engine.dat2png FILE_OR_FOLDER [...] -o OUT_DIR [--scale N] [--no-png]

Folders are searched recursively for ``*.dat`` (any case). ``OUT_DIR`` gets one PNG per file and
``dat2png_report.csv`` / ``dat2png_report.json``. Exit code 1 when any file could not be read.
"""

from __future__ import annotations

import argparse
import csv
import io
import json
import struct
import sys
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, PngImagePlugin

from engine import dat_io
from engine.dat_io import DatImage, read_dat

SPECIAL_FROM = 100  # codes >= 100 are control codes or special colours, not stitch codes
PACKAGE_FROM = 200  # codes >= 200 are Package Software registered colours (Free Color Mode): each file
# defines their meaning with its own base pattern, so there is no shared table (docs/ky-thuat/03 s2.6)
MAX_PIXELS = 1 << 28  # largest PNG this tool writes (4096 x 8192 at scale 2 fits)
REPORT_FIELDS = (
    "file", "ok", "error", "width", "height", "compressed", "n_codes",
    "stitch_codes", "special_codes", "package_codes", "png",
)


def palette_rgb(img: DatImage) -> np.ndarray:
    """``(256, 3)`` uint8: the colour of every code as stored in the ``.DAT`` (slot ``code ^ 1``)."""
    pal = np.frombuffer(img.palette, dtype=np.uint8)[:768].reshape(3, 256).T
    return pal[np.arange(256) ^ 1].copy()


def to_image(img: DatImage, scale: int = 1) -> Image.Image:
    """Palette (``P``) image: pixel value = stitch code, palette = the ``.DAT`` colours."""
    if not isinstance(scale, int) or scale < 1:
        raise ValueError("scale must be a whole number >= 1")
    if img.width * img.height * scale * scale > MAX_PIXELS:
        raise ValueError(f"{img.width} x {img.height} at scale {scale} is too large for one PNG")
    cells = img.cells
    if scale > 1:
        cells = np.repeat(np.repeat(cells, scale, axis=0), scale, axis=1)
    out = Image.fromarray(np.ascontiguousarray(cells, dtype=np.uint8), "P")
    out.putpalette(palette_rgb(img).tobytes())
    return out


def to_png(img: DatImage, scale: int = 1, source: str | None = None) -> bytes:
    """PNG bytes of :func:`to_image`; the source name and status label go in text chunks."""
    info = PngImagePlugin.PngInfo()
    info.add_text("Software", "KnitAI dat2png")
    info.add_text("knitai:status", dat_io.STATUS_LABEL)
    info.add_text("knitai:size", f"{img.width}x{img.height}")
    info.add_text("knitai:scale", str(scale))
    if source:
        info.add_text("knitai:source", source)
    buf = io.BytesIO()
    to_image(img, scale).save(buf, "PNG", pnginfo=info, optimize=False)
    return buf.getvalue()


def dat_to_png(data: bytes, scale: int = 1, source: str | None = None) -> bytes:
    return to_png(read_dat(data), scale, source)


def png_codes(png: bytes, scale: int = 1) -> np.ndarray:
    """Stitch codes of a PNG written by :func:`to_png` (one cell per ``scale`` x ``scale`` block)."""
    im = Image.open(io.BytesIO(png))
    if im.mode != "P":
        raise ValueError("not a palette PNG written by dat2png")
    arr = np.asarray(im)
    return arr[::scale, ::scale].copy() if scale > 1 else arr.copy()


# --------------------------------------------------------------------------- report

@dataclass
class DatReport:
    """What reading one ``.DAT`` gave (or why it failed)."""

    file: str
    ok: bool
    error: str = ""
    width: int = 0
    height: int = 0
    compressed: bool | None = None
    codes: dict[int, dict] = field(default_factory=dict)  # code -> {"cells": n, "rgb": [r, g, b]}
    png: str = ""

    @property
    def stitch_codes(self) -> list[int]:
        return [c for c in sorted(self.codes) if c < SPECIAL_FROM]

    @property
    def special_codes(self) -> list[int]:
        return [c for c in sorted(self.codes) if c >= SPECIAL_FROM]

    @property
    def package_codes(self) -> list[int]:
        """Subset of special codes that are registered package colours (not expanded by KnitAI)."""
        return [c for c in self.special_codes if c >= PACKAGE_FROM]

    def row(self) -> dict:
        return {
            "file": self.file,
            "ok": self.ok,
            "error": self.error,
            "width": self.width,
            "height": self.height,
            "compressed": "" if self.compressed is None else self.compressed,
            "n_codes": len(self.codes),
            "stitch_codes": " ".join(map(str, self.stitch_codes)),
            "special_codes": " ".join(map(str, self.special_codes)),
            "package_codes": " ".join(map(str, self.package_codes)),
            "png": self.png,
        }

    def to_dict(self) -> dict:
        d = self.row()
        d["stitch_codes"] = self.stitch_codes
        d["special_codes"] = self.special_codes
        d["package_codes"] = self.package_codes
        d["codes"] = {str(c): v for c, v in sorted(self.codes.items())}
        return d


def describe(img: DatImage, name: str) -> DatReport:
    pal = palette_rgb(img)
    values, counts = np.unique(img.cells, return_counts=True)
    codes = {int(c): {"cells": int(n), "rgb": [int(v) for v in pal[c]]} for c, n in zip(values, counts)}
    return DatReport(file=name, ok=True, width=img.width, height=img.height,
                     compressed=img.compressed, codes=codes)


def read_report(path: Path, name: str | None = None) -> tuple[DatReport, DatImage | None]:
    """Read one file; a broken file gives ``ok=False`` and the reason, never an exception."""
    name = name or path.name
    try:
        img = read_dat(path.read_bytes())
    except (dat_io.DatFormatError, OSError, ValueError, struct.error) as e:
        return DatReport(file=name, ok=False, error=f"{type(e).__name__}: {e}"), None
    return describe(img, name), img


def find_dat(paths) -> list[tuple[Path, str]]:
    """``(path, name)`` of every ``.dat`` file; folders are searched recursively, sorted by name.
    ``name`` is the folder name + the path inside it (the file name for a single file)."""
    out: list[tuple[Path, str]] = []
    for p in map(Path, paths):
        if p.is_dir():
            found = sorted(q for q in p.rglob("*") if q.is_file() and q.suffix.lower() == ".dat")
            out += [(q, f"{p.resolve().name}/{q.relative_to(p).as_posix()}") for q in found]
        else:
            out.append((p, p.name))
    return out


def _png_name(name: str, used: set[str]) -> str:
    stem = name[: -len(Path(name).suffix)] if Path(name).suffix else name
    base = stem.replace("/", "__") + ".png"
    out, k = base, 2
    while out.lower() in used:
        out = f"{base[:-4]}_{k}.png"
        k += 1
    used.add(out.lower())
    return out


def convert(paths, out_dir, scale: int = 1, write_png: bool = True) -> list[DatReport]:
    """Read every ``.DAT`` under ``paths``; write PNGs (unless ``write_png`` is False) and the
    CSV/JSON report into ``out_dir``. Returns one report per file, in order."""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    reports: list[DatReport] = []
    used: set[str] = set()
    for path, name in find_dat(paths):
        rep, img = read_report(path, name)
        if img is not None and write_png:
            try:
                png_name = _png_name(name, used)
                (out_dir / png_name).write_bytes(to_png(img, scale, source=name))
                rep.png = png_name
            except ValueError as e:
                rep.error = f"PNG not written: {e}"
        reports.append(rep)
    with open(out_dir / "dat2png_report.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=REPORT_FIELDS)
        w.writeheader()
        for r in reports:
            w.writerow(r.row())
    summary = {
        "status": dat_io.STATUS_LABEL,
        "files": len(reports),
        "read_ok": sum(r.ok for r in reports),
        "read_failed": sum(not r.ok for r in reports),
        "scale": scale,
        "reports": [r.to_dict() for r in reports],
    }
    (out_dir / "dat2png_report.json").write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")
    return reports


# --------------------------------------------------------------------------- CLI

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        prog="python -m engine.dat2png",
        description=f"Read KnitPaint .DAT files and save PNG pictures + a read report ({dat_io.STATUS_LABEL})",
    )
    ap.add_argument("inputs", nargs="+", help=".DAT files or folders (searched recursively)")
    ap.add_argument("-o", "--out", required=True, help="output folder for PNGs and the report")
    ap.add_argument("--scale", type=int, default=1, help="pixels per stitch (default 1)")
    ap.add_argument("--no-png", action="store_true", help="only read and write the report")
    args = ap.parse_args(argv)
    if args.scale < 1:
        ap.error("--scale must be >= 1")

    reports = convert(args.inputs, args.out, scale=args.scale, write_png=not args.no_png)
    for r in reports:
        if r.ok:
            special = f", codes >= {SPECIAL_FROM}: {r.special_codes}" if r.special_codes else ""
            if r.package_codes:
                special += f" (>= {PACKAGE_FROM}: package registered colours, not expanded)"
            note = f"  ({r.error})" if r.error else ""
            print(f"OK   {r.file}: {r.width} x {r.height}, codes {r.stitch_codes}{special}{note}")
        else:
            print(f"FAIL {r.file}: {r.error}")
    failed = sum(not r.ok for r in reports)
    print(f"{len(reports)} file(s), {len(reports) - failed} read, {failed} failed -> {args.out}")
    if not reports:
        print("no .DAT file found", file=sys.stderr)
        return 1
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
