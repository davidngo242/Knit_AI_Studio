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

R3 is a carrier combination index: 1 = first colour, or the carrier of the yarn table when the piece comes from a
program (:mod:`engine.program`). The technician maps it to real carriers. The other
Option Line columns are left at 0 and no backing (birdseye, ladder, bag) is drawn: both are for KnitPaint.

:func:`read_layers` rebuilds the colour and the stitch layer from the drawing alone. :func:`write_piece`
does not return a file it cannot read back exactly, and the tech sheet counts from what was read.

Status: **thử nghiệm, chưa dệt kiểm chứng**. Not opened in KnitPaint yet.
"""

from __future__ import annotations

import colorsys
from collections.abc import Sequence
from dataclasses import dataclass, field, replace

import numpy as np

from engine import dat_check, passes, rules
from engine.dat2png import PACKAGE_FROM, SPECIAL_FROM
from engine.dat_io import DatImage, new_dat, read_dat, write_checked, write_dat
from engine.dat_text import OL_WIDTH, DatTextError, find_pieces
from engine.passes import MISS, MISS_CODE, TUCK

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

    colors: np.ndarray    # colour index, NONE where no yarn is knitted
    stitches: np.ndarray  # stitch code, 0 outside the piece
    under: np.ndarray     # knit code of the needle where a catch tuck lies over it, else 0
    lines: int            # lines of the drawing
    line_beds: list[tuple[int, np.ndarray]] = field(repr=False, default_factory=list)  # (colour, codes)

    @property
    def rows(self) -> int:
        return int(self.colors.shape[0])

    def floats(self, limit: int) -> list[int]:
        """Lengths of the floats longer than ``limit``, as the check rule ``float`` counts them."""
        lines = [passes.YarnPass(c + 1, bed) for c, bed in self.line_beds]
        found = passes.measure(passes.courses(lines, one_loop=True), limit, *dat_check.OFF)
        return [s.length for s in found if s.rule == "float"]

    def catch_on_other_bed(self) -> int:
        """Catch tucks laid on the bed opposite to the loop of the needle: over code 1 the catch is 11, over
        code 2 it is 12, else the loop has to be transferred first (docs/ky-thuat/02 s2.1)."""
        front, back = np.isin(self.under, (1, 51)), np.isin(self.under, (2, 52))
        return int(((front & (self.stitches == 12)) | (back & (self.stitches == 11))).sum())


# --------------------------------------------------------------------------- write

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


def _check_carriers(colors: np.ndarray, carriers: Sequence[int]) -> None:
    """Every colour that is knitted needs its own R3, or the drawing cannot be read back."""
    used = [int(c) for c in np.unique(colors[colors >= 0])]
    if used and used[-1] >= len(carriers):
        raise DatLayersError("Bảng sợi thiếu cò cho màu trong lưới")
    r3 = [carriers[c] for c in used]
    if any(not 1 <= v <= 127 for v in r3):
        raise DatLayersError("Cò phải là số từ 1 tới 127 (cột R3)")
    if len(set(r3)) != len(r3):
        raise DatLayersError("Hai sợi trong cùng một mảnh đang dùng chung một cò")


def develop(colors, stitches, base=None, float_limit: int = 0, carriers: Sequence[int] | None = None) -> DatImage:
    """The drawing of one piece. ``colors``: colour index, -1 outside; ``stitches``: stitch codes;
    ``base``: stitch layer before tucks were added (what the needle knits under a catch tuck);
    ``carriers``: R3 of each colour index, None = colour index + 1."""
    colors, stitches = np.asarray(colors), np.asarray(stitches)
    base = stitches if base is None else np.asarray(base)
    if not colors.shape == stitches.shape == base.shape:
        raise DatLayersError("Lớp mũi không cùng khổ với lớp màu")
    if colors.max() >= 127:
        raise DatLayersError("Quá nhiều màu: R3 chỉ ghi được 127 tổ hợp cò")
    if carriers is not None:
        _check_carriers(colors, carriers)
    stitches = np.where(colors < 0, 0, stitches)
    rows = _used_rows(stitches)
    lines: list[passes.YarnPass] = []
    for i, course in enumerate(passes.from_layers(colors[rows], stitches[rows], base[rows], float_limit, carriers)):
        if not course:
            raise DatLayersError(f"Hàng {stitches.shape[0] - rows.stop + 1 + i} không có mũi dệt nào, mảnh bị đứt ở đó")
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
    for i, line in enumerate(lines):
        y = MARGIN + len(lines) - 1 - i
        cells[y, left + OL_WIDTH:right] = line.codes
        cells[y, right + 5] = line.carrier  # value cell of R3
    return new_dat(cells, _palette())


# --------------------------------------------------------------------------- read

def read_layers(img: DatImage, carriers: Sequence[int] | None = None) -> Layers:
    """Colour and stitch layer of a drawing written by :func:`develop`, from the drawing alone
    (and the yarn table it was written with).

    Lines are joined into one knitted row until a carrier comes back or a needle would knit twice."""
    try:
        pieces = find_pieces(img, (1, 1))
    except DatTextError as e:
        raise DatLayersError(str(e)) from e
    if len(pieces) != 1 or not pieces[0].option_line:
        raise DatLayersError(f"File phải chứa đúng một mảnh có Option Line, đang có {len(pieces)}")
    p = pieces[0]
    bed = p.bed(img.cells).astype(np.int64)
    r3 = img.cells[p.y:p.y + p.height, p.x + p.width + 5].astype(np.int64)
    index_of = None if carriers is None else {v: i for i, v in enumerate(carriers) if v}
    courses: list[list[tuple[int, np.ndarray]]] = []
    seen: set[int] = set()
    claimed = np.zeros(p.width, dtype=bool)
    line_beds = []
    for y in range(p.height - 1, -1, -1):
        carrier, line = int(r3[y]), bed[y]
        if carrier < 1:
            raise DatLayersError(f"Hàng vẽ {p.height - y} không ghi cò (R3)")
        if index_of is not None and carrier not in index_of:
            raise DatLayersError(f"Hàng vẽ {p.height - y} dùng cò {carrier} không có trong bảng sợi")
        color = carrier - 1 if index_of is None else index_of[carrier]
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
    drawing: DatImage
    layers: Layers                  # read back from ``drawing``
    report: dat_check.CheckReport   # P5 check of ``drawing``
    _packed: list[bytes] = field(default_factory=list, repr=False)  # shared by copies of this result

    @property
    def data(self) -> bytes:
        """The file. Packed on first use, because a check needs the drawing only and packing takes half of the time;
        :func:`engine.dat_io.write_checked` decodes the bytes again and requires the same cells."""
        if not self._packed:
            self._packed.append(write_checked(self.drawing))
        return self._packed[0]


def write_piece(colors, stitches, limits: dat_check.Limits, *, base=None, float_limit: int | None = None,
                name: str = "", carriers: Sequence[int] | None = None, kind: str | None = None) -> PieceFile:
    """The drawing of one piece. It goes through the file layout and back and must give both layers again; codes that
    cannot leave KnitPaint and red findings of the pre-machine check raise :class:`DatLayersError`. ``kind``: body, sleeve...
    for the comparison with the knitted drawings (:func:`engine.baseline.kind_of_name`)."""
    colors, stitches = np.asarray(colors), np.asarray(stitches)
    if colors.shape != stitches.shape:
        raise DatLayersError("Lớp mũi không cùng khổ với lớp màu")
    used = {int(c) for c in np.unique(stitches[colors >= 0])}
    # a registered package colour outside the code table may leave the app: yellow in the check, the technician looks (AG-111)
    special = sorted(c for c in used if SPECIAL_FROM <= c < PACKAGE_FROM or (c >= PACKAGE_FROM and c in rules.stitch_codes()))
    unknown = sorted(c for c in used if c < SPECIAL_FROM and c not in rules.stitch_codes())
    if unknown:
        raise DatLayersError(f"Lớp mũi có mã {', '.join(map(str, unknown))} chưa có trong bảng mã, chưa xuất được. "
                             "Đổi các mũi này trong Studio")
    if special:
        raise DatLayersError(f"Lớp mũi có mã điều khiển {', '.join(map(str, special))} (không phải mã mũi), không ra máy được. "
                             "Xóa các mũi này trong Studio")
    limit = limits.max_float if float_limit is None else float_limit
    if float_limit is not None and limits.max_float_hard:  # a looser limit of the pattern does not hide a finding
        limits = replace(limits, max_float=min(float_limit, limits.max_float_hard))
    img = read_dat(write_dat(replace(develop(colors, stitches, base, limit, carriers), compressed=False)))
    img.compressed = True
    layers = read_layers(img, carriers)
    want = _expected(colors, stitches)
    if not (np.array_equal(layers.colors, want[0]) and np.array_equal(layers.stitches, want[1])):
        raise DatLayersError("Đọc lại file .DAT không ra đúng lớp màu và lớp mũi của Studio (có hàng quá nhiều ô bỏ mũi), "
                             "chưa xuất được mẫu này")
    report = dat_check.check_dat(img, limits, name=name, min_piece=(1, 1), layered=True, kind=kind,
                                 bottom_row=colors.shape[0] - _used_rows(np.where(colors < 0, 0, stitches)).stop)
    red = [f.message for f in report.findings if f.level == dat_check.ERROR]
    if red:
        raise DatLayersError(f"File .DAT chưa đạt kiểm trước khi lên máy: {red[0]}")
    return PieceFile(img, layers, report)
