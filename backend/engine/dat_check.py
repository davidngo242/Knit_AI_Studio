"""Checks on a KnitPaint ``.DAT`` drawing before it goes near a machine (P5, week-2 plan).

Status: **thử nghiệm, chưa dệt kiểm chứng**. The checks read the drawing only. They do not replace
KnitPaint Auto Process, which stays the second check, nor the 7 conditions of the workshop plan.

Levels: ``error`` (red, do not knit), ``warning`` (yellow, read it with the technician), ``info``.
A red finding on a drawing that was already knitted OK means the check is wrong, not the drawing.

============  =======  =====================================================================
check         level    rule
============  =======  =====================================================================
max_carrier   warning  carrier combinations (Option Line R3) per piece <= MaxCarrier (A5 07/12)
bed_width     error    needles used by a piece <= needles of the bed (preset, provisional)
codes         error    codes 100-199 only in the function columns, never on the needle bed;
              info     codes >= 200 are registered package colours, reported only
option_line   error    same size, header, palette, pieces and Option Line as the source drawing;
              error    every Option Line row belongs to a piece (a broken label hides its rows)
              warning  framed blocks too narrow to be a piece are not checked
float         warning  gap between two knitted needles of a row > L_max (provisional)
k11           warning  the same gap >= 30 needles: the carrier drags the yarn that far (K11)
============  =======  =====================================================================

R3 is an index of a carrier combination (1-127, docs/ky-thuat/02 s4), not a carrier number, so the
check counts the different values in a piece; a value above MaxCarrier is only reported as info.

``float`` and ``k11`` measure one thing that the drawing really holds: needles without knitting (codes
in :data:`GAP`) between two knitting codes of one row. Which carrier knits which colour is not in a
stitch-code drawing, so K11 is an estimate and never an error.

CLI (exit code 1 when a file has a red finding or cannot be read)::

    python -m engine.dat_check FILE_OR_FOLDER [...] [--source ORIGINAL.DAT] [--gauge 12G]
                               [--json REPORT.json]
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

import numpy as np

from engine import dat_io
from engine.dat2png import PACKAGE_FROM, SPECIAL_FROM, find_dat
from engine.dat_io import DatFormatError, DatImage, read_dat
from engine.dat_text import MIN_PIECE, OL_WIDTH, DatTextError, Piece, _label_runs, find_pieces

ERROR, WARNING, INFO = "error", "warning", "info"
CHECKS = ("max_carrier", "bed_width", "codes", "option_line", "float", "k11")
PRESETS = Path(__file__).resolve().parents[2] / "presets" / "machines.json"

KNITPAINT_MAX_CARRIER = 8  # MaxCarrier of SES122S, the KnitPaint profile of the workshop (docs/ky-thuat/03 s2.4)
K11_FROM, K11_LONG = 30, 80  # Hengqiang manual: < 30 ignored, 30-80 edge tuck, > 80 error (docs/ky-thuat/01)
# codes that lay yarn in the needle (docs/ky-thuat/02 s2), knit + transfer/move and tuck included
KNIT = (1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 20, 30, 41, 42, 51, 52, 88, 91, 92, 93, 94, 95)
GAP = (0, 16, 116, 117)                                     # miss: the yarn passes the needle


@dataclass(frozen=True)
class Limits:
    gauge: str
    bed_needles: int
    max_float: int
    max_carrier: int = KNITPAINT_MAX_CARRIER


@dataclass(frozen=True)
class Finding:
    level: str
    check: str
    message: str  # for the user (Vietnamese)
    piece: int | None = None


@dataclass
class CheckReport:
    file: str
    limits: Limits
    source: str | None = None
    width: int = 0
    height: int = 0
    pieces: list[Piece] = field(default_factory=list)
    findings: list[Finding] = field(default_factory=list)
    not_run: dict[str, str] = field(default_factory=dict)  # check -> why

    def count(self, level: str) -> int:
        return sum(f.level == level for f in self.findings)

    @property
    def ok(self) -> bool:
        """No red finding. Checks in ``not_run`` did not look at the drawing at all."""
        return self.count(ERROR) == 0

    def to_dict(self) -> dict:
        return {
            "status": dat_io.STATUS_LABEL,
            "file": self.file,
            "source": self.source,
            "ok": self.ok,
            "errors": self.count(ERROR),
            "warnings": self.count(WARNING),
            "not_run": dict(self.not_run),
            "limits": asdict(self.limits),
            "width": self.width,
            "height": self.height,
            "pieces": [asdict(p) for p in self.pieces],
            "findings": [asdict(f) for f in self.findings],
        }


def load_limits(gauge: str = "12G", presets_path: Path = PRESETS) -> Limits:
    presets = json.loads(Path(presets_path).read_text(encoding="utf-8"))["presets"]
    for p in presets:
        if p["id"] == gauge:
            return Limits(gauge, p["bed_needles"]["value"], p["float_max_stitches"]["value"])
    raise ValueError(f"Không có hồ sơ cỡ kim {gauge} (có: {', '.join(p['id'] for p in presets)})")


# --------------------------------------------------------------------------- one check each

def _check_max_carrier(img: DatImage, piece: Piece, limits: Limits) -> list[Finding]:
    column = piece.x + piece.width + 5  # value of R3: [label, value] pairs from R1
    used = np.unique(img.cells[piece.y:piece.y + piece.height, column])
    used = used[used > 0].tolist()
    out = []
    if len(used) > limits.max_carrier:
        out.append(Finding(WARNING, "max_carrier", f"Dùng {len(used)} tổ hợp cò khác nhau (R3: {used}), nhiều hơn "
                           f"MaxCarrier {limits.max_carrier} của hồ sơ KnitPaint SES122S. Hỏi thợ số cò thật", piece.index))
    high = [v for v in used if v > limits.max_carrier]
    if high:
        out.append(Finding(INFO, "max_carrier", f"R3 có giá trị {high} lớn hơn {limits.max_carrier}: R3 là chỉ mục tổ "
                           "hợp cò, không phải số cò", piece.index))
    return out


def _check_bed_width(bed: np.ndarray, piece: Piece, limits: Limits) -> list[Finding]:
    columns = np.flatnonzero((bed != 0).any(axis=0))
    if not columns.size:
        return [Finding(WARNING, "bed_width", "Vùng kim của mảnh trống, không có mũi nào", piece.index)]
    width = int(columns[-1] - columns[0] + 1)
    if width <= limits.bed_needles:
        return []
    return [Finding(ERROR, "bed_width", f"Mảnh rộng {width} kim, giường kim {limits.gauge} có {limits.bed_needles} kim "
                    "(số tạm, chờ đếm ở xưởng)", piece.index)]


def _check_codes(bed: np.ndarray, piece: Piece) -> list[Finding]:
    values, counts = np.unique(bed, return_counts=True)
    special = {int(c): int(n) for c, n in zip(values, counts) if c >= SPECIAL_FROM}
    control = {c: n for c, n in special.items() if c < PACKAGE_FROM}
    package = {c: n for c, n in special.items() if c >= PACKAGE_FROM}
    out = []
    if control:
        ys, xs = np.nonzero(np.isin(bed, list(control)))
        out.append(Finding(ERROR, "codes", f"Mã điều khiển nằm trong vùng kim (mã: số ô) {control}, ô đầu tiên "
                           f"x={piece.x + int(xs[0])}, y={piece.y + int(ys[0])}. Mã 100 đến 199 chỉ được ở cột chức năng; "
                           "màu 101 trở lên của Jacquard, Intarsia phải qua Dev. trong KnitPaint trước", piece.index))
    if package:
        out.append(Finding(INFO, "codes", f"Màu đăng ký package (mã: số ô) {package}: nghĩa do KnitPaint của xưởng "
                           "định nghĩa, bộ kiểm không dịch", piece.index))
    return out


def check_frames(img: DatImage, pieces: list[Piece]) -> list[Finding]:
    """Rows that :func:`find_pieces` leaves out, so no other check looks at them.

    Complete frames alternate left block, right block along a row; anything else is a damaged label.
    A short gap between two pieces on the same needles with stitches in it is one piece whose labels
    are damaged on both sides. None of the 107 workshop pieces of ``pm.zip`` has either.
    """
    cells = img.cells
    blocks: dict[int, list[tuple[int, int]]] = {}  # row -> (first or last + 1 needle column, 0 left / 1 right)
    for y, x in _label_runs(cells, range(20, 1, -1)).tolist():
        blocks.setdefault(y, []).append((x + OL_WIDTH, 0))
    for y, x in _label_runs(cells, range(2, 21)).tolist():
        blocks.setdefault(y, []).append((x - 2, 1))
    broken: set[int] = set()
    small: dict[tuple[int, int], list[int]] = {}
    checked = {(p.x, p.x + p.width, y) for p in pieces for y in range(p.y, p.y + p.height)}
    for y, found in blocks.items():
        found.sort()
        if [side for _, side in found] != [0, 1] * (len(found) // 2):
            broken.add(y)
            continue
        for (left, _), (right, _) in zip(found[::2], found[1::2]):
            if (left, right, y) not in checked:
                small.setdefault((left, right), []).append(y)
    for a in pieces:
        for b in pieces:
            end = a.y + a.height
            if (a.x, a.width) == (b.x, b.width) and 0 < b.y - end < MIN_PIECE[1]:
                broken.update(y for y in range(end, b.y) if cells[y, a.x:a.x + a.width].any())
    out = []
    if broken:
        out.append(Finding(ERROR, "option_line", f"{len(broken)} hàng có khối Option Line hỏng hoặc thiếu một bên, hàng đầu "
                           f"tiên y={min(broken)}: các hàng này không thuộc mảnh nào nên chưa được kiểm"))
    for (left, right), ys in sorted(small.items()):
        # shorter blocks are package base patterns (docs/ky-thuat/06), not knitted pieces
        if right - left < MIN_PIECE[0] and len(ys) >= MIN_PIECE[1]:
            out.append(Finding(WARNING, "option_line", f"Khối hẹp {right - left} kim, {len(ys)} hàng ở x={left}, "
                               f"y={min(ys)} chưa được kiểm (dưới {MIN_PIECE[0]} kim không tính là mảnh)"))
    return out


def _check_source(img: DatImage, src: DatImage, pieces: list[Piece]) -> list[Finding]:
    def red(message, piece=None):
        return Finding(ERROR, "option_line", message, piece)

    if img.cells.shape != src.cells.shape:
        return [red(f"Khổ bản vẽ {img.width} × {img.height} khác file gốc {src.width} × {src.height}")]
    out = []
    if img.header != src.header:
        out.append(red("Header khác file gốc"))
    if img.palette != src.palette:
        out.append(red("Bảng màu khác file gốc"))
    src_pieces = find_pieces(src)
    if pieces != src_pieces:
        out.append(red(f"Khung mảnh (Option Line) khác file gốc: {len(pieces)} mảnh, file gốc {len(src_pieces)} mảnh"))
    rest = img.cells != src.cells
    in_bed = 0
    for p in src_pieces:  # frames of the source: a broken label must not hide its own piece
        rows = slice(p.y, p.y + p.height)
        in_bed += int(rest[rows, p.x:p.x + p.width].sum())
        rest[rows, p.x:p.x + p.width] = False
        if not p.option_line:
            continue
        right = p.x + p.width
        left_bad = np.flatnonzero(rest[rows, p.x - OL_WIDTH:p.x].any(axis=0))
        right_bad = np.flatnonzero(rest[rows, right:right + OL_WIDTH].any(axis=0))
        names = sorted({20 - int(k) // 2 for k in left_bad})
        columns = [f"L{n}" for n in reversed(names)] + [f"R{n}" for n in sorted({int(k) // 2 + 1 for k in right_bad})]
        if columns:
            cells = int(rest[rows, p.x - OL_WIDTH:p.x].sum() + rest[rows, right:right + OL_WIDTH].sum())
            out.append(red(f"Option Line khác file gốc ở cột {', '.join(columns)} ({cells} ô)", p.index))
        rest[rows, p.x - OL_WIDTH:p.x] = rest[rows, right:right + OL_WIDTH] = False
    if rest.any():
        ys, xs = np.nonzero(rest)
        out.append(red(f"{ys.size} ô ngoài vùng kim và Option Line khác file gốc, ô đầu tiên x={int(xs[0])}, y={int(ys[0])}"))
    out.append(Finding(INFO, "option_line", f"{in_bed} ô trong vùng kim khác file gốc"))
    return out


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


# --------------------------------------------------------------------------- main entry

def check_dat(img: DatImage, limits: Limits, source: DatImage | None = None, *, name: str = "",
              source_name: str | None = None, min_piece: tuple[int, int] = MIN_PIECE) -> CheckReport:
    """Run every check. ``min_piece``: smallest frame that counts as a piece. Without ``source`` the Option Line comparison is listed in ``not_run``."""
    rep = CheckReport(name, limits, source_name, img.width, img.height)
    if source is None:
        rep.not_run["option_line"] = "không có file gốc để so"
    try:
        rep.pieces = find_pieces(img, min_piece)
    except DatTextError as e:
        rep.findings.append(Finding(ERROR, "option_line", str(e)))
        rep.not_run.update({c: "không tách được mảnh" for c in CHECKS})
        return rep
    if not rep.pieces[0].option_line:
        rep.not_run["max_carrier"] = "bản vẽ không có Option Line"
        rep.findings.append(Finding(WARNING, "option_line", "Bản vẽ không có Option Line: cò, độ chặt do KnitPaint Auto "
                                    "Process đặt, chưa kiểm được ở đây"))
    rep.findings += check_frames(img, rep.pieces)
    for p in rep.pieces:
        bed = p.bed(img.cells)
        if p.option_line:
            rep.findings += _check_max_carrier(img, p, limits)
        rep.findings += _check_bed_width(bed, p, limits)
        rep.findings += _check_codes(bed, p)
        rep.findings += _check_gaps(bed, p, limits)
    if source is not None:
        try:
            rep.findings += _check_source(img, source, rep.pieces)
        except DatTextError as e:
            rep.not_run["option_line"] = f"file gốc: {e}"
            rep.findings.append(Finding(ERROR, "option_line", f"Không so được với file gốc: {e}"))
    return rep


def check_bytes(data: bytes, limits: Limits, source: bytes | None = None, *, name: str = "",
                source_name: str | None = None) -> CheckReport:
    """:func:`check_dat` on file bytes. A file that cannot be read gives a red report; a source that
    cannot be read raises :class:`DatFormatError`."""
    src = None if source is None else read_dat(source)
    try:
        img = read_dat(data)
    except DatFormatError as e:
        rep = CheckReport(name, limits, source_name)
        rep.findings.append(Finding(ERROR, "read", f"Không đọc được file .DAT: {e}"))
        rep.not_run = {c: "không đọc được file" for c in CHECKS}
        return rep
    return check_dat(img, limits, src, name=name, source_name=source_name)


# --------------------------------------------------------------------------- CLI

_LABEL = {ERROR: "ĐỎ", WARNING: "VÀNG", INFO: "tin"}


def format_report(rep: CheckReport) -> str:
    lines = [f"{'ĐẠT ' if rep.ok else 'LỖI '} {rep.file}: {rep.count(ERROR)} đỏ, {rep.count(WARNING)} vàng, "
             f"{len(rep.pieces)} mảnh"]
    for f in sorted(rep.findings, key=lambda f: (ERROR, WARNING, INFO).index(f.level)):
        where = f" mảnh {f.piece}" if f.piece is not None else ""
        lines.append(f"  [{_LABEL[f.level]}] {f.check}{where}: {f.message}")
    lines += [f"  [chưa kiểm] {c}: {why}" for c, why in rep.not_run.items()]
    return "\n".join(lines)


def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):  # Windows consoles default to a code page without Vietnamese
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(prog="python -m engine.dat_check",
                                 description=f"Kiểm file .DAT trước khi lên máy ({dat_io.STATUS_LABEL})")
    ap.add_argument("inputs", nargs="+", help="file .DAT hoặc thư mục")
    ap.add_argument("--source", help="file gốc để so Option Line (chỉ khi kiểm 1 file)")
    ap.add_argument("--gauge", default="12G", help="cỡ kim trong presets/machines.json (mặc định 12G)")
    ap.add_argument("--json", help="ghi báo cáo JSON vào file này")
    a = ap.parse_args(argv)
    files = find_dat(a.inputs)
    if a.source and len(files) != 1:
        ap.error("--source chỉ dùng khi kiểm đúng 1 file")
    try:
        limits = load_limits(a.gauge)
        source = Path(a.source).read_bytes() if a.source else None
        reports = [check_bytes(path.read_bytes(), limits, source, name=name, source_name=a.source)
                   for path, name in files]
    except (DatFormatError, OSError, ValueError) as e:
        print(e, file=sys.stderr)
        return 2
    if not reports:
        print("không thấy file .DAT nào", file=sys.stderr)
        return 2
    for rep in reports:
        print(format_report(rep))
    red = sum(not r.ok for r in reports)
    print(f"{len(reports)} file, {red} file có lỗi đỏ, {sum(r.count(WARNING) for r in reports)} cảnh báo vàng "
          f"({dat_io.STATUS_LABEL})")
    if a.json:
        Path(a.json).write_text(json.dumps([r.to_dict() for r in reports], ensure_ascii=False, indent=1), encoding="utf-8")
    return 1 if red else 0


if __name__ == "__main__":
    sys.exit(main())
