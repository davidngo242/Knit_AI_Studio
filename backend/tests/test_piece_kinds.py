"""engine.piece_kinds: name the pieces of a .DAT drawing. Drawings are built here, no customer data."""
import io
import json

import numpy as np
import pytest
from engine import dat_io, piece_kinds
from engine.piece_kinds import BACK, BODY, COLLAR, FRONT, OTHER, PLACKET, SLEEVE, classify, narrow_strips
from PIL import Image
from tests.test_dat_text import RGB, frame

EDGE = 4  # empty needles on both sides of the fabric


def fabric(widths, code=1, rib=40):
    """Centred fabric, ``widths`` from the top row down, with a 1/2 rib on the last ``rib`` rows."""
    w = max(widths) + 2 * EDGE
    bed = np.zeros((len(widths), w), dtype=np.int64)
    for y, n in enumerate(widths):
        x = (w - n) // 2
        bed[y, x:x + n] = code
    if rib:
        part = bed[-rib:]
        part[:, 1::2] = np.where(part[:, 1::2] != 0, 2, 0)
    return bed


def body(neck=False, full=200, code=1):
    flare = np.linspace(full, full * 0.8, 40).astype(int).tolist()
    bed = fabric(flare + [int(full * 0.8)] * 100 + [int(full * 0.9)] * 20 + [full] * 240, code)
    if neck:
        bed[40:140, bed.shape[1] // 2] = 0
    return bed


def sleeve():
    return fabric([100] * 20 + [120] * 20 + [140] * 20 + [160] * 20 + [180] * 80 + [160] * 80)


def rect(needles, rows, *codes):
    """Rows of ``codes`` in turn."""
    bed = np.zeros((rows, needles + 2 * EDGE), dtype=np.int64)
    bed[:, EDGE:-EDGE] = np.resize(codes, rows)[:, None]
    return bed


def drawing(*beds):
    width = max(b.shape[1] for b in beds) + 120
    cells = np.zeros((20 + sum(b.shape[0] + 20 for b in beds), width), dtype=np.int64)
    y = 10
    for b in beds:
        frame(cells, 60, y, b)
        y += b.shape[0] + 20
    return dat_io.new_dat(cells, RGB)


def one(bed):
    (k,) = classify(drawing(bed))
    return k


def test_front_and_back_knitted_in_one_frame_are_split():
    back = body()
    k = one(np.vstack([body(neck=True), back]))
    assert k.kind == BODY and k.confidence == "chac"
    assert [p.side for p in k.panels] == [FRONT, BACK]
    assert k.panels[0].y == 10 and k.panels[1].y + k.panels[1].height == 10 + 2 * back.shape[0]
    assert abs(k.panels[1].y - (10 + back.shape[0])) <= 2
    assert k.label == "Thân trước + thân sau"


@pytest.mark.parametrize("neck, side", [(True, FRONT), (False, BACK)])
def test_single_body(neck, side):
    k = one(body(neck))
    assert k.kind == BODY and [p.side for p in k.panels] == [side]


def test_two_backs_are_not_told_apart():
    k = one(np.vstack([body(), body()]))
    assert k.kind == BODY and [p.side for p in k.panels] == [None, None] and k.label == "Thân"


def test_sleeve():
    assert one(sleeve()).kind == SLEEVE


@pytest.mark.parametrize("bed, kind", [
    (rect(280, 100, 51, 52, 3), COLLAR),
    (rect(160, 90, 51, 52, 3), PLACKET),
    (rect(300, 60, 3), PLACKET),
    (fabric([300] * 45, rib=45), COLLAR),
    (rect(150, 120, 1), OTHER),
])
def test_short_pieces(bed, kind):
    k = one(bed)
    assert k.kind == kind and k.reason
    assert k.confidence != "chac"  # no short piece is certain


def test_lopsided_collar_is_only_a_guess():
    bed = rect(280, 100, 51, 52, 3)
    for y in range(20, 95):
        bed[y, EDGE + 280 - 2 * (y - 20):] = 0
    k = one(bed)
    assert k.kind == COLLAR and k.confidence == "doan" and k.label == "Cổ (đoán)"


def test_v_collar_in_one_piece():
    bed = rect(218, 300, 3)
    bed[5:150, 60:160] = 0
    assert one(bed).kind == COLLAR


def test_package_version_is_the_same_garment_piece():
    plain, package = body(True), body(True)
    package[60:120][package[60:120] == 1] = 201
    a, b, c = classify(drawing(plain, package, sleeve()))
    assert (a.same_as, b.same_as, c.same_as) == ([2], [1], [])
    assert (a.package, b.package) == (False, True)


def test_mirrored_pieces_are_not_the_same():
    bed = rect(280, 100, 51, 52, 3)
    for y in range(20, 95):
        bed[y, EDGE + 280 - 2 * (y - 20):] = 0
    a, b = classify(drawing(bed, bed[:, ::-1].copy()))
    assert a.same_as == b.same_as == []


def test_numbers_match_find_pieces_and_narrow_strips_have_none():
    img = drawing(sleeve(), rect(9, 200, 3))
    assert [k.piece.index for k in classify(img)] == [1]
    (strip,) = narrow_strips(img)
    assert (strip.width, strip.height) == (17, 200)


def test_drawing_is_not_changed_and_picture_opens():
    img = drawing(body(True), sleeve())
    before = img.cells.copy()
    kinds = classify(img)
    pic = Image.open(io.BytesIO(piece_kinds.overview_png(img, kinds, "MẪU")))
    assert np.array_equal(img.cells, before)
    assert pic.height >= body().shape[0] + sleeve().shape[0] and pic.width > img.width


def test_picture_without_a_vietnamese_font(monkeypatch):
    monkeypatch.setattr(piece_kinds, "_FONTS", ())
    img = drawing(sleeve())
    assert piece_kinds.overview_png(img, classify(img), "MẪU")
    assert piece_kinds._plain("Đoán cổ ×") == "Doan co x"


def test_cli(tmp_path, capsys):
    src = tmp_path / "ma-hang.DAT"
    src.write_bytes(dat_io.write_dat(drawing(body(True), sleeve())))
    assert piece_kinds.main([str(src), "-o", str(tmp_path / "out")]) == 0
    assert "Tay" in capsys.readouterr().out
    report = json.loads((tmp_path / "out" / "ma-hang-manh.json").read_text(encoding="utf-8"))
    assert [p["kind"] for p in report["pieces"]] == [BODY, SLEEVE]
    assert (tmp_path / "out" / "ma-hang-manh.png").exists()
    bad = tmp_path / "hong.DAT"
    bad.write_bytes(b"x")
    assert piece_kinds.main([str(bad)]) == 1
    assert piece_kinds.main([str(tmp_path / "out")]) == 2
