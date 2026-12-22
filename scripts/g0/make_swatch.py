"""Build a one-piece 12G density swatch .DAT from a sleeve that was already knitted (22/12/2026).

    python scripts/g0/make_swatch.py "MAU 10.DAT" OUT_DIR

Source: MAU 10 piece 3 (sleeve). It starts and ends on the same 134 needles, so the swatch needs no
new kind of row. From the bottom:

* rows 0-68 of the source: start, 1x1 rib, first plain row
* plain rows, each a copy of source row 70 or 71 (same Option Line; L1/R1 keep alternating 6, 7)
* rows 426-440 of the source: last plain rows and the finish

A frame of eyelets (code 6, as the source knits on its 7 rows) marks 100 needles x 100 rows, one
eyelet every 10. Everything the source has outside the piece is left out. The tool stops when the
source does not have the expected rows. Status: thử nghiệm, chưa dệt kiểm chứng.
"""
from __future__ import annotations

import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "backend"))

from engine import dat_check, dat_split  # noqa: E402
from engine.dat_io import DatImage, read_dat, read_dat_file, write_checked  # noqa: E402
from engine.dat_text import find_pieces  # noqa: E402

PIECE, SIZE = 3, (185, 441)      # find_pieces number and needles x rows of the source sleeve
FIRST, NEEDLES = 25, 134         # needles in work at both ends of the sleeve
BOTTOM_ROWS = 69                 # source rows 0-68
PLAIN = {0: 70, 1: 71}           # row parity -> source row to repeat
TOP_FROM = 426                   # source rows 426-440
PLAIN_ROWS = 185                 # odd, so the carriage direction still alternates at the top join
FRAME, STEP = 100, 10            # needles and rows between opposite sides of the eyelet frame
FRAME_X, FRAME_ROW = FIRST + 17, 111
KNIT, EYELET = 1, 6


def source_rows() -> list[int]:
    """Source row of every swatch row, bottom first."""
    rows = list(range(BOTTOM_ROWS))
    rows += [PLAIN[k % 2] for k in range(BOTTOM_ROWS, BOTTOM_ROWS + PLAIN_ROWS)]
    return rows + list(range(TOP_FROM, SIZE[1]))


def eyelets() -> list[tuple[int, int]]:
    """(needle in the bed area, row from the bottom) of every eyelet."""
    marks = range(0, FRAME + 1, STEP)
    out = {(FRAME_X + d, FRAME_ROW + r) for d in marks for r in (0, FRAME)}
    out |= {(FRAME_X + d, FRAME_ROW + r) for d in (0, FRAME) for r in marks}
    return sorted(out)


def build(src: DatImage) -> DatImage:
    part = dat_split.plan_split(src).part(PIECE)
    p, (x0, y0, x1, _) = part.piece, part.box
    if (p.width, p.height) != SIZE or not part.developed:
        raise ValueError(f"piece {PIECE} is {p.width} x {p.height}, expected {SIZE} without package colours")
    bottom = p.y + p.height - 1
    bed = src.cells[p.y:p.y + p.height, p.x:p.x + p.width][::-1]  # row 0 = first knitted row
    plain = np.zeros(p.width, np.uint8)
    plain[FIRST:FIRST + NEEDLES] = KNIT
    for k in (BOTTOM_ROWS - 1, *PLAIN.values(), *range(TOP_FROM, TOP_FROM + 4)):
        if not np.array_equal(bed[k], plain):
            raise ValueError(f"source row {k} is not a plain row on needles {FIRST}-{FIRST + NEEDLES - 1}")

    rows = source_rows()
    cells = np.zeros_like(src.cells)
    for k, s in enumerate(rows):
        cells[bottom - k, x0:x1] = src.cells[bottom - s, x0:x1]
    # width row and the empty row under it
    top = bottom - len(rows) + 1
    cells[top - (p.y - y0):top, x0:x1] = src.cells[y0:p.y, x0:x1]
    for x, k in eyelets():
        cells[bottom - k, p.x + x] = EYELET
    return DatImage(src.header, src.palette, cells, src.compressed)


def verify(src: DatImage, out: DatImage) -> None:
    """Independent of :func:`build`: every swatch row must be a row the source knits."""
    a = next(q for q in find_pieces(src) if q.index == PIECE)
    (b,) = find_pieces(out)
    if (b.x, b.width, b.y + b.height) != (a.x, a.width, a.y + a.height):
        raise AssertionError("piece moved on the needle bed")
    x0, x1 = a.x - 40, a.x + a.width + 40
    known = {src.cells[y, x0:x1].tobytes() for y in range(a.y, a.y + a.height)}
    left, right = a.x - 2, a.x + a.width
    previous = None
    for y in range(b.y + b.height - 1, b.y - 1, -1):
        row = out.cells[y, x0:x1].copy()
        if not np.array_equal(out.cells[y, left:left + 1], out.cells[y, right:right + 1]):
            raise AssertionError(f"L1 and R1 differ at y={y}")
        direction = int(out.cells[y, left])
        if direction == previous or direction not in (6, 7):
            raise AssertionError(f"carriage direction does not alternate at y={y}")
        previous = direction
        if row.tobytes() not in known:  # only the eyelet rows may be new, and only by their eyelets
            row[40:-40][row[40:-40] == EYELET] = KNIT
            if direction != 7 or row.tobytes() not in known:
                raise AssertionError(f"row y={y} is not in the source")


def main() -> int:
    if len(sys.argv) != 3:
        print(__doc__)
        return 2
    src = read_dat_file(sys.argv[1])
    out = build(src)
    data = write_checked(out)
    verify(src, read_dat(data))
    report = dat_check.check_dat(read_dat(data), dat_check.load_limits("12G"), name="MIENG-DO-12G.DAT")
    folder = Path(sys.argv[2])
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / "MIENG-DO-12G.DAT"
    path.write_bytes(data)
    print(f"{path}: {NEEDLES} needles x {len(source_rows())} rows, {len(eyelets())} eyelets")
    print(dat_check.format_report(report))
    return 0 if report.ok else 1


if __name__ == "__main__":
    sys.exit(main())
