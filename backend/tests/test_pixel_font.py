"""engine.pixel_font (P3): pixel font for 12G collar text, Vietnamese capitals with diacritics.

Acceptance (week-2 plan, P3): every Vietnamese capital renders; no stroke thinner than IN5;
text height fits the 40 x 8 cm polo collar at the 12G preset density.
"""
import json
import unicodedata
from pathlib import Path

import numpy as np
import pytest

from engine import pixel_font as pf
from engine.subpatterns import _FONT_5X7

ROOT = Path(__file__).resolve().parents[2]


def _preset_12g():
    data = json.loads((ROOT / "presets" / "machines.json").read_text(encoding="utf-8"))
    return next(p for p in data["presets"] if p["id"] == "12G")


def test_alphabet_has_every_vietnamese_capital():
    caps = pf.vietnamese_capitals()
    # 26 Latin + Đ + 6 modified vowels + 12 vowels x 5 tones
    assert len(caps) == len(set(caps)) == 26 + 1 + 6 + 12 * 5
    for word in ("ĐẶNG", "NGUYỄN", "TRƯỜNG", "PHƯỢNG", "HUỲNH", "KHỎE", "QUỐC", "ƯỚT"):
        for ch in word:
            assert ch in caps


@pytest.mark.parametrize("ch", pf.vietnamese_capitals())
def test_each_capital_renders_with_min_stroke(ch):
    m = pf.render_text(ch)
    assert m.dtype == np.uint8 and set(np.unique(m)) == {0, 1}
    sx, sy = pf.stroke_runs(m)
    assert sx >= pf.DEFAULT_STROKE_X and sy >= pf.DEFAULT_STROKE_Y


def test_all_capitals_are_distinct():
    seen = {}
    for ch in pf.vietnamese_capitals():
        bmp = pf.font_bitmap(ch, full_height=True)
        key = (bmp.shape, bmp.tobytes())
        assert key not in seen, f"{ch} looks the same as {seen.get(key)}"
        seen[key] = ch


def test_base_letters_reuse_library_font():
    for ch in "ABCXYZ0189":
        g = pf.glyph(ch)
        assert g.rows == _FONT_5X7[ch] and g.top == 0 and g.bottom == 0


def test_marks_sit_above_and_below_the_unaccented_letter():
    plain = pf.glyph("A").array()
    for ch in ("Á", "Ầ", "Ẵ", "Ạ", "Ậ"):
        g = pf.glyph(ch)
        a = g.array()
        cap = a[g.top:g.top + pf.CAP_HEIGHT, :5]
        assert np.array_equal(cap, plain), ch
        if ch != "Ạ":
            assert a[:g.top].any() and not a[g.top - 1].any(), f"{ch}: mark or gap missing"
    dot = pf.glyph("Ạ")
    assert dot.top == 0 and dot.bottom == 2 and not dot.array()[pf.CAP_HEIGHT].any()


def test_stacked_marks_have_a_gap_between_them():
    g = pf.glyph("Ấ")      # circumflex + acute
    a = g.array()
    assert g.top == 6      # acute 2, gap, circumflex 2, gap
    assert a[0:2].any() and not a[2].any() and a[3:5].any() and not a[5].any()


def test_horn_letters_keep_marks_clear_of_the_horn():
    for ch in ("Ơ", "Ư", "Ớ", "Ừ", "Ợ", "Ữ"):
        g = pf.glyph(ch)
        a = g.array()
        assert g.width == 6
        horn_row = g.top - 1
        assert a[horn_row, 5] == 1 and not a[horn_row, :5].any(), ch


def test_text_is_upper_cased_and_nfc_normalised():
    decomposed = unicodedata.normalize("NFD", "việt nam")
    assert np.array_equal(pf.render_text(decomposed), pf.render_text("VIỆT NAM"))


def test_line_height_follows_the_text_or_reserves_full_height():
    assert pf.font_bitmap("POLO").shape[0] == pf.CAP_HEIGHT
    full = pf.font_bitmap("POLO", full_height=True).shape[0]
    assert full == pf.FONT_MAX_TOP + pf.CAP_HEIGHT + pf.FONT_MAX_BOTTOM == 16
    assert pf.font_bitmap("ẨẬ").shape[0] == full   # hook is the tallest mark


def test_row_zero_is_the_top_of_the_text():
    m = pf.font_bitmap("T")
    assert m[0].tolist() == [1, 1, 1, 1, 1]          # T bar at the top (screen orientation)


def test_stroke_scaling_and_spacing():
    m = pf.render_text("IL", stroke_x=3, stroke_y=4, spacing=2)
    assert m.shape == (7 * 4, (5 + 2 + 5) * 3)
    assert pf.stroke_runs(m) == (3, 4)


@pytest.mark.parametrize("sx,sy", [(1, 3), (2, 1), (7, 3), (2, 2.5)])
def test_stroke_thinner_than_in5_is_refused(sx, sy):
    with pytest.raises(pf.FontError):
        pf.render_text("A", stroke_x=sx, stroke_y=sy)


@pytest.mark.parametrize("text", ["", "   ", "A@B", "ab€", "Ç", "X" * 41])
def test_bad_text_is_refused(text):
    with pytest.raises(pf.FontError):
        pf.render_text(text)


def test_unsupported_characters_are_listed():
    with pytest.raises(pf.FontError, match="@"):
        pf.render_text("A@B@")


def test_collar_capacity_uses_12g_preset_density():
    d = _preset_12g()["density_per_10cm"]
    assert (pf.WALES_12G, pf.COURSES_12G) == (d["wales"], d["courses"])
    assert pf.collar_capacity() == (53, 188)


@pytest.mark.parametrize("text", ["VIỆT NAM", "KNITAI STUDIO", "ĐỒNG PHỤC", "TRƯỜNG ĐẠI HỌC"])
def test_collar_text_fits_40_by_8_cm(text):
    f = pf.fit_text(text, full_height=True)
    assert f.fits, f
    assert f.rows == 16 * pf.DEFAULT_STROKE_Y == 48


def test_long_text_does_not_fit():
    f = pf.fit_text("CÔNG TY DỆT MAY VIỆT NAM")
    assert not f.fits and f.needles > f.max_needles


def test_cli_preview(capsys):
    assert pf.main(["Ợ"]) == 0
    out = capsys.readouterr().out
    assert "vừa" in out and "#" in out
    assert pf.main(["@"]) == 2
