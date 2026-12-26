"""Compare a drawing with the workshop drawings that were already knitted OK (David 25/12/2026).

``presets/knitted_baseline.json`` holds what the 12 old 12G drawings have in common: only numbers, no name and no
picture. :func:`differences` says where a new piece leaves those numbers. In the messages "mẫu đạt" is one of these drawings. A difference is **not a fault**: twelve files
are few, all are 12G, and some ways of knitting are in none of them. So the rule ``baseline`` is ``info`` in
``presets/check_rules.json``; how many drawings and pieces each number rests on is in the reference file.

What is measured, on the fabric only (waste rows, set-up and finish are cut off by the Option Line):

==============  =====================================================================================
trait           values
==============  =====================================================================================
float_bare      needles a yarn floats past where nothing covers it on the back bed
float_backed    the same where the back bed knits (birdseye, tubular)
miss            needles a yarn skips and no other yarn knits either (code 16)
held            rows a needle waits with its loop
yarns_row       yarns of one knitted row
carrier         R3 of the lines that knit
code            stitch codes
widen_gap       rows between two widenings of 1-2 needles of one edge of a sleeve
narrow_gap      rows between two narrowings of 1-2 needles (body, sleeve)
block_step      needles of one bigger step (armhole, sleeve cap)
block_gap       rows between two such steps
top_widen       needles an edge of a body wins back between the armhole and the shoulder
top_rows        rows that takes
rib_rows        rows of a 1/2 rib at the hem (body, sleeve)
needles         widest row of a body, sleeve, collar, placket
column          ``NAME=value`` of the machine columns that are set
==============  =====================================================================================

Build again (writes only numbers)::

    python -m engine.baseline FOLDER_OF_KNITTED_DAT -o ../presets/knitted_baseline.json
"""

from __future__ import annotations

import argparse
import json
import sys
from collections import Counter
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from functools import cache
from pathlib import Path

import numpy as np

from engine import passes, piece_kinds
from engine.dat2png import PACKAGE_FROM, find_dat
from engine.dat_io import DatImage, read_dat
from engine.dat_text import Piece
from engine.passes import Course, YarnPass

PATH = Path(__file__).resolve().parents[2] / "presets" / "knitted_baseline.json"
GAUGE = "12G"                   # of every reference drawing
WASTE, NO_CARRIER = 8, 0        # R3 of the waste yarn (12 of 12 drawings) and of a line without yarn
SETUP = (13, 14, 21)            # R6 of the set-up and the waste rows
FINISH = (24, 26)               # R6 of the loose rows before the waste yarn
MIN_FABRIC = 15                 # lines; less is a join between two panels
SMALL_STEP, MAX_STEP = 2, 24    # needles; above MAX_STEP the edge is a new part, not a decrease
SHOULDER = 60                   # rows from the armhole to the shoulder; the old bodies have 119 to 180
MIN_RIB = 6                     # rows
MISSING = (0, passes.MISS_CODE, 13)
SHAPED = (piece_kinds.BODY, piece_kinds.SLEEVE)
COLUMNS = ("L6", "L7", "L11", "L12", "R5", "R6", "R9", "R11")
GAPS = ("widen_gap", "block_gap")
EVENTS = ("miss", "held", "float_backed")
FEW, MANY = 5, 50               # times: a habit when three drawings do it that often, or one drawing much more often
SOME = 25                       # places: the old drawings also leave a few needles waiting, at slits and yarn ends


# --------------------------------------------------------------------------- measure

def fabric(lines: Sequence[YarnPass]) -> list[list[YarnPass]]:
    """Lines of each panel without waste, set-up and finish. A drawing of the app has none of them."""
    out: list[list[YarnPass]] = [[]]
    for p in lines:
        if p.carrier in (WASTE, NO_CARRIER) or p.params.get("R6") in (*SETUP, *FINISH):
            out.append([])
        else:
            out[-1].append(p)
    return [part for part in out if len(part) >= MIN_FABRIC]


def _floats(rows: Sequence[Course], bare: Counter, backed: Counter, miss: Counter) -> None:
    for course in rows:
        codes = np.stack([p.codes for p in course])
        loop = passes._T_LOOP[codes]
        back = (loop & passes._T_BACK[codes]).any(axis=0)
        for i, p in enumerate(course):
            at = np.flatnonzero(passes._T_HOLD[p.codes])
            for k in np.flatnonzero(np.diff(at) > 1):
                a, b = int(at[k]) + 1, int(at[k + 1])
                if not np.isin(p.codes[a:b], (0, passes.MISS_CODE)).all():
                    continue  # transfers and feeder points: another rule looks at them
                if np.delete(loop, i, axis=0)[:, a:b].any():
                    (backed if back[a:b].any() else bare)[b - a] += 1
                elif (p.codes[a:b] == passes.MISS_CODE).all():
                    miss[b - a] += 1


def _held(rows: Sequence[Course], out: Counter) -> None:
    wait = np.zeros(rows[0][0].codes.size, dtype=np.int64)
    for course in rows:
        codes = np.stack([p.codes for p in course])
        knit, inside = passes._T_HOLD[codes].any(axis=0), (codes != 0).any(axis=0)
        out.update(wait[knit & (wait > 0)].tolist())
        wait = np.where(knit | ~inside, 0, wait + 1)


def _edges(rows: Sequence[Course]) -> list[tuple[int, int]]:
    """Left and right edge of every row, joined with the next one: a rib or tubular row ends a needle earlier."""
    ends = []
    for course in rows:
        on = np.flatnonzero((~np.isin(np.stack([p.codes for p in course]), MISSING)).any(axis=0))
        if on.size:
            ends.append((int(on[0]), int(on[-1]) + 1))
    wide = np.median([b - a for a, b in ends]) if ends else 0
    ends = [e for e in ends if e[1] - e[0] >= wide / 4]  # the yarn end that closes a step is not a row
    return [(min(a[0], b[0]), max(a[1], b[1])) for a, b in zip(ends, ends[1:])]


def _shape(rows: Sequence[Course], traits: dict[str, Counter], body: bool) -> None:
    ends = _edges(rows)
    for side, sign in ((0, 1), (1, -1)):
        last: dict[str, int] = {}
        top: tuple[int, int] | None = None  # needles won back after the armhole, row of the first
        armhole = 0  # row of its last step
        for n in range(1, len(ends)):
            step = (ends[n][side] - ends[n - 1][side]) * sign  # > 0 loses needles
            if step == 0:
                continue
            if abs(step) > MAX_STEP:
                last = {}
                continue
            if step > SMALL_STEP:
                armhole = n
                traits["block_step"][step] += 1
                name = "block_gap"
            elif step > 0:
                name = "narrow_gap"
            elif body and armhole:
                top = (top[0] - step, top[1]) if top else (-step, n)
                last = {}
                continue
            else:
                name = "widen_gap" if step >= -SMALL_STEP and not body else ""
            if name in last:
                traits[name][n - last[name]] += 1
            last = {name: n} if name else {}
        if body and armhole and len(ends) - armhole >= SHOULDER:  # less: the panel is cut there, by a slit
            traits["top_widen"][top[0] if top else 0] += 1
            if top:
                traits["top_rows"][len(ends) - top[1]] += 1


def _rib(rows: Sequence[Course]) -> int:
    count = 0
    for course in rows:
        codes = np.concatenate([p.codes for p in course])
        front, back = int((codes == 1).sum()), int((codes == 2).sum())
        if min(front, back) < 0.15 * max(1, int(passes._T_HOLD[codes].sum())):
            break
        count += 1
    return count


def measure(lines: Sequence[YarnPass], kind: str, one_loop: bool = False) -> dict[str, Counter]:
    """Traits of one piece: how often each value occurs."""
    out: dict[str, Counter] = {}

    def trait(name: str) -> Counter:
        return out.setdefault(name, Counter())

    for part in fabric(lines):
        rows = passes.courses(part, one_loop)
        if not rows:
            continue
        _floats(rows, trait("float_bare"), trait("float_backed"), trait("miss"))
        _held(rows, trait("held"))
        for course in rows:
            trait("yarns_row")[len({p.carrier for p in course})] += 1
            trait("carrier").update(p.carrier for p in course if p.carrier > 0)
        codes, counts = np.unique(np.stack([p.codes for p in part]), return_counts=True)
        trait("code").update({int(c): int(n) for c, n in zip(codes, counts) if c not in MISSING})
        if kind in SHAPED:
            for name in ("widen_gap", "narrow_gap", "block_step", "block_gap", "top_widen", "top_rows"):
                trait(name)
            _shape(rows, out, kind == piece_kinds.BODY)
            if (rib := _rib(rows)) >= MIN_RIB:
                trait("rib_rows")[rib] += 1
        if ends := _edges(rows):
            trait("needles")[max(b - a for a, b in ends)] += 1
        if any(p.params for p in part):
            trait("column").update(f"{c}={p.params[c]}" for p in part for c in COLUMNS if c in p.params)
    return {k: v for k, v in out.items() if v}


# --------------------------------------------------------------------------- reference

@dataclass(frozen=True)
class Reference:
    """Per trait and value: ``(times, pieces, drawings)``. ``needles`` and ``rib_rows`` are kept per kind of piece."""

    drawings: int
    pieces: int
    traits: dict[str, dict[int | str, tuple[int, int, int]]] = field(repr=False)

    def usual(self, name: str) -> dict[int | str, int]:
        """Values that are a habit, with the number of drawings they come from. What a drawing does once or twice is an
        event (the end of a yarn, a slit), not a habit."""
        def habit(times: int, files: int) -> bool:
            if name in GAPS:
                return times >= FEW
            return name not in EVENTS or (times >= FEW and files >= 3) or times >= MANY

        return {v: files for v, (times, _, files) in self.traits.get(name, {}).items() if habit(times, files)}

    def to_dict(self) -> dict:
        traits = {k: [[v, *n] for v, n in sorted(t.items(), key=lambda kv: (str(type(kv[0])), kv[0]))] for k, t in sorted(self.traits.items())}
        return {"_doc": "Số rút từ các bản vẽ 12G xưởng đã dệt đạt (David xác nhận 22/12/2026), để so mẫu mới (backend/engine/baseline.py). "
                        "Mỗi dòng: [giá trị, số lần gặp, số mảnh, số mẫu]. Chỉ có số, không có tên hay hình của mẫu. Khác các số này chưa phải là lỗi.",
                "gauge": GAUGE, "drawings": self.drawings, "pieces": self.pieces, "traits": traits}


def _keyed(traits: dict[str, Counter], kind: str) -> dict[str, Counter]:
    return {f"{k}_{kind}" if k in ("needles", "rib_rows") else k: v for k, v in traits.items()}


def build(measured: Iterable[tuple[str, str, dict[str, Counter]]]) -> Reference:
    """``measured``: drawing, kind of piece, traits. One garment piece drawn twice must be given once."""
    times: dict[str, Counter] = {}
    pieces: dict[str, Counter] = {}
    drawings: dict[str, dict] = {}
    names, count = set(), 0
    for drawing, kind, traits in measured:
        names.add(drawing)
        count += 1
        for name, values in _keyed(traits, kind).items():
            times.setdefault(name, Counter()).update(values)
            pieces.setdefault(name, Counter()).update(values.keys())
            for v in values:
                drawings.setdefault(name, {}).setdefault(v, set()).add(drawing)
    return Reference(len(names), count, {k: {v: (n, pieces[k][v], len(drawings[k][v])) for v, n in t.items()} for k, t in times.items()})


@cache
def load(path: Path = PATH) -> Reference:
    d = json.loads(path.read_text(encoding="utf-8"))
    return Reference(d["drawings"], d["pieces"], {k: {row[0]: tuple(row[1:]) for row in rows} for k, rows in d["traits"].items()})


def knitted_pieces(img: DatImage) -> list[tuple[str, dict[str, Counter]]]:
    """``(kind, traits)`` of every developed piece, a piece that is drawn again only once."""
    out, seen = [], set()
    for k in piece_kinds.classify(img):
        if k.package or k.piece.index in seen:
            continue
        seen.update(k.same_as)
        out.append((k.kind, measure(passes.from_drawing(img, k.piece), k.kind)))
    return out


# --------------------------------------------------------------------------- compare

@dataclass(frozen=True)
class Difference:
    trait: str
    value: int | str
    message: str  # for the user (Vietnamese)
    new: bool     # True: the reference has nothing of this kind; False: it has, within other numbers


_KIND = {piece_kinds.BODY: "thân", piece_kinds.SLEEVE: "tay", piece_kinds.COLLAR: "cổ", piece_kinds.PLACKET: "nẹp"}
_TUCKS = (11, 12, 41, 42, 88)


def kind_of_name(name: str) -> str | None:
    """Kind of a piece from the name the app gives it; None when the outline has to tell. The app draws the body straight
    up to the shoulder, so :mod:`engine.piece_kinds`, made for the workshop drawings, takes it for a sleeve."""
    low = name.strip().lower()
    for start, kind in (("bo cổ", piece_kinds.COLLAR), ("cổ", piece_kinds.COLLAR), ("bo", piece_kinds.OTHER), ("thân", piece_kinds.BODY),
                        ("áo", piece_kinds.BODY), ("tay", piece_kinds.SLEEVE), ("nẹp", piece_kinds.PLACKET), ("khăn", piece_kinds.OTHER)):
        if low.startswith(start):
            return kind
    return None


def differences(traits: dict[str, Counter], kind: str, ref: Reference | None = None) -> list[Difference]:
    """Where a piece leaves the reference, the most telling first."""
    ref = ref or load()
    out: list[Difference] = []

    def add(name: str, value: int | str, message: str, new: bool = False) -> None:
        out.append(Difference(name, value, message, new))

    def over(name: str, key: str = "") -> tuple[int, int, int] | None:
        """``(largest value, places over the limit, limit)`` when a value goes over the usual ones; limit 0 = no reference."""
        limit = max(ref.usual(key or name), default=0)
        far = {v: n for v, n in traits.get(name, {}).items() if v > limit}
        return (max(far), sum(far.values()), limit) if far else None

    if got := over("float_bare"):
        add("float_bare", got[0], f"Sợi thả mặt sau tới {got[0]} kim: " + (f"mẫu đạt tới {got[2]} kim" if got[2] else "chưa mẫu đạt nào thả sợi sau vải một mặt"), not got[2])
    if got := over("float_backed"):
        add("float_backed", got[0], f"Sợi thả giữa hai mặt vải tới {got[0]} kim: " + (f"mẫu đạt tới {got[2]} kim" if got[2] else "chưa mẫu đạt nào có"), not got[2])
    known = ref.usual("code")
    fresh = {c: n for c, n in traits.get("code", {}).items() if c not in known and c < PACKAGE_FROM}
    tucks, rest = ({c: n for c, n in fresh.items() if (c in _TUCKS) is side} for side in (True, False))
    if tucks:
        add("tuck", ",".join(map(str, sorted(tucks))), f"{sum(tucks.values())} mũi bắt sợi: chưa mẫu đạt nào có", True)
    if rest:
        add("code", ",".join(map(str, sorted(rest))), f"Mũi mã {', '.join(map(str, sorted(rest)))}: chưa mẫu đạt nào có", True)
    if got := over("yarns_row"):
        add("yarns_row", got[0], f"Một hàng dùng {got[0]} sợi: mẫu đạt tới {got[2]} sợi")
    if odd := sorted(c for c in traits.get("carrier", {}) if c not in ref.usual("carrier")):
        used = ", ".join(map(str, sorted(ref.usual("carrier"))))
        add("carrier", ",".join(map(str, odd)), f"Cò {', '.join(map(str, odd))} dệt vải: mẫu đạt dùng cò {used}")
    if (got := over("miss")) and got[1] >= SOME:
        add("miss", got[0], f"Sợi bỏ qua tới {got[0]} kim không sợi nào dệt: mẫu đạt thường tới {got[2]} kim")
    if (got := over("held")) and got[1] >= SOME:
        add("held", got[0], f"Kim giữ mũi chờ tới {got[0]} hàng: mẫu đạt thường tới {got[2]} hàng")
    if 0 in traits.get("top_widen", {}) and (tops := [v for v in ref.usual("top_widen") if v]):
        add("top_widen", 0, f"Thân đi thẳng từ nách lên vai: mẫu đạt tăng lại {min(tops)}–{max(tops)} kim mỗi bên ở {min(ref.usual('top_rows'))}–{max(ref.usual('top_rows'))} hàng cuối, hỏi thợ lý do")
    for name, what in (("block_gap", "Nấc giảm nhiều kim"), ("widen_gap", "Tăng kim")):
        usual, seen = ref.usual(name), traits.get(name, {})
        if usual and seen and min(seen) < min(usual):
            add(name, min(seen), f"{what} cách {min(seen)} hàng: mẫu đạt cách từ {min(usual)} hàng")
    if traits.get("narrow_gap") and not ref.usual("narrow_gap"):
        add("narrow_gap", min(traits["narrow_gap"]), "Giảm dần từng 1–2 kim: thân, tay mẫu đạt giảm theo nấc 4–12 kim", True)
    if got := over("block_step"):
        add("block_step", got[0], f"Nấc giảm {got[0]} kim một lần: mẫu đạt tới {got[2]} kim")
    if kind in SHAPED and (usual := ref.usual(f"rib_rows_{kind}")):
        if odd := [v for v in traits.get("rib_rows", {}) if not min(usual) <= v <= max(usual)]:
            add("rib_rows", odd[0], f"Bo gấu cao {odd[0]} hàng: {_KIND[kind]} mẫu đạt cao {min(usual)}–{max(usual)} hàng")
    if kind in _KIND and (got := over("needles", f"needles_{kind}")) and got[2]:
        add("needles", got[0], f"Rộng {got[0]} kim: {_KIND[kind]} mẫu đạt rộng nhất {got[2]} kim")
    if traits and "column" not in traits:
        add("column", "", "Thợ còn đặt hàng gầy, hàng kết, kéo vải, độ chặt, tốc độ", True)
    elif odd := sorted(str(v) for v in traits.get("column", {}) if v not in ref.usual("column")):
        add("column", ",".join(odd), f"Cột máy {', '.join(odd[:6])}: chưa mẫu đạt nào đặt số này")
    return out


def compare(img: DatImage, piece: Piece, one_loop: bool = False, kind: str | None = None, ref: Reference | None = None) -> list[Difference]:
    """Differences of one piece of a drawing. A piece with package colours is not developed yet, so nothing is said."""
    if (piece.bed(img.cells) >= PACKAGE_FROM).any():
        return []
    kind = kind or piece_kinds.classify_piece(img, piece).kind
    return differences(measure(passes.from_drawing(img, piece), kind, one_loop), kind, ref)


# --------------------------------------------------------------------------- CLI

def main(argv=None) -> int:
    ap = argparse.ArgumentParser(prog="python -m engine.baseline", description="Rút số đo chung của các .DAT đã dệt đạt")
    ap.add_argument("inputs", nargs="+", help="file .DAT hoặc thư mục, chỉ gồm mẫu đã dệt đạt, cỡ 12G")
    ap.add_argument("-o", "--out", default=str(PATH))
    a = ap.parse_args(argv)
    files = find_dat(a.inputs)
    if not files:
        print("không thấy file .DAT nào", file=sys.stderr)
        return 2
    ref = build((name, kind, traits) for path, name in files for kind, traits in knitted_pieces(read_dat(path.read_bytes())))
    rows = json.dumps(ref.to_dict(), ensure_ascii=False, indent=1)
    Path(a.out).write_text(rows + "\n", encoding="utf-8")
    print(f"{ref.drawings} drawings, {ref.pieces} pieces -> {a.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
