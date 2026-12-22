"""Change the width of a piece in a workshop ``.DAT`` by whole pattern repeats, and grade sizes the same way
(David 21/12: "đổi khổ = lặp/cắt nguyên chu kỳ"; size rows: standard ratio first, shop table and other-size
``.DAT`` later).

How it works. The piece is taken alone (:func:`engine.dat_split.plan_split`, one piece per file as the machine
needs). Its knitted columns must repeat with a period ``p``: every column equals the one ``p`` needles to its
right over all rows of the frame (setup rows, rib, pattern, width row). Adding ``n`` repeats inserts ``n * p``
copies of one repeat at a repeat boundary; removing cuts ``n * p`` columns there. Everything right of the cut
moves with it: the edge marks, the right Option Line block, the width row. Each row keeps its Option Line
values, so the function columns stay as they were; rows are never added or removed.

The repeat search tolerates a few odd cells (:data:`MAX_MISMATCH`), and a short text or a small single motif fits
in that tolerance. Columns holding such cells are never copied or cut: the change moves to the nearest repeat
boundary clear of them (``ResizeResult.moved``), and is refused when there is none.

Only pieces with straight sides qualify (collar, cuff, hem band, placket, straight panels): a shaped piece
(neck, armhole, sleeve cap) needs the shaping engine ("Tính dáng khi nhảy size", not built yet) and is refused.

Status: **thử nghiệm, chưa dệt kiểm chứng**. The new file must be opened in KnitPaint, run through Auto
Process and knitted once at the workshop before production.

CLI::

    python -m engine.dat_resize FILE.DAT --piece N --list
    python -m engine.dat_resize FILE.DAT --piece N --width W -o OUT.DAT [--at center|left|right]
"""

from __future__ import annotations

import argparse
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

import numpy as np

from engine import dat_check
from engine.dat_io import STATUS_LABEL, DatImage, read_dat, write_checked
from engine.dat_split import DatSplitError, part_image, plan_split
from engine.dat_text import OL_WIDTH, DatTextError, Piece, find_pieces

MARGIN = 4            # needles at each side of the knitted area left out of the repeat search (selvage, marks)
MAX_MISMATCH = 0.005  # share of cells allowed to differ between a column and the one a repeat away
EDGE_SLACK = 1        # a row may start or end one needle in (alternate needles left empty)
GUARD = 12            # clear needles kept between the change and an odd cell, so a word is never pulled apart
HOLE = 3              # a gap of 3 or more empty needles inside a row is a cut-out (neck), not alternate needles
ANCHORS = ("center", "left", "right")
SIZES = ("S", "M", "L", "XL")
STANDARD_STEP = 0.06  # standard ratio between sizes (temporary, David 21/12); the shop table comes first later
SOURCE_STANDARD = "standard"


class DatResizeError(DatTextError):
    """The piece cannot be resized safely; the message is for the user (Vietnamese)."""


@dataclass
class RepeatInfo:
    """What :func:`analyse` finds in one piece. Columns are counted inside the needle bed."""

    piece: int
    bed_width: int
    knit_left: int
    knit_right: int     # last knitted column (included)
    period: int | None
    straight: bool
    reason: str = ""    # why the piece cannot be resized, for the user

    @property
    def knit_width(self) -> int:
        return self.knit_right - self.knit_left + 1

    def to_dict(self) -> dict:
        return {**asdict(self), "knit_width": self.knit_width}


@dataclass
class ResizeResult:
    image: DatImage
    info: RepeatInfo
    old_width: int
    new_width: int
    delta: int
    at: int             # bed column where repeats were added or cut
    notes: list[str] = field(default_factory=list)
    moved: bool = False  # changed away from the asked place, to keep a text or single motif whole

    def to_dict(self) -> dict:
        return {"info": self.info.to_dict(), "old_width": self.old_width, "new_width": self.new_width,
                "delta": self.delta, "at": self.at, "notes": self.notes, "moved": self.moved, "status": STATUS_LABEL}


# --------------------------------------------------------------------------- analyse

def _single(img: DatImage, index: int) -> tuple[DatImage, Piece]:
    """Piece ``index`` alone on its frame (other pieces erased), as the split files hold it."""
    try:
        plan = plan_split(img)
    except DatSplitError as e:
        raise DatResizeError(str(e)) from e
    try:
        part = plan.part(index) if not plan.single else plan.parts[0]
    except StopIteration as e:
        raise DatResizeError(f"Không có mảnh số {index}") from e
    if not part.developed:
        raise DatResizeError("Mảnh còn màu package (mã từ 200), cần Dev. trong KnitPaint trước khi đổi khổ")
    alone = part_image(plan, part)
    pieces = find_pieces(alone)
    if len(pieces) != 1:
        raise DatResizeError("Không tách được mảnh này thành một file riêng để đổi khổ")
    return alone, pieces[0]


def _period(bed: np.ndarray, lo: int, hi: int) -> int | None:
    """Smallest repeat of columns ``lo..hi`` (included); None when nothing repeats at least twice."""
    span = hi - lo + 1
    block = bed[:, lo:hi + 1]
    for p in range(2, span // 2 + 1):
        a, b = block[:, :span - p], block[:, p:]
        if np.count_nonzero(a != b) <= MAX_MISMATCH * a.size:
            return p
    return None


def analyse(img: DatImage, index: int) -> RepeatInfo:
    alone, piece = _single(img, index)
    return _analyse_bed(piece.bed(alone.cells), index)


def _analyse_bed(bed: np.ndarray, index: int) -> RepeatInfo:
    rows = [np.flatnonzero(r) for r in bed]
    rows = [r for r in rows if r.size]
    if not rows:
        return RepeatInfo(index, bed.shape[1], 0, 0, None, False, "Mảnh không có mũi dệt")
    left, right = min(int(r[0]) for r in rows), max(int(r[-1]) for r in rows)
    # thẳng mép: mọi hàng có mũi bắt đầu và kết thúc sát mép vùng dệt (cho phép cách 1 kim do kim cách kim)
    straight = all(r[0] - left <= EDGE_SLACK and right - r[-1] <= EDGE_SLACK for r in rows)
    # lỗ trống liền từ HOLE kim trong hàng (khoét cổ giữa thân) cũng là mảnh có dáng; kim cách kim (lỗ 1 kim) thì không
    straight = straight and all(int(np.diff(r).max(initial=1)) <= HOLE for r in rows)
    if not straight:
        return RepeatInfo(index, bed.shape[1], left, right, None, False,
                          "Mảnh có dáng (khoét cổ, nách, đầu tay): đổi khổ cần Tính dáng khi nhảy size, đang phát triển")
    lo, hi = left + MARGIN, right - MARGIN
    p = _period(bed, lo, hi) if hi - lo >= 4 else None
    if p is None:
        return RepeatInfo(index, bed.shape[1], left, right, None, True, "Không tìm thấy chu kỳ hoa văn lặp theo khổ ngang")
    return RepeatInfo(index, bed.shape[1], left, right, p, True)


# --------------------------------------------------------------------------- resize

def _odd_columns(bed: np.ndarray, lo: int, hi: int, p: int) -> np.ndarray:
    """Per bed column: True when ``lo..hi`` (included) holds a cell there that breaks the repeat (text, single motif)."""
    block = bed[:, lo:hi + 1]
    span = block.shape[1]
    k = span // p
    full = block[:, :k * p].reshape(block.shape[0], k, p)
    best, mode = np.zeros((full.shape[0], p), dtype=np.int64), full[:, 0].copy()
    for i in range(k):  # most common code of each row and phase
        same = (full == full[:, i:i + 1]).sum(axis=1)
        better = same > best
        best[better], mode[better] = same[better], full[:, i][better]
    phase = np.arange(span) % p
    odd = (block != mode[:, phase]) | (2 * best <= k)[:, phase]  # không có mã chiếm đa số: không biết bên nào là nền
    out = np.zeros(bed.shape[1], dtype=bool)
    out[lo:hi + 1] = odd.any(axis=0)
    return out


def _cut_at(info: RepeatInfo, anchor: str, n_cut: int, odd: np.ndarray) -> tuple[int, bool]:
    """Bed column, on a repeat boundary inside the margins, where repeats are added or cut, and whether it had to
    move away from the asked place to stay clear of ``odd`` columns."""
    p = info.period or 1
    n = max(n_cut, p)  # số cột bị chép hoặc bị cắt
    lo, hi = info.knit_left + MARGIN, info.knit_right - MARGIN + 1  # repeats may start at lo..hi-p
    last = lo + ((hi - lo - n) // p) * p
    if last < lo:
        raise DatResizeError("Khổ quá hẹp để cắt bớt số chu kỳ này")
    mid = (info.knit_left + info.knit_right + 1) // 2 - n // 2
    want = {"left": lo, "right": last, "center": min(last, max(lo, lo + round((mid - lo) / p) * p))}[anchor]
    clear = [x for x in range(lo, last + 1, p) if not odd[max(0, x - GUARD):x + n + GUARD].any()]
    if not clear:
        raise DatResizeError("Không còn chỗ trống để thêm bớt mà không chạm chữ hoặc họa tiết riêng trên mảnh: "
                             "đổi khổ trên bản chưa ghi chữ, rồi ghi chữ lại")
    at = min(clear, key=lambda x: abs(x - want))
    return at, at != want


def resize_width(img: DatImage, index: int, new_width: int, anchor: str = "center", max_needles: int | None = None) -> ResizeResult:
    """Piece ``index`` alone, its knitted width changed to ``new_width`` needles by whole repeats."""
    if anchor not in ANCHORS:
        raise DatResizeError(f"Vị trí thêm bớt phải là một trong {', '.join(ANCHORS)}")
    alone, piece = _single(img, index)
    cells = alone.cells
    info = _analyse_bed(piece.bed(cells), index)
    if info.reason:
        raise DatResizeError(info.reason)
    p, old = info.period, info.knit_width
    assert p is not None
    delta = new_width - old
    if delta == 0:
        raise DatResizeError("Khổ mới bằng khổ gốc")
    if delta % p:
        lo, hi = new_width - delta % p, new_width - delta % p + p
        raise DatResizeError(f"Khổ mới lệch {delta % p} kim so với nguyên chu kỳ {p} kim: chọn {lo} hoặc {hi} kim")
    if max_needles and new_width > max_needles:
        raise DatResizeError(f"Khổ {new_width} kim vượt khổ máy ({max_needles} kim), thừa {new_width - max_needles} kim")
    if new_width < 2 * p or new_width < 2 * MARGIN + p:
        raise DatResizeError(f"Khổ quá nhỏ: cần ít nhất {max(2 * p, 2 * MARGIN + p)} kim")

    bed = piece.bed(cells)
    odd = _odd_columns(bed, info.knit_left + MARGIN, info.knit_right - MARGIN, p)
    at, moved = _cut_at(info, anchor, max(0, -delta), odd)
    x = piece.x + at
    height, width = cells.shape
    if delta > 0:
        rep = cells[:, x:x + p]
        out = np.concatenate([cells[:, :x], np.tile(rep, (1, delta // p)), cells[:, x:]], axis=1)
        if np.any(out[:, width:]):
            raise DatResizeError("Khung bản vẽ không đủ chỗ bên phải để nới khổ")
        out = out[:, :width]
    else:
        n = -delta
        out = np.concatenate([cells[:, :x], cells[:, x + n:], np.zeros((height, n), dtype=cells.dtype)], axis=1)
    out = np.ascontiguousarray(out)
    result = DatImage(alone.header, alone.palette, out, alone.compressed)
    _verify(alone, piece, result, x, delta)
    notes = [f"Thêm {delta // p} chu kỳ ({delta} kim)" if delta > 0 else f"Cắt bớt {-delta // p} chu kỳ ({-delta} kim)",
             "Mũi, mật độ, số hàng, cột chức năng và Option Line giữ nguyên",
             f"Trạng thái: {STATUS_LABEL}. Mở trong KnitPaint, Auto Process và dệt thử ở xưởng trước khi chạy hàng"]
    if moved:
        notes.append("Chỗ thêm bớt đã dời để không chạm chữ hoặc họa tiết riêng: xem lại vị trí chữ")
    return ResizeResult(result, info, old, new_width, delta, at, notes, moved)


def _verify(src: DatImage, piece: Piece, out: DatImage, x: int, delta: int) -> None:
    """The result must be the source with columns added or cut at ``x`` and nothing else."""
    found = find_pieces(out)
    if len(found) != 1:
        raise DatResizeError("Sau khi đổi khổ không còn đúng một mảnh: không ghi")
    q = found[0]
    if (q.y, q.height, q.x, q.width) != (piece.y, piece.height, piece.x, piece.width + delta):
        raise DatResizeError("Khung mảnh sau khi đổi khổ không khớp (Option Line lệch): không ghi")
    a, b = src.cells, out.cells
    if not np.array_equal(a[:, :x], b[:, :x]):
        raise AssertionError("cells left of the cut changed")
    keep = a.shape[1] - max(delta, 0) - x
    shift_src = a[:, x:x + keep] if delta > 0 else a[:, x - delta:]
    shift_out = b[:, x + delta:x + delta + keep] if delta > 0 else b[:, x:x + shift_src.shape[1]]
    if not np.array_equal(shift_src, shift_out):
        raise AssertionError("cells right of the cut changed")
    for side_src, side_out in ((a[:, piece.x - OL_WIDTH:piece.x], b[:, q.x - OL_WIDTH:q.x]),
                               (a[:, piece.x + piece.width:piece.x + piece.width + OL_WIDTH], b[:, q.x + q.width:q.x + q.width + OL_WIDTH])):
        if not np.array_equal(side_src, side_out):
            raise AssertionError("Option Line block changed")
    broken = [f.message for f in dat_check.check_frames(out, found) if f.level == dat_check.ERROR]
    if broken:
        raise DatResizeError(f"Bản sau khi đổi khổ có khung hỏng: {broken[0]}")


def resize_bytes(data: bytes, index: int, new_width: int, anchor: str = "center", max_needles: int | None = None) -> tuple[bytes, ResizeResult]:
    try:
        img = read_dat(data)
    except ValueError as e:
        raise DatResizeError("Không đọc được file .DAT") from e
    res = resize_width(img, index, new_width, anchor, max_needles)
    return write_checked(res.image), res


# --------------------------------------------------------------------------- grade

def standard_ratio(size: str) -> float:
    return STANDARD_STEP * (SIZES.index(size) - SIZES.index("M"))


def grade_plan(info: RepeatInfo, base: str, ratios: dict[str, float] | None = None, max_needles: int | None = None) -> list[dict]:
    """Width of each size, rounded to whole repeats. ``ratios``: size -> fraction vs M; missing = standard ±6%.

    Less than one repeat away from the source width rounds back to it: the row says so ("trùng khổ gốc"),
    the app never pads with plain ground."""
    if base not in SIZES:
        raise DatResizeError(f"Size gốc phải là một trong {', '.join(SIZES)}")
    if info.reason or not info.period:
        raise DatResizeError(info.reason or "Không tìm thấy chu kỳ hoa văn")
    r = {s: (ratios or {}).get(s, standard_ratio(s)) for s in SIZES}
    p, w0, out = info.period, info.knit_width, []
    for s in SIZES:
        f = (1 + r[s]) / (1 + r[base])
        w = w0 + round((w0 * f - w0) / p) * p
        row = {"size": s, "base": s == base, "width": w, "delta": w - w0, "repeats": (w - w0) // p,
               "source": SOURCE_STANDARD if s not in (ratios or {}) else "table", "same_as_base": s != base and w == w0,
               "too_wide": bool(max_needles and w > max_needles)}
        out.append(row)
    return out


# --------------------------------------------------------------------------- CLI

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("file", type=Path)
    ap.add_argument("--piece", type=int, default=1)
    ap.add_argument("--list", action="store_true")
    ap.add_argument("--width", type=int)
    ap.add_argument("--at", choices=ANCHORS, default="center")
    ap.add_argument("-o", "--out", type=Path)
    a = ap.parse_args(argv)
    img = read_dat(a.file.read_bytes())
    try:
        if a.list or a.width is None:
            info = analyse(img, a.piece)
            print(info.to_dict())
            if not info.reason:
                for row in grade_plan(info, "M"):
                    print(row)
            return 0
        data, res = resize_bytes(a.file.read_bytes(), a.piece, a.width, a.at)
    except DatResizeError as e:
        print(f"Lỗi: {e}", file=sys.stderr)
        return 2
    out = a.out or a.file.with_name(f"{a.file.stem}-{a.width}.DAT")
    out.write_bytes(data)
    print(res.to_dict())
    print(f"Đã ghi {out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
