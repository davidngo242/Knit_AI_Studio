"""Split a workshop ``.DAT`` drawing into one file per piece (David 22/12: the machine cannot use a
file that holds several pieces).

A workshop drawing keeps every piece of a style on one 4096 x 8192 frame. Each output file holds one
piece at its old place on the same frame: the needle bed, both Option Line blocks, the width row above
and the marks beside it, cell for cell. All other cells are 0. Header, palette and wrapper stay as they
are, so the file is what KnitPaint would have saved with the other pieces erased.

* A frame is never cut. Front and back knitted one after the other in one frame stay one file.
* A piece that still holds package colours (codes >= 200) needs the base patterns drawn beside the
  pieces: its file keeps every cell that belongs to no piece, and it is listed as not developed.
* Framed strips under 30 needles (straps) get their own file, numbered ``D01``...

Status: **thử nghiệm, chưa dệt kiểm chứng**. Only KnitPaint can tell that the files open and process.

CLI::

    python -m engine.dat_split FILE.DAT -o OUT_DIR [--piece N] [--gauge 12G]
"""

from __future__ import annotations

import argparse
import io
import re
import sys
import zipfile
from collections.abc import Iterator
from dataclasses import dataclass, field
from pathlib import Path

import numpy as np

from engine import dat_check
from engine.dat2png import PACKAGE_FROM
from engine.dat_io import (
    STATUS_LABEL,
    DatFormatError,
    DatImage,
    read_dat,
    write_checked,
)
from engine.dat_text import OL_WIDTH, UNREADABLE_MESSAGE, DatTextError, Piece, find_pieces
from engine.piece_kinds import (
    BACK,
    BODY,
    COLLAR,
    CONFIDENCE_LABEL,
    FRONT,
    GUESS,
    OTHER,
    PLACKET,
    SLEEVE,
    PieceKind,
    classify,
    narrow_strips,
    overview_png,
)

GAP = 4          # marks at most this far from the frame belong to it (width row, side marks)
MAX_MARGIN = 12  # how far the marks of one frame may reach; the 12 workshop drawings need 3
NOT_DEVELOPED_DIR = "chua-Dev"
_FILE_KIND = {BODY: "THAN", SLEEVE: "TAY", COLLAR: "CO", PLACKET: "NEP", OTHER: "PHU"}
_FILE_SIDE = {FRONT: "THANTRUOC", BACK: "THANSAU"}

Box = tuple[int, int, int, int]  # x0, y0, x1, y1 (end not included)


class DatSplitError(DatTextError):
    """The drawing cannot be split safely; the message is for the user (Vietnamese)."""


@dataclass
class Part:
    """One piece of the drawing and what its file will hold."""

    code: str                      # M01, M02 ... (number of ``find_pieces``) or D01 ... for strips
    piece: Piece
    box: Box
    kind: PieceKind | None = None  # None for a strip
    package_codes: list[int] = field(default_factory=list)
    missing_patterns: list[int] = field(default_factory=list)

    @property
    def developed(self) -> bool:
        return not self.package_codes

    @property
    def label(self) -> str:
        return self.kind.label if self.kind else "Dải hẹp"

    def file_stem(self, stem: str) -> str:
        if self.kind is None:
            return f"{stem}-{self.code}-DAI"
        sides = [p.side for p in self.kind.panels]
        name = _FILE_KIND[self.kind.kind]
        if self.kind.kind == BODY and len(sides) == 1 and sides[0]:
            name = _FILE_SIDE[sides[0]]
        guess = "-DOAN" if self.kind.confidence == GUESS and self.kind.kind != OTHER else ""
        return f"{stem}-{self.code}-{name}{guess}"


@dataclass
class SplitPlan:
    image: DatImage
    parts: list[Part]
    loose: np.ndarray    # cells that belong to no piece (package base patterns, notes)
    warnings: list[str] = field(default_factory=list)

    @property
    def single(self) -> bool:
        """The drawing already holds one piece: its file is used as it is."""
        return len(self.parts) == 1

    def part(self, index: int) -> Part:
        """The part with this ``find_pieces`` number."""
        return next(p for p in self.parts if p.kind is not None and p.piece.index == index)


# --------------------------------------------------------------------------- plan

def _frame(piece: Piece) -> Box:
    side = OL_WIDTH if piece.option_line else 0
    return piece.x - side, piece.y, piece.x + piece.width + side, piece.y + piece.height


def _with_marks(used: np.ndarray, frame: Box) -> Box:
    """``frame`` grown over the marks next to it. ``used`` must not hold the other frames."""
    height, width = used.shape
    lo = [max(0, frame[0] - MAX_MARGIN), max(0, frame[1] - MAX_MARGIN)]
    hi = [min(width, frame[2] + MAX_MARGIN), min(height, frame[3] + MAX_MARGIN)]
    x0, y0, x1, y1 = frame
    while True:
        a, b = max(lo[0], x0 - GAP), max(lo[1], y0 - GAP)
        c, d = min(hi[0], x1 + GAP), min(hi[1], y1 + GAP)
        ys, xs = np.nonzero(used[b:d, a:c])
        if not ys.size:
            return x0, y0, x1, y1
        new = (min(x0, a + int(xs.min())), min(y0, b + int(ys.min())),
               max(x1, a + int(xs.max()) + 1), max(y1, b + int(ys.max()) + 1))
        if new == (x0, y0, x1, y1):
            return new
        x0, y0, x1, y1 = new


def _area(cells: np.ndarray, box: Box) -> np.ndarray:
    return cells[box[1]:box[3], box[0]:box[2]]


def plan_split(img: DatImage) -> SplitPlan:
    """Which cells go to which file. Raises :class:`DatSplitError` when a frame is damaged, since a
    piece would then be cut in two or lose rows."""
    try:
        pieces = find_pieces(img)
    except DatTextError as e:
        raise DatSplitError("Bản vẽ có Option Line nhưng không tách được mảnh nào") from e
    broken = [f.message for f in dat_check.check_frames(img, pieces) if f.level == dat_check.ERROR]
    if broken:
        raise DatSplitError(f"Không tách được từng mảnh: {broken[0]}")

    parts = [Part(f"M{k.piece.index:02d}", k.piece, _frame(k.piece), k) for k in classify(img)]
    parts += [Part(f"D{i:02d}", p, _frame(p)) for i, p in enumerate(narrow_strips(img), start=1)]
    if len(parts) > 1:
        between = img.cells != 0
        for p in parts:
            _area(between, p.box)[:] = False
        for p in parts:
            p.box = _with_marks(between, p.box)
    loose = img.cells != 0
    for p in parts:
        _area(loose, p.box)[:] = False

    plan = SplitPlan(img, parts, loose)
    for i, a in enumerate(parts):
        for b in parts[i + 1:]:
            both = (max(a.box[0], b.box[0]), max(a.box[1], b.box[1]), min(a.box[2], b.box[2]), min(a.box[3], b.box[3]))
            if both[0] < both[2] and both[1] < both[3] and _area(img.cells, both).any():
                plan.warnings.append(f"{a.code} và {b.code} vẽ quá sát nhau: vài ô dấu ở giữa nằm trong cả hai file")
    patterns = {int(c) for c in np.unique(img.cells[loose])}
    for p in parts:
        p.package_codes = [int(c) for c in np.unique(p.piece.bed(img.cells)) if c >= PACKAGE_FROM]
        p.missing_patterns = [c for c in p.package_codes if c not in patterns]
    if loose.any() and not plan.single and all(p.developed for p in parts):
        plan.warnings.append(f"{int(loose.sum())} ô ngoài mọi mảnh (ghi chú hoặc mẫu gốc nhỏ) không nằm trong file nào")
    return plan


# --------------------------------------------------------------------------- write

def part_image(plan: SplitPlan, part: Part) -> DatImage:
    """The drawing with only this piece on it (and the base patterns, if it is not developed)."""
    src = plan.image
    if plan.single:
        return src
    cells = np.zeros_like(src.cells)
    if not part.developed:
        cells[plan.loose] = src.cells[plan.loose]
    _area(cells, part.box)[:] = _area(src.cells, part.box)
    return DatImage(src.header, src.palette, cells, src.compressed)


def part_bytes(plan: SplitPlan, part: Part) -> bytes:
    """File bytes of one piece, decoded again and compared with the source."""
    data = write_checked(part_image(plan, part))
    out, src = read_dat(data), plan.image
    if (out.header, out.palette, out.compressed) != (src.header, src.palette, src.compressed):
        raise AssertionError("header, palette or wrapper changed")
    if not np.array_equal(_area(out.cells, part.box), _area(src.cells, part.box)):
        raise AssertionError(f"cells of {part.code} changed")
    if part.kind is not None:
        found = find_pieces(out)
        if [_frame(p) for p in found] != [_frame(part.piece)]:
            raise AssertionError(f"file of {part.code} holds {len(found)} pieces")
    return data


@dataclass
class SinglePiece:
    """What :func:`single_piece` gives: the files of one piece, before and after an edit."""

    source: bytes
    edited: bytes
    stem: str
    dropped: int  # pieces of the drawing that are not in these files


def single_piece(source: bytes, edited: bytes, index: int, stem: str) -> SinglePiece:
    """Piece ``index`` alone from a drawing and from its edited copy (same frames, as
    :func:`engine.dat_text.write_text` gives). A drawing with one piece comes back as it is."""
    plan = plan_split(read_dat(source))
    if plan.single:
        return SinglePiece(source, edited, stem, 0)
    part = plan.part(index)
    after = SplitPlan(read_dat(edited), plan.parts, plan.loose)
    return SinglePiece(part_bytes(plan, part), part_bytes(after, part), part.file_stem(stem), len(plan.parts) - 1)


# --------------------------------------------------------------------------- files

def _notes(plan: SplitPlan, part: Part, report: dat_check.CheckReport | None) -> list[str]:
    out = []
    if not part.developed:
        codes = ", ".join(map(str, part.package_codes))
        out.append(f"còn màu package {codes}: phải Dev. trong KnitPaint trước khi ra máy")
        if part.missing_patterns:
            out.append(f"không thấy mẫu gốc của mã {', '.join(map(str, part.missing_patterns))} trong bản vẽ")
    if part.kind and part.kind.same_as:
        out.append(f"cùng chi tiết với {', '.join(f'M{i:02d}' for i in part.kind.same_as)}")
    if part.kind and len(part.kind.panels) > 1:
        out.append(f"{len(part.kind.panels)} thân dệt nối nhau trong một khung, giữ nguyên một file")
    if report is None:
        out.append("dải dưới 30 kim, chưa được kiểm")
    else:
        out += [f"{'ĐỎ' if f.level == dat_check.ERROR else 'vàng'}: {f.message}" for f in report.findings
                if f.level != dat_check.INFO]
    return out


def summary_md(plan: SplitPlan, stem: str, rows: list[tuple[str, Part, list[str]]]) -> str:
    ready = sum(p.developed for _, p, _ in rows)
    lines = [f"# {stem}: mỗi mảnh một file", "",
             f"Trạng thái: {STATUS_LABEL}. Chưa mở file nào trong KnitPaint.", "",
             f"{len(rows)} mảnh: {ready} đã khai triển, {len(rows) - ready} còn màu package (thư mục `{NOT_DEVELOPED_DIR}/`, "
             "chưa ra máy được). Số mảnh xem trên `tong-quan.png`. Tên thân, tay, cổ là suy từ dáng, thợ chưa chấm.", "",
             "| File | Mảnh | Kim × hàng | Nhận diện | Ghi chú |", "|---|---|---|---|---|"]
    for name, p, notes in rows:
        sure = CONFIDENCE_LABEL[p.kind.confidence] if p.kind else "–"
        lines.append(f"| `{name}` | {p.label} | {p.piece.width} × {p.piece.height} | {sure} | {'; '.join(notes) or '–'} |")
    if plan.warnings:
        lines += ["", "## Cần lưu ý", ""] + [f"- {w}" for w in plan.warnings]
    lines += ["", "Mỗi file giữ nguyên khung, vị trí, bảng màu và cột Option Line của mảnh như file gốc; các mảnh khác để trống.",
              "Mở thử trong KnitPaint và chạy Auto Process trước khi ra máy."]
    return "\n".join(lines) + "\n"


def split_files(data: bytes, stem: str, limits: dat_check.Limits, only: int | None = None) -> Iterator[tuple[str, bytes]]:
    """``(path in the folder, bytes)`` of every file: one ``.DAT`` per piece, then the picture and the
    summary. One piece is in memory at a time."""
    try:
        img = read_dat(data)
    except DatFormatError as e:
        raise DatSplitError(UNREADABLE_MESSAGE) from e
    plan = plan_split(img)
    parts = plan.parts
    if only is not None:
        parts = [p for p in parts if p.kind is not None and p.piece.index == only]
        if not parts:
            raise DatSplitError(f"Không có mảnh số {only}")
    rows = []
    for p in parts:
        content = data if plan.single else part_bytes(plan, p)
        name = ("" if p.developed else NOT_DEVELOPED_DIR + "/") + p.file_stem(stem) + ".DAT"
        report = dat_check.check_dat(part_image(plan, p), limits, name=name) if p.kind else None
        rows.append((name, p, _notes(plan, p, report)))
        yield name, content
    yield "tong-quan.png", overview_png(img, [p.kind for p in plan.parts if p.kind], stem)
    yield "TONG-KET.md", summary_md(plan, stem, rows).encode("utf-8")


def split_zip(data: bytes, stem: str, limits: dat_check.Limits) -> bytes:
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, content in split_files(data, stem, limits):
            z.writestr(name, content)
    return buf.getvalue()


# --------------------------------------------------------------------------- CLI

def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(prog="python -m engine.dat_split",
                                 description=f"Tách bản vẽ .DAT thành mỗi mảnh một file ({STATUS_LABEL})")
    ap.add_argument("file")
    ap.add_argument("-o", "--out", required=True, help="thư mục mới hoặc thư mục trống")
    ap.add_argument("--piece", type=int, help="chỉ tách mảnh số N (xem dat_text --list)")
    ap.add_argument("--gauge", default="12G")
    a = ap.parse_args(argv)
    src, out = Path(a.file), Path(a.out)
    if out.is_dir() and any(out.iterdir()):  # old pieces must not be mistaken for new ones
        print(f"Thư mục {out} đã có file, chọn thư mục khác", file=sys.stderr)
        return 2
    stem = re.sub(r"[^\w.-]+", "_", src.stem).strip("_.") or "ban-ve"
    try:
        for name, content in split_files(src.read_bytes(), stem, dat_check.load_limits(a.gauge), a.piece):
            path = out / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)
            print(path)
    except (DatSplitError, OSError, ValueError) as e:
        print(e, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
