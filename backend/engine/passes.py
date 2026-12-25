"""Yarn passes: a drawing read as the machine knits it, one carrier across one row at a time.

A :class:`YarnPass` is one line of a KnitPaint drawing: the carrier (Option Line R3), the stitch code of every needle
and the other command columns of the line. There are two ways in:

* :func:`from_drawing`: a piece of any ``.DAT``, also the old workshop files;
* :func:`from_layers`: the colour and the stitch layer of the app, before a file exists.

:func:`courses` joins the passes that make one knitted row. :func:`measure` finds what the check rules look at. Passes
are derived when needed and never saved (David 23/12, spec A5); the v1.5 machine simulation reads the same passes.
"""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field

import numpy as np

from engine.dat_io import DatImage
from engine.dat_text import OL_WIDTH, Piece

MISS_CODE = 16
MISS = (0, MISS_CODE)             # no yarn in the needle
TUCK = (11, 12)
NO_YARN = (*MISS, 80, 90, 99)     # misses, pure transfers and the links process code
GAP = (0, 16, 116, 117)           # the yarn passes the needle
FRONT = (1, 51)                   # the loop of the needle is on the front bed only
BACK = (2, 52)                    # ... on the back bed only
# codes that lay yarn in the needle (docs/ky-thuat/02 s2), knit + transfer/move and tuck included
KNIT = (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 20, 30, 41, 42, 51, 52, 88, 91, 92, 93, 94, 95)
_ON_BACK = (2, 3, 8, 9, 30, 41, 42, 52, 91, 92, 93, 94, 95)  # knits on the back bed, 3 on both
_BACK_ONLY = tuple(c for c in _ON_BACK if c not in (3, 41, 42))
UNKNOWN = -1                      # carrier of a drawing without Option Line


def _table(codes: Iterable[int]) -> np.ndarray:
    t = np.zeros(256, dtype=bool)
    t[list(codes)] = True
    return t


_T_LOOP = _table(set(KNIT) - set(TUCK))
_T_TUCK, _T_GAP = _table(TUCK), _table(GAP)
_T_HOLD = _table(KNIT)
_T_BACK, _T_FRONT = _table(_ON_BACK), _table(set(KNIT) - set(TUCK) - set(_BACK_ONLY))
_COLUMNS = [(f"L{20 - i}", 2 * i + 1) for i in range(20)] + [(f"R{i + 1}", OL_WIDTH + 2 * i + 1) for i in range(20)]


@dataclass(frozen=True)
class YarnPass:
    carrier: int       # R3; 0 = the line moves no yarn, UNKNOWN = the drawing has no Option Line
    codes: np.ndarray  # stitch code of every needle, 0 = outside the piece
    y: int = 0         # line of the piece in the drawing, 0 on top
    params: dict[str, int] = field(default_factory=dict)  # other command columns that are not 0, by name (R6, L1 ...)


Course = list[YarnPass]  # the passes of one knitted row, in knitting order


# --------------------------------------------------------------------------- two ways in

def from_drawing(img: DatImage, piece: Piece) -> list[YarnPass]:
    """Every line of a piece, knitted first line first."""
    bed = piece.bed(img.cells)
    if not piece.option_line:
        return [YarnPass(UNKNOWN, bed[y], y) for y in range(piece.height - 1, -1, -1)]
    rows, right = slice(piece.y, piece.y + piece.height), piece.x + piece.width
    options = np.concatenate([img.cells[rows, piece.x - OL_WIDTH:piece.x], img.cells[rows, right:right + OL_WIDTH]], axis=1)
    out = []
    for y in range(piece.height - 1, -1, -1):
        params = {name: int(options[y, i]) for name, i in _COLUMNS if options[y, i]}
        out.append(YarnPass(params.pop("R3", 0), bed[y], y, params))
    return out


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


def _layer_course(colors: np.ndarray, stitches: np.ndarray, base: np.ndarray, limit: int, carriers: Sequence[int] | None) -> Course:
    inside = stitches != 0
    tuck = np.isin(stitches, TUCK)
    yarn = {int(c): (colors == c) & ~np.isin(stitches, NO_YARN) for c in np.unique(colors[inside])}
    passing = {c: _floats_past(y, inside, limit) for c, y in yarn.items()}
    any_long = np.zeros_like(inside)
    any_past = np.zeros_like(inside)
    for past, long in passing.values():
        any_past |= past
        any_long |= long
    out = []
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
            out.append(YarnPass(carriers[c] if carriers else c + 1, line))
    return out


def from_layers(colors, stitches, base=None, float_limit: int = 0, carriers: Sequence[int] | None = None) -> list[Course]:
    """Knitted rows of the two layers, bottom row first. ``carriers``: carrier of each colour index, from the yarn table
    of the program (:mod:`engine.program`); without it carrier = colour index + 1, as in every pattern saved before.

    ``colors``: colour index, -1 outside; ``stitches``: stitch codes, a tuck on a needle that another yarn floats past
    catches that yarn; ``base``: what the needle knits under such a tuck. A row without any stitch gives an empty course."""
    colors, stitches = np.asarray(colors), np.asarray(stitches)
    base = stitches if base is None else np.asarray(base)
    stitches = np.where(colors < 0, 0, stitches)
    return [_layer_course(colors[r], stitches[r], base[r], float_limit, carriers) for r in range(colors.shape[0] - 1, -1, -1)]


# --------------------------------------------------------------------------- knitted rows

def courses(passes: Sequence[YarnPass], one_loop: bool = False) -> list[Course]:
    """Join passes into knitted rows: a new row starts when a carrier comes back or a front needle would knit twice.
    A back needle may knit twice in a row with front stitches: the birdseye back of a jacquard (MAU 9, four carriers).

    ``one_loop``: every needle knits once per row on either bed, as in the files of the app. Lines that lay no yarn
    are left out."""
    out: list[Course] = []
    used: set[int] = set()
    front = back = None
    for p in passes:
        loop = _T_LOOP[p.codes]
        if not (loop.any() or _T_TUCK[p.codes].any()):
            continue
        f, b = (loop, loop) if one_loop else (loop & _T_FRONT[p.codes], loop & _T_BACK[p.codes])
        if front is None or p.carrier == 0 or (p.carrier in used and p.carrier != UNKNOWN) or (f & front).any() or (not front.any() and (b & back).any()):
            out.append([])
            used, front, back = set(), np.zeros_like(loop), np.zeros_like(loop)
        out[-1].append(p)
        used.add(p.carrier)
        front, back = front | f, back | b
    return out


# --------------------------------------------------------------------------- what the rules look at

@dataclass(frozen=True)
class Spot:
    """One place a rule looks at. ``course`` counts knitted rows from the bottom, from 0; ``y`` is the line in the piece."""

    rule: str
    course: int
    y: int
    x: int        # first needle, from 0
    length: int   # needles
    carrier: int = 0

    @property
    def place(self) -> tuple[str, int, int, int]:
        return self.rule, self.y, self.x, self.length


def _runs(mask: np.ndarray) -> list[tuple[int, int]]:
    """``(start, length)`` of every run of True."""
    edge = np.flatnonzero(np.diff(np.concatenate(([0], mask.astype(np.int8), [0]))))
    return [(int(a), int(b - a)) for a, b in zip(edge[::2], edge[1::2])]


def _lone_tucks(rows: Sequence[Course]) -> list[np.ndarray]:
    """Per knitted row, the needles that only tuck, on the bed opposite to their loops in the rows below and above: the tuck
    goes into an empty needle and stays there. A needle whose loop changes bed (rib to jersey) or is not on one bed counts as right."""
    if not rows:
        return []
    bed = np.zeros((len(rows), rows[0][0].codes.size), dtype=np.int8)  # 0 no loop, 1 front, 2 back, 3 anything else
    tuck = np.zeros_like(bed)
    for n, course in enumerate(rows):
        codes = np.stack([p.codes for p in course])
        front, back, loop = np.isin(codes, FRONT).any(axis=0), np.isin(codes, BACK).any(axis=0), (_T_HOLD[codes] & ~_T_TUCK[codes]).any(axis=0)
        bed[n] = np.where(front ^ back, np.where(front, 1, 2), np.where(loop, 3, 0))
        on_front, on_back = (codes == 11).any(axis=0), (codes == 12).any(axis=0)
        tuck[n] = np.where(bed[n] == 0, np.where(on_front & on_back, 0, np.where(on_front, 1, np.where(on_back, 2, 0))), 0)
    below, above = bed.copy(), bed.copy()
    for n in range(1, len(rows)):
        below[n] = np.where(bed[n] == 0, below[n - 1], bed[n])
        m = len(rows) - 1 - n
        above[m] = np.where(bed[m] == 0, above[m + 1], bed[m])
    other = 3 - tuck
    return list((tuck > 0) & (below == other) & ((above == other) | (above == 0)))


def measure(rows: Sequence[Course], max_float: int, open_gap: int, drag: int, lone_tucks: bool = False) -> list[Spot]:
    """Places that a yellow rule covers, measured along every yarn:

    ``float``: the yarn passes more than ``max_float`` needles that another yarn knits. Cut where the piece is open.
    ``float_front``: it passes needles whose only loop is on the back bed, so it lies in front of the fabric (AG-107).
    ``gap`` / ``k11``: it crosses more than ``open_gap`` / at least ``drag`` needles that nothing knits, as at a neck.
    ``tuck_adjacent``: two tucks side by side. ``tuck_bed``: a tuck on the bed opposite to the loop of its needle;
    ``lone_tucks`` also looks at needles that knit nothing else in that row (files of the app only: the workshop drawings
    have transfers that move the loop first)."""
    out: list[Spot] = []
    lone = _lone_tucks(rows) if lone_tucks else []
    for n, course in enumerate(rows):
        codes = np.stack([p.codes for p in course])
        loop, tuck = _T_LOOP[codes], _T_TUCK[codes]
        front, back = (loop & _T_FRONT[codes]).any(axis=0), (loop & _T_BACK[codes]).any(axis=0)
        behind = back & ~front
        if tuck.any():
            where = np.flatnonzero(tuck.any(axis=0))
            y = course[0].y
            out += [Spot("tuck_adjacent", n, y, int(x) + 1, 1) for x in where[:-1][np.diff(where) == 1]]
            # one place per needle, also when it catches several yarns
            wrong = ((codes == 12).any(axis=0) & np.isin(codes, FRONT).any(axis=0)) | ((codes == 11).any(axis=0) & np.isin(codes, BACK).any(axis=0))
            if lone:
                wrong |= lone[n]
            out += [Spot("tuck_bed", n, y, int(x), 1) for x in np.flatnonzero(wrong)]
        for i, p in enumerate(course):
            at = np.flatnonzero(~_T_GAP[p.codes])  # other codes (transfer, package) end the stretch as well
            width = np.diff(at) - 1
            if not (width > 0).any():
                continue
            hold = _T_HOLD[p.codes[at]]
            knitted = np.delete(loop, i, axis=0).any(axis=0)
            for k in np.flatnonzero((width > 0) & hold[1:] & hold[:-1]):
                a, b = int(at[k]) + 1, int(at[k + 1])
                if knitted[a:b].any():
                    if b - a > max_float:
                        out += [Spot("float", n, p.y, a + s, size, p.carrier) for s, size in _runs(p.codes[a:b] != 0) if size > max_float]
                    out += [Spot("float_front", n, p.y, a + s, size, p.carrier) for s, size in _runs(behind[a:b] & (p.codes[a:b] != 0))]
                elif b - a >= drag or b - a > open_gap:
                    out.append(Spot("k11" if b - a >= drag else "gap", n, p.y, a, b - a, p.carrier))
    return out


# --------------------------------------------------------------------------- shape and rib

_Cut = tuple[int, int] | None  # row and needles of a decrease


def narrowings(rows: Sequence[Course], min_rows: int, max_needles: int, bindoff: int) -> list[Spot]:
    """``narrow_fast``: an edge loses needles again fewer than ``min_rows`` rows after the last time. A step of
    ``bindoff`` needles or more is a bind-off; it and any widening start the count again. So does one step of more than
    ``max_needles`` before smaller ones, as at the start of an armhole. The two edges of a neck are followed like the
    outer ones."""
    out: list[Spot] = []
    before: list[tuple[int, int, _Cut, _Cut]] = []  # start, end, last decrease left and right

    def step(n: int, y: int, x: int, size: int, last: _Cut) -> _Cut:
        if size == 0:
            return last
        if not 0 < size < bindoff:
            return None
        if last and n - last[0] < min_rows and not last[1] > max_needles >= size:
            out.append(Spot("narrow_fast", n, y, x, size))
        return n, size

    for n, course in enumerate(rows):
        now = [(a, a + size) for a, size in _runs(np.any([p.codes != 0 for p in course], axis=0))]
        after = []
        for a, b in now:
            under = [p for p in before if p[0] < b and a < p[1]]
            left = right = None
            # where a run splits (neck) or two join, the inner edges are new
            if under and not any(c < a and under[0][0] < d for c, d in now):
                left = step(n, course[0].y, a, a - under[0][0], under[0][2])
            if under and not any(c >= b and c < under[-1][1] for c, _ in now):
                right = step(n, course[0].y, b - 1, under[-1][1] - b, under[-1][3])
            after.append((a, b, left, right))
        before = after
    return out


RIB_ROWS = 4      # rows in a row that make a rib band
RIB_NEEDLES = 12  # a narrower strip says nothing about its rib


@dataclass(frozen=True)
class Rib:
    kind: str        # "2×2" or "2×1"
    needles: int
    face_ends: bool  # a whole pair of face stitches at both edges


def _rib_of(course: Course) -> Rib | None:
    codes = np.stack([p.codes for p in course])
    if len(_runs((codes != 0).any(axis=0))) != 1:
        return None
    inside = np.flatnonzero((codes != 0).any(axis=0))
    if inside.size < RIB_NEEDLES:
        return None
    front = (_T_LOOP[codes] & _T_FRONT[codes]).any(axis=0)[inside]
    back = (_T_LOOP[codes] & _T_BACK[codes]).any(axis=0)[inside]
    if not (front ^ back).all():
        return None
    ribs = np.split(front, np.flatnonzero(np.diff(front.astype(np.int8))) + 1)
    sizes = {side: {r.size for r in ribs[1:-1] if r[0] == side} for side in (True, False)}  # the end ribs may be cut
    kind = {(2, 2): "2×2", (2, 1): "2×1", (1, 2): "2×1"}.get(tuple(s.pop() if len(s) == 1 else 0 for s in sizes.values()))
    if kind is None:
        return None
    return Rib(kind, int(inside.size), all(bool(r[0]) and r.size == 2 for r in (ribs[0], ribs[-1])))


def rib_band(rows: Sequence[Course]) -> Rib | None:
    """The lowest 2×2 or 2×1 rib across the whole piece, at least ``RIB_ROWS`` rows high."""
    last, count = None, 0
    for course in rows:
        rib = _rib_of(course)
        count = count + 1 if rib is not None and rib == last else 1
        last = rib
        if rib is not None and count >= RIB_ROWS:
            return rib
    return None
