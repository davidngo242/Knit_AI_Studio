"""Write text into an existing KnitPaint ``.DAT`` drawing (P4, week-2 plan).

Joins the 12G pixel font (P3, :mod:`engine.pixel_font`) and the in-place writer (P1,
:func:`engine.dat_io.write_into`): only cells under the letters change, with a code the
drawing already uses, and the result comes with a cell-by-cell report and before/after pictures.

Status: **thử nghiệm, chưa dệt kiểm chứng** (experimental, not yet knitted).

Pieces. A workshop drawing holds several pieces, each between a left (L20..L1) and a right
(R1..R20) Option Line block (docs/ky-thuat/03 s2.3). :func:`find_pieces` returns the needle bed
of each piece, so the function columns are never part of a text zone. A drawing with no Option
Line (a BMP sent from Paint) is one piece.

What may be written. A code is a stitch command, not a yarn colour (docs/ky-thuat/02 s1), so
"changing the colour" of a cell changes the stitch:

* background 1 and/or 2 (front/back knit), text in the other one: relief text with the same yarn.
  Both knit on every needle, so there is no float and no new carrier. This is the only pair used
  without asking. On a rib (1 and 2 side by side) half of the letter cells already hold the text
  code; ``panel`` first turns the box around the text into one code so the letters stand out.
* background 3, 51 or 52, or text in one of them: one bed would stop or start knitting inside the
  letters. Refused unless ``allow_structure_change`` is set, and then reported as a warning.
* every other code (0, transfers, move, feeder point 13, codes >= 100) is never overwritten and
  never used for text.

Text in a second yarn colour needs another carrier on the Option Line and is out of scope.

CLI::

    python -m engine.dat_text FILE.DAT --list
    python -m engine.dat_text FILE.DAT "TEXT" -o OUT_DIR [--piece N] [--x X --y Y] [--ink CODE]
                              [--stroke-x N] [--stroke-y N] [--spacing N] [--rotate180] [--panel]
                              [--allow-structure-change]
"""

from __future__ import annotations

import argparse
import io
import json
import sys
from dataclasses import asdict, dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engine import dat_io, pixel_font
from engine.dat2png import palette_rgb
from engine.dat_io import (
    KEEP,
    DatFormatError,
    DatImage,
    read_dat,
    write_checked,
    write_into,
)

STATUS_LABEL = dat_io.STATUS_LABEL
UNREADABLE_MESSAGE = "Không đọc được file .DAT: file hỏng hoặc không phải bản vẽ KnitPaint (.DAT)"

RELIEF = frozenset({1, 2})               # front knit / back knit
PLAIN = frozenset({1, 2, 3, 51, 52})     # plain knitting; the only codes read or written here
_INK_ORDER = {1: (2, 3), 2: (1, 3), 3: (2, 1), 51: (52, 1, 2), 52: (51, 2, 1)}
MARGIN = 2            # plain cells kept around automatically placed text
MIN_CONTRAST = 0.7    # share of letter cells that change; below this the text is hard to read
OL_WIDTH = 40         # 20 Option Line columns x [label, value]
MIN_PIECE = (30, 15)  # needles, rows; smaller framed blocks are package base patterns


class DatTextError(ValueError):
    """The text cannot be written; the message is for the user (Vietnamese)."""


# --------------------------------------------------------------------------- pieces

@dataclass(frozen=True)
class Piece:
    """Needle bed of one piece. ``x``/``y``: left column and top row in the drawing."""

    index: int  # from 1, top to bottom then left to right
    x: int
    y: int
    width: int
    height: int
    option_line: bool

    def bed(self, cells: np.ndarray) -> np.ndarray:
        return cells[self.y:self.y + self.height, self.x:self.x + self.width]

    def contains(self, x: int, y: int, w: int = 1, h: int = 1) -> bool:
        return (self.x <= x and self.y <= y and x + w <= self.x + self.width
                and y + h <= self.y + self.height)


def _label_runs(cells: np.ndarray, labels) -> np.ndarray:
    """``(row, x)`` of every place where ``labels`` sit at x, x+2, x+4, ... on one row."""
    span = 2 * (len(labels) - 1)
    if cells.shape[1] <= span:
        return np.empty((0, 2), dtype=np.int64)
    hits = np.argwhere(cells[:, :cells.shape[1] - span] == labels[0])
    for k, label in enumerate(labels[1:], start=1):
        hits = hits[cells[hits[:, 0], hits[:, 1] + 2 * k] == label]
    return hits


def find_pieces(img: DatImage, min_piece: tuple[int, int] = MIN_PIECE) -> list[Piece]:
    """Pieces framed by Option Line blocks; the whole drawing when it has none.

    The left block is matched on labels L20..L2 and the right one on R2..R20: the label cells of
    L1 and R1 hold 6/7 (carriage direction) in the workshop files.
    """
    cells = img.cells
    rights: dict[int, list[int]] = {}
    for y, x in _label_runs(cells, range(2, 21)).tolist():
        rights.setdefault(y, []).append(x - 2)  # column of R1
    open_runs: dict[tuple[int, int], list[int]] = {}
    for y, x in _label_runs(cells, range(20, 1, -1)).tolist():
        left = x + OL_WIDTH
        right = min((r for r in rights.get(y, ()) if r > left), default=None)
        if right is not None:
            open_runs.setdefault((left, right), []).append(y)
    boxes = []
    for (left, right), ys in open_runs.items():
        for run in np.split(np.array(ys), np.flatnonzero(np.diff(ys) != 1) + 1):
            if right - left >= min_piece[0] and run.size >= min_piece[1]:
                boxes.append((int(run[0]), left, right - left, int(run.size)))
    if not boxes:
        if rights or open_runs:
            raise DatTextError("Bản vẽ có Option Line nhưng không tách được mảnh nào đủ lớn để ghi chữ")
        return [Piece(1, 0, 0, img.width, img.height, False)]
    return [Piece(i, x, y, w, h, True) for i, (y, x, w, h) in enumerate(sorted(boxes), start=1)]


def describe_pieces(img: DatImage) -> list[dict]:
    out = []
    for p in find_pieces(img):
        values, counts = np.unique(p.bed(img.cells), return_counts=True)
        order = np.argsort(-counts)
        out.append({**asdict(p), "codes": {str(int(values[i])): int(counts[i]) for i in order}})
    return out


# --------------------------------------------------------------------------- choice of place and code

def _pick_piece(pieces: list[Piece], number: int | None, x: int | None, y: int | None) -> Piece:
    if number is not None:
        for p in pieces:
            if p.index == number:
                return p
        raise DatTextError(f"Không có mảnh số {number} (bản vẽ có mảnh 1 đến {len(pieces)})")
    if x is not None and y is not None:
        for p in pieces:
            if p.contains(x, y):
                return p
        raise DatTextError(f"Vị trí x={x}, y={y} không nằm trong vùng kim của mảnh nào")
    if len(pieces) == 1:
        return pieces[0]
    sizes = "; ".join(f"{p.index}: {p.width} × {p.height}" for p in pieces)
    raise DatTextError(f"Bản vẽ có {len(pieces)} mảnh, cần chọn mảnh để ghi chữ (số mảnh: kim × hàng): {sizes}")


def _find_place(bed: np.ndarray, codes: frozenset[int], h: int, w: int) -> tuple[int, int] | None:
    """Top-left (row, column) of an ``h`` x ``w`` box that, with :data:`MARGIN` around it, holds
    only ``codes``; the one closest to the middle of the bed."""
    bh, bw = h + 2 * MARGIN, w + 2 * MARGIN
    if bh > bed.shape[0] or bw > bed.shape[1]:
        return None
    s = np.pad(np.isin(bed, list(codes)).astype(np.int64), ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    full = s[bh:, bw:] - s[:-bh, bw:] - s[bh:, :-bw] + s[:-bh, :-bw] == bh * bw
    ys, xs = np.nonzero(full)
    if not ys.size:
        return None
    dist = np.abs(2 * ys + bh - bed.shape[0]) + np.abs(2 * xs + bw - bed.shape[1])
    i = int(np.argmin(dist))
    return int(ys[i]) + MARGIN, int(xs[i]) + MARGIN


def _choose_ink(box: np.ndarray, mask: np.ndarray, ink: int | None, bed_codes: set[int],
                all_codes: set[int], allow_structure_change: bool) -> tuple[int, list[str]]:
    """Code for the letters on this background, and warnings. Raises if the pair is refused."""
    under = {int(c) for c in np.unique(box)}
    bad = sorted(under - PLAIN)
    if bad:
        raise DatTextError(f"Vùng chữ có mã {bad} không phải mũi trơn (ô trống, chuyển mũi, điểm cò hoặc mã "
                           "điều khiển), không ghi đè. Chọn vị trí khác")
    if len(under) > 2 or (len(under) == 2 and under != RELIEF):
        raise DatTextError(f"Nền chữ trộn các mã {sorted(under)}: chỉ ghi được trên nền 1 mã, hoặc nền gồm mã 1 và 2")
    warnings: list[str] = []
    if ink is None:
        if under == RELIEF:  # rib or stripes: the code that changes more letter cells; front knit on a tie
            ink = 1 if (box[mask] == 2).sum() >= (box[mask] == 1).sum() else 2
        else:
            base = next(iter(under))
            options = [c for c in _INK_ORDER[base] if allow_structure_change or {base, c} == RELIEF]
            ink = next((c for c in options if c in bed_codes), None)
            if ink is None:
                ink = next((c for c in options if c in all_codes), None)
            if ink is None and not allow_structure_change and base not in RELIEF:
                raise DatTextError(_structure_message(base, None))
            if ink is None:
                raise DatTextError(f"Nền chỉ có mã {base} và bản vẽ không có mã mũi trơn nào khác để làm chữ; "
                                   "thêm mã mới phải làm trong KnitPaint")
    if ink not in PLAIN:
        raise DatTextError(f"Mã {ink} không dùng làm chữ được (chỉ {sorted(PLAIN)})")
    if ink not in all_codes:
        raise DatTextError(f"Mã {ink} chưa có trong bản vẽ gốc, không thêm mã mới")
    if under == {ink}:
        raise DatTextError(f"Mã chữ {ink} trùng mã nền, chữ sẽ không hiện")
    if not (under | {ink}) <= RELIEF:
        base = min(under - {ink})
        if not allow_structure_change:
            raise DatTextError(_structure_message(base, ink))
        warnings.append(f"Đổi cấu trúc mũi (nền {base}, chữ {ink}): một giường kim dừng hoặc thêm mũi trong nét chữ, "
                        "dễ kéo giãn hoặc đứt sợi. Thợ phải kiểm và thêm hàng chuyển mũi trong KnitPaint trước khi dệt")
    if ink not in bed_codes:
        warnings.append(f"Mã chữ {ink} có trong bản vẽ nhưng chưa dùng ở mảnh này")
    return ink, warnings


def _structure_message(base: int, ink: int | None) -> str:
    pair = f"nền {base}, chữ {ink}" if ink is not None else f"nền {base}"
    return (f"Cần đổi cấu trúc mũi ({pair}), không chỉ đổi mặt mũi như cặp mã 1 và 2. Chọn vùng nền mã 1 hoặc 2, "
            "hoặc bật cho phép đổi cấu trúc mũi để thử (thợ phải kiểm trong KnitPaint)")


def _auto_place(bed: np.ndarray, mask: np.ndarray, ink: int | None, all_codes: set[int],
                allow_structure_change: bool) -> tuple[int, int]:
    """Best box for the text: plain 1 or 2 first, then 1 + 2 mixed (rib), then 3/51/52 if allowed."""
    bed_codes = {int(c) for c in np.unique(bed)}
    by_size = sorted(bed_codes & PLAIN, key=lambda c: -int((bed == c).sum()))
    groups = [frozenset({c}) for c in by_size if c in RELIEF]
    if RELIEF <= bed_codes:
        groups.append(RELIEF)
    groups += [frozenset({c}) for c in by_size if c not in RELIEF]
    h, w = mask.shape
    refused: DatTextError | None = None
    for codes in groups:
        at = _find_place(bed, codes, h, w)
        if at is None:
            continue
        box = bed[at[0]:at[0] + h, at[1]:at[1] + w]
        try:
            _choose_ink(box, mask, ink, bed_codes, all_codes, allow_structure_change)
        except DatTextError as e:
            refused = refused or e
            continue
        return at
    if refused is not None:
        raise refused
    raise DatTextError(f"Không có vùng trơn nào đủ chỗ cho chữ {w} kim × {h} hàng (thêm {MARGIN} ô lề mỗi phía) trong "
                       f"mảnh {bed.shape[1]} × {bed.shape[0]}. Rút ngắn chữ, giảm cỡ nét hoặc chọn mảnh khác")


def _option_line_warnings(img: DatImage, piece: Piece, y: int, h: int) -> list[str]:
    if not piece.option_line:
        return ["Bản vẽ không có Option Line: cò, độ chặt do KnitPaint Auto Process đặt, chưa kiểm được ở đây"]
    right = piece.x + piece.width
    out = []
    for col, name in ((1, "số lặp (R1)"), (2, "số lặp (R2)"), (3, "tổ hợp cò (R3)"), (6, "độ chặt (R6)")):
        values = np.unique(img.cells[y:y + h, right + 2 * (col - 1) + 1]).tolist()
        if len(values) > 1:
            out.append(f"Các hàng của chữ dùng nhiều {name}: {values}")
    cancelled = int((img.cells[y:y + h, right + 9] == 1).sum())  # R5 = 1: knit cancel
    if cancelled:
        out.append(f"{cancelled} hàng của chữ có R5 = 1 (hủy dệt): nét chữ ở các hàng đó không được dệt")
    return out


def _edge_warnings(target: Piece, cells: np.ndarray, x: int, y: int, w: int, h: int) -> list[str]:
    """Automatic placement keeps :data:`MARGIN` plain cells around the text; a chosen x, y may not."""
    around = cells[max(y - MARGIN, target.y):min(y + h + MARGIN, target.y + target.height),
                   max(x - MARGIN, target.x):min(x + w + MARGIN, target.x + target.width)]
    if around.shape == (h + 2 * MARGIN, w + 2 * MARGIN) and np.isin(around, list(PLAIN)).all():
        return []
    return [f"Chữ cách mép mảnh hoặc ô không phải mũi trơn dưới {MARGIN} ô, nét ngoài cùng dễ méo hoặc tuột mũi"]


# --------------------------------------------------------------------------- pictures

_BG, _FG = (255, 255, 255), (40, 40, 40)


def preview_window(piece: Piece, box: dat_io.Region) -> dat_io.Region:
    """Part of the drawing to show: the piece, cut to about 60 cells around the text if larger."""
    x, y, w, h = box
    x0, x1 = piece.x, piece.x + piece.width
    y0, y1 = piece.y, piece.y + piece.height
    if piece.width > 600:
        x0, x1 = max(x0, x - 60), min(x1, x + w + 60)
    if piece.height > 160:
        y0, y1 = max(y0, y - 60), min(y1, y + h + 60)
    return x0, y0, x1 - x0, y1 - y0


def render_preview(img: DatImage, window: dat_io.Region, box: dat_io.Region | None = None) -> bytes:
    """PNG of one window in the ``.DAT`` colours with rulers: x = column from the left, y = row from
    the top of the drawing (the same numbers as ``x``/``y`` of the text). ``box`` is outlined."""
    x0, y0, w, h = window
    scale = max(2, min(8, 1400 // w))
    left, top = 44, 20
    rgb = palette_rgb(img)[img.cells[y0:y0 + h, x0:x0 + w]]
    pic = Image.fromarray(rgb).resize((w * scale, h * scale), Image.Resampling.NEAREST)
    out = Image.new("RGB", (left + w * scale + 1, top + h * scale + 1), _BG)
    out.paste(pic, (left, top))
    draw = ImageDraw.Draw(out)
    font = ImageFont.load_default(11)
    for x in range(-(-x0 // 10) * 10, x0 + w, 10):
        px = left + (x - x0) * scale
        major = x % 50 == 0
        draw.line((px, top - (7 if major else 3), px, top - 1), fill=_FG)
        if major:
            draw.text((px + 2, 2), str(x), fill=_FG, font=font)
    for y in range(-(-y0 // 10) * 10, y0 + h, 10):
        py = top + (y - y0) * scale
        major = y % 20 == 0
        draw.line((left - (7 if major else 3), py, left - 1, py), fill=_FG)
        if major:
            draw.text((2, py - 6), str(y), fill=_FG, font=font)
    if box is not None:
        bx, by, bw, bh = box
        a, b = left + (bx - x0) * scale, top + (by - y0) * scale
        c, d = a + bw * scale, b + bh * scale
        draw.rectangle((a - 2, b - 2, c + 1, d + 1), outline=(0, 0, 0))
        draw.rectangle((a - 1, b - 1, c, d), outline=(255, 255, 255))
    buf = io.BytesIO()
    out.save(buf, "PNG")
    return buf.getvalue()


# --------------------------------------------------------------------------- main entry

@dataclass
class TextResult:
    data: bytes        # the whole drawing with the text; the file for the machine is ``dat_split.single_piece``
    report: dict       # JSON-ready
    before_png: bytes
    after_png: bytes


def write_text(src_bytes: bytes, text: str, *, piece: int | None = None, x: int | None = None,
               y: int | None = None, ink: int | None = None,
               stroke_x: int = pixel_font.DEFAULT_STROKE_X, stroke_y: int = pixel_font.DEFAULT_STROKE_Y,
               spacing: int = 1, rotate180: bool = False, panel: bool = False,
               allow_structure_change: bool = False) -> TextResult:
    """Write ``text`` into the drawing and report every changed cell.

    ``piece``: needed when the drawing has several pieces and no ``x``, ``y`` is given.
    ``x``, ``y``: top-left cell of the text in the drawing (both or neither). Without them the
    text goes to the plain area closest to the middle of the piece. ``ink``: code of the letters
    (default: a code used on this piece's needle bed first, else another code of the drawing, with a warning). ``rotate180`` turns the text upside down, for
    a piece that is worn folded over. ``panel`` (background 1 and 2 only) clears the text box and
    :data:`MARGIN` cells around it to the other code first, so text on a rib is readable. Raises :class:`DatTextError` when it cannot be done safely.
    """
    if (x is None) != (y is None):
        raise DatTextError("Cần nhập cả x và y, hoặc bỏ trống cả hai để tự chọn vị trí")
    try:
        src = read_dat(src_bytes)
    except DatFormatError as e:
        raise DatTextError(UNREADABLE_MESSAGE) from e
    try:
        mask = pixel_font.render_text(text, stroke_x, stroke_y, spacing).astype(bool)
    except pixel_font.FontError as e:
        raise DatTextError(str(e)) from e
    if rotate180:
        mask = mask[::-1, ::-1]
    h, w = mask.shape

    pieces = find_pieces(src)
    target = _pick_piece(pieces, piece, x, y)
    bed = target.bed(src.cells)
    # codes of the needle beds only: src.codes() also holds the Option Line labels (2..20)
    all_codes = {int(c) for p in pieces for c in np.unique(p.bed(src.cells))}
    if x is None or y is None:
        row, col = _auto_place(bed, mask, ink, all_codes, allow_structure_change)
        x, y = target.x + col, target.y + row
    elif not target.contains(x, y, w, h):
        raise DatTextError(f"Chữ {w} kim × {h} hàng tại x={x}, y={y} ra ngoài vùng kim của mảnh {target.index} "
                           f"(x {target.x} đến {target.x + target.width - 1}, y {target.y} đến "
                           f"{target.y + target.height - 1})")
    box = src.cells[y:y + h, x:x + w]
    ink, warnings = _choose_ink(box, mask, ink, {int(c) for c in np.unique(bed)}, all_codes, allow_structure_change)
    region = (x, y, w, h)
    patch = np.where(mask, ink, KEEP)
    writable = mask
    contrast = float((box[mask] != ink).mean())
    if not panel and contrast == 0:
        raise DatTextError(f"Mã chữ {ink} trùng mã nền ở mọi ô của nét chữ, chữ sẽ không hiện")
    if panel:
        region = (x - MARGIN, y - MARGIN, w + 2 * MARGIN, h + 2 * MARGIN)
        area = src.cells[max(region[1], 0):y + h + MARGIN, max(region[0], 0):x + w + MARGIN]
        if not target.contains(*region):
            raise DatTextError(f"Làm nền phẳng cần chừa {MARGIN} ô lề mỗi phía: chữ phải cách mép mảnh ít nhất "
                               f"{MARGIN} kim và {MARGIN} hàng (mảnh {target.index}: x {target.x} đến "
                               f"{target.x + target.width - 1}, y {target.y} đến {target.y + target.height - 1})")
        if not set(np.unique(area).tolist()) <= RELIEF or ink not in RELIEF:
            raise DatTextError(f"Làm nền phẳng cho chữ cần vùng chỉ có mã 1 và 2, kể cả {MARGIN} ô lề mỗi phía")
        ground = 3 - ink
        if ground not in all_codes:
            raise DatTextError(f"Mã {ground} chưa có trong bản vẽ gốc, không làm nền phẳng được")
        patch = np.full((region[3], region[2]), ground)
        patch[MARGIN:-MARGIN, MARGIN:-MARGIN][mask] = ink
        writable = np.ones(patch.shape, dtype=bool)
        contrast = 1.0
        if (area != ground).any():
            warnings.append(f"Nền quanh chữ đổi thành mã {ground}: chỗ này mất gân nên kém co giãn hơn phần bo xung quanh")
    elif contrast < MIN_CONTRAST:
        warnings.append(f"Chỉ {contrast:.0%} số ô của nét chữ khác nền (nền gân hoặc kẻ), chữ khó đọc. "
                        "Có thể bật làm nền phẳng quanh chữ hoặc tăng cỡ nét")
    warnings += _edge_warnings(target, src.cells, x, y, w, h)
    warnings += _option_line_warnings(src, target, region[1], region[3])

    data = write_checked(write_into(src, region[0], region[1], patch))
    out = read_dat(data)
    diff = dat_io.dat_diff(src, out, {"chu": region})
    allowed = np.zeros(src.cells.shape, dtype=bool)
    allowed[region[1]:region[1] + region[3], region[0]:region[0] + region[2]] = writable
    if (not (diff.only_inside_regions and diff.wrapper_same) or ((src.cells != out.cells) & ~allowed).any()
            or find_pieces(out) != pieces):
        raise AssertionError("more than the letters changed")

    window = preview_window(target, region)
    report = {
        "status": STATUS_LABEL,
        "text": text,
        "drawing": {"width": src.width, "height": src.height, "compressed": src.compressed},
        "piece": asdict(target),
        "text_box": {"x": x, "y": y, "width": w, "height": h, "y_from_bottom": src.height - y - h},
        "region": dict(zip(("x", "y", "width", "height"), region)),
        "panel": panel,
        "background_codes": sorted({int(c) for c in np.unique(box)}),
        "ink_code": ink,
        "letter_cells": int(mask.sum()),
        "contrast": round(contrast, 3),
        "diff": diff.to_dict(),
        "warnings": warnings,
    }
    return TextResult(data, report, render_preview(src, window, region), render_preview(out, window, region))


# --------------------------------------------------------------------------- CLI

def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):  # Windows consoles default to a code page without Vietnamese
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(prog="python -m engine.dat_text",
                                 description=f"Ghi chữ vào file .DAT có sẵn ({STATUS_LABEL})")
    ap.add_argument("file")
    ap.add_argument("text", nargs="?")
    ap.add_argument("-o", "--out", help="thư mục ghi kết quả")
    ap.add_argument("--list", action="store_true", help="liệt kê các mảnh rồi thoát")
    ap.add_argument("--piece", type=int, help="số mảnh (xem --list)")
    ap.add_argument("--x", type=int, help="cột trái của chữ, tính từ mép trái bản vẽ")
    ap.add_argument("--y", type=int, help="hàng trên của chữ, tính từ mép trên bản vẽ")
    ap.add_argument("--ink", type=int, help="mã mũi của chữ (mặc định tự chọn)")
    ap.add_argument("--stroke-x", type=int, default=pixel_font.DEFAULT_STROKE_X)
    ap.add_argument("--stroke-y", type=int, default=pixel_font.DEFAULT_STROKE_Y)
    ap.add_argument("--spacing", type=int, default=1)
    ap.add_argument("--rotate180", action="store_true", help="quay ngược chữ")
    ap.add_argument("--panel", action="store_true", help="làm nền phẳng quanh chữ (nền gân mã 1 và 2)")
    ap.add_argument("--allow-structure-change", action="store_true",
                    help="cho phép cặp mã khác 1/2 (thợ phải kiểm trong KnitPaint)")
    a = ap.parse_args(argv)
    if not a.list and (a.text is None or a.out is None):
        ap.error("cần TEXT và -o, hoặc --list")
    src = Path(a.file)
    try:
        data = src.read_bytes()
        if a.list:
            for p in describe_pieces(read_dat(data)):
                top = ", ".join(f"{c}: {n}" for c, n in list(p["codes"].items())[:6])
                print(f"mảnh {p['index']}: x={p['x']} y={p['y']} {p['width']} × {p['height']}  mã {{{top}}}")
            return 0
        res = write_text(data, a.text, piece=a.piece, x=a.x, y=a.y, ink=a.ink, stroke_x=a.stroke_x,
                         stroke_y=a.stroke_y, spacing=a.spacing, rotate180=a.rotate180, panel=a.panel,
                         allow_structure_change=a.allow_structure_change)
        # imported here: dat_split builds on this module
        from engine.dat_split import single_piece

        one = single_piece(data, res.data, res.report["piece"]["index"], src.stem)
    except (DatTextError, DatFormatError, OSError) as e:
        print(e, file=sys.stderr)
        return 2
    out = Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    stem = f"{one.stem}-KNITAI"
    (out / f"{stem}.DAT").write_bytes(one.edited)
    (out / f"{stem}-truoc.png").write_bytes(res.before_png)
    (out / f"{stem}-sau.png").write_bytes(res.after_png)
    (out / f"{stem}-bao-cao.json").write_text(json.dumps(res.report, ensure_ascii=False, indent=1), encoding="utf-8")
    r, d = res.report, res.report["diff"]
    print(f"{out / stem}.DAT ({STATUS_LABEL})")
    print(f"mảnh {r['piece']['index']}, x={r['text_box']['x']} y={r['text_box']['y']} "
          f"{r['text_box']['width']} × {r['text_box']['height']}, nền {r['background_codes']}, chữ mã {r['ink_code']}")
    print(f"số ô đổi: {d['changed']}, ngoài vùng chữ: {d['outside']}, theo mã: {d['code_changes']}")
    for msg in r["warnings"]:
        print(f"cảnh báo: {msg}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
