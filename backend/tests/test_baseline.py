"""So mẫu mới với các bản vẽ đã dệt đạt (engine/baseline.py, David 25/12)."""

from __future__ import annotations

import io
import json
import zipfile
from pathlib import Path

import numpy as np
import pytest
from engine import baseline, dat_check, rules
from engine.dat_io import DatImage, read_dat
from engine.dat_layers import write_piece
from engine.dat_text import find_pieces

OLD = Path(__file__).resolve().parents[2] / "customer" / "pm.zip"
LIMITS = dat_check.load_limits("12G")
needs_old = pytest.mark.skipif(not OLD.exists(), reason="không có customer/pm.zip trên máy này")


@pytest.fixture(scope="module")
def drawings() -> dict[str, DatImage]:
    with zipfile.ZipFile(io.BytesIO(OLD.read_bytes())) as z:
        return {n: read_dat(z.read(n)) for n in z.namelist() if n.lower().endswith(".dat")}


@pytest.fixture(scope="module")
def measured(drawings):
    return [(name, kind, traits) for name, img in drawings.items() for kind, traits in baseline.knitted_pieces(img)]


@needs_old
def test_reference_file_is_what_the_drawings_give_and_names_none_of_them(measured, drawings):
    saved = baseline.PATH.read_text(encoding="utf-8")
    assert json.loads(saved) == json.loads(json.dumps(baseline.build(measured).to_dict()))
    assert not [n for n in drawings if Path(n).stem in saved]


@needs_old
def test_knitted_pieces_are_hardly_ever_different_when_their_own_drawing_is_left_out(measured):
    """61 of 69 on 25/12; the others really are the widest, the only jacquard, the only one with code 8 and 9..."""
    clean = 0
    for name in {m[0] for m in measured}:
        ref = baseline.build(m for m in measured if m[0] != name)
        clean += sum(not baseline.differences(traits, kind, ref) for n, kind, traits in measured if n == name)
    assert (clean, len(measured)) == (61, 69)
    assert sum(bool(baseline.differences(traits, kind)) for _, kind, traits in measured) <= 1


# --------------------------------------------------------------------------- one knitted sleeve, spoiled on purpose

def _sleeve(drawings) -> tuple[DatImage, object]:
    img = next(i for n, i in drawings.items() if n.endswith("MAU 10.DAT"))
    return DatImage(img.header, img.palette, img.cells.copy(), img.compressed), next(p for p in find_pieces(img) if p.index == 3)


def _tuck(cells, p):
    cells[p.y + 200, p.x + 60:p.x + 90:5] = 11


def _carrier(cells, p):
    cells[p.y + 150:p.y + 200, p.x + p.width + 5] = 1


def _tension(cells, p):
    cells[p.y + 150:p.y + 200, p.x + p.width + 11] = 77


def _skipped(cells, p):
    cells[p.y + 180:p.y + 220, p.x + 60:p.x + 70] = 16


def _fast_cap(cells, p):
    """Every third row of the cap only: the steps come three times as fast."""
    bed = cells[p.y:p.y + p.height, p.x:p.x + p.width]
    cap = slice(20, 140)
    kept = bed[cap][::3].copy()
    bed[cap] = np.repeat(bed[cap.stop:cap.stop + 1], cap.stop - cap.start, axis=0)
    bed[cap.stop - len(kept):cap.stop] = kept
    bed[cap.start:cap.stop - len(kept)] = kept[0]


FAULTS = [(_tuck, "tuck"), (_carrier, "carrier"), (_tension, "column"), (_skipped, "miss"), (_fast_cap, "block_gap")]


@needs_old
@pytest.mark.parametrize("spoil, trait", FAULTS)
def test_a_fault_planted_in_a_knitted_piece_is_seen(drawings, spoil, trait):
    img, piece = _sleeve(drawings)
    assert baseline.compare(img, piece) == []
    spoil(img.cells, piece)
    assert trait in [d.trait for d in baseline.compare(img, piece)]


# --------------------------------------------------------------------------- files of the app

def _body(shoulder_rows=100, step=11):
    """Bottom up: 1x1 rib, straight, armhole in two steps, straight to the shoulder. Two colours in a stripe of 4 needles."""
    m = np.ones((60 + 150 + 24 + shoulder_rows, 200), bool)
    m[210:, :step] = m[210:, -step:] = False
    m[234:, :2 * step] = m[234:, -2 * step:] = False
    codes = np.ones(m.shape, int)
    codes[:61, ::2] = 2
    colors = np.zeros(m.shape, int)
    colors[100:110, 80:84] = 1
    return np.where(m, colors, -1)[::-1], np.where(m, codes, 0)[::-1]


def _said(grid, codes, limits=LIMITS, **kw):
    rep = write_piece(grid, codes, limits, **kw).report
    found = [f for f in rep.findings if f.check == "baseline"]
    assert all(f.level == rules.INFO and not f.key for f in found)  # a difference never asks for a signature
    return [f.message for f in found]


def test_app_body_says_what_no_knitted_drawing_vouches_for():
    grid, codes = _body()
    said = _said(grid, codes, kind=baseline.kind_of_name("Thân trước"), carriers=[5, 4])
    starts = ("Sợi thả mặt sau tới 4 kim", "Thân đi thẳng từ nách lên vai", "Thợ còn đặt hàng gầy")
    assert [m for m in said if not m.startswith(starts)] == [] and len(said) == 3
    assert any(m.startswith("Cò 1 dệt vải") for m in _said(grid, codes, kind="than"))
    assert any(m.startswith("Nấc giảm 20 kim") for m in _said(*_body(step=20), kind="than"))


def test_no_reference_for_7g():
    grid, codes = _body()
    assert _said(grid, codes, dat_check.load_limits("7G")) == ["Chưa có mẫu 7G nào đã dệt đạt để so"]


@pytest.mark.parametrize("name, kind", [("Thân trước", "than"), ("Áo sát nách", "than"), ("Tay", "tay"), ("Bo tay", "phu"), ("Bo cổ polo", "co"), ("", None)])
def test_kind_comes_from_the_name_of_the_piece(name, kind):
    assert baseline.kind_of_name(name) == kind


@needs_old
def test_an_edit_reports_only_what_it_brings(drawings):
    img, piece = _sleeve(drawings)
    before = DatImage(img.header, img.palette, img.cells.copy(), img.compressed)
    _carrier(before.cells, piece)
    _carrier(img.cells, piece)
    _tuck(img.cells, piece)
    rep = dat_check.check_dat(img, LIMITS, good=before)
    assert [f.message for f in rep.findings if f.check == "baseline" and f.piece == piece.index] == ["6 mũi bắt sợi: chưa mẫu đạt nào có"]
