"""Checks on a KnitPaint ``.DAT`` drawing before it goes near a machine (P5, week-2 plan).

Status: **thử nghiệm, chưa dệt kiểm chứng**. The checks read the drawing only. They do not replace
KnitPaint Auto Process, which stays the second check, nor the 7 conditions of the workshop plan.

Levels come from :mod:`engine.rules` (one table for the whole app): ``error`` red, do not knit;
``warning`` yellow, fix it or sign for it; ``info``. A red finding on a drawing that was already knitted OK
means the check is wrong, not the drawing.

=============  =======  ====================================================================
check          level    rule
=============  =======  ====================================================================
bed_width      error    needles used by a piece <= needles of the bed (preset, provisional)
codes          error    codes 100-199 only in the function columns, never on the needle bed;
               warning  codes >= 200 are registered package colours, the technician looks (AG-111)
option_line    error    same size, header, palette, pieces and Option Line as the source drawing;
               error    every Option Line row belongs to a piece (a broken label hides its rows)
               warning  framed blocks too narrow to be a piece are not checked
row_colors     error    yarns of one knitted row <= hard limit of the preset
max_carrier    warning  carrier combinations (Option Line R3) per piece <= MaxCarrier (A5 07/12)
float          warning  a yarn passes more needles that another yarn knits than L_max (provisional)
float_front    warning  a yarn passes a needle whose only loop is on the back bed (AG-107)
gap            warning  one yarn crosses more open needles than the workshop drawings do
k11            warning  the same crossing >= 30 needles: the carrier drags the yarn that far (K11)
tuck_adjacent  warning  two tucks side by side
tuck_bed       warning  a tuck on the bed opposite to the loop of its needle (AG-109)
narrow_fast    warning  an edge loses needles less than 4 rows after the last time: it pulls short
rib_multiple   warning  needles of a 2×2 rib in fours, of a 2×1 rib in threes + 2
yarn_count     info     yarn counts that machine makers name for the gauge
baseline       info     where the piece leaves what the 12 knitted drawings have in common
=============  =======  ====================================================================

The three before the last are for files of the app only (``layered``): a workshop drawing starts with waste rows and may hold
two panels in one frame, so its edges are not the edges of the piece.

R3 is an index of a carrier combination (1-127, docs/ky-thuat/02 s4), not a carrier number, so the
check counts the different values in a piece; a value above MaxCarrier is only reported as info.

The six from float to tuck_bed are measured along every yarn with :mod:`engine.passes`. What the source drawing already has
drops to info when that drawing was knitted OK (``good``): only new findings need a signature.

CLI (exit code 1 when a file has a red finding or cannot be read)::

    python -m engine.dat_check FILE_OR_FOLDER [...] [--source ORIGINAL.DAT] [--gauge 12G]
                               [--json REPORT.json]
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass, field, replace
from functools import cache
from pathlib import Path

import numpy as np

from engine import baseline, dat_io, passes, rules
from engine.dat2png import PACKAGE_FROM, SPECIAL_FROM, find_dat
from engine.dat_io import DatFormatError, DatImage, read_dat
from engine.dat_text import MIN_PIECE, OL_WIDTH, DatTextError, Piece, _label_runs, find_pieces
from engine.rules import ERROR, INFO, WARNING

MEASURED = ("float", "float_front", "gap", "k11", "tuck_adjacent", "tuck_bed")
CHECKS = ("max_carrier", "bed_width", "codes", "option_line", "row_colors", *MEASURED)
OFF = (1 << 30, 1 << 30)  # no open gap or carrier drag wanted from passes.measure
PRESETS = Path(__file__).resolve().parents[2] / "presets" / "machines.json"

KNITPAINT_MAX_CARRIER = 8  # MaxCarrier of SES122S, the KnitPaint profile of the workshop (docs/ky-thuat/03 s2.4)


@dataclass(frozen=True)
class Limits:
    gauge: str
    bed_needles: int
    max_float: int
    max_carrier: int = KNITPAINT_MAX_CARRIER
    max_float_hard: int = 0       # top of the preset range, 0 = not known
    max_colors: int = 3
    max_colors_hard: int = 4


@dataclass(frozen=True)
class Finding:
    level: str
    check: str
    message: str  # for the user (Vietnamese)
    piece: int | None = None
    key: str = ""  # what a signature names (rules.finding_key); yellow findings only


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

    @property
    def yellow(self) -> list[Finding]:
        return [f for f in self.findings if f.level == WARNING]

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
            fl, colors = p["float_max_stitches"], p["max_colors_per_row"]
            return Limits(gauge, p["bed_needles"]["value"], fl["value"], max_float_hard=fl["range"][1],
                          max_colors=colors["value"], max_colors_hard=colors["range"][1])
    raise ValueError(f"Không có hồ sơ cỡ kim {gauge} (có: {', '.join(p['id'] for p in presets)})")


# --------------------------------------------------------------------------- one check each

def _check_max_carrier(img: DatImage, piece: Piece, limits: Limits) -> list[Finding]:
    column = piece.x + piece.width + 5  # value of R3: [label, value] pairs from R1
    used = np.unique(img.cells[piece.y:piece.y + piece.height, column])
    used = used[used > 0].tolist()
    out = []
    if len(used) > limits.max_carrier:
        out.append(Finding(rules.level("max_carrier"), "max_carrier", f"Dùng {len(used)} tổ hợp cò khác nhau (R3: {used}), nhiều hơn "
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
    return [Finding(rules.level("bed_width"), "bed_width", f"Mảnh rộng {width} kim, giường kim {limits.gauge} có {limits.bed_needles} kim "
                    "(số tạm, chờ đếm ở xưởng)", piece.index)]


def _check_codes(bed: np.ndarray, piece: Piece, knitted: frozenset[int]) -> list[Finding]:
    """``knitted``: codes of the drawing that was knitted OK."""
    values, counts = np.unique(bed, return_counts=True)
    special = {int(c): int(n) for c, n in zip(values, counts) if c >= SPECIAL_FROM}
    control = {c: n for c, n in special.items() if c < PACKAGE_FROM}
    package = {c: n for c, n in special.items() if c >= PACKAGE_FROM}
    out = []
    if control:
        ys, xs = np.nonzero(np.isin(bed, list(control)))
        out.append(Finding(rules.level("codes"), "codes", f"Mã điều khiển nằm trong vùng kim (mã: số ô) {control}, ô đầu tiên "
                           f"x={piece.x + int(xs[0])}, y={piece.y + int(ys[0])}. Mã 100 đến 199 chỉ được ở cột chức năng; "
                           "màu 101 trở lên của Jacquard, Intarsia phải qua Dev. trong KnitPaint trước", piece.index))
    if package:
        level = INFO if package.keys() <= knitted else rules.level("codes_package")
        out.append(Finding(level, "codes", f"Màu đăng ký package (mã: số ô) {package}: nghĩa do KnitPaint của xưởng "
                           "định nghĩa, bộ kiểm không dịch. Thợ kiểm khi chạy Auto Process", piece.index))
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


def _spots(img: DatImage, piece: Piece, limits: Limits, layered: bool) -> tuple[list[passes.Course], list[passes.Spot]]:
    rows = passes.courses(passes.from_drawing(img, piece), one_loop=layered)
    return rows, passes.measure(rows, limits.max_float, rules.open_gap(), rules.carrier_drag()[0], lone_tucks=layered)


def _text(rule: str, limits: Limits, longest: int) -> str:
    """The sentence of a measured rule, up to the counts."""
    drag, long = rules.carrier_drag()
    return {
        "float": f"Sợi dài quá {limits.max_float} kim ở mặt sau (ngưỡng {limits.gauge} tạm)",
        "float_front": "Sợi không dệt đi qua trước kim mã 2, có thể lộ ra mặt phải vải (hoa văn nhiều màu trên hàng bo)",
        "gap": f"Một sợi đi qua khe trống rộng hơn {rules.open_gap()} kim",
        "k11": f"Cò kéo sợi qua khe trống từ {drag} kim trở lên (K11, ngưỡng sổ tay Hengqiang"
               + (f", có chỗ trên {long} kim)" if longest > long else ")"),
        "tuck_adjacent": "Hai mũi bắt sợi liền nhau, dễ thủng vải",
        "tuck_bed": "Mũi bắt sợi khác giường với vòng của kim, phải chuyển mũi thêm (kim mã 1 dùng 11, kim mã 2 dùng 12)",
    }[rule]


def _check_yarns(img: DatImage, piece: Piece, limits: Limits, known: set[tuple], layered: bool, bottom_row: int) -> list[Finding]:
    """Rules measured along the yarns. ``known``: places (in the piece) that were already knitted OK."""
    rows, spots = _spots(img, piece, limits, layered)
    out = []
    worst = 0
    for n, course in enumerate(rows):
        # in a workshop drawing two reverse rows can read as one, so only the yarns of the front bed count
        used = len({p.carrier for p in course if layered or np.isin(p.codes, passes.FRONT).any()})
        if used > worst:
            worst, at = used, n
    if worst > limits.max_colors_hard and rows[at][0].carrier != passes.UNKNOWN:
        out.append(Finding(rules.level("row_colors"), "row_colors", f"Hàng {at + 1 + bottom_row} dùng {worst} sợi, quá "
                           f"{limits.max_colors_hard} sợi một hàng", piece.index))
    elif layered and worst > limits.max_colors:
        out.append(Finding(rules.level("row_colors_many"), "row_colors_many", f"Có hàng dùng {worst} màu, nhiều hơn mức thường "
                           f"{limits.max_colors} màu một hàng", piece.index))
    for rule in MEASURED:
        every = [s for s in spots if s.rule == rule]
        fresh = [s for s in every if s.place not in known]
        for found, level in ((fresh, rules.level(rule)), ([s for s in every if s.place in known], INFO)):
            if not found:
                continue
            big = max(found, key=lambda s: s.length)
            first = min(found, key=lambda s: (s.course, s.x)) if big.length == 1 else big
            size = "" if rule.startswith("tuck") else f", dài nhất {big.length} kim"
            where = (f"hàng {first.course + 1 + bottom_row}, kim {first.x + 1}" if layered
                     else f"x={piece.x + first.x}, y={piece.y + first.y}")
            old = " (có sẵn trong mẫu đã dệt đạt)" if level == INFO else ""
            out.append(Finding(level, rule, f"{_text(rule, limits, big.length)}: {len(found)} chỗ trên "
                               f"{len({s.course for s in found})} hàng{size}, ở {where}{old}", piece.index))
    return out


def _check_shape(rows: list[passes.Course], piece: Piece, bottom_row: int) -> list[Finding]:
    """Decreases that follow too fast, and a rib whose needles do not come out even."""
    out = []
    min_rows, max_needles, bindoff = rules.narrowing()
    if fast := passes.narrowings(rows, min_rows, max_needles, bindoff):
        first, most = fast[0], max(s.length for s in fast)
        out.append(Finding(rules.level("narrow_fast"), "narrow_fast", f"Giảm kim cách nhau dưới {min_rows} hàng, mép dễ bị rút ngắn"
                           f"{f', có chỗ giảm {most} kim một lần (nên tối đa {max_needles})' if most > max_needles else ''}: "
                           f"{len(fast)} chỗ trên {len({s.course for s in fast})} hàng, ở hàng {first.course + 1 + bottom_row}, "
                           f"kim {first.x + 1}", piece.index))
    rib = passes.rib_band(rows)
    if rib and rib.kind == "2×2" and rib.needles % 4 and not (rib.needles % 4 == 2 and rib.face_ends):
        low = rib.needles // 4 * 4
        out.append(Finding(rules.level("rib_multiple"), "rib_multiple", f"Bo 2×2 rộng {rib.needles} kim, không chia hết cho 4 nên hai mép "
                           f"lệch gân: đổi thành {low} hoặc {low + 4} kim", piece.index))
    elif rib and rib.kind == "2×1" and rib.needles % 3 != 2:
        low = (rib.needles - 2) // 3 * 3 + 2
        out.append(Finding(rules.level("rib_multiple"), "rib_multiple", f"Bo 2×1 rộng {rib.needles} kim, không phải bội của 3 cộng 2 nên "
                           f"hai mép lệch gân: đổi thành {low} hoặc {low + 3} kim", piece.index))
    return out


@cache
def _yarn_counts(gauge: str) -> str:
    """Yarn counts (Nm) that outside sources give for the gauge, in words; empty when none does."""
    preset = next((p for p in json.loads(PRESETS.read_text(encoding="utf-8"))["presets"] if p["id"] == gauge), {})
    ranges = preset.get("yarn_count_nm", {}).get("ranges", [])
    return ", ".join(f"{r['from']:g} đến {r['to']:g} ({r['by']})".replace(".", ",") for r in ranges)


def _check_yarn_count(limits: Limits) -> list[Finding]:
    said = _yarn_counts(limits.gauge)
    if not said:
        return []
    return [Finding(rules.level("yarn_count"), "yarn_count", f"Chi số sợi tham khảo cho máy {limits.gauge}, Nm: {said}. "
                    "Hai nguồn khác nhau, dệt miếng thử trước")]


def _check_baseline(img: DatImage, piece: Piece, limits: Limits, layered: bool, kind: str | None, before: tuple[DatImage, Piece] | None) -> list[Finding]:
    """Never a fault, only what no knitted drawing vouches for. ``before``: the same piece before an edit; what it has is not repeated."""
    level = rules.level("baseline")
    if limits.gauge != baseline.GAUGE:
        return [Finding(level, "baseline", f"Chưa có mẫu {limits.gauge} nào đã dệt đạt để so", piece.index)] if layered else []
    old = {(d.trait, d.value) for d in baseline.compare(*before, layered, kind)} if before else set()
    if not layered:
        old.add(("column", ""))  # a drawing without machine columns is no news outside the app
    return [Finding(level, "baseline", d.message, piece.index) for d in baseline.compare(img, piece, layered, kind) if (d.trait, d.value) not in old]


def _check_bed(img: DatImage, piece: Piece, limits: Limits, knitted: frozenset[int] = frozenset()) -> list[Finding]:
    bed = piece.bed(img.cells)
    return [*(_check_max_carrier(img, piece, limits) if piece.option_line else []),
            *_check_bed_width(bed, piece, limits), *_check_codes(bed, piece, knitted)]


def _settled(findings: list[Finding], seen: set[str]) -> list[Finding]:
    """Yellow findings that the knitted drawing has as well become info."""
    return [replace(f, level=INFO) if f.level == WARNING and f.message in seen else f for f in findings]


def _same_piece(img: DatImage, piece: Piece, good: DatImage, pieces: list[Piece]) -> Piece | None:
    """The piece of ``good`` that ``piece`` came from: same size, most cells in common. The file may hold one piece only."""
    same = [p for p in pieces if (p.width, p.height) == (piece.width, piece.height)]
    bed = piece.bed(img.cells)
    return max(same, key=lambda p: int((p.bed(good.cells) == bed).sum()), default=None)


def _pieces_or_none(img: DatImage | None, min_piece: tuple[int, int]) -> list[Piece]:
    try:
        return find_pieces(img, min_piece) if img is not None else []
    except DatTextError:
        return []


def _with_keys(findings: list[Finding]) -> list[Finding]:
    """Yellow findings get the key a signature names. The message holds every count of the finding."""
    return [replace(f, key=rules.finding_key(f.check, f.message, f.piece)) if f.level == WARNING else f for f in findings]


# --------------------------------------------------------------------------- main entry

def check_dat(img: DatImage, limits: Limits, source: DatImage | None = None, *, name: str = "",
              source_name: str | None = None, min_piece: tuple[int, int] = MIN_PIECE, good: DatImage | None = None,
              layered: bool = False, bottom_row: int = 0, kind: str | None = None) -> CheckReport:
    """Run every check. ``min_piece``: smallest frame that counts as a piece. Without ``source`` the Option Line
    comparison is listed in ``not_run``. ``good``: the drawing the pieces came from, when it
    was knitted OK; what it already has is info. ``layered``: a file of :mod:`engine.dat_layers`, places are given as row and
    needle of the piece, with ``bottom_row`` rows of the grid left out below it. ``kind``: what the piece is (:mod:`engine.piece_kinds`), None = read
    from its outline."""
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
        rep.findings.append(Finding(INFO, "option_line", "Bản vẽ không có Option Line: cò, độ chặt do KnitPaint Auto "
                                    "Process đặt, chưa kiểm được ở đây"))
    old_pieces: list[Piece] = []
    if good is not None:
        try:
            old_pieces = find_pieces(good, min_piece)
        except DatTextError:
            pass
    seen = {f.message for f in check_frames(good, old_pieces)} if old_pieces else set()
    knitted = frozenset(int(c) for p in old_pieces for c in np.unique(p.bed(good.cells)))
    rep.findings += _settled(check_frames(img, rep.pieces), seen)
    for p in rep.pieces:
        old = _same_piece(img, p, good, old_pieces) if old_pieces else None
        seen = {f.message for f in _check_bed(good, old, limits)} if old else set()
        known = {s.place for s in _spots(good, old, limits, layered)[1]} if old else set()
        rep.findings += _settled(_check_bed(img, p, limits, knitted), seen) + _check_yarns(img, p, limits, known, layered, bottom_row)
        if layered:
            rep.findings += _check_shape(passes.courses(passes.from_drawing(img, p), one_loop=True), p, bottom_row)
    if img is not good:
        base = good if old_pieces else source
        parts = old_pieces or _pieces_or_none(source, min_piece)
        for p in rep.pieces:
            old = _same_piece(img, p, base, parts) if parts else None
            rep.findings += _check_baseline(img, p, limits, layered, kind, (base, old) if old else None)
    if layered:
        rep.findings += _check_yarn_count(limits)
    if source is not None:
        try:
            rep.findings += _check_source(img, source, rep.pieces)
        except DatTextError as e:
            rep.not_run["option_line"] = f"file gốc: {e}"
            rep.findings.append(Finding(ERROR, "option_line", f"Không so được với file gốc: {e}"))
    rep.findings = _with_keys(rep.findings)
    return rep


def check_bytes(data: bytes, limits: Limits, source: bytes | None = None, *, name: str = "",
                source_name: str | None = None, knitted: bool = False) -> CheckReport:
    """:func:`check_dat` on file bytes. A file that cannot be read gives a red report; a source that
    cannot be read raises :class:`DatFormatError`. ``knitted``: the source, or the file when there is none, was
    knitted OK."""
    src = None if source is None else read_dat(source)
    try:
        img = read_dat(data)
    except DatFormatError as e:
        rep = CheckReport(name, limits, source_name)
        rep.findings.append(Finding(ERROR, "read", f"Không đọc được file .DAT: {e}"))
        rep.not_run = {c: "không đọc được file" for c in CHECKS}
        return rep
    return check_dat(img, limits, src, name=name, source_name=source_name, good=(src or img) if knitted else None)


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
    ap.add_argument("--knitted", action="store_true", help="file (hoặc file gốc) đã dệt đạt: mục vàng có sẵn hạ xuống tin")
    ap.add_argument("--json", help="ghi báo cáo JSON vào file này")
    a = ap.parse_args(argv)
    files = find_dat(a.inputs)
    if a.source and len(files) != 1:
        ap.error("--source chỉ dùng khi kiểm đúng 1 file")
    try:
        limits = load_limits(a.gauge)
        source = Path(a.source).read_bytes() if a.source else None
        reports = [check_bytes(path.read_bytes(), limits, source, name=name, source_name=a.source, knitted=a.knitted)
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
