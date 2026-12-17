"""Pixel font for collar text, Vietnamese capitals with diacritics (P3, week-2 plan).

Status: **thử nghiệm, chưa dệt kiểm chứng** (experimental, not yet knitted) until the workshop
run of week 2 passes.

Design (spec IN5: no anti-aliasing, stroke not thinner than IN5, Vietnamese with diacritics):

* Base letters are the 5 x 7 capitals of :mod:`engine.subpatterns` (the font of the
  "Chữ đậm 7 hàng" library pattern), so collar text and library text look the same.
* ``Đ``, ``Ơ``, ``Ư`` are drawn 6 columns wide; every other accented capital is composed from its
  Unicode decomposition: base letter + modifier (circumflex, breve) + tone (grave, acute, hook,
  tilde) stacked above with a one-row gap between parts, and the dot below (nặng) under the
  letter after a one-row gap. Tiny5 (OFL 1.1, has Vietnamese) was considered and not used: its
  capitals are 5 px tall with the marks squeezed to one pixel row each, it would add a font
  parser and a licence file, and it would not match the existing library font.
* Each font pixel becomes a block of ``stroke_x`` stitches x ``stroke_y`` rows, so no stroke is
  thinner than that (checked by :func:`stroke_runs`). Default 2 x 3: IN5 answers x11, x17 ("nét
  từ 3 mũi/hàng trở lên, chữ đậm nét 2 mũi") and a 12G stitch is about 1.4 times wider than it is
  tall (47 wales x 67 courses / 10 cm, provisional), so 2 stitches x 3 rows is close to a square.
  Below 2 is refused (:data:`MIN_STROKE`).

Output follows the engine grid convention: ``numpy`` 2D array ``(rows, needles)``, 1 = ink,
0 = background, **row 0 is the top row on screen** (the last knitted row), the same as
:mod:`engine.dat_io`. (``subpatterns.build_text`` returns knitting order instead.)
"""

from __future__ import annotations

import argparse
import sys
import unicodedata
from dataclasses import dataclass

import numpy as np

from engine.subpatterns import _FONT_5X7

STATUS_LABEL = "thử nghiệm, chưa dệt kiểm chứng"

CAP_HEIGHT = 7
MIN_STROKE = 2          # IN5 (x17): bold text, stroke 2 stitches
MAX_STROKE = 6
DEFAULT_STROKE_X = 2    # stitches per font pixel
DEFAULT_STROKE_Y = 3    # rows per font pixel
MAX_TEXT_LEN = 40

# Collar 12G (spec IN5: polo collar 40 x 8 cm). Densities are the provisional 12G preset in
# presets/machines.json (pending_workshop); pass real values once the workshop has measured them.
COLLAR_WIDTH_CM = 40.0
COLLAR_HEIGHT_CM = 8.0
WALES_12G = 47      # stitches / 10 cm
COURSES_12G = 67    # rows / 10 cm


class FontError(ValueError):
    pass


# Extra base glyphs (rows top to bottom, cap rows 0..6). ``top`` = rows drawn above the cap.
_EXTRA: dict[str, tuple[int, tuple[str, ...]]] = {
    "Đ": (0, ("011110", "010001", "010001", "111001", "010001", "010001", "011110")),
    # horn: two pixels at the top right, one of them in the row above the cap
    "Ơ": (1, ("000001", "011101", "100010", "100010", "100010", "100010", "100010", "011100")),
    "Ư": (1, ("000001", "100011", "100010", "100010", "100010", "100010", "100010", "011100")),
    "-": (0, ("00000", "00000", "00000", "11111", "00000", "00000", "00000")),
    ".": (0, ("00000", "00000", "00000", "00000", "00000", "01100", "01100")),
}

# Marks, 5 columns wide, rows top to bottom.
_MODIFIERS = {
    "̂": ("00100", "01010"),          # circumflex (Â Ê Ô)
    "̆": ("10001", "01110"),          # breve (Ă)
}
_TONES = {
    "̀": ("01000", "00100"),          # huyền (grave)
    "́": ("00010", "00100"),          # sắc (acute)
    "̉": ("01100", "00010", "00100"),  # hỏi (hook above)
    "̃": ("01001", "10110"),          # ngã (tilde)
}
_DOT_BELOW = "̣"                      # nặng
_HORN = "̛"
_DOT_ROW = ("00100",)

VOWELS = ("A", "Ă", "Â", "E", "Ê", "I", "O", "Ô", "Ơ", "U", "Ư", "Y")
TONE_CHARS = ("", "̀", "́", "̉", "̃", "̣")


def vietnamese_capitals() -> list[str]:
    """Every Vietnamese capital: A-Z, Đ, and the 12 vowels with each of the 5 tones."""
    out = [chr(c) for c in range(ord("A"), ord("Z") + 1)] + ["Đ", "Ă", "Â", "Ê", "Ô", "Ơ", "Ư"]
    for v in VOWELS:
        for t in TONE_CHARS[1:]:
            out.append(unicodedata.normalize("NFC", v + t))
    return out


@dataclass(frozen=True)
class Glyph:
    """``rows`` top to bottom; ``top`` rows sit above the cap line, ``bottom`` rows below it."""

    char: str
    rows: tuple[str, ...]
    top: int
    bottom: int

    @property
    def width(self) -> int:
        return len(self.rows[0])

    def array(self) -> np.ndarray:
        return np.array([[int(b) for b in r] for r in self.rows], dtype=np.uint8)


def _pad(rows, width):
    return tuple(r.ljust(width, "0") for r in rows)


def _base(ch: str) -> tuple[int, tuple[str, ...]]:
    if ch in _EXTRA:
        return _EXTRA[ch]
    if ch in _FONT_5X7:
        return 0, _FONT_5X7[ch]
    raise KeyError(ch)


def glyph(ch: str) -> Glyph:
    """Glyph of one character (upper-cased). Raises :class:`FontError` if it has no glyph."""
    ch = unicodedata.normalize("NFC", ch.upper())
    if len(ch) != 1:
        raise FontError(f"Một ký tự mỗi lần: {ch!r}")
    if ch in _EXTRA or ch in _FONT_5X7:
        top, rows = _base(ch)
        return Glyph(ch, rows, top, 0)
    parts = unicodedata.normalize("NFD", ch)
    base, marks = parts[0], set(parts[1:])
    if _HORN in marks:  # Ơ, Ư (+ tone)
        base = unicodedata.normalize("NFC", base + _HORN)
        marks.discard(_HORN)
    try:
        top, rows = _base(base)
    except KeyError:
        raise FontError(f"Ký tự chưa hỗ trợ: {ch}") from None
    known = set(_MODIFIERS) | set(_TONES) | {_DOT_BELOW}
    if not marks or marks - known:
        raise FontError(f"Ký tự chưa hỗ trợ: {ch}")
    width = len(rows[0])
    above: list[tuple[str, ...]] = []
    above += [_MODIFIERS[m] for m in _MODIFIERS if m in marks]
    above += [_TONES[m] for m in _TONES if m in marks]
    if len(above) > 2:
        raise FontError(f"Ký tự chưa hỗ trợ: {ch}")
    # stack upwards from the cap line: gap, first mark, gap, second mark. For Ơ/Ư the horn row
    # is the gap: the horn pixel sits right of the 5 columns the marks use.
    stack: list[str] = []
    for mark in above:
        stack = list(mark) + ["0" * 5] + stack
    if top and above:
        horn_rows, cap_rows = rows[:top], rows[top:]
        rows = tuple(_pad(stack[:-1], width)) + _pad(horn_rows, width) + cap_rows
        top = len(stack) - 1 + top
    else:
        rows = tuple(_pad(stack, width)) + tuple(rows)
        top = top + len(stack)
    bottom = 0
    if _DOT_BELOW in marks:
        rows = rows + _pad(("0" * 5,) + _DOT_ROW, width)
        bottom = 2
    return Glyph(ch, tuple(rows), top, bottom)


def _check_stroke(stroke_x: int, stroke_y: int) -> None:
    for name, v in (("stroke_x", stroke_x), ("stroke_y", stroke_y)):
        if not isinstance(v, (int, np.integer)) or not MIN_STROKE <= v <= MAX_STROKE:
            raise FontError(f"{name} phải từ {MIN_STROKE} đến {MAX_STROKE} (IN5: nét không mảnh hơn "
                            f"{MIN_STROKE} mũi)")


def text_glyphs(text: str) -> list[Glyph]:
    text = unicodedata.normalize("NFC", (text or "").upper()).strip()  # NFC before the length check; edge spaces are dropped
    if not text:
        raise FontError("Cần nhập chữ")
    if len(text) > MAX_TEXT_LEN:
        raise FontError(f"Chữ tối đa {MAX_TEXT_LEN} ký tự")
    out, bad = [], []
    for ch in text:
        try:
            out.append(glyph(ch))
        except FontError:
            bad.append(ch)
    if bad:
        raise FontError(f"Ký tự chưa hỗ trợ: {''.join(dict.fromkeys(bad))} "
                        "(chỉ chữ hoa tiếng Việt, 0–9, khoảng trắng, - .)")
    return out


def font_bitmap(text: str, spacing: int = 1, full_height: bool = False) -> np.ndarray:
    """Text at 1 stitch per font pixel (before stroke scaling), row 0 at the top.

    Height = rows above the cap needed by this text + 7 + rows below it. ``full_height=True``
    reserves room for every mark (the tallest stack and the dot below), so several texts line up.
    """
    if not 0 <= spacing <= 4:
        raise FontError("Khoảng cách chữ từ 0 đến 4 điểm")
    glyphs = text_glyphs(text)
    top = max(g.top for g in glyphs)
    bottom = max(g.bottom for g in glyphs)
    if full_height:
        top, bottom = max(top, FONT_MAX_TOP), max(bottom, FONT_MAX_BOTTOM)
    height = top + CAP_HEIGHT + bottom
    cols = []
    for i, g in enumerate(glyphs):
        block = np.zeros((height, g.width), dtype=np.uint8)
        a = g.array()
        y0 = top - g.top
        block[y0:y0 + a.shape[0]] = a
        cols.append(block)
        if spacing and i < len(glyphs) - 1:
            cols.append(np.zeros((height, spacing), dtype=np.uint8))
    return np.hstack(cols)


def render_text(text: str, stroke_x: int = DEFAULT_STROKE_X, stroke_y: int = DEFAULT_STROKE_Y,
                spacing: int = 1, full_height: bool = False) -> np.ndarray:
    """Text as a 0/1 stitch mask ``(rows, needles)``, row 0 at the top of the screen.

    Every font pixel becomes ``stroke_x`` stitches x ``stroke_y`` rows (no anti-aliasing), so
    vertical strokes are at least ``stroke_x`` stitches wide and horizontal strokes at least
    ``stroke_y`` rows tall. ``spacing`` is the gap between letters in font pixels.
    """
    _check_stroke(stroke_x, stroke_y)
    bmp = font_bitmap(text, spacing, full_height)
    return np.kron(bmp, np.ones((stroke_y, stroke_x), dtype=np.uint8))


def stroke_runs(mask: np.ndarray) -> tuple[int, int]:
    """(thinnest horizontal ink run in stitches, thinnest vertical ink run in rows); 0 if empty."""
    def thinnest(m):
        best = 0
        for line in m:
            padded = np.concatenate(([0], line.astype(np.int8), [0]))
            d = np.diff(padded)
            runs = np.flatnonzero(d == -1) - np.flatnonzero(d == 1)
            if runs.size:
                r = int(runs.min())
                best = r if best == 0 else min(best, r)
        return best
    mask = np.asarray(mask) != 0
    return thinnest(mask), thinnest(mask.T)


@dataclass(frozen=True)
class Fit:
    rows: int
    needles: int
    max_rows: int
    max_needles: int
    height_cm: float
    width_cm: float

    @property
    def fits(self) -> bool:
        return self.rows <= self.max_rows and self.needles <= self.max_needles


def collar_capacity(width_cm: float = COLLAR_WIDTH_CM, height_cm: float = COLLAR_HEIGHT_CM,
                    wales: float = WALES_12G, courses: float = COURSES_12G) -> tuple[int, int]:
    """(rows, needles) of a collar of that size at that density (per 10 cm), rounded down."""
    return int(height_cm * courses / 10), int(width_cm * wales / 10)


def fit_text(text: str, max_rows: int | None = None, max_needles: int | None = None,
             stroke_x: int = DEFAULT_STROKE_X, stroke_y: int = DEFAULT_STROKE_Y, spacing: int = 1,
             full_height: bool = False, wales: float = WALES_12G,
             courses: float = COURSES_12G) -> Fit:
    """Size of the rendered text and whether it fits ``max_rows`` x ``max_needles`` (default:
    collar 40 x 8 cm at the given density)."""
    cap_rows, cap_needles = collar_capacity(wales=wales, courses=courses)
    m = render_text(text, stroke_x, stroke_y, spacing, full_height)
    return Fit(m.shape[0], m.shape[1],
               cap_rows if max_rows is None else max_rows,
               cap_needles if max_needles is None else max_needles,
               round(m.shape[0] * 10 / courses, 2), round(m.shape[1] * 10 / wales, 2))


def preview(mask: np.ndarray, ink: str = "#", bg: str = ".") -> str:
    return "\n".join("".join(ink if v else bg for v in row) for row in np.asarray(mask))


FONT_MAX_TOP = max(glyph(c).top for c in vietnamese_capitals())
FONT_MAX_BOTTOM = max(glyph(c).bottom for c in vietnamese_capitals())


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Xem trước chữ pixel bo cổ 12G (P3, " + STATUS_LABEL + ")")
    ap.add_argument("text")
    ap.add_argument("--stroke-x", type=int, default=DEFAULT_STROKE_X)
    ap.add_argument("--stroke-y", type=int, default=DEFAULT_STROKE_Y)
    ap.add_argument("--spacing", type=int, default=1)
    ap.add_argument("--font", action="store_true", help="in font gốc, 1 mũi mỗi điểm")
    a = ap.parse_args(argv)
    try:
        if a.font:
            mask = font_bitmap(a.text, a.spacing)
        else:
            mask = render_text(a.text, a.stroke_x, a.stroke_y, a.spacing)
            f = fit_text(a.text, stroke_x=a.stroke_x, stroke_y=a.stroke_y, spacing=a.spacing)
            print(f"{f.rows} hàng x {f.needles} kim (~{f.height_cm} x {f.width_cm} cm); bo cổ "
                  f"{f.max_rows} x {f.max_needles}: {'vừa' if f.fits else 'KHÔNG vừa'}")
    except FontError as e:
        print(e, file=sys.stderr)
        return 2
    print(preview(mask))
    return 0


if __name__ == "__main__":
    sys.exit(main())
