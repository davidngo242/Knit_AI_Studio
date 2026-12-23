"""Knit structure of a ``.DAT`` piece and stitch-by-stitch edits (step 3 "Cách dệt" of the .DAT Studio).

Status: **thử nghiệm, chưa dệt kiểm chứng** (experimental, not yet knitted).

Reading. :func:`read_piece` gives the needle bed of one piece, its rows with the Option Line values
that matter here (R1, R2, R3, R5, R6) and :func:`regions`: the rows grouped by how they are knitted.
The structure is read from the codes; the drawing does not name it.

Writing. :func:`edit_stitches` changes only the cells it is given, with the code rules of
:mod:`engine.dat_text`:

* 1 <-> 2 (front/back knit) is the only change allowed without asking. In the 12 workshop drawings a
  1/2 rib is followed directly by a row of 1 with no transfer code between them, so KnitPaint adds the
  links itself; 51 and 52 are the "without links" codes.
* 3, 51 and 52, read or written, need ``allow_structure_change``.
* 0, 13, transfers, moves and codes >= 100 are never overwritten and never written.
* The cast-on, waste yarn and bind-off rows of a framed piece (:func:`locked_rows`) are never edited:
  nearly the same rows open and close every workshop piece.

:func:`edit_piece` gives the file of that piece alone (one piece per file, as :mod:`engine.dat_split`) with
the pre-machine check against the source piece, and refuses the edit when the check has a red finding.
"""

from __future__ import annotations

from collections.abc import Iterable
from dataclasses import dataclass, field

import numpy as np

from engine import dat_io
from engine.dat_check import CheckReport, Limits, check_dat
from engine.dat_io import KEEP, DatFormatError, DatImage, read_dat, write_checked, write_into
from engine.dat_split import SplitPlan, part_bytes, part_image, plan_split
from engine.dat_text import MARGIN, PLAIN, RELIEF, UNREADABLE_MESSAGE, DatTextError, Piece, find_pieces

STATUS_LABEL = dat_io.STATUS_LABEL
START_SEARCH = 12    # the cast-on (51 row, then 52 row) ends within this many rows from the bottom
END_SEARCH = 16      # the bind-off rows lie within this many rows from the top
WASTE_CARRIER = 8    # R3 of the waste yarn rows that open and close every workshop piece
NO_REPEAT = (0, 102)  # R1/R2 values that are not a repeat count (102: nearly every row of the workshop files)
MIN_BAND = 4         # shorter runs of one structure are merged with their neighbours
MAX_RUNS = 200_000

FRONT, BACK, RIB11, RIB22, RIB = "front", "back", "rib11", "rib22", "rib"
DOUBLE, TUBE, JACQUARD, TRANSFER, PACKAGE = "double", "tube", "jacquard", "transfer", "package"
MIXED, EMPTY, START, END, JOIN = "mixed", "empty", "start", "end", "join"
_ORDER = (START, JOIN, RIB11, RIB22, RIB, FRONT, BACK, DOUBLE, TUBE, JACQUARD, TRANSFER, PACKAGE, MIXED, EMPTY, END)
CHANGEABLE = frozenset({FRONT, BACK, RIB11, RIB22, RIB})  # structures made of 1 and 2 only

Run = tuple[int, int, int, int]  # needle, row (both from the top-left of the piece, from 0), length, code


class DatStitchError(DatTextError):
    """The edit cannot be done safely; the message is for the user (Vietnamese)."""

    def __init__(self, message: str, check: CheckReport | None = None):
        super().__init__(message)
        self.check = check


# --------------------------------------------------------------------------- reading

def _option(img: DatImage, piece: Piece, column: int) -> np.ndarray:
    """Values of R``column`` for each row of the piece."""
    x = piece.x + piece.width + 2 * (column - 1) + 1
    return img.cells[piece.y:piece.y + piece.height, x].astype(np.int64)


def _share(row: np.ndarray, code: int) -> float:
    used = row[(row != 0) & (row != 13)]
    return float((used == code).mean()) if used.size else 0.0


def locked_rows(img: DatImage, piece: Piece) -> list[tuple[int, int, str]]:
    """``(first, end, kind)`` from the top of the piece: rows of the cast-on, waste yarn and bind-off.

    * :data:`START`: from the bottom through the first row of 51 followed by a row of 52;
      :data:`START_SEARCH` rows when the drawing starts another way.
    * :data:`END`: down to the lowest row, among the last :data:`END_SEARCH`, that is knitted with waste
      yarn, has no carrier, or holds a code that is not plain knitting.
    * :data:`JOIN`: waste yarn rows inside the piece, where one panel ends and the next one starts (35 of
      the 107 workshop pieces are two panels in one frame), with the same two searches around them.

    A drawing without Option Line (a picture sent from Paint) has none.
    """
    if not piece.option_line:
        return []
    bed, r3, height = piece.bed(img.cells), _option(img, piece, 3), piece.height
    waste = r3 == WASTE_CARRIER
    if waste.mean() > 0.25:  # another workshop may knit the pattern itself with this carrier
        waste = np.zeros_like(waste)
    odd = waste | (r3 == 0) | ~np.isin(bed, [0, 13, *PLAIN]).all(axis=1)

    def cast_on(row: int) -> int:
        """First row (from the top) of the cast-on that starts at ``row`` and goes up."""
        for y in range(row, max(row - START_SEARCH, 0), -1):
            if _share(bed[y], 51) > 0.9 and _share(bed[y - 1], 52) > 0.9:
                return y - 1
        return max(row - START_SEARCH + 1, 0)

    def bind_off(row: int) -> int:
        """End (from the top) of the bind-off whose top row is ``row``."""
        at = np.flatnonzero(odd[row:row + END_SEARCH])
        return row + (int(at[-1]) + 1 if at.size else 0)

    lock = np.full(height, "", dtype=object)
    lock[:bind_off(0)] = END
    lock[cast_on(height - 1):] = START
    for y in [int(y) for y in np.flatnonzero(waste) if not lock[y]]:
        first, end = cast_on(y), bind_off(y)
        kind = START if end < height and lock[end] == START else JOIN  # a longer cast-on, not a second panel
        rows = lock[first:end]
        rows[(rows == "") | (rows == JOIN)] = kind
    out: list[tuple[int, int, str]] = []
    for y in range(height):
        if lock[y] and out and out[-1][1] == y and out[-1][2] == lock[y]:
            out[-1] = (out[-1][0], y + 1, lock[y])
        elif lock[y]:
            out.append((y, y + 1, lock[y]))
    return out


def _row_kind(row: np.ndarray) -> str:
    at = np.flatnonzero((row != 0) & (row != 13))
    if not at.size:
        return EMPTY
    used = row[at]
    codes = set(np.unique(used).tolist())
    if max(codes) >= 200:
        return PACKAGE
    if not codes <= PLAIN | {16}:
        return TRANSFER
    ones, twos = float((used == 1).mean()), float((used == 2).mean())
    if ones > 0.95:
        return FRONT
    if twos > 0.95:
        return BACK
    if ones + twos > 0.95:
        n = np.arange(used.size)
        # needles, not cells: a hole in the row must not shift the pattern
        for kind, period in ((RIB11, 2), (RIB22, 4)):
            for shift in range(period):
                want = np.where((at + shift) % period < period // 2, 1, 2)
                if (used == want).mean() > 0.9:
                    return kind
        return RIB if n.size and min(ones, twos) > 0.2 else MIXED
    if (used == 3).mean() > 0.9:
        return DOUBLE
    if max((used == 51).mean(), (used == 52).mean()) > 0.9:
        return TUBE
    if np.isin(used, (51, 52)).mean() > 0.9:
        return JACQUARD
    return MIXED


def _bands(kinds: list[str]) -> list[tuple[int, int, str]]:
    """Runs ``(first, end, kind)``; neighbouring runs under :data:`MIN_BAND` rows become one band, so a
    lace of transfer and plain rows is one structure and not forty."""
    runs: list[list] = []
    for i, k in enumerate(kinds):
        if runs and runs[-1][2] == k:
            runs[-1][1] = i + 1
        else:
            runs.append([i, i + 1, k])
    out: list[list] = []
    i = 0
    while i < len(runs):
        j = i
        while j < len(runs) and runs[j][1] - runs[j][0] < MIN_BAND:
            j += 1
        if j - i > 1:
            group = runs[i:j]
            found = {k for _, _, k in group}
            rows = {k: sum(b - a for a, b, kk in group if kk == k) for k in found}
            kind = (PACKAGE if PACKAGE in found else TRANSFER if TRANSFER in found
                    else MIXED if len(found - {EMPTY}) > 1 else max(rows, key=lambda k: rows[k]))
            out.append([group[0][0], group[-1][1], kind])
            i = j
        else:
            out.append(list(runs[i]))
            i += 1
    merged: list[list] = []
    for b in out:
        if merged and merged[-1][2] == b[2]:
            merged[-1][1] = b[1]
        else:
            merged.append(b)
    return [(a, b, k) for a, b, k in merged]


def _counts(values: np.ndarray) -> list[int]:
    """Different values, most frequent first."""
    v, n = np.unique(values, return_counts=True)
    return [int(v[i]) for i in np.argsort(-n, kind="stable")]


def regions(img: DatImage, piece: Piece) -> list[dict]:
    """Rows of the piece grouped by structure, bottom of the piece first. ``rows`` are ``[first, end)``
    from the top of the piece."""
    bed = piece.bed(img.cells)
    bands: list[tuple[int, int, str]] = []
    y = 0
    for first, end, kind in [*locked_rows(img, piece), (piece.height, piece.height, "")]:
        bands += [(a + y, b + y, k) for a, b, k in _bands([_row_kind(r) for r in bed[y:first]])]
        if kind:
            bands.append((first, end, kind))
        y = end
    out = []
    for kind in _ORDER:
        rows = [(a, b) for a, b, k in bands if k == kind]
        if not rows:
            continue
        index = np.concatenate([np.arange(a, b) for a, b in rows])
        cells = bed[index]
        used = cells[(cells != 0) & (cells != 13)]
        item = {"kind": kind, "rows": [[int(a), int(b)] for a, b in rows], "stitches": int(used.size),
                "codes": _counts(used)[:8], "changeable": kind in CHANGEABLE}
        if piece.option_line:
            item["carriers"] = [v for v in _counts(_option(img, piece, 3)[index]) if v]
            item["tension"] = [v for v in _counts(_option(img, piece, 6)[index]) if v]
        out.append(item)
    out.sort(key=lambda r: -max(b for _, b in r["rows"]))
    return out


def _find(img: DatImage, index: int) -> Piece:
    for p in find_pieces(img):
        if p.index == index:
            return p
    raise DatStitchError(f"Không có mảnh số {index}")


def _decode(data: bytes) -> DatImage:
    try:
        return read_dat(data)
    except DatFormatError as e:
        raise DatStitchError(UNREADABLE_MESSAGE) from e


def drawing_codes(img: DatImage) -> set[int]:
    """Codes on the needle beds; ``img.codes()`` would also give the Option Line labels."""
    return {int(c) for p in find_pieces(img) for c in np.unique(p.bed(img.cells))}


def read_piece(data: bytes, index: int) -> dict:
    """What the stitch editor needs; ``cells`` is the needle bed (uint8, top row first)."""
    img = _decode(data)
    piece = _find(img, index)
    used = drawing_codes(img)
    return {
        "status": STATUS_LABEL, "piece": index, "width": piece.width, "height": piece.height,
        "option_line": piece.option_line, "cells": piece.bed(img.cells),
        "locked": [[a, b] for a, b, _ in locked_rows(img, piece)],
        "codes": sorted(RELIEF & used), "structure_codes": sorted((PLAIN - RELIEF) & used),
        "regions": regions(img, piece),
    }


# --------------------------------------------------------------------------- writing

@dataclass
class StitchResult:
    data: bytes               # file with the edited piece only; empty when only checked
    stem: str
    dropped: int              # other pieces of the drawing, not in this file
    changed: int
    code_changes: dict[str, int]
    warnings: list[str] = field(default_factory=list)
    check: CheckReport | None = None


def _patch(piece: Piece, bed: np.ndarray, runs: Iterable[Run]) -> np.ndarray:
    patch = np.full(bed.shape, KEEP, dtype=np.int64)
    for n, (x, y, length, code) in enumerate(runs):
        if n >= MAX_RUNS:
            raise DatStitchError("Sửa quá nhiều chỗ trong một lần, lưu làm nhiều bản")
        if length < 1 or x < 0 or y < 0 or x + length > piece.width or y >= piece.height:
            raise DatStitchError("Có mũi sửa nằm ngoài vùng kim của mảnh")
        patch[y, x:x + length] = code
    patch[patch == bed] = KEEP
    return patch


def _where(piece: Piece, mask: np.ndarray) -> str:
    ys, xs = np.nonzero(mask)
    i = int(np.argmax(ys))
    return f"kim {int(xs[i]) + 1}, hàng {piece.height - int(ys[i])}"


def _warnings(img: DatImage, piece: Piece, bed: np.ndarray, patch: np.ndarray) -> list[str]:
    mask = patch != KEEP
    out = []
    structure = mask & ~(np.isin(bed, list(RELIEF)) & np.isin(patch, list(RELIEF)))
    if structure.any():
        out.append(f"{int(structure.sum())} mũi đổi cấu trúc (mã 3, 51, 52): một giường kim dừng hoặc thêm mũi, dễ kéo giãn "
                   "hoặc tuột mũi. Thợ phải kiểm và thêm hàng chuyển mũi trong KnitPaint trước khi dệt")
    moves = ~np.isin(bed, [0, 13, 16, *PLAIN])
    near = np.zeros_like(moves)
    near[1:] |= moves[:-1]
    near[:-1] |= moves[1:]
    if (mask & near).any():
        out.append(f"{int((mask & near).sum())} mũi sửa nằm sát hàng chuyển mũi (đầu tiên {_where(piece, mask & near)}): "
                   "kiểm lại trong KnitPaint")
    plain = np.pad(np.isin(bed, [*PLAIN, 16]) | moves, MARGIN)
    edge = np.zeros_like(mask)
    for d in range(1, MARGIN + 1):
        edge |= ~plain[MARGIN:-MARGIN, MARGIN - d:-MARGIN - d] | ~plain[MARGIN:-MARGIN, MARGIN + d:plain.shape[1] - MARGIN + d]
    if (mask & edge).any():
        out.append(f"{int((mask & edge).sum())} mũi sửa cách mép mảnh dưới {MARGIN} kim: mũi mép dễ méo hoặc tuột")
    if not piece.option_line:
        out.append("Bản vẽ không có Option Line: cò, độ chặt do KnitPaint Auto Process đặt, chưa kiểm được ở đây")
        return out
    rows = mask.any(axis=1)
    repeat = rows & ~(np.isin(_option(img, piece, 1), NO_REPEAT) & np.isin(_option(img, piece, 2), NO_REPEAT))
    if repeat.any():
        out.append(f"{int(repeat.sum())} hàng sửa có số lặp (R1, R2): chỗ sửa sẽ lặp lại theo số lần đặt trong KnitPaint")
    cancelled = rows & (_option(img, piece, 5) == 1)
    if cancelled.any():
        out.append(f"{int(cancelled.sum())} hàng sửa có R5 = 1 (hủy dệt): mũi sửa ở các hàng đó không được dệt")
    return out


def edit_stitches(src: DatImage, index: int, runs: Iterable[Run], *,
                  allow_structure_change: bool = False) -> tuple[DatImage, int, dict[str, int], list[str]]:
    """Whole drawing with the edits, cells changed, changes by code pair, and warnings. Every cell that
    is not in ``runs`` is compared with the source."""
    piece = _find(src, index)
    bed = piece.bed(src.cells)
    patch = _patch(piece, bed, runs)
    mask = patch != KEEP
    if not mask.any():
        raise DatStitchError("Chưa có mũi nào khác bản đang làm")
    allowed = PLAIN if allow_structure_change else RELIEF
    ends = np.zeros_like(mask)
    for first, end, _ in locked_rows(src, piece):
        ends[first:end] = mask[first:end]
    if ends.any():
        raise DatStitchError(f"{int(ends.sum())} mũi sửa nằm ở hàng khởi đầu, kết thúc hoặc chỗ nối hai mảnh (đầu tiên {_where(piece, ends)}), "
                             "các hàng này phải sửa trong KnitPaint")
    new = {int(c) for c in np.unique(patch[mask])}
    old = {int(c) for c in np.unique(bed[mask])}
    if not new <= PLAIN:
        raise DatStitchError(f"Mã {sorted(new - PLAIN)} không ghi được ở đây (chỉ {sorted(PLAIN)})")
    if not old <= PLAIN:
        raise DatStitchError(f"Có mũi sửa đè lên mã {sorted(old - PLAIN)} (ô trống, chuyển mũi, điểm cò hoặc mã điều khiển), "
                             f"đầu tiên {_where(piece, mask & ~np.isin(bed, list(PLAIN)))}")
    if not new | old <= allowed:
        raise DatStitchError(f"Mã {sorted((new | old) - allowed)} đổi cấu trúc mũi, phải bật cho phép đổi cấu trúc")
    missing = sorted(new - drawing_codes(src))
    if missing:
        raise DatStitchError(f"Mã {missing} chưa có trong bản vẽ gốc, không thêm mã mới")

    out = write_into(src, piece.x, piece.y, patch)
    want = src.cells.copy()
    piece.bed(want)[mask] = patch[mask]
    if ((out.header, out.palette, out.compressed) != (src.header, src.palette, src.compressed)
            or not np.array_equal(out.cells, want)):
        raise AssertionError("more than the edited stitches changed")
    pairs, counts = np.unique(np.stack([bed[mask], patch[mask]]), axis=1, return_counts=True)
    changes = {f"{int(a)}->{int(b)}": int(n) for (a, b), n in zip(pairs.T, counts)}
    return out, int(mask.sum()), changes, _warnings(src, piece, bed, patch)


def edit_piece(source: bytes, index: int, runs: Iterable[Run], limits: Limits, stem: str, *,
               allow_structure_change: bool = False, write: bool = True,
               good: DatImage | None = None) -> StitchResult:
    """File of the edited piece alone (``write`` False: check only, much faster; ``good``: see ``check_dat``). Raises
    :class:`DatStitchError` (with ``check``) when the pre-machine check has a red finding, so a drawing
    the machine must not get is never returned."""
    src = _decode(source)
    edited, changed, changes, warnings = edit_stitches(src, index, runs, allow_structure_change=allow_structure_change)
    plan = plan_split(src)
    if plan.single:
        before, after, dropped = src, edited, 0
    else:
        part = plan.part(index)
        after_plan = SplitPlan(edited, plan.parts, plan.loose)
        before, after, dropped = part_image(plan, part), part_image(after_plan, part), len(plan.parts) - 1
        stem = part.file_stem(stem)
    check = check_dat(after, limits, before, name=f"{stem}.DAT", source_name=stem, good=good)
    if not check.ok:
        first = next(f.message for f in check.findings if f.level == "error")
        raise DatStitchError(f"Bản sửa còn {check.count('error')} lỗi đỏ, không lưu: {first}", check)
    data = b""
    if write:
        data = write_checked(edited) if plan.single else part_bytes(after_plan, part)
    return StitchResult(data, stem, dropped, changed, changes, warnings, check)
