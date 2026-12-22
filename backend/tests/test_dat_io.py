"""engine.dat_io (P1): read, write new, write into an existing .DAT, compare cells.

Fixtures in tests/fixtures/knitpaint_dat are files KnitPaint A-51 saved at the workshop from
KnitAI test files built from samples/bmp (G0 lan 2-3, 12/12/2026). No customer data.
The write-into-existing tests use the G0 polo collar 12G sample until David sends an old
collar .DAT that was knitted OK.
"""
import struct
from pathlib import Path

import numpy as np
import pytest
from engine import dat_io

ROOT = Path(__file__).resolve().parents[2]
FIXTURES = Path(__file__).parent / "fixtures" / "knitpaint_dat"
COLLAR = FIXTURES / "g02_3_polo_collar_12g_8bit_idx1_kp.DAT"
CAL_ON = FIXTURES / "g03_1_calibration_ma1-5_kp.DAT"
CAL_OFF = FIXTURES / "compress_off" / "g03_1_calibration_ma1-5_off_kp.DAT"
ALL = sorted(p.relative_to(FIXTURES).as_posix() for p in FIXTURES.rglob("*.DAT"))


def _rle_by_row(img):
    """RLE bytes of each row, top row first (the file stores the bottom row first)."""
    return [dat_io.rle_encode(img.cells[r:r + 1]) for r in range(img.height)]


def _letter_mask(code):
    """5 x 7 'K'-like mask: code on the stroke, KEEP elsewhere."""
    art = ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"]
    return np.array([[code if ch == "#" else dat_io.KEEP for ch in row] for row in art])


# ------------------------------------------------------------------ read / write as KnitPaint

@pytest.mark.parametrize("name", ALL)
def test_knitpaint_file_round_trips_byte_identical(name):
    data = (FIXTURES / name).read_bytes()
    assert dat_io.write_dat(dat_io.read_dat(data)) == data


@pytest.mark.parametrize("name", ALL)
def test_rle_is_the_knitpaint_one(name):
    body, _ = dat_io.unwrap((FIXTURES / name).read_bytes())
    img = dat_io.read_dat((FIXTURES / name).read_bytes())
    assert img.body() == body
    assert img.width * img.height == img.cells.size


def test_compress_off_has_same_drawing_as_compress_on():
    off, on = dat_io.read_dat_file(CAL_OFF), dat_io.read_dat_file(CAL_ON)
    assert (off.compressed, on.compressed) == (False, True)
    assert off.header == on.header and off.palette == on.palette
    assert np.array_equal(off.cells, on.cells)


def test_read_collar_size_codes_and_orientation():
    img = dat_io.read_dat_file(COLLAR)
    assert (img.width, img.height) == (190, 40)
    assert img.codes() == {1, 2, 3}
    bmp, pal = dat_io.read_bmp8(ROOT / "samples" / "bmp" / "polo_collar_12g_8bit_idx1.bmp")
    assert np.array_equal(img.cells, bmp)  # row 0 = top row, as the BMP shown on screen
    assert all(img.color(c) == pal[c] for c in img.codes())


def test_new_dat_matches_knitpaint_resave():
    # KnitPaint opened the literal-LZSS file 3 and saved it compressed; the body is ours unchanged.
    kp = (FIXTURES / "g03_3_calibration_ma1-5_literal_kp.DAT").read_bytes()
    src = dat_io.read_dat(kp)
    colors = {c: src.color(c) for c in src.codes()}
    assert dat_io.write_checked(dat_io.new_dat(src.cells, colors)) == kp


def test_new_dat_from_bmp_keeps_codes():
    cells, pal = dat_io.read_bmp8(ROOT / "samples" / "bmp" / "calibration_8bit_idx1.bmp")
    img = dat_io.read_dat(dat_io.write_checked(dat_io.new_dat(cells, pal)))
    kp = dat_io.read_dat_file(FIXTURES / "g03_2_calibration_8bit_idx1_kp.DAT")
    assert np.array_equal(img.cells, kp.cells)
    assert img.codes() == {1, 2, 3, 4, 5, 6}


def test_literal_wrapper_and_bare_body_decode_the_same():
    img = dat_io.read_dat_file(COLLAR)
    lit = dat_io.write_dat(img, literal=True)
    bare = dat_io.write_dat(dat_io.DatImage(img.header, img.palette, img.cells, compressed=False))
    for data in (lit, bare):
        assert np.array_equal(dat_io.read_dat(data).cells, img.cells)


def test_long_runs_split_at_255():
    cells = np.full((3, 600), 7, dtype=np.uint8)
    cells[1, 300:] = 8
    img = dat_io.new_dat(cells, {7: (1, 2, 3), 8: (4, 5, 6)})
    rle = img.body()[dat_io.IMAGE_OFFSET:]
    assert rle[:6] == bytes([7, 255, 7, 255, 7, 90])  # bottom row first
    assert np.array_equal(dat_io.read_dat(dat_io.write_checked(img)).cells, cells)


# ------------------------------------------------------------------ write into existing

def test_write_into_changes_only_the_region():
    src_bytes = COLLAR.read_bytes()
    src = dat_io.read_dat(src_bytes)
    x, y = 80, 24  # plain band under the sample text (code 1, rows 23-31)
    out_bytes, rep = dat_io.write_into_bytes(src_bytes, x, y, _letter_mask(2))
    out = dat_io.read_dat(out_bytes)

    assert rep.only_inside_regions and rep.wrapper_same
    assert rep.changed == rep.by_region["patch"] == int((_letter_mask(2) != dat_io.KEEP).sum())
    assert rep.code_changes == {"1->2": rep.changed}
    assert out.header == src.header and out.palette == src.palette and out.compressed
    # every cell outside the region is the source cell
    outside = np.ones(src.cells.shape, dtype=bool)
    outside[y:y + 7, x:x + 5] = False
    assert np.array_equal(out.cells[outside], src.cells[outside])
    # rows the region does not touch are byte-identical in the RLE part too
    rows_src, rows_out = _rle_by_row(src), _rle_by_row(out)
    for r in range(src.height):
        if not y <= r < y + 7:
            assert rows_out[r] == rows_src[r]
    assert out.codes() <= src.codes()


def test_write_into_keep_cells_are_untouched():
    src = dat_io.read_dat_file(COLLAR)
    patch = np.full((3, 3), dat_io.KEEP)
    out = dat_io.write_into(src, 0, 0, patch)
    assert np.array_equal(out.cells, src.cells)


def test_write_into_keeps_compress_off():
    data, rep = dat_io.write_into_bytes(CAL_OFF.read_bytes(), 20, 4, _letter_mask(4))
    assert not dat_io.read_dat(data).compressed and rep.wrapper_same and rep.outside == 0
    assert data[:len(dat_io.SIG)] != dat_io.SIG


def test_write_into_rejects_codes_not_in_source():
    src = dat_io.read_dat_file(COLLAR)  # codes 1, 2, 3
    with pytest.raises(ValueError, match="not used in the source"):
        dat_io.write_into(src, 80, 24, _letter_mask(5))
    with pytest.raises(ValueError, match="not used in the source"):
        dat_io.write_into(src, 80, 24, _letter_mask(101))


def test_write_into_allowed_codes_narrows_the_choice():
    src = dat_io.read_dat_file(COLLAR)
    with pytest.raises(ValueError):
        dat_io.write_into(src, 80, 24, _letter_mask(3), allowed_codes={2})
    assert dat_io.write_into(src, 80, 24, _letter_mask(2), allowed_codes={2}).codes() == src.codes()


@pytest.mark.parametrize("x, y", [(-1, 0), (0, -1), (186, 0), (0, 34)])
def test_write_into_rejects_region_outside_drawing(x, y):
    src = dat_io.read_dat_file(COLLAR)
    with pytest.raises(ValueError, match="outside"):
        dat_io.write_into(src, x, y, _letter_mask(2))


# ------------------------------------------------------------------ dat_diff

def test_dat_diff_counts_by_region_and_outside():
    src = dat_io.read_dat_file(COLLAR)
    out = dat_io.write_into(src, 80, 24, _letter_mask(2))
    out = dat_io.write_into(out, 10, 24, _letter_mask(2))
    n = int((_letter_mask(2) != dat_io.KEEP).sum())
    rep = dat_io.dat_diff(src, out, {"text": (80, 24, 5, 7)})
    assert rep.changed == 2 * n
    assert rep.by_region == {"text": n}
    assert rep.outside == n and not rep.only_inside_regions
    assert rep.bbox == (10, 24, 75, 7)
    assert rep.to_dict()["only_inside_regions"] is False


def test_dat_diff_same_file_and_other_size():
    a = dat_io.read_dat_file(COLLAR)
    rep = dat_io.dat_diff(a, a)
    assert rep.changed == 0 and rep.only_inside_regions and rep.bbox is None
    other = dat_io.read_dat_file(CAL_ON)
    rep = dat_io.dat_diff(a, other)
    assert not rep.same_size and not rep.only_inside_regions


def test_cli_diff_exit_code(tmp_path, capsys):
    src_bytes = COLLAR.read_bytes()
    out_bytes, _ = dat_io.write_into_bytes(src_bytes, 80, 24, _letter_mask(2))
    a, b = tmp_path / "a.DAT", tmp_path / "b.DAT"
    a.write_bytes(src_bytes)
    b.write_bytes(out_bytes)
    assert dat_io.main(["diff", str(a), str(b), "--region", "text=80,24,5,7"]) == 0
    assert dat_io.main(["diff", str(a), str(b)]) == 1
    assert dat_io.main(["info", str(b)]) == 0
    assert "190 x 40" in capsys.readouterr().out


# ------------------------------------------------------------------ bad input

def test_read_rejects_broken_files():
    good = COLLAR.read_bytes()
    with pytest.raises(dat_io.DatFormatError):
        dat_io.read_dat(good[:200])  # LZSS stream cut short
    with pytest.raises(dat_io.DatFormatError):
        dat_io.read_dat(good[:0x42])  # wrapper cut short
    with pytest.raises(dat_io.DatFormatError):
        dat_io.read_dat(bytes(100))  # bare body shorter than header + palette
    body, _ = dat_io.unwrap(good)
    with pytest.raises(dat_io.DatFormatError):
        dat_io.read_dat(body[:-1])  # odd RLE
    with pytest.raises(dat_io.DatFormatError):
        dat_io.read_dat(body[:-2])  # one cell short


def test_new_dat_rejects_bad_grids():
    with pytest.raises(ValueError):
        dat_io.new_dat(np.zeros((0, 3), dtype=int), {0: (0, 0, 0)})
    with pytest.raises(ValueError):
        dat_io.new_dat([[256]], {})


def test_encoder_round_trip_edge_cases():
    for data in (b"", b"\x00", b"\x00" * 5000, bytes(range(256)) * 20, b"ab" * 3000 + b"xyz"):
        assert dat_io.lzss_decode(dat_io.lzss_encode(data), len(data)) == data


def test_write_into_replaces_existing_text_block():
    # The G0 collar sample carries text in rows 16-22 from needle 65: clear it to the ground
    # code, write one new letter, and nothing outside that block may change.
    src_bytes = COLLAR.read_bytes()
    src = dat_io.read_dat(src_bytes)
    x, y, w, h = 65, 16, src.width - 65, 7
    patch = np.full((h, w), 1)
    patch[:, 2:7] = np.where(_letter_mask(2) == dat_io.KEEP, 1, 2)
    out_bytes, rep = dat_io.write_into_bytes(src_bytes, x, y, patch)
    assert rep.outside == 0 and rep.changed == rep.by_region["patch"] > 0
    out = dat_io.read_dat(out_bytes)
    assert np.array_equal(out.cells[y:y + h, x:], patch)
    assert np.array_equal(out.cells[:y], src.cells[:y]) and np.array_equal(out.cells[y + h:], src.cells[y + h:])
    assert np.array_equal(out.cells[:, :x], src.cells[:, :x])


def test_read_bmp8_refuses_compressed_or_cut_files(tmp_path):
    w, h = 8, 4
    pixels = (bytes(k for c in (1, 2) * 4 for k in (1, c)) + b"\0\0") * h  # RLE8, longer than the raw image

    def bmp(compression, data):
        head = b"BM" + struct.pack("<IHHI", 1078 + len(data), 0, 0, 1078)
        info = struct.pack("<IiiHHIIiiII", 40, w, h, 1, 8, compression, len(data), 0, 0, 256, 0)
        path = tmp_path / "a.bmp"
        path.write_bytes(head + info + bytes(1024) + data)
        return path

    assert dat_io.read_bmp8(bmp(0, bytes(w * h)))[0].shape == (h, w)
    for path in (bmp(1, pixels), bmp(0, bytes(10))):
        with pytest.raises(dat_io.DatFormatError):
            dat_io.read_bmp8(path)


def test_rle_long_runs_and_row_ends():
    cells = np.zeros((2, 600), dtype=np.uint8)
    cells[0, :510] = 7
    assert dat_io.rle_encode(cells) == bytes([0, 255, 0, 255, 0, 90, 7, 255, 7, 255, 0, 90])
    rng = np.random.default_rng(1)
    for _ in range(50):
        h, w = rng.integers(1, 9), rng.integers(1, 900)
        a = np.repeat(rng.integers(0, 3, (h, w)), 200, axis=1)[:, :w].astype(np.uint8)
        assert np.array_equal(dat_io.rle_decode(dat_io.rle_encode(a), w, h), a)
