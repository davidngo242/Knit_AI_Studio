"""Write one Studio piece as a ``.DAT`` drawing that keeps both layers, and read them back (AG-098).

A KnitPaint cell holds one stitch code, so a yarn colour and a stitch cannot share a cell. The drawing
is therefore written the way a developed jacquard is: **every knitted row takes one line per yarn
colour**, bottom line first, and Option Line R3 of the line says which carrier knits it. MAU 9 piece 1
of the workshop (knitted OK, David 22/12) is drawn like this (docs/ky-thuat/03 s2.7).

On the line of a colour:

* needles that show the colour hold their code of the stitch layer (1, 2, 4, 6 ...);
* needles that show another colour hold 16 (miss), the yarn floats behind them;
* a tuck (11/12) of the stitch layer on a needle the yarn floats past is the catch stitch: it goes on
  the line of the floating yarn, and the colour of the needle keeps its knit code. A tuck that no yarn
  floats past is an ordinary tuck of the needle's own colour;
* needles outside the piece hold 0.

R3 is a carrier combination index (1 = first colour), the technician maps it to real carriers. The other
Option Line columns are left at 0 and no backing (birdseye, ladder, bag) is drawn: both are for KnitPaint.

:func:`read_layers` rebuilds the colour and the stitch layer from the drawing alone. :func:`write_piece`
does not return a file it cannot read back exactly, and the tech sheet counts from what was read.

Status: **thử nghiệm, chưa dệt kiểm chứng**. Not opened in KnitPaint yet.
"""

from __future__ import annotations

import colorsys
from dataclasses import dataclass, field

import numpy as np

from engine import dat_check
from engine.dat2png import SPECIAL_FROM
from engine.dat_io import DatImage, new_dat, read_dat, write_checked
from engine.dat_text import OL_WIDTH, DatTextError, find_pieces

MISS_CODE = 16
MISS = (0, MISS_CODE)             # no yarn in the needle
TUCK = (11, 12)
NO_YARN = (*MISS, 80, 90, 99)     # misses, pure transfers and the links process code
MARGIN = 4                        # empty cells around the frame
MAX_FRAME = (4096, 8192)          # needles, lines: the KnitPaint frame of the workshop drawings
NONE = -1                         # colour of a cell without a stitch
# Table 1 colours already listed in docs/ky-thuat/02 s3; colours are for the eye only
_RGB = {0: (0, 0, 0), 1: (255, 0, 0), 2: (0, 255, 0), 3: (255, 255, 0), 4: (0, 0, 255), 5: (255, 0, 255),
        6: (0, 255, 255), 11: (255, 103, 189), 12: (144, 108, 180), 16: (81, 255, 222), 99: (127, 0, 0)}


class DatLayersError(ValueError):
    """The piece cannot be written as a drawing; the message is for the user (Vietnamese)."""


@dataclass
class Layers:
    """What a drawing says about one piece. Row 0 is the top row, as in the rest of the engine."""

    colors: np.ndarray    # colour index (R3 - 1), NONE where no yarn is knitted
    stitches: np.ndarray  # stitch code, 0 outside the piece
    under: np.ndarray     # knit code of the needle where a catch tuck lies over it, else 0
    lines: int            # lines of the drawing
    line_beds: list[tuple[int, np.ndarray]] = field(repr=False, default_factory=list)  # (colour, codes)

    @property
    def rows(self) -> int:
        return int(self.colors.shape[0])

    def floats(self, limit: int) -> list[int]:
        """Lengths of the floats longer than ``limit``: needles a yarn passes between two of its own
        stitches or tucks, cut where the piece is open (as ``find_floats``)."""
        out = []
        for _, bed in self.line_beds:
            at = np.flatnonzero(~np.isin(bed, NO_YARN))
            for i in np.flatnonzero(np.diff(at) - 1 > limit):
                gap = bed[at[i] + 1:at[i + 1]]
                cuts = np.concatenate(([-1], np.flatnonzero(gap == 0), [gap.size]))
                out += [int(n) for n in np.diff(cuts) - 1 if n > limit]
        return out

    def catch_on_other_bed(self) -> int:
        """Catch tucks laid on the bed opposite to the loop of the needle: over code 1 the catch is 11, over
        code 2 it is 12, else the loop has to be transferred first (docs/ky-thuat/02 s2.1)."""
        front, back = np.isin(self.under, (1, 51)), np.isin(self.under, (2, 52))
        return int(((front & (self.stitches == 12)) | (back & (self.stitches == 11))).sum())


# --------------------------------------------------------------------------- write

def _floats_past(yarn: np.ndarray, inside: np.ndarray, limit: int) -> tuple[np.ndarray, np.ndarray]:
    """Needles between two stitches of one yarn, and those that lie in a float longer than ``limit``."""
    past, long = np.zeros_like(yarn), np.zeros_like(yarn)
    at = np.flatnonzero(yarn)
    for a, b in zip(at[:-1], at[1:]):
        if b - a < 2:
            continue
        run = np.arange(a + 1, b)
        for part in np.split(run, np.flatnonzero(np.diff(inside[run].astype(np.int8))) + 1):
            if inside[part[0]]:
                past[part] = True
                long[part] = part.size > limit
    return past, long


def _course(colors: np.ndarray, stitches: np.ndarray, base: np.ndarray, limit: int) -> list[tuple[int, np.ndarray]]:
    """``(colour, codes)`` of every line of one knitted row, in knitting order."""
    inside = stitches != 0
    tuck = np.isin(stitches, TUCK)
    yarn = {int(c): (colors == c) & ~np.isin(stitches, NO_YARN) for c in np.unique(colors[inside])}
    passing = {c: _floats_past(y, inside, limit) for c, y in yarn.items()}
    any_long = np.zeros_like(inside)
    any_past = np.zeros_like(inside)
    for past, long in passing.values():
        any_past |= past
        any_long |= long
    lines = []
    for c in yarn:
        past, long = passing[c]
        own = inside & (colors == c)
        line = np.where(inside, MISS_CODE, 0)
        line[own] = stitches[own]
        caught = own & tuck & any_past  # another yarn is caught here: this one knits
        plain = np.where(np.isin(base, (0, *TUCK)), np.where(stitches == 12, 2, 1), base)
        line[caught] = plain[caught]
        # only the yarns whose float is too long are caught; if none is, all that pass
        catch = tuck & ~own & np.where(any_long, long, past)
        line[catch] = stitches[catch]
        if (~np.isin(line, MISS)).any():
            lines.append((c, line))
    return lines


def _palette() -> list[tuple[int, int, int]]:
    out = []
    for code in range(256):
        r, g, b = colorsys.hsv_to_rgb(code * 0.381966 % 1, 0.45 + code % 3 * 0.2, 0.95 - code % 4 * 0.12)
        out.append(_RGB.get(code, (int(r * 255), int(g * 255), int(b * 255))))
    return out


def _used_rows(stitches: np.ndarray) -> slice:
    """Rows of the piece; empty rows above and below it are not knitted."""
    rows = np.flatnonzero((stitches != 0).any(axis=1))
    if not rows.size:
        raise DatLayersError("Lớp mũi không có mũi nào trong hình mảnh")
    return slice(int(rows[0]), int(rows[-1]) + 1)


def develop(colors, stitches, base=None, float_limit: int = 0) -> DatImage:
    """The drawing of one piece. ``colors``: colour index, -1 outside; ``stitches``: stitch codes;
    ``base``: stitch layer before tucks were added (what the needle knits under a catch tuck)."""
    colors, stitches = np.asarray(colors), np.asarray(stitches)
    base = stitches if base is None else np.asarray(base)
    if not colors.shape == stitches.shape == base.shape:
        raise DatLayersError("Lớp mũi không cùng khổ với lớp màu")
    if colors.max() >= 127:
        raise DatLayersError("Quá nhiều màu: R3 chỉ ghi được 127 tổ hợp cò")
    stitches = np.where(colors < 0, 0, stitches)
    rows = _used_rows(stitches)
    lines: list[tuple[int, np.ndarray]] = []
    for r in range(rows.stop - 1, rows.start - 1, -1):  # bottom row is knitted first
        course = _course(colors[r], stitches[r], base[r], float_limit)
        if not course:
            raise DatLayersError(f"Hàng {stitches.shape[0] - r} không có mũi dệt nào, mảnh bị đứt ở đó")
        lines += course
    width = colors.shape[1]
    frame = (width + 2 * (OL_WIDTH + MARGIN), len(lines) + 2 * MARGIN)
    if frame[0] > MAX_FRAME[0] or frame[1] > MAX_FRAME[1]:
        raise DatLayersError(f"Bản vẽ {frame[0]} × {frame[1]} ô vượt khung KnitPaint {MAX_FRAME[0]} × {MAX_FRAME[1]}")
    cells = np.zeros((frame[1], frame[0]), dtype=np.int64)
    left, right = MARGIN, MARGIN + OL_WIDTH + width
    body = slice(MARGIN, MARGIN + len(lines))
    cells[body, left:left + OL_WIDTH:2] = np.arange(20, 0, -1)
    cells[body, right:right + OL_WIDTH:2] = np.arange(1, 21)
    for i, (color, line) in enumerate(lines):
        y = MARGIN + len(lines) - 1 - i
        cells[y, left + OL_WIDTH:right] = line
        cells[y, right + 5] = color + 1  # value cell of R3
    return new_dat(cells, _palette())


# --------------------------------------------------------------------------- read

def read_layers(img: DatImage) -> Layers:
    """Colour and stitch layer of a drawing written by :func:`develop`, from the drawing alone.

    Lines are joined into one knitted row until a carrier comes back or a needle would knit twice."""
    try:
        pieces = find_pieces(img, (1, 1))
    except DatTextError as e:
        raise DatLayersError(str(e)) from e
    if len(pieces) != 1 or not pieces[0].option_line:
        raise DatLayersError(f"File phải chứa đúng một mảnh có Option Line, đang có {len(pieces)}")
    p = pieces[0]
    bed = p.bed(img.cells).astype(np.int64)
    carriers = img.cells[p.y:p.y + p.height, p.x + p.width + 5].astype(np.int64)
    courses: list[list[tuple[int, np.ndarray]]] = []
    seen: set[int] = set()
    claimed = np.zeros(p.width, dtype=bool)
    line_beds = []
    for y in range(p.height - 1, -1, -1):
        color, line = int(carriers[y]) - 1, bed[y]
        if color < 0:
            raise DatLayersError(f"Hàng vẽ {p.height - y} không ghi cò (R3)")
        knits = ~np.isin(line, (*MISS, *TUCK))
        if not courses or color in seen or (claimed & knits).any():
            courses.append([])
            seen = set()
            claimed = np.zeros(p.width, dtype=bool)
        courses[-1].append((color, line))
        line_beds.append((color, line))
        seen.add(color)
        claimed |= knits
    shape = (len(courses), p.width)
    out = Layers(np.full(shape, NONE), np.zeros(shape, dtype=np.int64), np.zeros(shape, dtype=np.int64),
                 p.height, line_beds)
    for r, course in enumerate(reversed(courses)):
        colors, stitches, under = out.colors[r], out.stitches[r], out.under[r]
        for _, line in course:  # inside the piece until a stitch says otherwise
            stitches[line != 0] = MISS_CODE
        for color, line in course:
            knits = ~np.isin(line, (*MISS, *TUCK))
            colors[knits], stitches[knits] = color, line[knits]
        for color, line in course:
            tuck = np.isin(line, TUCK)
            over = tuck & (colors != NONE) & (colors != color)
            under[over & (under == 0)] = stitches[over & (under == 0)]
            alone = tuck & ~over
            colors[alone] = color
            stitches[tuck] = line[tuck]
    return out


def _expected(colors: np.ndarray, stitches: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    stitches = np.where(colors < 0, 0, stitches)
    rows = _used_rows(stitches)
    stitches = stitches[rows]
    return np.where(np.isin(stitches, MISS), NONE, colors[rows]), stitches


# --------------------------------------------------------------------------- one piece, one file

@dataclass
class PieceFile:
    data: bytes
    layers: Layers                  # read back from ``data``
    report: dat_check.CheckReport   # P5 check of ``data``


def write_piece(colors, stitches, limits: dat_check.Limits, *, base=None, float_limit: int | None = None,
                name: str = "") -> PieceFile:
    """File bytes of one piece. The bytes are decoded again and must give both layers back; codes that
    cannot leave KnitPaint and red findings of the pre-machine check raise :class:`DatLayersError`."""
    colors, stitches = np.asarray(colors), np.asarray(stitches)
    if colors.shape != stitches.shape:
        raise DatLayersError("Lớp mũi không cùng khổ với lớp màu")
    special = np.unique(stitches[(colors >= 0) & (stitches >= SPECIAL_FROM)]).tolist()
    if special:
        raise DatLayersError(f"Lớp mũi có mã điều khiển {', '.join(map(str, special))} (từ 100 trở lên), không ra máy được. "
                             "Xóa các mũi này trong Studio")
    limit = limits.max_float if float_limit is None else float_limit
    data = write_checked(develop(colors, stitches, base, limit))
    img = read_dat(data)
    layers = read_layers(img)
    want = _expected(colors, stitches)
    if not (np.array_equal(layers.colors, want[0]) and np.array_equal(layers.stitches, want[1])):
        raise DatLayersError("Đọc lại file .DAT không ra đúng lớp màu và lớp mũi của Studio (có hàng quá nhiều ô bỏ mũi), "
                             "chưa xuất được mẫu này")
    report = dat_check.check_dat(img, limits, name=name, min_piece=(1, 1))
    red = [f.message for f in report.findings if f.level == dat_check.ERROR]
    if red:
        raise DatLayersError(f"File .DAT chưa đạt kiểm trước khi lên máy: {red[0]}")
    return PieceFile(data, layers, report)
