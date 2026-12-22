"""Tell what each piece of a workshop ``.DAT`` drawing is: body, sleeve, collar, placket, other.

A drawing holds a whole style: every piece, often drawn again after package Dev. (codes >= 200
replaced by stitch codes). :func:`engine.dat_text.find_pieces` only finds the frames; this module
reads the outline and the stitch codes inside each frame and names it.

Status: **thử nghiệm**. The names are a guess from the shape, never written into the drawing. Each
one carries a confidence and the reason, so that the technician can check it:

* ``chac``: the outline exists on one kind of garment piece only (armholes, sleeve cap);
* ``kha``: same shape and structure as a machine file the workshop named itself
  (``docs/ky-thuat/03-dinh-dang-file.md``, section 2.3a);
* ``doan``: only the size or a likeness to another piece supports it.

One frame may hold two garment pieces knitted one after the other (back, then front): they are
split where a new rib starts and listed as :class:`Panel`.

CLI::

    python -m engine.piece_kinds FILE_OR_FOLDER [...] [-o OUT_DIR]

``OUT_DIR`` gets ``NAME-manh.png`` (numbered overview) and ``NAME-manh.json`` per drawing.
"""

from __future__ import annotations

import argparse
import io
import json
import sys
import unicodedata
from dataclasses import asdict, dataclass, field
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

from engine import dat_io
from engine.dat2png import PACKAGE_FROM, find_dat, palette_rgb
from engine.dat_io import DatFormatError, DatImage, read_dat
from engine.dat_text import MIN_PIECE, OL_WIDTH, DatTextError, Piece, find_pieces

BODY, SLEEVE, COLLAR, PLACKET, OTHER = "than", "tay", "co", "nep", "phu"
KIND_LABEL = {BODY: "Thân", SLEEVE: "Tay", COLLAR: "Cổ", PLACKET: "Nẹp/trụ", OTHER: "Phụ"}
SURE, FAIR, GUESS = "chac", "kha", "doan"
CONFIDENCE_LABEL = {SURE: "chắc", FAIR: "khá", GUESS: "đoán"}
FRONT, BACK = "truoc", "sau"
SIDE_LABEL = {FRONT: "thân trước", BACK: "thân sau"}

NOT_KNIT = (0, 13, 16, 80, 90)  # empty, feeder point, miss, transfer rows
MIN_ROW = 8            # a row with fewer stitches is a yarn move, not fabric
JOIN_ROWS = 6          # jacquard and split necks knit one row in several parts: join this many rows
MIN_RIB_ROWS = 24      # a shorter rib is part of the pattern, not a hem
MIN_BODY_ROWS = 300    # shorter pieces with a curved edge are collars or facings
STRIP_MIN = (5, 100)   # narrower than MIN_PIECE but this tall: a strap, reported apart


@dataclass(frozen=True)
class Panel:
    """One garment piece inside a frame; rows from the top of the drawing."""

    y: int
    height: int
    side: str | None = None


@dataclass
class PieceKind:
    piece: Piece
    kind: str
    confidence: str
    reason: str                  # for the user (Vietnamese)
    needles: int                 # width of the fabric, without the empty edge of the frame
    panels: list[Panel] = field(default_factory=list)
    package: bool = False        # still holds package colours (codes >= 200)
    same_as: list[int] = field(default_factory=list)  # other drawings of the same garment piece

    @property
    def label(self) -> str:
        sides = [SIDE_LABEL[p.side] for p in self.panels if p.side]
        name = KIND_LABEL[self.kind]
        if self.kind == BODY and sides:
            name = " + ".join(sides)
            name = name[0].upper() + name[1:]
        return name if self.confidence != GUESS else f"{name} (đoán)"

    def to_dict(self) -> dict:
        d = asdict(self)
        d["label"] = self.label
        return d


# --------------------------------------------------------------------------- outline

def _knit(bed: np.ndarray) -> np.ndarray:
    control = (bed >= 100) & (bed < PACKAGE_FROM)
    return ~np.isin(bed, NOT_KNIT) & ~control


def _outline(knit: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """``(rows, widths)`` of the fabric rows, top to bottom. A width spans the joined neighbour rows."""
    rows = np.flatnonzero(knit.sum(axis=1) >= MIN_ROW)
    if not rows.size:
        return rows, rows
    left = knit[rows].argmax(axis=1)
    right = knit.shape[1] - knit[rows][:, ::-1].argmax(axis=1)
    pad = JOIN_ROWS // 2
    windows = np.lib.stride_tricks.sliding_window_view
    left = windows(np.pad(left, pad, mode="edge"), 2 * pad + 1).min(axis=1)
    right = windows(np.pad(right, pad, mode="edge"), 2 * pad + 1).max(axis=1)
    return rows, right - left


def _rib_starts(bed: np.ndarray, knit: np.ndarray) -> list[int]:
    """Bottom row of every hem rib: many rows in a row where codes 1 and 2 share the needles."""
    total = np.maximum(knit.sum(axis=1), 1)
    share = np.minimum((bed == 1).sum(axis=1), (bed == 2).sum(axis=1)) / total
    rows = np.flatnonzero((share >= 0.15) & (total >= MIN_ROW))
    if not rows.size:
        return []
    runs = np.split(rows, np.flatnonzero(np.diff(rows) > JOIN_ROWS) + 1)
    return [int(r[-1]) for r in runs if r.size >= MIN_RIB_ROWS]


def _split(bed: np.ndarray, knit: np.ndarray) -> list[tuple[int, int]]:
    """``(top, bottom)`` row ranges of the garment pieces in a frame, top to bottom. Every rib except
    the lowest starts a new one, if there is enough fabric on both sides of the cut."""
    cuts = [0]
    for start in _rib_starts(bed, knit)[:-1]:
        if start - cuts[-1] >= 150 and bed.shape[0] - start >= 150:
            cuts.append(start + 1)
    return list(zip(cuts, cuts[1:] + [bed.shape[0]]))


def _shape(knit: np.ndarray, ribbed: bool) -> str | None:
    """``BODY`` or ``SLEEVE`` from the outline of one garment piece."""
    rows, widths = _outline(knit)
    n = widths.size
    if n < 120:
        return None
    full = widths.max()
    columns = np.flatnonzero(knit.any(axis=0))
    middle = knit[rows][:, columns[full // 10]:columns[-1] - full // 10]
    if (middle.mean(axis=0) < 0.3).any():
        return None  # needles that hardly ever knit: several strips side by side, or an open V
    top = np.median(widths[2:12])
    waist = np.percentile(widths[: int(n * 0.6)], 5)
    # across the shoulders the body is narrower than the chest, then the waste rows widen again
    if n >= MIN_BODY_ROWS and 0.6 * full <= waist <= 0.93 * full and top >= 1.08 * waist:
        return BODY
    # from the widest row (underarm) up, the cap only narrows
    cap = widths[: int(np.flatnonzero(widths >= full - 2)[0]) + 1]
    if ribbed and top <= 0.8 * full and cap.size >= 0.15 * n and (np.diff(cap) >= -2).all():
        return SLEEVE
    return None


def _centre_mark(bed: np.ndarray, knit: np.ndarray) -> float:
    """How much the needles in the middle differ from the rest (neck line, slit): 0 when alike."""
    cols = np.flatnonzero(knit.any(axis=0))
    if cols.size < 40:
        return 0.0
    rows = np.flatnonzero(knit.sum(axis=1) >= MIN_ROW)
    area = bed[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    w = area.shape[1]
    lo, hi = int(w * 0.25), int(w * 0.75)
    area = area[:, lo:hi]                       # inside the armholes
    area = np.where(area >= PACKAGE_FROM, PACKAGE_FROM, area)  # the two package halves of a split neck
    codes = np.unique(area)
    hist = np.stack([(area == c).mean(axis=0) for c in codes])
    typical = np.median(hist, axis=1, keepdims=True)
    mid = area.shape[1] // 2
    half = max(3, area.shape[1] // 10)

    def stands_out(away: np.ndarray) -> float:
        sides = np.concatenate([away[:mid - 2 * half], away[mid + 2 * half:]])
        return float(away[mid - half:mid + half + 1].max() - np.percentile(sides, 98))

    empty = (area == 0).mean(axis=0)  # a slit in a fabric whose pattern hides it from the code count
    return max(stands_out(np.abs(hist - typical).sum(axis=0) / 2), stands_out(empty))


# --------------------------------------------------------------------------- one piece

def _open_middle(knit: np.ndarray) -> bool:
    """Solid at the bottom, then two separate wings: a V collar knitted in one piece."""
    cols = np.flatnonzero(knit.any(axis=0))
    rows = np.flatnonzero(knit.sum(axis=1) >= MIN_ROW)
    if cols.size < 60 or rows.size < 60:
        return False
    k = knit[rows[0]:rows[-1] + 1, cols[0]:cols[-1] + 1]
    h, w = k.shape
    mid = k[:, int(w * 0.45):int(w * 0.55)].any(axis=1)
    return bool(mid[int(h * 0.1):int(h * 0.35)].mean() < 0.05 and mid[int(h * 0.75):].mean() > 0.8
                and k[int(h * 0.1):int(h * 0.35), : w // 4].any(axis=1).mean() > 0.2)


def classify_piece(img: DatImage, piece: Piece) -> PieceKind:
    bed = piece.bed(img.cells)
    knit = _knit(bed)
    rows, widths = _outline(knit)
    columns = np.flatnonzero(knit[rows].any(axis=0)) if rows.size else rows
    needles = int(columns[-1] - columns[0] + 1) if columns.size else 0
    values, counts = np.unique(bed[knit], return_counts=True)
    count = dict(zip(values.tolist(), counts.tolist()))
    total = max(1, sum(count.values()))
    package = any(c >= PACKAGE_FROM for c in count)

    def share(*codes) -> float:
        return sum(count.get(c, 0) for c in codes) / total

    def result(kind, confidence, reason, panels=None):
        return PieceKind(piece, kind, confidence, reason, needles,
                         panels or [Panel(piece.y, piece.height)], package)

    if rows.size < MIN_PIECE[1]:
        return result(OTHER, GUESS, "gần như không có mũi dệt")

    parts = _split(bed, knit)
    ribbed = bool(_rib_starts(bed, knit))
    shapes = [_shape(knit[a:b], ribbed) for a, b in parts]
    if BODY in shapes:
        marks = [_centre_mark(bed[a:b], knit[a:b]) for a, b in parts]
        sides = _sides(marks)
        panels = [Panel(piece.y + a, b - a, s) for (a, b), s in zip(parts, sides)]
        what = "hai thân dệt nối nhau, " if len(parts) == 2 else ""
        if FRONT in sides:
            side = "thân trước có dấu mở cổ ở giữa"
        elif BACK in sides:
            side = "không thấy dấu mở cổ nên đoán là thân sau"
        else:
            side = "chưa phân biệt được trước, sau"
        confidence = SURE if all(s == BODY for s in shapes) else FAIR
        return result(BODY, confidence, f"{what}thu vào ở nách rồi thẳng lên vai; {side}", panels)
    if shapes == [SLEEVE]:
        return result(SLEEVE, SURE, "đỉnh thu nhỏ dần từng nấc như mũ tay, không loe lại ở vai")
    if _open_middle(knit):
        return result(COLLAR, FAIR, "đáy liền, phía trên tách hai cánh chữ V")
    if piece.height >= 3 * needles or (rows.size >= 400 and knit[rows].mean() < 0.6):
        return result(OTHER, GUESS, "dải dọc hẹp và dài, có thể là dây hoặc nẹp dọc")
    if rows.size > 260:
        return result(OTHER, GUESS, "không khớp dáng nào đã biết")

    if share(51, 52) >= 0.15:  # tubular fabric
        if needles <= 200:
            return result(PLACKET, FAIR, f"dệt ống hai mặt, ngắn, chỉ {needles} kim: giống trụ cổ")
        fill = knit[:, columns[0]:columns[-1] + 1].sum(axis=0) / rows.size
        fill = np.convolve(fill, np.ones(8) / 8, mode="valid")  # a rib is not symmetric needle by needle
        if np.abs(fill - fill[::-1]).mean() > 0.08:
            return result(COLLAR, GUESS, f"dệt ống hai mặt, ngang {needles} kim nhưng vát lệch một bên; đoán một nửa lá cổ")
        steps = needles - np.percentile(widths, 20)
        extra = ", có dải chân rộng hơn lá cổ" if steps >= 0.12 * needles else ""
        return result(COLLAR, FAIR, f"dệt ống hai mặt, ngang {needles} kim{extra}: giống lá cổ")
    if share(1, 2, 222) >= 0.6 and share(2) >= 0.15 and needles >= 200:
        curved = widths.size and np.median(widths[int(widths.size * 0.6):int(widths.size * 0.85)]) < 0.85 * needles
        if curved:
            return result(COLLAR, FAIR, f"bo gân ngang {needles} kim, giữa sâu, hai đầu thuôn: giống cổ liền nẹp")
        return result(COLLAR, FAIR if needles < 380 else GUESS,
                      f"dải bo gân ngang {needles} kim, {rows.size} hàng: giống bo cổ, cũng có thể là bo nách")
    if share(3, 201, 202) >= 0.55 and rows.size <= 90:
        return result(PLACKET, FAIR if needles >= 280 else GUESS,
                      f"dải thấp dệt hai mặt, {needles} kim × {rows.size} hàng: giống nẹp")
    if needles >= 200 and rows.size <= 110:
        return result(COLLAR, GUESS, f"mảnh thấp, ngang {needles} kim, có hoa văn; đoán lá cổ theo kích thước")
    return result(OTHER, GUESS, "không khớp dáng nào đã biết")


FRONT_MARK = 0.02  # share of rows; the backs of the 12 workshop drawings give 0 to 0.008


def _sides(marks: list[float]) -> list[str | None]:
    if len(marks) == 1:
        return [FRONT if marks[0] >= FRONT_MARK else BACK]
    best = int(np.argmax(marks))
    if len(marks) != 2 or marks[best] < FRONT_MARK or marks[best] < 2 * max(marks[1 - best], 0.0):
        return [None] * len(marks)
    return [FRONT if i == best else BACK for i in range(2)]


# --------------------------------------------------------------------------- whole drawing

def _fill(piece: PieceKind, img: DatImage) -> np.ndarray:
    """Share of the fabric rows each needle knits, 1 for the busiest needles."""
    fill = _knit(piece.piece.bed(img.cells)).sum(axis=0)
    fill = fill[fill > 0]
    return fill / max(1.0, np.percentile(fill, 95)) if fill.size else np.zeros(1)


def _alike(a: np.ndarray, b: np.ndarray) -> bool:
    n = min(a.size, b.size)
    return bool(np.abs(a[:n] - b[:n]).mean() <= 0.08)


def _same(a: PieceKind, b: PieceKind, img: DatImage) -> bool:
    """Same garment piece drawn twice: before and after package Dev., or with another carrier plan."""
    if a.kind != b.kind or abs(a.needles - b.needles) > 2 or len(a.panels) != len(b.panels):
        return False
    beds = [k.piece.bed(img.cells) for k in (a, b)]
    codes_a, codes_b = (np.bincount(bed[_knit(bed)], minlength=256) for bed in beds)
    ta, tb = int(codes_a.sum()), int(codes_b.sum())
    ground = max((1, 2, 3), key=lambda c: codes_a[c])
    plain = [(int(c[ground]), int(c[ground] + c[PACKAGE_FROM:].sum())) for c in (codes_a, codes_b)]
    # package colours turn into the ground code, or stay beside it when they are a jacquard
    same_ground = any(x > 0.3 * ta and abs(x - y) <= 0.005 * max(x, y) for x in plain[0] for y in plain[1])
    return (same_ground or abs(ta - tb) <= 0.015 * max(ta, tb)) and _alike(_fill(a, img), _fill(b, img))


def classify(img: DatImage) -> list[PieceKind]:
    """Name every piece, in the order and with the numbers of :func:`find_pieces`."""
    found = [classify_piece(img, p) for p in find_pieces(img)]
    group = list(range(len(found)))
    for i, f in enumerate(found):
        for j in range(i + 1, len(found)):
            if group[i] != group[j] and _same(f, found[j], img):
                group = [group[i] if g == group[j] else g for g in group]
    for i, f in enumerate(found):
        f.same_as = [g.piece.index for j, g in enumerate(found) if j != i and group[j] == group[i]]
    return found


def narrow_strips(img: DatImage) -> list[Piece]:
    """Framed strips too narrow for :data:`MIN_PIECE` (straps); they have no piece number."""
    known = {(p.x, p.y) for p in find_pieces(img)}
    try:
        tall = find_pieces(img, STRIP_MIN)
    except DatTextError:  # every frame is shorter than a strip
        return []
    return [p for p in tall
            if p.option_line and p.width < MIN_PIECE[0] and (p.x, p.y) not in known]


# --------------------------------------------------------------------------- picture

_COLOR = {BODY: (70, 150, 255), SLEEVE: (255, 160, 40), COLLAR: (255, 90, 200),
          PLACKET: (170, 120, 255), OTHER: (170, 170, 170)}
_FONTS = ("arial.ttf", "DejaVuSans.ttf", "LiberationSans-Regular.ttf", "Arial Unicode.ttf")


def _font(size: int):
    """``(font, has Vietnamese letters)``: the font built into Pillow has none."""
    for name in _FONTS:
        try:
            return ImageFont.truetype(name, size), True
        except OSError:
            continue
    return ImageFont.load_default(size), False


def _plain(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D").replace("×", "x")
    return "".join(c for c in unicodedata.normalize("NFD", text) if not unicodedata.combining(c))


def overview_png(img: DatImage, kinds: list[PieceKind], title: str = "") -> bytes:
    """The used part of the drawing with a numbered box per piece and a list on the right."""
    margin = 24
    x0 = max(0, min(k.piece.x for k in kinds) - OL_WIDTH - margin)
    y0 = max(0, min(k.piece.y for k in kinds) - margin)
    x1 = min(img.width, max(k.piece.x + k.piece.width for k in kinds) + OL_WIDTH + margin)
    y1 = min(img.height, max(k.piece.y + k.piece.height for k in kinds) + margin)
    pic = Image.fromarray(palette_rgb(img)[img.cells[y0:y1, x0:x1]])
    big, accents = _font(44)
    small, _ = _font(26)

    def words(s):
        return s if accents else _plain(s)

    draw = ImageDraw.Draw(pic)
    for k in kinds:
        p, color = k.piece, _COLOR[k.kind]
        a, b = p.x - x0, p.y - y0
        draw.rectangle((a - 3, b - 3, a + p.width + 2, b + p.height + 2), outline=color, width=4)
        for panel in k.panels[1:]:
            draw.line((a, panel.y - y0, a + p.width, panel.y - y0), fill=(255, 255, 255), width=5)
        spots = [(k.label, p.y, p.height)]
        if len(k.panels) > 1:
            spots = [(SIDE_LABEL.get(n.side, "thân").capitalize(), n.y, n.height) for n in k.panels]
        for text, y, h in spots:
            _tag(draw, words(f"{p.index} {text}"), a + p.width / 2, y - y0 + h / 2, color, big, small, p.width, h)

    lines = [(words(title), (255, 255, 255), big)] if title else []
    for k in kinds:
        note = f"  = mảnh {', '.join(map(str, k.same_as))}" if k.same_as else ""
        lines.append((words(f"{k.piece.index}. {k.label}  {k.needles} kim × {k.piece.height} hàng "
                            f"[{CONFIDENCE_LABEL[k.confidence]}]{note}"), _COLOR[k.kind], small))
    lines.append((words("Dấu = là cùng chi tiết vẽ lại. Đáy ảnh dệt trước."), (200, 200, 200), small))
    list_w = int(max(draw.textlength(t, font=f) for t, _, f in lines)) + 2 * margin
    step = 42
    out = Image.new("RGB", (pic.width + list_w, max(pic.height, step * (len(lines) + 2))), (24, 24, 24))
    out.paste(pic, (0, 0))
    draw = ImageDraw.Draw(out)
    y = margin
    for text, color, font in lines:
        draw.text((pic.width + margin, y), text, fill=color, font=font)
        y += step if font is small else step + 20
    buf = io.BytesIO()
    out.save(buf, "PNG")
    return buf.getvalue()


def _tag(draw, text: str, cx: float, cy: float, color, big, small, width: int, height: int) -> None:
    font = big if draw.textlength(text, font=big) + 16 <= width and height >= 100 else small
    box = draw.textbbox((cx, cy), text, font=font, anchor="mm")
    draw.rectangle((box[0] - 8, box[1] - 6, box[2] + 8, box[3] + 6), fill=(0, 0, 0), outline=color, width=3)
    draw.text((cx, cy), text, fill=(255, 255, 255), font=font, anchor="mm")


# --------------------------------------------------------------------------- CLI

def main(argv=None) -> int:
    for stream in (sys.stdout, sys.stderr):  # Windows consoles default to a code page without Vietnamese
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser(prog="python -m engine.piece_kinds",
                                 description="Đoán mảnh nào là thân, tay, cổ, nẹp trong bản vẽ .DAT")
    ap.add_argument("inputs", nargs="+", help="file .DAT hoặc thư mục")
    ap.add_argument("-o", "--out", help="thư mục ghi ảnh đánh số và báo cáo JSON")
    a = ap.parse_args(argv)
    files = find_dat(a.inputs)
    if not files:
        print("không thấy file .DAT nào", file=sys.stderr)
        return 2
    failed = 0
    for path, name in files:
        try:
            img = read_dat(path.read_bytes())
            kinds, strips = classify(img), narrow_strips(img)
        except (DatTextError, DatFormatError, OSError) as e:
            print(f"{name}: {e}", file=sys.stderr)
            failed += 1
            continue
        print(f"{name}: {len(kinds)} mảnh")
        for k in kinds:
            same = f"; cùng chi tiết với mảnh {k.same_as}" if k.same_as else ""
            pack = "; còn mã package" if k.package else ""
            print(f"  {k.piece.index:>2}. {k.label} [{CONFIDENCE_LABEL[k.confidence]}] {k.needles} kim × "
                  f"{k.piece.height} hàng: {k.reason}{pack}{same}")
        for s in strips:
            print(f"   -. dải hẹp không đánh số: x={s.x} y={s.y} {s.width} × {s.height}")
        if a.out:
            out = Path(a.out)
            out.mkdir(parents=True, exist_ok=True)
            (out / f"{path.stem}-manh.png").write_bytes(overview_png(img, kinds, path.stem))
            report = {"status": dat_io.STATUS_LABEL, "file": name, "pieces": [k.to_dict() for k in kinds],
                      "narrow_strips": [asdict(s) for s in strips]}
            (out / f"{path.stem}-manh.json").write_text(json.dumps(report, ensure_ascii=False, indent=1),
                                                        encoding="utf-8")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
