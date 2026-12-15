#!/usr/bin/env python3
"""G0 lan-3 .DAT files, kept as a thin wrapper around backend/engine/dat_io.py (P1, 15/12/2026).

The format, the LZSS encoder (byte-identical to KnitPaint A-51) and both write modes now live in
``backend/engine/dat_io.py``; see that module and docs/ky-thuat/03-dinh-dang-file.md 2.1-2.4a.
This script only rebuilds the three G0 lan-3 test files and converts one BMP, as before.

Usage:
  write_dat.py out_dir                builds the 3 G0 lan-3 files from samples/bmp
  write_dat.py --bmp in.bmp out.DAT   converts one 8-bit BMP (codes kept)
Every file is decoded again and compared byte by byte (body) and cell by cell before it is kept.
"""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "backend"))

from engine import dat_io  # noqa: E402
from engine.dat_io import SIG, lzss_decode, lzss_encode, lzss_literal  # noqa: E402,F401


def read_bmp8(path):
    """(rows top first as lists, 256 RGB colours), as the G0 script returned them."""
    cells, pal = dat_io.read_bmp8(path)
    return cells.tolist(), pal


def body(rows, pal):
    return dat_io.new_dat(rows, pal).body()


def build(rows, pal, literal=False):
    return dat_io.write_dat(dat_io.new_dat(rows, pal), literal=literal)


def write_checked(path, rows, pal, literal=False):
    img = dat_io.new_dat(rows, pal)
    dat = dat_io.write_checked(img, literal=literal)
    Path(path).write_bytes(dat)
    print(f"{os.path.basename(path)}: {img.width}x{img.height} codes {sorted(img.codes())} {len(dat)} B, round-trip OK")


def make_a(rows_b, pal):
    """64x32, only codes 1..5: bg 1, border 2, mark 3, four blocks 2,3,4,5 (5th block slot left as bg)."""
    h, w = len(rows_b), len(rows_b[0])
    rows = [[1] * w for _ in range(h)]
    for x in range(w):
        rows[0][x] = rows[h - 1][x] = 2
    for y in range(h):
        rows[y][0] = rows[y][w - 1] = 2
    for x in range(2, 6):
        rows[2][x] = 3
    for y in range(2, 8):
        rows[y][2] = 3
    for k, code in enumerate((2, 3, 4, 5)):
        x0 = 8 + 10 * k
        for y in range(12, 30):
            for x in range(x0, x0 + 8):
                rows[y][x] = code
    return rows


if __name__ == "__main__":
    if sys.argv[1] == "--bmp":
        rows, pal = read_bmp8(sys.argv[2])
        write_checked(sys.argv[3], rows, pal)
        sys.exit()
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    src = ROOT / "samples" / "bmp"
    rows_b, pal_b = read_bmp8(src / "calibration_8bit_idx1.bmp")
    write_checked(os.path.join(out, "1_calibration_ma1-5.DAT"), make_a(rows_b, pal_b), pal_b)
    write_checked(os.path.join(out, "2_calibration_8bit_idx1.DAT"), rows_b, pal_b)
    write_checked(os.path.join(out, "3_calibration_ma1-5_literal.DAT"), make_a(rows_b, pal_b), pal_b, literal=True)
