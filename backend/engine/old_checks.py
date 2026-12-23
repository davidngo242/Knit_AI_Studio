"""The checks and the yarn-line reader as they were before the shared rule set (23/12/2026), word for word.

Not called by the app: ``rules.py`` + ``passes.py`` do this work now. Kept on David's request (23/12/2026: nothing of
the engine is removed), and used by ``tests/test_old_checks.py`` to show that the shared reader draws the same lines."""

from __future__ import annotations

import numpy as np

from engine.dat_check import WARNING, Finding, Limits
from engine.dat_text import Piece

KNIT = (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 20, 30, 41, 42, 51, 52, 88, 91, 92, 93, 94, 95)
GAP = (0, 16, 116, 117)           # miss: the yarn passes the needle
K11_FROM, K11_LONG = 30, 80       # needles
MISS_CODE = 16
MISS = (0, MISS_CODE)             # no yarn in the needle
TUCK = (11, 12)
NO_YARN = (*MISS, 80, 90, 99)     # misses, pure transfers and the links process code


# --------------------------------------------------------------------------- dat_check.py


def yarn_gaps(bed: np.ndarray, longer_than: int) -> list[tuple[int, int, int]]:
    """``(row, first needle, length)`` of every run of :data:`GAP` codes longer than ``longer_than``
    with a knitting code (:data:`KNIT`) on both sides. The yarn passes that many needles."""

    ys, xs = np.nonzero(~np.isin(bed, GAP))
    same_row = ys[1:] == ys[:-1]
    length = xs[1:] - xs[:-1] - 1
    knit = np.isin(bed[ys, xs], KNIT)
    at = np.flatnonzero(same_row & (length > longer_than) & knit[1:] & knit[:-1])
    return [(int(ys[i]), int(xs[i]) + 1, int(length[i])) for i in at]


def _check_gaps(bed: np.ndarray, piece: Piece, limits: Limits) -> list[Finding]:
    out = []
    gaps = yarn_gaps(bed, limits.max_float)
    for check, found in (("float", [g for g in gaps if g[2] < K11_FROM]), ("k11", [g for g in gaps if g[2] >= K11_FROM])):
        if not found:
            continue
        y, x, n = max(found, key=lambda g: g[2])
        where = (f"{len({g[0] for g in found})} hàng, dài nhất {n} kim ở x={piece.x + x}, y={piece.y + y}")
        if check == "float":
            msg = f"Sợi bỏ qua quá {limits.max_float} kim giữa hai mũi dệt (ngưỡng {limits.gauge} tạm): {where}"
        else:
            note = f"có chỗ trên {K11_LONG} kim, " if n > K11_LONG else ""
            msg = (f"Cò có thể phải kéo sợi từ {K11_FROM} kim trở lên giữa hai vùng dệt (K11, ngưỡng sổ tay Hengqiang, "
                   f"{note}chưa tách được cò nào dệt vùng nào): {where}")
        out.append(Finding(WARNING, check, msg, piece.index))
    return out


# --------------------------------------------------------------------------- dat_layers.py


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


# --------------------------------------------------------------------------- locate.py


def _level(value: int, soft: int, hard: int, pending: bool) -> str | None:
    if value > hard:
        return "error"
    if value > soft:
        return "verify" if pending else "warning"
    return None
